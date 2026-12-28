import "server-only";
import { mkdtemp, rm } from "node:fs/promises";
import type { AnalysisResult, FailureReason, TranscriptionProviderName } from "../../types/analysis";
import { ACQUISITION_DEADLINE_MS, createMediaAcquirer, type AcquiredMedia, type MediaAcquirer } from "../media/acquire";
import { diagnose, type DiagnosticCounts, type DiagnosticStage } from "../media/diagnostics";
import { LiveMediaError, MediaAcquisitionError, type MediaFailure } from "../media/errors";
import type { RemoteTranscription } from "../media/remote-transcription";
import { normalizeTranscript } from "../media/transcript";
import { LIVE_CAPACITY, type CapacityKind, type ReleaseLease } from "../quota/shared-lease";
import { ProviderError, verificationProviderReason, type QuotaHold } from "../providers/analysis-provider";
import { requestGeminiTranscription } from "../providers/gemini-transcription";
import type { MediaTranscript, RequestTranscription } from "../media/transcript-contract";
import { selectTranscriptionProvider, transcriptionConfigured } from "../media/transcription-provider";
import { requestWhisperTranscription, WHISPER_DEADLINE_MS } from "../media/whisper-transcription";
import { prepareSourceSegments } from "./source-segments";
import { ClaimLimitError, type ContentInput, type VerificationMetrics, type VerifyAcademicContent } from "./verify-content";

/**
 * End-to-end budget of the controlled local audiovisual analysis: acquisition hard limit (which includes
 * process-group termination), one transcription stage of at most 40 s (local Faster-Whisper including model
 * load, or the 30 s Gemini alternative), one 30 s verification and 10 s for scratch removal and response.
 * The published 60 s budget still governs demo and text requests.
 */
export const TRANSCRIPTION_STAGE_MS = WHISPER_DEADLINE_MS;
/** Reserved at the end of the budget for the provider request and the response. A quota wait never uses it. */
export const VERIFICATION_RESERVE_MS = 30_000 + 10_000;
export const LIVE_MEDIA_BUDGET_MS = ACQUISITION_DEADLINE_MS + TRANSCRIPTION_STAGE_MS + VERIFICATION_RESERVE_MS;

export type LiveMediaConfig = {
  /** Canonical enrolled publication URLs. Anything else is acquired only under `allowAnyPublicInstagramReel`. */
  enrolled: readonly string[];
  /** Local enrollment file only (D35). Ignored for a hosted configuration. */
  allowAnyPublicInstagramReel?: true;
  allowWhatsAppText?: boolean;
  acquire?: MediaAcquirer;
  /** Server wiring only. Defaults to the server environment selection, which defaults to local Whisper. */
  transcriptionProvider?: TranscriptionProviderName;
  transcribe?: RequestTranscription;
  /** Hosted only: one call that acquires and transcribes in the internal service, replacing the local tools. */
  remoteTranscribe?: RemoteTranscription;
  hosted?: true;
  /** Overrides the local end-to-end budget for media. */
  budgetMs?: number;
  /** Hosted only: a deployment-wide capacity slot, taken after authorization and held until the work settles. */
  lease?: (kind: CapacityKind) => Promise<ReleaseLease>;
  /** Optional abuse check, run for authorized work before any platform or provider request. */
  admit?: (request: Request) => Promise<void>;
};

/** The local-only opt-in. No hosted configuration can use it, whatever its fields say. */
export function acceptsAnyPublicReel(config: LiveMediaConfig | undefined): true | undefined {
  return config?.allowAnyPublicInstagramReel === true && !config.hosted && !process.env.VERCEL ? true : undefined;
}

/** What a request must hold before it runs. */
export type Admission = { lease?: LiveMediaConfig["lease"]; admit?: () => Promise<void> };

export type LiveAcademicVerifier = {
  verify: (input: ContentInput & { quotaHold?: QuotaHold }) => Promise<AnalysisResult>;
  /** Refuses a video whose verification could not start in time. `maxWaitMs` is how long it may still wait. */
  checkMediaQuota?: (maxWaitMs?: number) => Promise<void>;
};

const acquisitionFailures = {
  denied: ["CONTENT_UNAVAILABLE", "access_denied"],
  unavailable: ["CONTENT_UNAVAILABLE", "media_unavailable"],
  too_large: ["CONTENT_UNAVAILABLE", "media_too_large"],
  too_long: ["CONTENT_UNAVAILABLE", "media_too_long"],
  unsupported_format: ["CONTENT_UNAVAILABLE", "unsupported_format"],
  missing_audio: ["CONTENT_UNAVAILABLE", "missing_audio"],
  invalid_media: ["CONTENT_UNAVAILABLE", "invalid_media"],
  timeout: ["ANALYSIS_TIMEOUT", "acquisition_timeout"],
  failed: ["SERVICE_UNAVAILABLE", "acquisition_failed"],
} as const satisfies Record<MediaFailure, readonly [LiveMediaError["code"], FailureReason]>;

