import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import academic from "@/data/examples/academic.json";
import { createAnalyzeHandler } from "@/lib/analysis/analyze-handler";
import { failureGuidance } from "@/lib/analysis/failure-guidance";
import { LIVE_MEDIA_BUDGET_MS, VERIFICATION_RESERVE_MS, type LiveMediaConfig } from "@/lib/analysis/live-media";
import { s2OutputSchema, type S2Claim } from "@/lib/analysis/safeguard";
import type { RequestAnalysis } from "@/lib/analysis/verify-content";
import { MediaAcquisitionError } from "@/lib/media/errors";
import type { MediaAcquirer } from "@/lib/media/acquire";
import { MAX_TRANSCRIPT_LENGTH } from "@/lib/media/limits";
import { ProviderError } from "@/lib/providers/analysis-provider";
import type { RequestTranscription } from "@/lib/media/transcript-contract";
import { sha256 } from "@/lib/evidence/capabilities";
import { groqReservedTokens } from "@/lib/providers/groq-token-budget";
import { publicAnalysisResultSchema, analyzeErrorSchema, type FailureReason } from "@/types/analysis";
import s2Development from "../fixtures/analysis/s2-development-cases.json";

vi.mock("server-only", () => ({}));
// These suites cover the preserved live implementation. The academic lock is tested in academic-deployment.test.ts.
vi.mock("@/lib/analysis/academic-presentation", () => ({ ACADEMIC_PRESENTATION: false }));

const reel = "https://www.instagram.com/reels/Dfv1Bkcs0Ls";
const sentence = "Los trastornos de ansiedad pueden incluir palpitaciones.";
const tracks = [{ type: "video", codec: "h264" }, { type: "audio", codec: "aac" }];
const clipBytes = Buffer.from("0000ftypisom");
const media = { path: "/synthetic/clip.mp4", durationSeconds: 41.470708, tracks };
const spoken = { status: "transcribed" as const, segments: [{ start: 0, end: 3, text: sentence }] };
const claim = {
  originalText: sentence, segmentIds: ["s1"], topic: "anxiety", status: "SUPPORTED",
  explanation: "substantiated", criterionIds: ["anxiety-physical"],
};

const acquire = vi.fn<MediaAcquirer>();
const transcribe = vi.fn<RequestTranscription>();
const analysis = vi.fn<RequestAnalysis>();
const outbound = vi.fn<typeof fetch>();
const config: LiveMediaConfig = { enrolled: [reel], acquire, transcribe, transcriptionProvider: "gemini" };
const handler = createAnalyzeHandler({ requestAnalysis: analysis, resolveLiveMedia: () => config });
const url = (content = reel, platform = "instagram") => ({ platform, inputType: "url", content });

function post(payload: unknown, run = handler, extra: RequestInit = {}) {
  return run(new Request("http://localhost/api/analyze", {
    method: "POST", body: JSON.stringify(payload), headers: { "Content-Type": "application/json" }, ...extra,
  }));
}

async function expectError(response: Response, status: number, code: string, reason?: FailureReason, retryAfterSeconds?: number) {
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const body = await response.json();
  const known = reason ? failureGuidance[reason] : undefined;
  expect(body).toEqual(known ? {
    status: "error", code, category: known.category,
    message: (body.next === known.mediaNext ? known.mediaMessage : undefined) ?? known.message,
    // Only the WhatsApp path keeps the text recovery step. Every other request here is a video link.
    next: body.next === known.next ? known.next : known.mediaNext,
    ...(retryAfterSeconds ? { retryAfterSeconds } : {}),
  } : {
    status: "error", code, message: expect.any(String),
    ...(code === "INVALID_INPUT" || code === "INPUT_TOO_LONG" ? { category: "invalid_input" } : {}),
  });
  if (reason) expect(JSON.stringify(body)).not.toContain(reason);
  expect(JSON.stringify(body)).not.toMatch(/instagram|Dfv1Bkcs0Ls|palpitaciones|synthetic-key|\/tmp/i);
}

let emptyCwd: string;
let warn: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;

beforeEach(() => {
  // Hermetic: the published route must never read an owner's real local enrollment file during tests.
  emptyCwd = mkdtempSync(join(tmpdir(), "verificamente-cwd-"));
  vi.spyOn(process, "cwd").mockReturnValue(emptyCwd);
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("GEMINI_API_KEY", "synthetic-key");
  vi.stubGlobal("fetch", outbound);
  outbound.mockRejectedValue(new Error("Unexpected outbound request"));
  acquire.mockImplementation(async (_url, _signal, scratch) => {
    const path = join(scratch, "clip.mp4");
    writeFileSync(path, clipBytes, { mode: 0o600 });
    return { ...media, path };
  });
  transcribe.mockResolvedValue(spoken);
  analysis.mockResolvedValue({ untrustedOutput: { limitExceeded: false, claims: [claim] } });
});

afterEach(() => {
  for (const [, , scratch] of acquire.mock.calls) expect(existsSync(scratch)).toBe(false);
  rmSync(emptyCwd, { recursive: true, force: true });
  vi.resetAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("acquires, transcribes and verifies an enrolled publication under the academic policy", async () => {
  const response = await post(url());
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const result = publicAnalysisResultSchema.parse(await response.json());
  expect(result).toMatchObject({
    status: "completed", mode: "ai", inputOrigin: "transcript", evidencePolicy: "academic-demonstration-v1",
    summary: { totalClaims: 1, supported: 1, unsupportedPercentage: 0, coveragePercentage: 100 },
  });
  expect(result.transcript).toEqual({ content: sentence });
  expect(result.claims[0].originalText).toBe(sentence);
  expect(result.claims[0].citations).toEqual([expect.objectContaining({ sourceId: expect.any(String) })]);
  expect(JSON.stringify(result)).not.toMatch(/anxiety-physical|criterionId/);
  expect(acquire).toHaveBeenCalledExactlyOnceWith(reel, expect.any(AbortSignal), expect.any(String), "gemini");
  const scratch = acquire.mock.calls[0][2];
  expect(transcribe).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ path: join(scratch, "clip.mp4"), durationSeconds: 41.470708 }));
  expect(analysis).toHaveBeenCalledOnce();
  const { data } = analysis.mock.calls[0][0];
  expect(data.sourceSegments.map(({ text }) => text).join("")).toBe(sentence);
});

it.each([
  "https://www.instagram.com/reel/Dfv1Bkcs0Ls/",
  "https://instagram.com/reels/Dfv1Bkcs0Ls?igsh=tracking",
])("matches the enrolled publication only by its canonical identity (%s)", async (variant) => {
  expect((await post(url(variant))).status).toBe(200);
  expect(acquire).toHaveBeenCalledExactlyOnceWith(reel, expect.any(AbortSignal), expect.any(String), "gemini");
});

it.each([
  ["a different reel", url("https://www.instagram.com/reels/Other00001"), "not_enrolled"],
  ["a post path", url("https://www.instagram.com/p/Dfv1Bkcs0Ls"), "unsupported_publication"],
  ["tiktok", url("https://www.tiktok.com/@creator/video/123", "tiktok"), "unsupported_publication"],
] as const)("never acquires %s", async (_name, payload, reason) => {
  await expectError(await post(payload), 422, "CONTENT_UNAVAILABLE", reason);
  expect(acquire).not.toHaveBeenCalled();
  expect(transcribe).not.toHaveBeenCalled();
  expect(analysis).not.toHaveBeenCalled();
});

it("is disabled for the published route even with live mode, a key and request-supplied flags", async () => {
  const marked = { ...url(), liveMedia: true, enrolled: [reel] };
  await expectError(await post(marked, POST), 400, "INVALID_INPUT");
  await expectError(await post(url(), POST, { headers: {
    "Content-Type": "application/json", "x-live-media": "1", authorization: "Bearer enrolled",
  } }), 422, "CONTENT_UNAVAILABLE", "link_not_prepared");
  expect(outbound).not.toHaveBeenCalled();
});

it("is disabled by default for a handler without wiring", async () => {
  await expectError(await post(url(), createAnalyzeHandler({ requestAnalysis: analysis })), 422, "CONTENT_UNAVAILABLE", "link_not_prepared");
  expect(acquire).not.toHaveBeenCalled();
});

it("reports configuration unavailable instead of falling back when live mode is off", async () => {
  vi.stubEnv("ANALYSIS_MODE", "demo");
  await expectError(await post(url()), 503, "SERVICE_UNAVAILABLE", "live_not_configured");
  // An unenrolled link in demo mode never reveals that a local enrollment exists.
  await expectError(await post(url("https://www.instagram.com/reels/Other00001")), 422, "CONTENT_UNAVAILABLE", "link_not_prepared");
  expect(acquire).not.toHaveBeenCalled();
});

it.each([
  ["access denial", new MediaAcquisitionError("denied"), 422, "CONTENT_UNAVAILABLE", "access_denied"],
  ["unavailable media", new MediaAcquisitionError("unavailable"), 422, "CONTENT_UNAVAILABLE", "media_unavailable"],
  ["an oversize file for Gemini", new MediaAcquisitionError("too_large"), 422, "CONTENT_UNAVAILABLE", "transcription_media_too_large"],
  ["a clip longer than 180 seconds", new MediaAcquisitionError("too_long"), 422, "CONTENT_UNAVAILABLE", "media_too_long"],
  ["an unsupported format", new MediaAcquisitionError("unsupported_format"), 422, "CONTENT_UNAVAILABLE", "unsupported_format"],
  ["a missing audio track", new MediaAcquisitionError("missing_audio"), 422, "CONTENT_UNAVAILABLE", "missing_audio"],
  ["invalid media or missing tracks", new MediaAcquisitionError("invalid_media"), 422, "CONTENT_UNAVAILABLE", "invalid_media"],
  ["acquisition timeout", new MediaAcquisitionError("timeout"), 504, "ANALYSIS_TIMEOUT", "acquisition_timeout"],
  ["acquisition failure", new MediaAcquisitionError("failed"), 503, "SERVICE_UNAVAILABLE", "acquisition_failed"],
] as const)("maps %s without calling Gemini", async (_name, failure, status, code, reason) => {
  acquire.mockRejectedValue(failure);
  await expectError(await post(url()), status, code, reason);
  expect(transcribe).not.toHaveBeenCalled();
  expect(analysis).not.toHaveBeenCalled();
});

