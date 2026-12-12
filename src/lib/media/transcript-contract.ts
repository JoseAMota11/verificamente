import "server-only";
import { z } from "zod";
import { ProviderError } from "../providers/analysis-provider";
import { MAX_TRANSCRIPT_SEGMENTS } from "./limits";

/**
 * Provider-neutral transcription contract. Every transcription provider (local Whisper, Gemini, or any later one)
 * returns this shape, and the same timing validation applies to all of them.
 */
export const transcriptSchema = z.strictObject({
  status: z.enum(["transcribed", "no_intelligible_speech"]),
  segments: z.array(z.strictObject({ start: z.number(), end: z.number(), text: z.string() })).max(MAX_TRANSCRIPT_SEGMENTS),
});
export type MediaTranscript = z.infer<typeof transcriptSchema>;

export type TranscriptionInput = {
  path: string; durationSeconds: number; signal?: AbortSignal; transport?: typeof fetch;
};
export type RequestTranscription = (input: TranscriptionInput) => Promise<MediaTranscript>;

const invalid = (category: string) => new ProviderError("PROVIDER_ERROR", "invalid_output", { category });

/** Validate untrusted provider output against the contract and the media duration. */
export function validateTranscript(output: unknown, duration: number): MediaTranscript {
  const parsed = transcriptSchema.safeParse(output);
  if (!parsed.success) throw invalid("transcript_schema");
  const { status, segments } = parsed.data;
  if (!(status === "transcribed" ? segments.length > 0 : segments.length === 0)) throw invalid("status_segments_mismatch");
  let previousEnd = 0;
  for (const { start, end, text } of segments) {
    if (!Number.isFinite(start) || !Number.isFinite(end)) throw invalid("segment_not_finite");
    if (start < previousEnd) throw invalid("segment_overlap");
    if (end <= start) throw invalid("segment_reversed");
    if (end > duration + 0.25) throw invalid("segment_beyond_duration");
    if (!text.trim()) throw invalid("segment_blank");
    previousEnd = end;
  }
  return parsed.data;
}
