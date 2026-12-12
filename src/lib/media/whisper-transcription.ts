import "server-only";
import { existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { z } from "zod";
import { ProviderError } from "../providers/analysis-provider";
import { validateTranscript, type MediaTranscript, type RequestTranscription } from "./transcript-contract";
import { runChild, type AcquisitionCommand, type Outcome } from "./acquire";
import { MediaAcquisitionError } from "./errors";
import { MAX_MEDIA_BYTES, MAX_TRANSCRIPT_SEGMENTS } from "./limits";
import { openMediaFile, validateMediaDuration } from "./media-file";

/** Model load, audio decoding and one transcription pass on CPU. */
export const WHISPER_DEADLINE_MS = 40_000;
const MAX_OUTPUT_BYTES = 256 * 1024;

export type WhisperCommandFactory = (mediaPath: string, durationSeconds: number, scratch: string) => AcquisitionCommand;

const root = () => resolve(process.cwd(), "tools/transcription");
export const whisperPaths = () => ({
  python: join(root(), "venv/bin/python"),
  script: join(root(), "whisper_transcribe.py"),
  model: join(root(), "models/faster-whisper-small"),
});

/** True when the fixed interpreter, the runner and the cached model weights are all present. No download is ever attempted. */
export function whisperInstalled(): boolean {
  const { python, script, model } = whisperPaths();
  try {
    return existsSync(/*turbopackIgnore: true*/ python) && existsSync(/*turbopackIgnore: true*/ script)
      && statSync(/*turbopackIgnore: true*/ join(model, "model.bin")).isFile();
  } catch {
    return false;
  }
}

/**
 * Fixed interpreter and argument array, no shell. The environment is scrubbed: no Gemini or other
 * credentials, and offline mode for the model hub client.
 */
export const whisperCommand: WhisperCommandFactory = (mediaPath, durationSeconds, scratch) => {
  const { python, script, model } = whisperPaths();
  return {
    executable: python,
    args: ["-IB", script, "--media", mediaPath, "--duration", String(durationSeconds), "--model-dir", model],
    env: {
      PATH: "/usr/bin:/bin", HOME: scratch, LC_ALL: "C", HF_HUB_OFFLINE: "1", TRANSFORMERS_OFFLINE: "1",
      // ONNX Runtime (used by the speech filter) sends telemetry to Microsoft unless it is told not to.
      ORT_DISABLE_TELEMETRY: "1",
    },
  };
};

const outputSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("transcribed"),
    segments: z.array(z.strictObject({ start: z.number().finite(), end: z.number().finite(), text: z.string() })).min(1).max(MAX_TRANSCRIPT_SEGMENTS),
  }),
  z.strictObject({ status: z.literal("no_intelligible_speech"), segments: z.array(z.never()).length(0) }),
  z.strictObject({ status: z.literal("error"), reason: z.string().regex(/^[a-z_]{1,40}$/) }),
]);

const invalid = (category: string) => new ProviderError("PROVIDER_ERROR", "invalid_output", { category });

function interpret(output: z.infer<typeof outputSchema>, duration: number): MediaTranscript {
  if (output.status === "error") {
    if (output.reason === "missing_dependency" || output.reason === "missing_model") {
      throw new ProviderError("SERVICE_UNAVAILABLE", undefined, { category: `whisper_${output.reason}` });
    }
    if (output.reason === "too_large") throw new MediaAcquisitionError("too_large", { status: "clip_size" });
    if (output.reason === "too_long") throw new MediaAcquisitionError("too_long", { status: "decoded_duration" });
    if (output.reason === "invalid_media") throw new MediaAcquisitionError("invalid_media", { status: "decode_failed" });
    if (output.reason === "invalid_output") throw invalid("whisper_invalid_output");
    throw new ProviderError("PROVIDER_ERROR", "failed", { category: "whisper_processing_failed" });
  }
  return validateTranscript(output, duration);
}

/** The only reading of a transcription outcome, whether the tool ran here or in the hosted service. */
export function interpretTranscription(outcome: Outcome, durationSeconds: number): MediaTranscript {
  if (outcome.aborted) throw new ProviderError("ANALYSIS_CANCELLED");
  if (outcome.expired) throw new ProviderError("ANALYSIS_TIMEOUT");
  if (outcome.overflow) throw invalid("whisper_output_overflow");
  let parsed: z.infer<typeof outputSchema>;
  try {
    parsed = outputSchema.parse(JSON.parse(outcome.stdout.toString("utf8")));
  } catch {
    throw new ProviderError("PROVIDER_ERROR", "failed", { category: outcome.code === null ? "whisper_process_error" : "whisper_unparsable_output" });
  }
  if (outcome.code !== 0 && parsed.status !== "error") throw invalid("whisper_nonzero_exit");
  return interpret(parsed, durationSeconds);
}

/**
 * Local Faster-Whisper transcription behind the shared RequestTranscription contract. One subprocess, one
 * pass, no network and no Gemini credentials. The live pipeline owns the media file.
 */
export function createWhisperTranscriber(command: WhisperCommandFactory = whisperCommand, deadlineMs = WHISPER_DEADLINE_MS): RequestTranscription {
  return async ({ path, durationSeconds, signal }) => {
    if (signal?.aborted) throw new ProviderError("ANALYSIS_CANCELLED");
    validateMediaDuration(durationSeconds);
    const file = await openMediaFile(path, MAX_MEDIA_BYTES);
    await file.close();
    const scratch = dirname(path);
    const outcome = await runChild(command(path, durationSeconds, scratch), scratch, signal ?? new AbortController().signal,
      deadlineMs, MAX_OUTPUT_BYTES);
    return interpretTranscription(outcome, durationSeconds);
  };
}

export const requestWhisperTranscription: RequestTranscription = (input) => createWhisperTranscriber()(input);