it.each([
  ["provider failure", new ProviderError("PROVIDER_ERROR", "failed"), 502, "ANALYSIS_FAILED", "transcription_failed"],
  ["malformed output", new ProviderError("PROVIDER_ERROR", "invalid_output"), 502, "ANALYSIS_FAILED", "transcription_failed"],
  ["provider timeout", new ProviderError("ANALYSIS_TIMEOUT"), 504, "ANALYSIS_TIMEOUT", "transcription_timeout"],
  ["missing configuration", new ProviderError("SERVICE_UNAVAILABLE"), 503, "SERVICE_UNAVAILABLE", "transcription_unavailable"],
  ["rate limit", new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "upstream_http", httpStatus: 429 }), 503, "SERVICE_UNAVAILABLE", "provider_rate_limited"],
  ["outage", new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "upstream_http", httpStatus: 503 }), 503, "SERVICE_UNAVAILABLE", "provider_unavailable"],
] as const)("maps transcription %s and never verifies", async (_name, failure, status, code, reason) => {
  transcribe.mockRejectedValue(failure);
  await expectError(await post(url()), status, code, reason);
  expect(transcribe).toHaveBeenCalledOnce();
  expect(analysis).not.toHaveBeenCalled();
});

it.each([
  ["no intelligible speech", { status: "no_intelligible_speech" as const, segments: [] }, 422, "CONTENT_UNAVAILABLE", "no_speech"],
  ["an uncertain span", { status: "transcribed" as const, segments: [{ start: 0, end: 1, text: "Esto [inaudible] cura" }] }, 422, "CONTENT_UNAVAILABLE", "unclear_speech"],
  ["an over-limit transcript", { status: "transcribed" as const, segments: [{ start: 0, end: 1, text: "a".repeat(MAX_TRANSCRIPT_LENGTH + 1) }] }, 413, "INPUT_TOO_LONG", "transcript_too_long"],
] as const)("skips scientific verification for %s", async (_name, transcript, status, code, reason) => {
  transcribe.mockResolvedValue(transcript as unknown as Awaited<ReturnType<RequestTranscription>>);
  await expectError(await post(url()), status, code, reason);
  expect(analysis).not.toHaveBeenCalled();
});

it.each([
  ["H.265 video", [{ type: "video", codec: "hevc" }, { type: "audio", codec: "aac" }], "unsupported_format"],
  ["non-AAC audio", [{ type: "video", codec: "h264" }, { type: "audio", codec: "opus" }], "unsupported_format"],
  ["a missing audio track", [{ type: "video", codec: "h264" }], "missing_audio"],
] as const)("makes no Gemini request for media without transcription evidence: %s", async (_name, unproven, reason) => {
  acquire.mockResolvedValue({ ...media, tracks: unproven });
  await expectError(await post(url()), 422, "CONTENT_UNAVAILABLE", reason);
  expect(transcribe).not.toHaveBeenCalled();
  expect(analysis).not.toHaveBeenCalled();
});

it.each(["whisper", "gemini"] as const)("returns the exact normalized %s transcript even without claims or scores", async (provider) => {
  transcribe.mockResolvedValue({ status: "transcribed", segments: [
    { start: 0, end: 2, text: "  Hoy   cocinamos " },
    { start: 2, end: 4, text: " arroz con pollo. " },
    { start: 4, end: 6, text: " Mañana\tpreparamos 🍜 " },
  ] });
  analysis.mockResolvedValue({ untrustedOutput: { limitExceeded: false, claims: [] } });
  const run = createAnalyzeHandler({ requestAnalysis: analysis, resolveLiveMedia: () => ({ ...config, transcriptionProvider: provider }) });
  const response = await post(url(), run);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const result = publicAnalysisResultSchema.parse(await response.json());
  const expected = "Hoy cocinamos arroz con pollo.\nMañana preparamos 🍜";
  expect(result.transcript).toEqual({ content: expected });
  expect(analysis.mock.calls[0][0].data.sourceSegments.map(({ text }) => text).join("")).toBe(expected);
  expect(transcribe).toHaveBeenCalledOnce();
  expect(analysis).toHaveBeenCalledOnce();
  expect(outbound).not.toHaveBeenCalled();
  expect(warn.mock.calls.flat().join("\n")).not.toMatch(/arroz|preparamos/);
  expect(result.claims).toEqual([]);
  expect(result.summary).toMatchObject({ totalClaims: 0, unsupportedPercentage: null, coveragePercentage: null });
});

it("keeps verification safeguards: a claim that is not an exact quotation fails the analysis", async () => {
  analysis.mockResolvedValue({ untrustedOutput: { limitExceeded: false, claims: [{ ...claim, originalText: "Texto inventado." }] } });
  await expectError(await post(url()), 502, "ANALYSIS_FAILED", "verification_failed");
});

it.each([
  ["a timeout", new ProviderError("ANALYSIS_TIMEOUT"), 504, "ANALYSIS_TIMEOUT", "verification_timeout"],
  ["a rate limit", new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "upstream_http", httpStatus: 429 }), 503, "SERVICE_UNAVAILABLE", "provider_rate_limited"],
  ["an outage", new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "upstream_http", httpStatus: 503 }), 503, "SERVICE_UNAVAILABLE", "provider_unavailable"],
  ["a refusal", new ProviderError("PROVIDER_ERROR", "refused", { category: "candidate_refused" }), 502, "ANALYSIS_FAILED", "verification_failed"],
] as const)("maps scientific verification %s without a retry", async (_name, failure, status, code, reason) => {
  analysis.mockRejectedValue(failure);
  await expectError(await post(url()), status, code, reason);
  expect(analysis).toHaveBeenCalledOnce();
});

it("reports a claim limit as such and a service failure without a confirmed cause as generic", async () => {
  analysis.mockResolvedValueOnce({ untrustedOutput: { limitExceeded: true, claims: [] } });
  await expectError(await post(url()), 413, "INPUT_TOO_LONG", "too_many_claims");
  analysis.mockRejectedValueOnce(new ProviderError("SERVICE_UNAVAILABLE"));
  const generic = await post(url());
  expect(await generic.json()).toEqual({
    status: "error", code: "SERVICE_UNAVAILABLE", message: "El servicio de análisis no está disponible por ahora.",
  });
  acquire.mockRejectedValueOnce(new Error("private-marker /tmp/secret"));
  const unexpected = await post(url());
  expect(await unexpected.json()).toEqual({
    status: "error", code: "SERVICE_UNAVAILABLE", message: "El servicio de análisis no está disponible por ahora.",
  });
});

it("does not use the strict production policy and rejects a non-catalog criterion", async () => {
  analysis.mockResolvedValue({ untrustedOutput: { limitExceeded: false, claims: [{ ...claim, criterionIds: ["invented"] }] } });
  await expectError(await post(url()), 502, "ANALYSIS_FAILED", "verification_failed");
});

it("bounds concurrent media work and accepts the next Reel as soon as the active request settles", async () => {
  let release: (value: typeof media) => void = () => {};
  acquire.mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
  const first = post(url());
  await vi.waitFor(() => expect(acquire).toHaveBeenCalledOnce());
  await expectError(await post(url()), 429, "RATE_LIMITED", "analysis_in_progress");
  release(media);
  expect((await first).status).toBe(200);
  expect((await post(url())).status).toBe(200);
});

it("cancels acquisition when the client disconnects", async () => {
  const controller = new AbortController();
  acquire.mockImplementationOnce((_url, signal) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new MediaAcquisitionError("timeout")));
  }));
  const pending = post(url(), handler, { signal: controller.signal });
  await vi.waitFor(() => expect(acquire).toHaveBeenCalledOnce());
  controller.abort();
  await expectError(await pending, 504, "ANALYSIS_TIMEOUT");
  expect(transcribe).not.toHaveBeenCalled();
});

it("keeps one private clip until transcription finishes and removes it before verification", async () => {
  transcribe.mockImplementationOnce(async ({ path }) => {
    const scratch = acquire.mock.calls[0][2];
    expect(statSync(scratch).mode & 0o777).toBe(0o700);
    expect(path).toBe(join(scratch, "clip.mp4"));
    expect(existsSync(path)).toBe(true);
    return spoken;
  });
  analysis.mockImplementationOnce(async () => {
    expect(existsSync(acquire.mock.calls[0][2])).toBe(false);
    return { untrustedOutput: { limitExceeded: false, claims: [claim] } } as Awaited<ReturnType<RequestAnalysis>>;
  });
  expect((await post(url())).status).toBe(200);
});

it("cleans up the source clip after cancellation during transcription", async () => {
  const controller = new AbortController();
  transcribe.mockImplementationOnce(({ path, signal }) => new Promise((_resolve, reject) => {
    expect(existsSync(path)).toBe(true);
    signal?.addEventListener("abort", () => reject(new ProviderError("ANALYSIS_CANCELLED")), { once: true });
  }));
  const pending = post(url(), handler, { signal: controller.signal });
  await vi.waitFor(() => expect(transcribe).toHaveBeenCalledOnce());
  controller.abort();
  await expectError(await pending, 504, "ANALYSIS_TIMEOUT");
  expect(analysis).not.toHaveBeenCalled();
});

