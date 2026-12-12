import limits from "../../../tools/media-limits.json";

/** Shared with the offline Python tools. Server only: client code imports `public-limits.ts`. */
export const MAX_MEDIA_BYTES = limits.whisperMaxBytes;
export const GEMINI_MAX_MEDIA_BYTES = limits.geminiMaxBytes;
export const MAX_MEDIA_DURATION_SECONDS = limits.maxDurationSeconds;
export { MAX_TRANSCRIPT_LENGTH, MEDIA_SIZE_LIMIT_LABEL, GEMINI_MEDIA_SIZE_LIMIT_LABEL } from "./public-limits.ts";
export const MAX_TRANSCRIPT_SEGMENTS = limits.maxTranscriptSegments;

/** The Python tool enforces its own 45 s deadline. The parent adds a grace period, then kills the process group. */
export const ACQUISITION_DEADLINE_MS = 50_000;