/** The public cause of a provider failure, from the stage it happened in and closed-vocabulary fields only. */
function providerReason(stageName: DiagnosticStage, error: ProviderError): FailureReason | undefined {
  if (stageName === "verification" || stageName === "provider_selection") {
    const confirmed = verificationProviderReason(error);
    if (confirmed) return confirmed;
  }
  if (error.detail?.httpStatus === 429) return "provider_rate_limited";
  if (error.detail?.httpStatus === 503) return "provider_unavailable";
  const verifying = stageName === "verification";
  if (error.code === "ANALYSIS_TIMEOUT") return verifying ? "verification_timeout" : "transcription_timeout";
  if (error.code === "PROVIDER_ERROR") return verifying ? "verification_failed" : "transcription_failed";
  if (error.code === "SERVICE_UNAVAILABLE" && !verifying) return "transcription_unavailable";
}

/** Attach the public cause to a stage failure. Codes and HTTP statuses are unchanged. */
function explain(stageName: DiagnosticStage, error: unknown, provider?: TranscriptionProviderName): unknown {
  if (error instanceof MediaAcquisitionError) {
    const [code, reason] = acquisitionFailures[error.kind];
    return new LiveMediaError(code, error.kind,
      error.kind === "too_large" && provider === "gemini" ? "transcription_media_too_large" : reason);
  }
  if (error instanceof ProviderError) {
    const code = error.code === "ANALYSIS_CANCELLED" ? "ANALYSIS_TIMEOUT" : error.code;
    return new LiveMediaError(code, error.detail?.category, providerReason(stageName, error), error.detail?.retryAfterMs);
  }
  if (error instanceof ClaimLimitError) return new LiveMediaError("INPUT_TOO_LONG", "claim_limit", "too_many_claims");
  return error;
}

/**
 * Gemini only: codecs with transcription evidence: the owner-accepted Instagram run used H.264 video and AAC audio.
 * Other codecs, including H.265, can pass acquisition but have no transcription evidence, so no Gemini
 * request is made for them until that evidence exists.
 */
const TRANSCRIPTION_EVIDENCED = { video: ["h264"], audio: ["aac"] } as const;

/** Local transcription decodes the audio track itself, so it needs real audio and video tracks but no H.264 restriction. */
function hasDecodableTracks(tracks: AcquiredMedia["tracks"]) {
  return (["video", "audio"] as const).every((type) => tracks.some((track) => track.type === type && track.codec));
}

function hasEvidencedCodecs(tracks: AcquiredMedia["tracks"]) {
  const codecs = (type: keyof typeof TRANSCRIPTION_EVIDENCED) =>
    tracks.filter((track) => track.type === type).map((track) => track.codec);
  return (Object.keys(TRANSCRIPTION_EVIDENCED) as (keyof typeof TRANSCRIPTION_EVIDENCED)[]).every((type) => {
    const found = codecs(type);
    return found.length > 0 && found.every((codec) => (TRANSCRIPTION_EVIDENCED[type] as readonly string[]).includes(codec));
  });
}

// Keep native media work bounded without making text wait for a download or transcription.
const active = { media: 0, text: 0 };

async function withLiveSlot<T>(kind: CapacityKind, run: () => Promise<T>): Promise<T> {
  if (active[kind] >= LIVE_CAPACITY[kind]) throw new LiveMediaError("RATE_LIMITED", undefined, "analysis_in_progress");
  active[kind]++;
  try {
    return await run();
  } finally {
    active[kind]--;
  }
}

export function runLiveWhatsAppAnalysis(
  content: string, verify: VerifyAcademicContent, signal: AbortSignal, { lease, admit }: Admission = {},
): Promise<AnalysisResult> {
  return withLiveSlot("text", async () => {
    signal.throwIfAborted();
    const release = await lease?.("text");
    try {
      signal.throwIfAborted();
      await admit?.();
      return await stage("verification", async () => {
        signal.throwIfAborted();
        const result = await verify({ content, inputOrigin: "text", signal });
        signal.throwIfAborted();
        return result;
      }, (result) => ({
        validatedClaims: result?.summary.totalClaims, evaluatedClaims: result?.summary.evaluatedClaims,
      }));
    } finally {
      await release?.();
    }
  });
}

/** Run one stage and emit one sanitized diagnostic line with its outcome and duration. */
async function stage<T>(
  name: DiagnosticStage, run: () => T | Promise<T>, counts: (value?: T) => DiagnosticCounts = () => ({}),
  provider?: TranscriptionProviderName,
): Promise<T> {
  const started = performance.now();
  try {
    const value = await run();
    diagnose(name, started, undefined, counts(value));
    return value;
  } catch (error) {
    diagnose(name, started, error, counts());
    throw explain(name, error, provider);
  }
}