it("keeps a transcript above the pasted-text ceiling exact in model input, quotes and the result", async () => {
  const prefix = "📚 Una frase de contexto adicional sin afirmaciones clínicas. ".repeat(90).trim();
  const content = `${prefix}\n${sentence}`;
  expect(content.length).toBeGreaterThan(5_000);
  transcribe.mockResolvedValueOnce({ status: "transcribed", segments: [
    { start: 0, end: 140, text: prefix }, { start: 140, end: 180, text: sentence },
  ] });
  const requestAnalysis = (async ({ data }) => {
    expect(data.sourceSegments.map(({ text }) => text).join("")).toBe(content);
    return { untrustedOutput: { limitExceeded: false, claims: [{ ...claim, segmentIds: [data.sourceSegments.at(-1)!.id] }] } };
  }) as RequestAnalysis;
  const response = await post(url(), createAnalyzeHandler({ requestAnalysis, resolveLiveMedia: () => config }));
  expect(response.status).toBe(200);
  const result = publicAnalysisResultSchema.parse(await response.json());
  expect(result.transcript?.content).toBe(content);
  expect(result.claims[0]).toMatchObject({ id: `claim-${prefix.length + 1}-${content.length}`, originalText: sentence });
  expect(result.summary).toMatchObject({ supported: 1, coveragePercentage: 100 });
});

it("defines a bounded local budget above the 60 s request budget and keeps 60 s for other requests", async () => {
  expect(LIVE_MEDIA_BUDGET_MS).toBe(130_000);
  const timeout = vi.spyOn(AbortSignal, "timeout");
  await post(url());
  expect(timeout.mock.calls).toHaveLength(2);
  expect(timeout.mock.calls[0][0]).toBe(60_000);
  expect(timeout.mock.calls[1][0]).toBeGreaterThan(60_000);
  expect(timeout.mock.calls[1][0]).toBeLessThanOrEqual(LIVE_MEDIA_BUDGET_MS);
  timeout.mockClear();
  await post({ platform: "whatsapp", inputType: "text", content: "texto" }, createAnalyzeHandler({ resolveLiveMedia: () => config }));
  expect(timeout.mock.calls.map(([ms]) => ms)).toEqual([60_000]);
});

it("leaves static academic examples and unrelated text unchanged", async () => {
  const [example] = academic.examples;
  const response = await post({ platform: example.platform, inputType: "example", exampleId: example.id });
  const result = publicAnalysisResultSchema.parse(await response.json());
  expect(result).toMatchObject({ mode: "demo", evidencePolicy: "academic-static-v1" });
  expect(result).not.toHaveProperty("transcript");
  await expectError(await post({ platform: "whatsapp", inputType: "text", content: "Texto sin ejemplo" }), 503, "SERVICE_UNAVAILABLE", "text_analysis_disabled");
  expect(acquire).not.toHaveBeenCalled();
  expect(analysis).not.toHaveBeenCalled();
});

it("uses at most two Gemini requests with the real adapters, one attempt each", async () => {
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [reel], acquire, transcriptionProvider: "gemini" }) });
  const envelope = (value: unknown) => Response.json({
    candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text: JSON.stringify(value) }] } }],
  });
  outbound
    .mockResolvedValueOnce(envelope(spoken))
    .mockResolvedValueOnce(envelope({ limitExceeded: false, claims: [claim] }));
  const response = await post(url(), real);
  expect(response.status).toBe(200);
  expect(publicAnalysisResultSchema.parse(await response.json()).transcript).toEqual({ content: sentence });
  expect(outbound).toHaveBeenCalledTimes(2);
  const [transcription, verification] = outbound.mock.calls.map(([, options]) => JSON.parse(String(options?.body)));
  expect(transcription.contents[0].parts[0].inlineData.mimeType).toBe("video/mp4");
  expect(verification.contents[0].parts[0].inlineData).toBeUndefined();
  expect(JSON.stringify(verification)).not.toContain(clipBytes.toString("base64"));
  expect(outbound.mock.calls.every(([target]) => String(target).startsWith("https://generativelanguage.googleapis.com/"))).toBe(true);
});

it("does not retry or verify after a transcription failure with the real adapters", async () => {
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [reel], acquire, transcriptionProvider: "gemini" }) });
  outbound.mockResolvedValue(Response.json({ error: { message: "private-marker" } }, { status: 500 }));
  await expectError(await post(url(), real), 502, "ANALYSIS_FAILED", "transcription_failed");
  expect(outbound).toHaveBeenCalledOnce();
});

const diagnostics = () => warn.mock.calls.map(([line]) => JSON.parse(String(line).replace("[live-media] ", "")));
const sensitive = /Dfv1Bkcs0Ls|instagram\.com|palpitaciones|synthetic-key|private-marker|\/tmp\/|arroz/i;

it("logs one sanitized line per stage with no content, URL, key or provider text", async () => {
  await post(url());
  expect(diagnostics().map(({ stage, outcome }) => `${stage}:${outcome}`)).toEqual([
    "provider_selection:ok", "acquisition:ok", "codec_check:ok", "transcription:ok", "normalization:ok", "verification:ok",
  ]);
  expect(warn.mock.calls.map(String).join("\n")).not.toMatch(sensitive);
});

it.each([
  ["acquisition", () => acquire.mockRejectedValue(new MediaAcquisitionError("denied", { status: "access_denied", denialKind: "http_denial", httpStatus: 403, exitCode: 1 })),
    { error: "acquisition", category: "denied", toolStatus: "access_denied", denialKind: "http_denial", httpStatus: 403, exitCode: 1 }],
  ["transcription", () => transcribe.mockRejectedValue(new ProviderError("PROVIDER_ERROR", "failed", { category: "upstream_http", httpStatus: 429, errorName: "ApiError" })),
    { error: "provider", code: "PROVIDER_ERROR", reason: "failed", category: "upstream_http", httpStatus: 429, errorName: "ApiError" }],
  ["transcription", () => transcribe.mockRejectedValue(new ProviderError("PROVIDER_ERROR", "refused", { category: "candidate_refused", finishReason: "SAFETY" })),
    { reason: "refused", category: "candidate_refused", finishReason: "SAFETY" }],
  ["normalization", () => transcribe.mockResolvedValue({ status: "transcribed", segments: [{ start: 0, end: 1, text: "Esto [inaudible] cura palpitaciones" }] }),
    { error: "live_media", code: "CONTENT_UNAVAILABLE", category: "uncertain_span" }],
  ["verification", () => analysis.mockResolvedValue({ untrustedOutput: { limitExceeded: false, claims: [{ ...claim, originalText: "Texto inventado." }] } }),
    { error: "provider", reason: "invalid_output", category: "span_unresolved" }],
  ["verification", () => analysis.mockResolvedValue({ untrustedOutput: { limitExceeded: false, claims: [{ ...claim, criterionIds: ["depression-interest"] }] } }),
    { reason: "invalid_output", category: "criterion_topic" }],
])("distinguishes a %s failure in the diagnostics", async (stage, arrange, expected) => {
  arrange();
  const response = await post(url());
  expect([422, 502, 413]).toContain(response.status);
  expect(analyzeErrorSchema.parse(await response.json()).category).toBeDefined();
  const failed = diagnostics().filter(({ outcome }) => outcome === "failed");
  expect(failed).toHaveLength(1);
  expect(failed[0]).toMatchObject({ stage, ...expected });
  expect(warn.mock.calls.map(String).join("\n")).not.toMatch(sensitive);
});

// D27: local Faster-Whisper transcription is primary, Gemini only verifies, and providers never fall back.
const whisperHandler = (extra: Partial<LiveMediaConfig> = {}) =>
  createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [reel], acquire, transcribe, ...extra }) });
const verification = () => Response.json({
  candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text: JSON.stringify({ limitExceeded: false, claims: [claim] }) }] } }],
});

it("uses local Whisper by default and makes exactly one Gemini request, for verification only", async () => {
  outbound.mockResolvedValueOnce(verification());
  const response = await post(url(), whisperHandler());
  expect(response.status).toBe(200);
  expect(publicAnalysisResultSchema.parse(await response.json()).transcript).toEqual({ content: sentence });
  expect(transcribe).toHaveBeenCalledOnce();
  expect(outbound).toHaveBeenCalledOnce();
  const body = JSON.parse(String(outbound.mock.calls[0][1]?.body));
  expect(JSON.stringify(body)).not.toContain("inlineData");
  expect(JSON.stringify(body)).not.toContain(clipBytes.toString("base64"));
  expect(JSON.stringify(body)).toContain(sentence);
});

it("reports the local 20 MiB cap on the Whisper path with no provider request", async () => {
  acquire.mockRejectedValueOnce(new MediaAcquisitionError("too_large"));
  await expectError(await post(url(), whisperHandler()), 422, "CONTENT_UNAVAILABLE", "media_too_large");
  expect(transcribe).not.toHaveBeenCalled();
  expect(outbound).not.toHaveBeenCalled();
});

it("does not impose the H.264 and AAC restriction on local transcription, only real audio and video tracks", async () => {
  acquire.mockResolvedValue({ ...media, tracks: [{ type: "video", codec: "hevc" }, { type: "audio", codec: "opus" }] });
  outbound.mockResolvedValueOnce(verification());
  expect((await post(url(), whisperHandler())).status).toBe(200);
  acquire.mockResolvedValue({ ...media, tracks: [{ type: "video", codec: "h264" }] });
  await expectError(await post(url(), whisperHandler()), 422, "CONTENT_UNAVAILABLE", "missing_audio");
  expect(transcribe).toHaveBeenCalledOnce();
});

