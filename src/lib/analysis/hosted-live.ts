import "server-only";
import { checkRateLimit } from "@vercel/firewall";
import { canonicalInstagramReel } from "../media/instagram-url";
import { loadLocalLiveMedia } from "../media/local-authorization";
import { LiveMediaError } from "../media/errors";
import { createRemoteTranscription, HOSTED_SERVICE_DEADLINE_MS, serviceToken } from "../media/remote-transcription";
import { selectTranscriptionProvider } from "../media/transcription-provider";
import { selectVerificationProvider } from "../providers/verification-provider";
import { sharedStore } from "../quota/redis-store";
import { acquireSharedLease } from "../quota/shared-lease";
import { hostedLiveRequested } from "./hosted-gate";
import type { LiveMediaConfig } from "./live-media";

/** Must match the rate limit ID of the optional Vercel Firewall rule. */
export const HOSTED_RATE_LIMIT_ID = "verificamente-live";
/** One bucket for the whole deployment: this is a shared capacity limit, not a per-visitor limit. */
const HOSTED_RATE_LIMIT_KEY = "hosted-live";

/** Service wait, one 30 s verification and 10 s for the response. Stays under the 300 s function limit. */
export const HOSTED_MEDIA_BUDGET_MS = HOSTED_SERVICE_DEADLINE_MS + 30_000 + 10_000;

/**
 * Optional coarse abuse protection through Vercel Firewall rate limiting. Shared quotas and capacity do not depend
 * on it. Once enabled it fails closed: a missing rule or an unreachable check refuses the analysis.
 */
export async function admitHostedAnalysis(request: Request, check: typeof checkRateLimit = checkRateLimit): Promise<void> {
  let outcome: Awaited<ReturnType<typeof checkRateLimit>>;
  try {
    outcome = await check(HOSTED_RATE_LIMIT_ID, { request, rateLimitKey: HOSTED_RATE_LIMIT_KEY, timeout: 3_000 });
  } catch {
    throw new LiveMediaError("SERVICE_UNAVAILABLE", "shared_quota_unreachable");
  }
  if (outcome.error === "not-found") {
    throw new LiveMediaError("SERVICE_UNAVAILABLE", "shared_quota_not_configured", "live_not_configured");
  }
  if (outcome.rateLimited || outcome.error) {
    throw new LiveMediaError("RATE_LIMITED", "shared_quota", "analysis_in_progress");
  }
}

/**
 * Server-owned hosted authorization, the counterpart of the local enrollment file. It accepts only the
 * publications the operator listed, verifies with S2 through Groq and transcribes in the internal service.
 * Any anomaly disables live analysis.
 */
export function loadHostedLiveMedia(env: Record<string, string | undefined> = process.env): LiveMediaConfig | undefined {
  if (!hostedLiveRequested(env)) return undefined;
  const reject = (reason: string): undefined => {
    console.warn(`[live-media] ${JSON.stringify({ event: "hosted_configuration_rejected", reason })}`);
    return undefined;
  };
  if (selectVerificationProvider(env) !== "groq") return reject("verification_provider");

  const listed = (env.HOSTED_LIVE_INSTAGRAM_REELS ?? "").split(/[\s,]+/u).filter(Boolean).map(canonicalInstagramReel);
  if (!listed.every((url) => url !== null)) return reject("invalid_url");
  const enrolled = [...new Set(listed)];
  const text = env.HOSTED_LIVE_WHATSAPP_TEXT === "enabled";
  if (!enrolled.length && !text) return reject("nothing_enabled");
  const store = sharedStore(env);
  if (!store) return reject("shared_quota_store");

  let remoteTranscribe;
  if (enrolled.length) {
    if (selectTranscriptionProvider(env) !== "whisper") return reject("transcription_provider");
    const serviceUrl = env.TRANSCRIPTION_SERVICE_URL?.trim();
    if (!serviceUrl || !/^https?:\/\//u.test(serviceUrl) || !URL.canParse(serviceUrl)) return reject("transcription_service_binding");
    const token = serviceToken(env);
    if (!token) return reject("transcription_service_token");
    remoteTranscribe = createRemoteTranscription(serviceUrl, token);
  }
  return {
    enrolled,
    ...(text ? { allowWhatsAppText: true } : {}),
    ...(remoteTranscribe ? { transcriptionProvider: "whisper" as const, remoteTranscribe } : {}),
    hosted: true,
    budgetMs: HOSTED_MEDIA_BUDGET_MS,
    lease: (kind) => acquireSharedLease(store, kind),
    ...(env.HOSTED_FIREWALL_RATE_LIMIT === "enabled" ? { admit: (request: Request) => admitHostedAnalysis(request) } : {}),
  };
}

/** The single source of live authorization: the environment on Vercel, the enrollment file elsewhere. */
export function loadLiveMedia(): LiveMediaConfig | undefined {
  return process.env.VERCEL ? loadHostedLiveMedia() : loadLocalLiveMedia();
}