/**
 * Resolve the single transcription provider before any platform request. Whisper is the primary provider and
 * Gemini is an explicit server-side alternative. There is no fallback from one to the other.
 */
function resolveTranscriber(config: LiveMediaConfig): { provider: TranscriptionProviderName; request: RequestTranscription } {
  const provider = config.transcriptionProvider ?? selectTranscriptionProvider();
  if (!provider) throw new LiveMediaError("SERVICE_UNAVAILABLE", "provider_unrecognized", "live_not_configured");
  if (config.transcribe) return { provider, request: config.transcribe };
  if (!transcriptionConfigured(provider)) {
    throw new LiveMediaError("SERVICE_UNAVAILABLE",
      provider === "whisper" ? "whisper_not_installed" : "transcription_not_configured", "live_not_configured");
  }
  if (provider === "gemini") return { provider, request: requestGeminiTranscription };
  return { provider, request: requestWhisperTranscription };
}

/** Acquisition and transcription with the tools on this machine. The media is removed before returning. */
async function transcribeHere(
  canonicalUrl: string, config: LiveMediaConfig,
  { provider, request: transcribe }: { provider: TranscriptionProviderName; request: RequestTranscription },
  transcriptCounts: (value?: MediaTranscript) => DiagnosticCounts, signal: AbortSignal,
): Promise<MediaTranscript> {
  const acquire = config.acquire ?? createMediaAcquirer();
  const scratch = await mkdtemp("/tmp/verificamente-media-");
  try {
    const { tracks, path, durationSeconds } = await stage("acquisition", () => acquire(canonicalUrl, signal, scratch, provider),
      undefined, provider);
    signal.throwIfAborted();
    await stage("codec_check", () => {
      if (provider === "whisper" ? hasDecodableTracks(tracks) : hasEvidencedCodecs(tracks)) return;
      throw new LiveMediaError("CONTENT_UNAVAILABLE", "codec_without_evidence",
        tracks.some(({ type }) => type === "audio") ? "unsupported_format" : "missing_audio");
    });
    return await stage("transcription", () => transcribe({ path, durationSeconds, signal }), transcriptCounts, provider);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

/** Acquire, transcribe and verify one authorized publication with one attempt per stage. */
export async function runLiveMediaAnalysis(
  canonicalUrl: string, config: LiveMediaConfig, verifier: LiveAcademicVerifier | undefined, signal: AbortSignal,
  verificationReady: () => boolean = () => true, admit?: Admission["admit"], quotaHold?: QuotaHold,
): Promise<AnalysisResult> {
  return withLiveSlot("media", async () => {
    let release: ReleaseLease | undefined;
    try {
      // Readiness first: a missing setting must not cost shared capacity, quota or an acquisition.
      // Then the shared slot, the quota precheck and the optional abuse check, in that order.
      const { provider, request: transcribe, verifyContent } = await stage("provider_selection", async () => {
        signal.throwIfAborted();
        if (!verifier || !verificationReady()) {
          throw new LiveMediaError("SERVICE_UNAVAILABLE", "verification_not_configured", "live_not_configured");
        }
        const transcriber = config.remoteTranscribe ? { provider: "whisper" as const, request: undefined } : resolveTranscriber(config);
        release = await config.lease?.("media");
        signal.throwIfAborted();
        await verifier.checkMediaQuota?.(quotaHold && quotaHold.until - performance.now());
        signal.throwIfAborted();
        await admit?.();
        signal.throwIfAborted();
        return { ...transcriber, verifyContent: verifier.verify };
      });
      const transcriptCounts = (value?: MediaTranscript) => ({ originalSegments: value?.segments.length });
      const transcript = transcribe
        ? await transcribeHere(canonicalUrl, config, { provider, request: transcribe }, transcriptCounts, signal)
        : await stage("remote_media", () => config.remoteTranscribe!(canonicalUrl, signal), transcriptCounts, provider);
      signal.throwIfAborted();
      const { content } = await stage("normalization", () => normalizeTranscript(transcript),
        (value) => value ? { normalizedChars: value.content.length, sourceSegments: prepareSourceSegments(value.content).length } : {});
      // The second request happens only when speech was transcribed in full.
      const metrics: VerificationMetrics = {};
      const result = await stage("verification", () => verifyContent({ content, inputOrigin: "transcript", signal, metrics, quotaHold }),
        (result) => ({
          proposedClaims: metrics.proposedClaims, validatedClaims: result?.summary.totalClaims,
          evaluatedClaims: result?.summary.evaluatedClaims, insufficientClaims: result?.summary.insufficientEvidence,
        }));
      return { ...result, transcript: { content, provider } };
    } finally {
      await release?.();
    }
  });
}