it.each([
  ["a missing dependency", new ProviderError("SERVICE_UNAVAILABLE", undefined, { category: "whisper_missing_dependency" }), 503, "SERVICE_UNAVAILABLE", "transcription_unavailable"],
  ["a missing model", new ProviderError("SERVICE_UNAVAILABLE", undefined, { category: "whisper_missing_model" }), 503, "SERVICE_UNAVAILABLE", "transcription_unavailable"],
  ["invalid media", new MediaAcquisitionError("invalid_media"), 422, "CONTENT_UNAVAILABLE", "invalid_media"],
  ["a timeout", new ProviderError("ANALYSIS_TIMEOUT"), 504, "ANALYSIS_TIMEOUT", "transcription_timeout"],
] as const)("does not fall back to Gemini after local transcription fails with %s", async (_name, failure, status, code, reason) => {
  transcribe.mockRejectedValue(failure);
  await expectError(await post(url(), whisperHandler()), status, code, reason);
  expect(transcribe).toHaveBeenCalledOnce();
  expect(outbound).not.toHaveBeenCalled();
  expect(analysis).not.toHaveBeenCalled();
});

it("does not verify an empty local transcript and makes no Gemini request", async () => {
  transcribe.mockResolvedValue({ status: "no_intelligible_speech", segments: [] });
  await expectError(await post(url(), whisperHandler()), 422, "CONTENT_UNAVAILABLE", "no_speech");
  expect(outbound).not.toHaveBeenCalled();
});

it("selects Gemini transcription only from the server environment and never falls back to Whisper", async () => {
  vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "gemini");
  outbound.mockResolvedValue(Response.json({ error: {} }, { status: 503 }));
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [reel], acquire }) });
  await expectError(await post(url(), real), 503, "SERVICE_UNAVAILABLE", "provider_unavailable");
  expect(outbound).toHaveBeenCalledOnce();
  expect(transcribe).not.toHaveBeenCalled();
});

it("ignores request-supplied provider selection", async () => {
  await expectError(await post({ ...url(), transcriptionProvider: "gemini" }, whisperHandler()), 400, "INVALID_INPUT");
  outbound.mockResolvedValueOnce(verification());
  const response = await post(url(), whisperHandler(), { headers: { "Content-Type": "application/json", "x-transcription-provider": "gemini" } });
  expect(response.status).toBe(200);
  expect(transcribe).toHaveBeenCalledOnce(); // the injected local stand-in ran, and Gemini was asked only to verify
  expect(outbound).toHaveBeenCalledOnce();
});

it("fails closed before any platform request for an unrecognized provider or an absent Whisper installation", async () => {
  vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "auto");
  await expectError(await post(url(), createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [reel], acquire }) })), 503, "SERVICE_UNAVAILABLE", "live_not_configured");
  vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "");
  // cwd is an empty directory in these tests, so no interpreter or model exists.
  await expectError(await post(url(), createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [reel], acquire }) })), 503, "SERVICE_UNAVAILABLE", "live_not_configured");
  expect(acquire).not.toHaveBeenCalled();
  expect(outbound).not.toHaveBeenCalled();
});

// E05-E8: aggregate diagnostics and provider preflight.
it("logs aggregate counts only, with stage timings", async () => {
  await post(url());
  const byStage = Object.fromEntries(diagnostics().map((line) => [line.stage, line]));
  expect(byStage.transcription).toMatchObject({ outcome: "ok", originalSegments: 1 });
  expect(byStage.normalization).toMatchObject({ outcome: "ok", normalizedChars: sentence.length, sourceSegments: 1 });
  expect(byStage.verification).toMatchObject({ outcome: "ok", proposedClaims: 1, validatedClaims: 1, evaluatedClaims: 1, insufficientClaims: 0 });
  for (const line of diagnostics()) expect(line.ms).toEqual(expect.any(Number));
  const logged = warn.mock.calls.map(String).join("\n");
  expect(logged).not.toMatch(sensitive);
  expect(logged).not.toContain(sentence);
});

it("keeps the proposed count when verification rejects a claim, without logging claim text", async () => {
  analysis.mockResolvedValue({ untrustedOutput: { limitExceeded: false, claims: [claim, { ...claim, originalText: "Texto inventado." }] } });
  await post(url());
  const failed = diagnostics().find(({ stage }) => stage === "verification");
  expect(failed).toMatchObject({ outcome: "failed", category: "span_unresolved", proposedClaims: 2 });
  expect(failed).not.toHaveProperty("validatedClaims");
  expect(warn.mock.calls.map(String).join("\n")).not.toMatch(/inventado/);
});

it.each([["missing", ""], ["malformed", "invalid key"]])("makes no acquisition or transcription when the verification credential is %s", async (_name, key) => {
  vi.stubEnv("GEMINI_API_KEY", key);
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [reel], acquire, transcribe }) });
  await expectError(await post(url(), real), 503, "SERVICE_UNAVAILABLE", "live_not_configured");
  expect(acquire).not.toHaveBeenCalled();
  expect(transcribe).not.toHaveBeenCalled();
  expect(outbound).not.toHaveBeenCalled();
  const first = diagnostics()[0];
  expect(first).toMatchObject({ stage: "provider_selection", outcome: "failed", category: "verification_not_configured" });
  expect(warn.mock.calls.map(String).join("\n")).not.toContain("invalid key");
});

it("honors a custom verification readiness check", async () => {
  const blocked = createAnalyzeHandler({ requestAnalysis: analysis, resolveLiveMedia: () => config, verificationReady: () => false });
  await expectError(await post(url(), blocked), 503, "SERVICE_UNAVAILABLE", "live_not_configured");
  expect(acquire).not.toHaveBeenCalled();
});

it("reports a provider outage differently from inaccessible media", async () => {
  transcribe.mockRejectedValue(new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "upstream_http", httpStatus: 503 }));
  const outage = await post(url());
  expect(outage.status).toBe(503);
  acquire.mockRejectedValue(new MediaAcquisitionError("unavailable"));
  expect((await post(url())).status).toBe(422);
  expect(outbound).not.toHaveBeenCalled();
});

function s2Example(id: string, explanation: S2Claim["explanation"] = "substantiated") {
  const row = s2Development.cases.find((item) => item.id === id)!;
  return s2OutputSchema.shape.claims.element.parse({
    originalText: row.text, segmentIds: ["s1"], topic: row.topic,
    status: row.assumedModelStatus, explanation, parts: row.parts,
  });
}
const groqResult = (claims: S2Claim[] = [{ ...s2Example("D01"), originalText: sentence }]) => Response.json({
  model: "openai/gpt-oss-120b", choices: [{
    finish_reason: "stop", message: { role: "assistant", content: JSON.stringify({ limitExceeded: false, claims }) },
  }],
});
let groqTestTime = 0;
function useGroq() {
  groqTestTime += 86_400_001;
  vi.spyOn(performance, "now").mockImplementation(() => groqTestTime);
  vi.stubEnv("LIVE_VERIFICATION_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "fake-groq-token");
  const evidence = join(emptyCwd, "src/data/evidence/academic-2");
  mkdirSync(evidence, { recursive: true });
  for (const file of ["catalog.json", "capabilities.json"]) {
    copyFileSync(new URL("../../src/data/evidence/academic-2/" + file, import.meta.url), join(evidence, file));
  }
}

it("uses Groq for a Whisper transcript without Gemini credentials, after scratch removal", async () => {
  useGroq();
  vi.stubEnv("GEMINI_API_KEY", undefined);
  const real = createAnalyzeHandler({
    resolveLiveMedia: () => ({ enrolled: [reel], acquire, transcribe, transcriptionProvider: "whisper" }),
  });
  outbound.mockImplementation(async (_destination, options) => {
    expect(existsSync(acquire.mock.calls[0][2])).toBe(false);
    const wire = JSON.parse(String(options?.body));
    const payload = JSON.parse(wire.messages[1].content);
    expect(wire.max_completion_tokens).toBe(3072);
    expect(sha256(wire.messages[0].content)).toBe("2b935b8779b02e168e8590d65360ba58e1785ad9e7e79a2289357b102078fd74");
    expect(sha256(JSON.stringify(wire.response_format.json_schema.schema)))
      .toBe("34a998869f6171fe79e6ff2a75c7bce80c31c14fe07744c272ab18a977f0e7e3");
    expect(payload.sourceSegments).toEqual([{ id: "s1", text: sentence }]);
    expect(payload.eligibleCriteria).toHaveLength(24);
    expect(JSON.stringify(payload)).not.toContain(clipBytes.toString("base64"));
    return groqResult();
  });
  const response = await post(url(), real);
  expect(response.status).toBe(200);
  expect(publicAnalysisResultSchema.parse(await response.json())).toMatchObject({
    catalogRevision: "academic-2", transcript: { content: sentence },
  });
  expect(transcribe).toHaveBeenCalledOnce();
  expect(outbound.mock.calls.map(([target]) => String(target))).toEqual(["https://api.groq.com/openai/v1/chat/completions"]);
});

it("requires Gemini credentials independently when Gemini transcribes for Groq", async () => {
  useGroq();
  vi.stubEnv("GEMINI_API_KEY", undefined);
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [reel], acquire, transcriptionProvider: "gemini" }) });
  await expectError(await post(url(), real), 503, "SERVICE_UNAVAILABLE", "live_not_configured");
  expect(acquire).not.toHaveBeenCalled();
  expect(outbound).not.toHaveBeenCalled();
  expect(diagnostics()[0]).toMatchObject({ category: "transcription_not_configured" });
});

