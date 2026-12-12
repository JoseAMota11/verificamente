import "server-only";
import { z } from "zod";
import { ProviderError } from "../providers/analysis-provider";
import { interpretAcquisition, type Outcome } from "./acquire";
import { LiveMediaError } from "./errors";
import type { MediaTranscript } from "./transcript-contract";
import { interpretTranscription } from "./whisper-transcription";

/** Acquisition (50 s) and transcription (180 s) inside the service, plus instance start and transfer. */
export const HOSTED_SERVICE_DEADLINE_MS = 240_000;
const MAX_RESPONSE_BYTES = 1024 * 1024;
export const SERVICE_KEY_HEADER = "x-verificamente-service-key";

/** The server-only secret shared with the internal service, or undefined when it is missing or too weak. */
export function serviceToken(env: Record<string, string | undefined> = process.env): string | undefined {
  const token = env.TRANSCRIPTION_SERVICE_TOKEN;
  return token && /^[\x21-\x7e]{32,256}$/u.test(token) ? token : undefined;
}

/** Acquire and transcribe one canonical Reel where the application cannot run the tools itself. */
export type RemoteTranscription = (canonicalUrl: string, signal: AbortSignal) => Promise<MediaTranscript>;

const outcomeSchema = z.strictObject({
  code: z.number().int().nullable(), expired: z.boolean(), overflow: z.boolean(), stdout: z.string(),
});
const responseSchema = z.strictObject({ acquisition: outcomeSchema, transcription: outcomeSchema.optional() });

const outcome = ({ stdout, ...rest }: z.infer<typeof outcomeSchema>): Outcome =>
  ({ ...rest, aborted: false, stdout: Buffer.from(stdout, "utf8") });

const unavailable = (category: string, httpStatus?: number) =>
  new ProviderError("SERVICE_UNAVAILABLE", "failed", { category, ...(httpStatus ? { httpStatus } : {}) });

async function readBounded(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("empty_response");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks).toString("utf8");
    size += value.byteLength;
    if (size > MAX_RESPONSE_BYTES) {
      void reader.cancel().catch(() => {});
      throw new Error("response_overflow");
    }
    chunks.push(value);
  }
}

/**
 * Client of the internal transcription service. The base URL comes only from the Vercel service binding.
 * One attempt, no redirects. Media never leaves the service: only the two tool reports cross.
 */
export function createRemoteTranscription(serviceUrl: string, token: string, deadlineMs = HOSTED_SERVICE_DEADLINE_MS): RemoteTranscription {
  const endpoint = new URL("transcribe", `${serviceUrl.replace(/\/+$/u, "")}/`);
  return async (canonicalUrl, signal) => {
    const deadline = AbortSignal.timeout(deadlineMs);
    let parsed: z.infer<typeof responseSchema>;
    try {
      signal.throwIfAborted();
      const response = await fetch(endpoint, {
        method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.any([signal, deadline]),
        headers: { "content-type": "application/json", [SERVICE_KEY_HEADER]: token }, body: JSON.stringify({ url: canonicalUrl }),
      });
      if (response.status !== 200) {
        void response.body?.cancel().catch(() => {});
        if (response.status === 429) throw new LiveMediaError("RATE_LIMITED", "service_busy", "analysis_in_progress");
        throw unavailable("remote_status", response.status);
      }
      parsed = responseSchema.parse(JSON.parse(await readBounded(response)));
    } catch (error) {
      if (signal.aborted) throw new ProviderError("ANALYSIS_CANCELLED");
      if (deadline.aborted) throw new ProviderError("ANALYSIS_TIMEOUT");
      if (error instanceof ProviderError || error instanceof LiveMediaError) throw error;
      throw unavailable("remote_transport");
    }
    const { durationSeconds } = interpretAcquisition(outcome(parsed.acquisition));
    if (!parsed.transcription) throw unavailable("remote_missing_transcription");
    return interpretTranscription(outcome(parsed.transcription), durationSeconds);
  };
}
