import "server-only";
import { ProviderError } from "../providers/analysis-provider";
import { MAX_TRANSCRIPT_LENGTH } from "./limits";
import { LiveMediaError } from "./errors";
import type { MediaTranscript } from "./transcript-contract";

/** One original timestamped transcription fragment and where its normalized text sits in the source text. */
export type NormalizedFragment = { start: number; end: number; offsetStart: number; offsetEnd: number };

export type NormalizedTranscript = {
  /** The single source text for verification. UTF-16 offsets below index into it. */
  content: string;
  /** Original fragments in order, with provider timestamps and normalized offsets. Provenance only: never sent onward. */
  fragments: readonly NormalizedFragment[];
};

/** A fragment that closes a sentence: terminal punctuation, optionally followed by closing quotes or brackets. */
const endsSentence = /[.!?…]["'»”’)\]]*$/u;

/**
 * Freeze a validated transcript as the single source text for verification.
 *
 * Fragment boundaries are an artifact of audio chunking, not grammar. Each fragment is trimmed and its inner
 * whitespace collapsed, then joined to the next with one space, or with one newline when it ends a sentence.
 * No punctuation or words are added, so a sentence split over any number of fragments stays one grammatical unit.
 * Never truncates, and refuses any transcript with an uncertain span or no speech.
 */
export function normalizeTranscript({ status, segments }: MediaTranscript): NormalizedTranscript {
  if (status !== "transcribed") throw new LiveMediaError("CONTENT_UNAVAILABLE", "no_speech", "no_speech");
  if (segments.some(({ text }) => /\[\s*inaudible\s*\]/i.test(text))) {
    throw new LiveMediaError("CONTENT_UNAVAILABLE", "uncertain_span", "unclear_speech");
  }
  const lines = segments.map(({ text }) => text.replace(/\s+/g, " ").trim());
  if (lines.some((line) => !line)) throw new ProviderError("PROVIDER_ERROR", "invalid_output", { category: "blank_segment" });
  if (lines.some((line) => /\p{Cc}/u.test(line))) throw new ProviderError("PROVIDER_ERROR", "invalid_output", { category: "control_character" });

  let content = "";
  const fragments: NormalizedFragment[] = [];
  for (const [index, line] of lines.entries()) {
    if (index > 0) content += endsSentence.test(lines[index - 1]) ? "\n" : " ";
    const offsetStart = content.length;
    content += line;
    fragments.push({ start: segments[index].start, end: segments[index].end, offsetStart, offsetEnd: content.length });
  }
  if (!content.isWellFormed()) throw new ProviderError("PROVIDER_ERROR", "invalid_output", { category: "malformed_unicode" });
  if (content.length > MAX_TRANSCRIPT_LENGTH) throw new LiveMediaError("INPUT_TOO_LONG", "over_limit", "transcript_too_long");
  return { content, fragments };
}

export const transcriptToContent = (transcript: MediaTranscript): string => normalizeTranscript(transcript).content;