it("sends media to Gemini for transcription and only scientific text data to Groq", async () => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [reel], acquire, transcriptionProvider: "gemini" }) });
  outbound.mockResolvedValueOnce(Response.json({
    candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text: JSON.stringify(spoken) }] } }],
  })).mockImplementationOnce(async () => {
    expect(existsSync(acquire.mock.calls[0][2])).toBe(false);
    return groqResult();
  });
  const response = await post(url(), real);
  expect(response.status).toBe(200);
  expect(outbound).toHaveBeenCalledTimes(2);
  const [google, groq] = outbound.mock.calls;
  expect(String(google[0])).toMatch(/^https:\/\/generativelanguage\.googleapis\.com\//);
  expect(String(google[1]?.body)).toContain(clipBytes.toString("base64"));
  expect(String(groq[0])).toBe("https://api.groq.com/openai/v1/chat/completions");
  expect(String(groq[1]?.body)).not.toContain(clipBytes.toString("base64"));
  expect(publicAnalysisResultSchema.parse(await response.json()).transcript).toEqual({ content: sentence });
});

it.each([["unknown", "fake-groq-token"], ["", "fake-groq-token"], ["groq", ""], ["groq", "invalid key"]])(
  "rejects verifier %j or invalid credentials before acquisition", async (selection, groqKey) => {
    vi.stubEnv("LIVE_VERIFICATION_PROVIDER", selection);
    vi.stubEnv("GROQ_API_KEY", groqKey);
    const real = createAnalyzeHandler({ resolveLiveMedia: () => config });
    const body = JSON.stringify(url());
    const attempt = new Request("http://localhost/api/analyze?verificationProvider=gemini", {
      method: "POST", body, headers: { "content-type": "application/json", "x-verification-provider": "gemini" },
    });
    await expectError(await real(attempt), 503, "SERVICE_UNAVAILABLE", "live_not_configured");
    await expectError(await post({ ...url(), verificationProvider: "gemini" }, real), 400, "INVALID_INPUT");
    expect(acquire).not.toHaveBeenCalled();
    expect(outbound).not.toHaveBeenCalled();
  },
);

it("rejects an under-8,000-unit transcript whose whole Groq request is too large before dispatch", async () => {
  useGroq();
  const content = "¿Sí? 鬱𠮷🧪🫨/q7ø ".repeat(285).trim();
  expect(content.length).toBeLessThan(MAX_TRANSCRIPT_LENGTH);
  transcribe.mockResolvedValue({ status: "transcribed", segments: [{ start: 0, end: 3, text: content }] });
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, transcriptionProvider: "whisper" }) });
  await expectError(await post(url(), real), 413, "INPUT_TOO_LONG", "verification_input_too_large");
  expect(outbound).not.toHaveBeenCalled();
  expect(existsSync(acquire.mock.calls[0][2])).toBe(false);
  expect(diagnostics().at(-1)).toMatchObject({ stage: "verification", outcome: "failed", category: "verification_input_too_large" });
});

it.each([[429, "provider_rate_limited"], [503, "provider_unavailable"]] as const)(
  "maps Groq %i without retry or fallback", async (status, reason) => {
    useGroq();
    outbound.mockResolvedValue(new Response("private-marker", { status }));
    const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, transcriptionProvider: "whisper" }) });
    await expectError(await post(url(), real), 503, "SERVICE_UNAVAILABLE", reason);
    expect(outbound).toHaveBeenCalledOnce();
    expect(String(outbound.mock.calls[0][0])).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(warn.mock.calls.map(String).join("\n")).not.toMatch(/private-marker|fake-groq-token/);
    if (status === 429) {
      await expectError(await post(url(), real), 503, "SERVICE_UNAVAILABLE", "provider_rate_limited");
      expect(outbound).toHaveBeenCalledOnce();
      expect(acquire).toHaveBeenCalledOnce();
      expect(transcribe).toHaveBeenCalledOnce();
      expect(diagnostics().at(-1)).toMatchObject({ stage: "provider_selection", outcome: "failed", category: "local_quota" });
    }
  },
);

it("keeps the public route demo-only with Groq configured and enrollment disabled on Vercel", async () => {
  useGroq();
  vi.stubEnv("VERCEL", "1");
  await expectError(await post(url(), POST), 422, "CONTENT_UNAVAILABLE", "link_not_prepared");
  await expectError(await post({ platform: "whatsapp", inputType: "text", content: "Un texto nuevo." }, POST),
    503, "SERVICE_UNAVAILABLE", "text_analysis_disabled");
  expect(outbound).not.toHaveBeenCalled();
});

it("keeps the hosted artifact in demo mode even with valid local authorization and conflicting runtime settings", async () => {
  useGroq();
  vi.stubEnv("VERIFICAMENTE_DEMO_ONLY", "1");
  mkdirSync(join(emptyCwd, "local"));
  writeFileSync(join(emptyCwd, "local/live-media.json"), JSON.stringify({
    version: 1, ownerAuthorizedLocalDemonstration: true, allowWhatsAppText: true,
    enrolled: [{ platform: "instagram", url: reel }],
  }), { mode: 0o600 });
  const scenario = academic.examples[0];
  const response = await post({ platform: scenario.platform, inputType: "example", exampleId: scenario.id }, POST);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toMatchObject({ mode: "demo", catalogRevision: "academic-1" });
  await expectError(await post(url(), POST), 422, "CONTENT_UNAVAILABLE", "link_not_prepared");
  await expectError(await post(whatsApp, POST), 422, "CONTENT_UNAVAILABLE", "text_not_prepared");
  expect(outbound).not.toHaveBeenCalled();
});

it.each([
  ["instagram", "https://www.instagram.com/p/ExampleVideoID/"],
  ["tiktok", "https://www.tiktok.com/@example/video/123456789"],
] as const)("accepts a canonical %s URL as input without resolving it on the public demo", async (platform, content) => {
  vi.stubEnv("VERIFICAMENTE_DEMO_ONLY", "1");
  await expectError(await post(url(content, platform), POST), 422, "CONTENT_UNAVAILABLE", "link_not_prepared");
  expect(outbound).not.toHaveBeenCalled();
});

it.each([
  ["instagram", "https://www.instagram.com/accounts/login/"],
  ["instagram", "https://www.instagram.com@127.0.0.1/reel/ExampleVideoID"],
  ["instagram", "https://169.254.169.254/reel/ExampleVideoID"],
  ["tiktok", "https://vm.tiktok.com/ExampleVideoID/"],
  ["youtube", "https://www.youtube.com/watch?v=ExampleVideoID"],
] as const)("rejects unsupported or unsafe %s URL input before consulting live configuration", async (platform, content) => {
  const resolveLiveMedia = vi.fn(() => config);
  expect((await post(url(content, platform), createAnalyzeHandler({ resolveLiveMedia }))).status).toBe(400);
  expect(resolveLiveMedia).not.toHaveBeenCalled();
  expect(outbound).not.toHaveBeenCalled();
});

const whatsApp = { platform: "whatsapp", inputType: "text", content: sentence };
const localText = () => createAnalyzeHandler({
  requestAnalysis: analysis, resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }),
});

/** Advance the quota clock and the pending wait together. */
async function advance(ms: number) {
  groqTestTime += ms;
  await vi.advanceTimersByTimeAsync(ms);
}
const progressHeaders = { headers: { "Content-Type": "application/json", Accept: "application/json, application/x-ndjson" } };
function lines(response: Response) {
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/x-ndjson");
  expect(response.headers.get("cache-control")).toBe("no-store");
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  return {
    next: async () => { const { value } = await reader.read(); return value && JSON.parse(value); },
    cancel: () => reader.cancel(),
  };
}
const fakeWait = () => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
afterEach(() => { vi.useRealTimers(); });

it("starts a Reel while the minute window is busy, then waits before the only verification request", async () => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  outbound.mockResolvedValueOnce(groqResult()).mockResolvedValueOnce(groqResult());
  expect((await post(whatsApp, real)).status).toBe(200);
  fakeWait();
  groqTestTime += 10_000;
  const progress = lines(await post(url(), real, progressHeaders));
  expect(await progress.next()).toEqual({ status: "waiting", retryAfterSeconds: 50 });
  expect(acquire).toHaveBeenCalledOnce();
  expect(transcribe).toHaveBeenCalledOnce();
  // The video is gone before the wait, and the only media slot stays taken.
  expect(existsSync(acquire.mock.calls[0][2])).toBe(false);
  await expectError(await post(url(), real), 429, "RATE_LIMITED", "analysis_in_progress");
  await advance(49_999);
  expect(outbound).toHaveBeenCalledOnce();
  await advance(1);
  expect(await progress.next()).toEqual({ status: "processing" });
  expect(publicAnalysisResultSchema.parse(await progress.next())).toMatchObject({ status: "completed", inputOrigin: "transcript" });
  expect(await progress.next()).toBeUndefined();
  expect(outbound).toHaveBeenCalledTimes(2);
  expect(acquire).toHaveBeenCalledOnce();
});

it("waits the same way for a client that only accepts JSON", async () => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  outbound.mockResolvedValueOnce(groqResult()).mockResolvedValueOnce(groqResult());
  expect((await post(whatsApp, real)).status).toBe(200);
  fakeWait();
  const pending = post(url(), real);
  while (vi.getTimerCount() === 0) await new Promise((resolve) => setImmediate(resolve));
  await advance(60_000);
  const response = await pending;
  expect(response.headers.get("content-type")).toMatch(/^application\/json/);
  expect(publicAnalysisResultSchema.parse(await response.json()).status).toBe("completed");
});

it.each(["request", "stream"])("sends nothing and frees the slot when the client leaves during the wait (%s)", async (how) => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  outbound.mockResolvedValueOnce(groqResult()).mockResolvedValueOnce(groqResult());
  expect((await post(whatsApp, real)).status).toBe(200);
  fakeWait();
  const client = new AbortController();
  const progress = lines(await post(url(), real, { ...progressHeaders, signal: client.signal }));
  expect(await progress.next()).toMatchObject({ status: "waiting" });
  if (how === "request") {
    client.abort();
    expect(await progress.next()).toMatchObject({ status: "error", code: "ANALYSIS_TIMEOUT" });
  } else await progress.cancel();
  await advance(60_000);
  expect(vi.getTimerCount()).toBe(0);
  expect(outbound).toHaveBeenCalledOnce();
  expect((await post(url(), real)).status).toBe(200);
  expect(outbound).toHaveBeenCalledTimes(2);
});

/** `AbortSignal.timeout` on the fake clock, so provider deadlines elapse together with the wait. Call after `fakeWait`. */
function fakeDeadlines() {
  return vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(new DOMException("private-marker", "TimeoutError")), ms);
    return controller.signal;
  });
}

/** A Reel waits 59 s for the window of a text request whose own response arrives 20 s into that wait. */
async function reelWaitingFor(late: Response) {
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  const inFlight = Promise.withResolvers<Response>();
  outbound.mockImplementationOnce(() => inFlight.promise);
  const first = post(whatsApp, real);
  await vi.waitFor(() => expect(outbound).toHaveBeenCalledOnce());
  fakeWait();
  fakeDeadlines();
  groqTestTime += 1_000;
  const progress = lines(await post(url(), real, progressHeaders));
  expect(await progress.next()).toEqual({ status: "waiting", retryAfterSeconds: 59 });
  await advance(20_000);
  inFlight.resolve(late);
  await first;
  return progress;
}

it.each([
  ["a daily limit", { "retry-after": "7200" }, "provider_daily_limit", undefined],
  // 100 s from second 21, asked again at second 60.
  ["a temporary limit", { "retry-after": "100" }, "provider_rate_limited", 61],
] as const)("keeps %s found after a wait longer than the 30 s provider deadline", async (_name, headers, reason, seconds) => {
  useGroq();
  const progress = await reelWaitingFor(new Response("private-marker", { status: 429, headers }));
  await advance(39_000);
  const { category, message } = failureGuidance[reason];
  const outcome = analyzeErrorSchema.parse(await progress.next());
  expect(outcome).toMatchObject({ code: "SERVICE_UNAVAILABLE", category, message });
  expect(outcome.retryAfterSeconds).toBe(seconds);
  expect(await progress.next()).toBeUndefined();
  expect(outbound).toHaveBeenCalledOnce();
});

it("gives the request after a long wait its own 30 s deadline, and no more", async () => {
  useGroq();
  const progress = await reelWaitingFor(groqResult());
  let dispatched: AbortSignal | undefined;
  outbound.mockImplementationOnce((_url, init) => new Promise((_resolve, reject) => {
    dispatched = init!.signal!;
    dispatched.addEventListener("abort", () => reject(dispatched!.reason), { once: true });
  }));
  await advance(39_000);
  expect(await progress.next()).toEqual({ status: "processing" });
  await advance(29_999);
  expect(dispatched?.aborted).toBe(false);
  await advance(1);
  const outcome = analyzeErrorSchema.parse(await progress.next());
  expect(outcome).toMatchObject({ code: "ANALYSIS_TIMEOUT", message: failureGuidance.verification_timeout.message });
  expect(outbound).toHaveBeenCalledTimes(2);
});

it("still reports a cancellation after the wait has outlived the provider deadline", async () => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  outbound.mockResolvedValueOnce(groqResult());
  expect((await post(whatsApp, real)).status).toBe(200);
  fakeWait();
  fakeDeadlines();
  const client = new AbortController();
  const progress = lines(await post(url(), real, { ...progressHeaders, signal: client.signal }));
  expect(await progress.next()).toMatchObject({ status: "waiting" });
  await advance(45_000);
  client.abort();
  expect(await progress.next()).toMatchObject({ status: "error", code: "ANALYSIS_TIMEOUT" });
  await advance(60_000);
  expect(outbound).toHaveBeenCalledOnce();
});

it.each([
  ["with a closing error line", 2, () => { throw new Error("private-marker"); }],
  ["by failing the stream", 1, () => Object.assign(new Response(), { text: () => Promise.reject(new Error("private-marker")) })],
] as const)("ends the progress stream %s when its outcome cannot be produced", async (how, times, broken) => {
  const unhandled = vi.fn();
  process.on("unhandledRejection", unhandled);
  try {
    useGroq();
  const progress = await reelWaitingFor(groqResult());
    outbound.mockResolvedValueOnce(groqResult());
    const json = vi.spyOn(Response, "json");
    for (let count = 0; count < times; count++) json.mockImplementationOnce(broken);
    await advance(39_000);
    expect(await progress.next()).toEqual({ status: "processing" });
    if (how === "by failing the stream") {
      const error = await progress.next().catch((reason: unknown) => reason);
      expect(error).toBeInstanceOf(Error);
      expect(String(error)).not.toContain("private-marker");
    } else {
      expect(analyzeErrorSchema.parse(await progress.next())).toMatchObject({ code: "SERVICE_UNAVAILABLE" });
      expect(await progress.next()).toBeUndefined();
    }
    await new Promise((resolve) => setImmediate(resolve));
    expect(unhandled).not.toHaveBeenCalled();
    // The media slot is free again.
    await advance(60_000);
    outbound.mockResolvedValueOnce(groqResult());
    expect((await post(url(), createAnalyzeHandler({ resolveLiveMedia: () => config }))).status).toBe(200);
  } finally {
    process.off("unhandledRejection", unhandled);
  }
});

it("never waits into the time reserved for verification, and says how long is left", async () => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  outbound.mockResolvedValueOnce(groqResult());
  transcribe.mockImplementationOnce(async () => {
    groqTestTime += 45_000;
    expect((await post(whatsApp, real)).status).toBe(200);
    return spoken;
  });
  // 45 s used, 45 s available before the 40 s reserve, 60 s needed.
  await expectError(await post(url(), real, progressHeaders), 503, "SERVICE_UNAVAILABLE", "provider_rate_limited", 60);
  expect(outbound).toHaveBeenCalledOnce();
  expect(VERIFICATION_RESERVE_MS).toBe(40_000);
  expect(LIVE_MEDIA_BUDGET_MS).toBe(130_000);
});

it("refuses a daily limit before any download, without a countdown", async () => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  const last = groqResult();
  last.headers.set("x-ratelimit-limit-requests", "100");
  last.headers.set("x-ratelimit-remaining-requests", "0");
  last.headers.set("x-ratelimit-reset-requests", "2h");
  outbound.mockResolvedValueOnce(last);
  expect((await post(whatsApp, real)).status).toBe(200);
  await expectError(await post(url(), real), 503, "SERVICE_UNAVAILABLE", "provider_daily_limit");
  await expectError(await post(whatsApp, real), 503, "SERVICE_UNAVAILABLE", "provider_daily_limit");
  expect(acquire).not.toHaveBeenCalled();
  expect(outbound).toHaveBeenCalledOnce();
});

it.each([
  // The local minute still applies after a shorter provider hold.
  [{ "retry-after": "20" }, 60], [{ "retry-after": "100" }, 100], [{}, undefined],
] as const)("reports a provider 429 with %j as a wait of %s seconds and never resends it", async (headers, seconds) => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  outbound.mockResolvedValue(new Response("private-marker", { status: 429, headers }));
  await expectError(await post(whatsApp, real), 503, "SERVICE_UNAVAILABLE", "provider_rate_limited", seconds);
  await expectError(await post(whatsApp, real), 503, "SERVICE_UNAVAILABLE", "provider_rate_limited", seconds);
  if (seconds !== 60) {
    await expectError(await post(url(), real), 503, "SERVICE_UNAVAILABLE", "provider_rate_limited", seconds);
    expect(acquire).not.toHaveBeenCalled();
  }
  expect(outbound).toHaveBeenCalledOnce();
});

const anyReel = "https://www.instagram.com/reel/Unlisted01/?igsh=tracking";
const openConfig: LiveMediaConfig = { ...config, enrolled: [], allowAnyPublicInstagramReel: true };

it("analyzes an unlisted public Reel only under the local opt-in, from its canonical address", async () => {
  await expectError(await post(url(anyReel)), 422, "CONTENT_UNAVAILABLE", "not_enrolled");
  const open = createAnalyzeHandler({ requestAnalysis: analysis, resolveLiveMedia: () => openConfig });
  expect((await post(url(anyReel), open)).status).toBe(200);
  expect(acquire).toHaveBeenCalledExactlyOnceWith(
    "https://www.instagram.com/reels/Unlisted01", expect.any(AbortSignal), expect.any(String), "gemini");
});

it.each([
  ["a post path", "https://www.instagram.com/p/Unlisted01/", "instagram", 422],
  ["a TV path", "https://www.instagram.com/tv/Unlisted01/", "instagram", 422],
  ["TikTok", "https://www.tiktok.com/@creator/video/123", "tiktok", 422],
  ["a profile", "https://www.instagram.com/someone/", "instagram", 400],
  ["a lookalike host", "https://www.instagram.com.evil.test/reel/Unlisted01", "instagram", 400],
  ["credentials", "https://user:pass@www.instagram.com/reel/Unlisted01", "instagram", 400],
  ["another port", "https://www.instagram.com:8443/reel/Unlisted01", "instagram", 400],
  ["plain HTTP", "http://www.instagram.com/reel/Unlisted01", "instagram", 400],
  ["a private address", "https://127.0.0.1/reel/Unlisted01", "instagram", 400],
  ["a short link", "https://instagr.am/reel/Unlisted01", "instagram", 400],
] as const)("still refuses %s when any public Reel is accepted", async (_name, content, platform, status) => {
  const open = createAnalyzeHandler({ requestAnalysis: analysis, resolveLiveMedia: () => openConfig });
  const response = await post(url(content, platform), open);
  expect(response.status).toBe(status);
  expect(JSON.stringify(await response.json())).not.toMatch(/habilitad/);
  expect(acquire).not.toHaveBeenCalled();
});

it("stops at a private or login-restricted Reel without another attempt or enrollment advice", async () => {
  const open = createAnalyzeHandler({ requestAnalysis: analysis, resolveLiveMedia: () => openConfig });
  acquire.mockRejectedValue(new MediaAcquisitionError("denied"));
  const response = await post(url(anyReel), open);
  expect(response.status).toBe(422);
  const body = analyzeErrorSchema.parse(await response.json());
  expect(body).toMatchObject({ category: "analysis_unavailable", message: failureGuidance.access_denied.message });
  expect(body.next).toBe("No intentamos saltar esa restricción. Prueba con otra publicación.");
  expect(acquire).toHaveBeenCalledOnce();
  expect(transcribe).not.toHaveBeenCalled();
});

it("ignores the opt-in for a hosted configuration, on Vercel and in the demo-only artifact", async () => {
  const run = (extra: Partial<LiveMediaConfig> = {}) =>
    createAnalyzeHandler({ requestAnalysis: analysis, resolveLiveMedia: () => ({ ...openConfig, ...extra }) });
  await expectError(await post(url(anyReel), run({ hosted: true })), 422, "CONTENT_UNAVAILABLE", "not_enrolled");
  vi.stubEnv("VERCEL", "1");
  await expectError(await post(url(anyReel), run()), 422, "CONTENT_UNAVAILABLE", "not_enrolled");
  vi.stubEnv("VERCEL", undefined);
  // The Amplify and academic builds bake this value, and it wins over a real authorization file.
  vi.stubEnv("VERIFICAMENTE_DEMO_ONLY", "1");
  mkdirSync(join(emptyCwd, "local"));
  writeFileSync(join(emptyCwd, "local/live-media.json"), JSON.stringify({
    version: 1, ownerAuthorizedLocalDemonstration: true, allowAnyPublicInstagramReel: true, enrolled: [],
  }), { mode: 0o600 });
  await expectError(await post(url(anyReel), run()), 422, "CONTENT_UNAVAILABLE", "link_not_prepared");
  await expectError(await post(url(anyReel), POST), 422, "CONTENT_UNAVAILABLE", "link_not_prepared");
  expect(acquire).not.toHaveBeenCalled();
  expect(outbound).not.toHaveBeenCalled();
});

it("cannot be widened by a request", async () => {
  await expectError(await post({ ...url(anyReel), allowAnyPublicInstagramReel: true }), 400, "INVALID_INPUT");
  await expectError(await post(url(anyReel), handler, { headers: {
    "Content-Type": "application/json", "x-allow-any-public-instagram-reel": "true",
  } }), 422, "CONTENT_UNAVAILABLE", "not_enrolled");
  expect(acquire).not.toHaveBeenCalled();
});

it("can reserve the complete request as soon as the window clears", async () => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  outbound.mockResolvedValueOnce(groqResult()).mockResolvedValueOnce(groqResult());
  expect((await post(whatsApp, real)).status).toBe(200);
  expect(outbound).toHaveBeenCalledOnce();
  groqTestTime += 60_000;
  expect((await post(url(), real)).status).toBe(200);
  expect(acquire).toHaveBeenCalledOnce();
  expect(outbound).toHaveBeenCalledTimes(2);
  expect(existsSync(acquire.mock.calls[0][2])).toBe(false);
});

it("applies the shared quota when a concurrent text request could otherwise use a free slot", async () => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  const release = Promise.withResolvers<Response>();
  outbound.mockImplementationOnce(() => release.promise).mockResolvedValueOnce(groqResult());
  const first = post(whatsApp, real);
  try {
    await vi.waitFor(() => expect(outbound).toHaveBeenCalledOnce());
    await expectError(await post(whatsApp, real), 503, "SERVICE_UNAVAILABLE", "provider_rate_limited", 60);
    expect(outbound).toHaveBeenCalledOnce();
  } finally {
    release.resolve(groqResult());
    expect((await first).status).toBe(200);
  }
  groqTestTime += 60_000;
  expect((await post(whatsApp, real)).status).toBe(200);
  expect(outbound).toHaveBeenCalledTimes(2);
});

it("checks exact quota again after transcription when the preliminary minimum fits", async () => {
  useGroq();
  const real = createAnalyzeHandler({ resolveLiveMedia: () => ({ ...config, allowWhatsAppText: true }) });
  outbound.mockImplementationOnce(async () => {
    groqTestTime += 5_000;
    const response = groqResult();
    response.headers.set("x-ratelimit-limit-tokens", "8000");
    response.headers.set("x-ratelimit-remaining-tokens", "4000");
    return response;
  });
  expect((await post(whatsApp, real)).status).toBe(200);
  // The rolling reservation expires first, while the provider's observed balance still applies.
  groqTestTime += 55_000;
  fakeWait();
  outbound.mockResolvedValueOnce(groqResult());
  const progress = lines(await post(url(), real, progressHeaders));
  expect(await progress.next()).toEqual({ status: "waiting", retryAfterSeconds: 5 });
  expect(outbound).toHaveBeenCalledOnce();
  await advance(5_000);
  expect(await progress.next()).toEqual({ status: "processing" });
  expect(await progress.next()).toMatchObject({ status: "completed" });
  expect(outbound).toHaveBeenCalledTimes(2);
});

it.each(["gemini", "groq"])("routes text-only local authorization through %s and the academic catalog", async (provider) => {
  if (provider === "groq") useGroq();
  else vi.stubEnv("LIVE_VERIFICATION_PROVIDER", "gemini");
  vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "invalid");
  mkdirSync(join(emptyCwd, "local"));
  writeFileSync(join(emptyCwd, "local/live-media.json"), JSON.stringify({
    version: 1, ownerAuthorizedLocalDemonstration: true, allowWhatsAppText: true, enrolled: [],
  }), { mode: 0o600 });
  outbound.mockResolvedValueOnce(provider === "groq" ? groqResult() : Response.json({
    candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text: JSON.stringify({ limitExceeded: false, claims: [claim] }) }] } }],
  }));
  const response = await post(whatsApp, POST);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const result = publicAnalysisResultSchema.parse(await response.json());
  expect(result).toMatchObject({
    inputOrigin: "text", evidencePolicy: "academic-demonstration-v1", summary: { supported: 1 },
    catalogRevision: provider === "groq" ? "academic-2" : "academic-1",
  });
  expect(result).not.toHaveProperty("transcript");
  const [endpoint, options] = outbound.mock.calls[0];
  expect(String(endpoint)).toMatch(provider === "groq" ? /^https:\/\/api\.groq\.com\// : /^https:\/\/generativelanguage\.googleapis\.com\//);
  expect(String(options?.body)).toContain(sentence);
  expect(outbound).toHaveBeenCalledOnce();
  expect(warn.mock.calls.map(String).join()).not.toMatch(/palpitaciones|synthetic-key|fake-groq-token/);
  await expectError(await post(url(), POST), 422, "CONTENT_UNAVAILABLE", "not_enrolled");
});

it("requires opt-in, a configured verifier, and a local operator environment", async () => {
  vi.stubEnv("ALLOW_WHATSAPP_TEXT", "true");
  const disabled = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [], allowWhatsAppText: false }) });
  await expectError(await post(whatsApp, POST, { headers: { "Content-Type": "application/json", "X-Allow-WhatsApp-Text": "true" } }),
    503, "SERVICE_UNAVAILABLE", "text_analysis_disabled");
  await expectError(await post({ ...whatsApp, allowWhatsAppText: true }, POST), 400, "INVALID_INPUT");
  await expectError(await post(whatsApp, disabled), 503, "SERVICE_UNAVAILABLE", "text_analysis_disabled");

  const enabled = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [], allowWhatsAppText: true }) });
  vi.stubEnv("LIVE_VERIFICATION_PROVIDER", "invalid");
  await expectError(await post(whatsApp, enabled), 503, "SERVICE_UNAVAILABLE", "live_not_configured");
  vi.stubEnv("LIVE_VERIFICATION_PROVIDER", undefined);
  vi.stubEnv("VERCEL", "1");
  await expectError(await post(whatsApp, enabled), 503, "SERVICE_UNAVAILABLE", "text_analysis_disabled");
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("ANALYSIS_MODE", "demo");
  await expectError(await post(whatsApp, enabled), 422, "CONTENT_UNAVAILABLE", "text_not_prepared");
  expect(outbound).not.toHaveBeenCalled();
});

it("retains the pasted text ceiling and checks the whole Groq budget before dispatch", async () => {
  useGroq();
  const enabled = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [], allowWhatsAppText: true }) });
  const dense = "¿Sí? 鬱𠮷🧪🫨/q7ø ".repeat(285).trim();
  expect(dense.length).toBeLessThan(5000);
  await expectError(await post({ ...whatsApp, content: dense }, enabled), 413, "INPUT_TOO_LONG", "verification_input_too_large");
  await expectError(await post({ ...whatsApp, content: "a".repeat(5001) }, enabled), 413, "INPUT_TOO_LONG");
  expect(outbound).not.toHaveBeenCalled();
});

it("publishes S2's final classifications, explanations, sources and deterministic summary", async () => {
  useGroq();
  const enabled = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [], allowWhatsAppText: true }) });
  const proposals = [s2Example("D01"), s2Example("D05"), s2Example("D07"), s2Example("D13", "contradicted")]
    .map((proposal, index) => ({ ...proposal, segmentIds: [`s${index + 1}`] }));
  outbound.mockResolvedValueOnce(groqResult(proposals));
  const content = proposals.map(({ originalText }) => originalText).join(" ");
  const response = await post({ ...whatsApp, content }, enabled);
  expect(response.status).toBe(200);
  const result = publicAnalysisResultSchema.parse(await response.json());
  expect(result.catalogRevision).toBe("academic-2");
  expect(result.claims.map(({ status }) => status)).toEqual(["SUPPORTED", "PARTIAL", "INSUFFICIENT_EVIDENCE", "UNSUPPORTED"]);
  expect(result.summary).toEqual({
    totalClaims: 4, evaluatedClaims: 3, supported: 1, partial: 1, unsupported: 1, insufficientEvidence: 1,
    unsupportedPercentage: 100 / 3, coveragePercentage: 75,
  });
  expect(result.claims[1].explanation).toMatch(/^Los criterios respaldan la afirmación con un alcance más limitado/);
  expect(result.claims[2].explanation).toMatch(/^La demostración no pudo citar un criterio aplicable/);
  expect(result.claims[2].citations).toBeUndefined();
  expect(result.claims.map(({ originalText }) => originalText)).toEqual(proposals.map(({ originalText }) => originalText));
  expect(JSON.stringify(result)).not.toMatch(/criterionId|anxiety-gad-fatigue|downgraded|proposedStatus|gpt-oss|sha256|"parts":/);
  expect(outbound).toHaveBeenCalledOnce();
});

it("builds public explanations, citations and scores using only retained evidence", async () => {
  useGroq();
  const enabled = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [], allowWhatsAppText: true }) });
  const supported = s2Example("D01");
  supported.parts[0].criterionIds.push("anxiety-risk");
  const proposedContradiction = s2Example("D13", "contradicted");
  proposedContradiction.segmentIds = ["s2"];
  proposedContradiction.parts[0].criterionIds = ["depression-treatment-selection"];
  outbound.mockResolvedValueOnce(groqResult([supported, proposedContradiction]));
  const content = `${supported.originalText} ${proposedContradiction.originalText}`;
  const response = await post({ ...whatsApp, content }, enabled);
  expect(response.status).toBe(200);
  const result = publicAnalysisResultSchema.parse(await response.json());
  expect(result.summary).toMatchObject({
    evaluatedClaims: 1, supported: 1, unsupported: 0, insufficientEvidence: 1, coveragePercentage: 50, unsupportedPercentage: 0,
  });
  expect(result.claims[0].status).toBe("SUPPORTED");
  expect(result.claims[0].citations).toHaveLength(1);
  expect(result.claims[1]).toMatchObject({
    status: "INSUFFICIENT_EVIDENCE", unsupportedReason: null, evidenceIds: [],
    explanation: "La demostración no pudo citar un criterio aplicable para evaluar esta afirmación.",
  });
  expect(result.claims[1].citations).toBeUndefined();
  expect(result.sources).toHaveLength(1);
});

it("rejects distinct occurrences of an identical S2 quotation", async () => {
  useGroq();
  const enabled = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [], allowWhatsAppText: true }) });
  const proposal = s2Example("D04");
  outbound.mockResolvedValueOnce(groqResult([proposal, { ...proposal, segmentIds: ["s2"] }]));
  const response = await post({ ...whatsApp, content: `${proposal.originalText} ${proposal.originalText}` }, enabled);
  await expectError(response, 502, "ANALYSIS_FAILED", "verification_failed");
  expect(outbound).toHaveBeenCalledOnce();
  expect(diagnostics()).toEqual([{
    event: "live_media", stage: "verification", outcome: "failed", ms: expect.any(Number),
    error: "provider", code: "PROVIDER_ERROR", reason: "invalid_output", category: "repeated_occurrence_needs_context_adjudication",
  }]);
});

it.each([["catalog.json"], ["capabilities.json"]])("fails closed on tampering with S2 %s", async (name) => {
  useGroq();
  const path = join(emptyCwd, "src/data/evidence/academic-2", name);
  writeFileSync(path, readFileSync(path, "utf8") + "\n");
  const enabled = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [], allowWhatsAppText: true }) });
  const response = await post(whatsApp, enabled);
  await expectError(response, 503, "SERVICE_UNAVAILABLE");
  expect(outbound).not.toHaveBeenCalled();
});

it.each([[1499, 7999], [1506, 8000], [1507, 8001]])("applies the exact S2 request budget to the handoff source of %i units", async (length, budget) => {
  useGroq();
  const enabled = createAnalyzeHandler({ resolveLiveMedia: () => ({ enrolled: [], allowWhatsAppText: true }) });
  const lead = "Los trastornos de ansiedad pueden incluir palpitaciones. La depresión puede alterar el disfrute de las actividades. ";
  const prose = "Al terminar la clase, comentamos cómo había transcurrido la mañana en el barrio y qué actividades estaban previstas para la tarde. ";
  const content = (lead + prose.repeat(Math.ceil(length / prose.length))).slice(0, length).toWellFormed();
  outbound.mockResolvedValueOnce(groqResult([]));
  const response = await post({ ...whatsApp, content }, enabled);
  if (budget > 8000) {
    await expectError(response, 413, "INPUT_TOO_LONG", "verification_input_too_large");
    expect(outbound).not.toHaveBeenCalled();
  } else {
    expect(response.status).toBe(200);
    expect(outbound).toHaveBeenCalledOnce();
    const body = String(outbound.mock.calls[0][1]?.body);
    expect(groqReservedTokens(body, 3072)).toBe(budget);
    const data = JSON.parse(JSON.parse(body).messages[1].content);
    expect(data.sourceSegments.map(({ text }: { text: string }) => text).join("")).toBe(content);
  }
});

it.each(["text", "media"])("admits the other analysis type while %s is still running", async (first) => {
  const handler = localText();
  const started = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  analysis.mockImplementationOnce(async () => {
    started.resolve();
    await release.promise;
    return { untrustedOutput: { limitExceeded: false, claims: [] } };
  });
  const request = post(first === "text" ? whatsApp : url(), handler);
  await started.promise;
  try {
    expect((await post(first === "text" ? url() : whatsApp, handler)).status).toBe(200);
  } finally {
    release.resolve();
    expect((await request).status).toBe(200);
  }
  expect((await post(whatsApp, handler)).status).toBe(200);
});

it("bounds active text verification and reuses freed slots with no cooldown", async () => {
  const handler = localText();
  const release = Promise.withResolvers<void>();
  const secondRelease = Promise.withResolvers<void>();
  analysis.mockImplementationOnce(async () => {
    await release.promise;
    return { untrustedOutput: { limitExceeded: false, claims: [] } };
  }).mockImplementationOnce(async () => {
    await secondRelease.promise;
    return { untrustedOutput: { limitExceeded: false, claims: [] } };
  });
  const first = post(whatsApp, handler);
  const second = post(whatsApp, handler);
  try {
    await vi.waitFor(() => expect(analysis).toHaveBeenCalledTimes(2));
    await expectError(await post(whatsApp, handler), 429, "RATE_LIMITED", "analysis_in_progress");
    expect(analysis).toHaveBeenCalledTimes(2);
    release.resolve();
    expect((await first).status).toBe(200);
    expect((await post(whatsApp, handler)).status).toBe(200);
    expect(analysis).toHaveBeenCalledTimes(3);
  } finally {
    release.resolve();
    secondRelease.resolve();
    await Promise.all([first, second]);
  }
});

it.each([
  ["ANALYSIS_TIMEOUT", "ANALYSIS_TIMEOUT", 504, "verification_timeout"],
  ["PROVIDER_ERROR", "ANALYSIS_FAILED", 502, "verification_failed"],
] as const)("returns a sanitized category after %s and admits the next text request", async (code, publicCode, http, reason) => {
  const handler = localText();
  analysis.mockRejectedValueOnce(new ProviderError(code));
  await expectError(await post(whatsApp, handler), http, publicCode, reason);
  expect((await post(whatsApp, handler)).status).toBe(200);
});

it("releases text capacity when a caller aborts provider work", async () => {
  const handler = localText();
  const stop = new AbortController();
  const release = Promise.withResolvers<void>();
  analysis.mockImplementationOnce(({ signal }) => new Promise((_resolve, reject) => {
    signal?.addEventListener("abort", () => reject(new ProviderError("ANALYSIS_CANCELLED")), { once: true });
  })).mockImplementationOnce(async () => {
    await release.promise;
    return { untrustedOutput: { limitExceeded: false, claims: [] } };
  });
  const running = post(whatsApp, handler, { signal: stop.signal });
  const other = post(whatsApp, handler);
  try {
    await vi.waitFor(() => expect(analysis).toHaveBeenCalledTimes(2));
    stop.abort();
    await expectError(await running, 504, "ANALYSIS_TIMEOUT");
    expect((await post(whatsApp, handler)).status).toBe(200);
  } finally {
    stop.abort();
    release.resolve();
    await Promise.all([running, other]);
  }
});
