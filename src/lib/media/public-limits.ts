/**
 * Limits the browser shows. Literals on purpose: importing `tools/media-limits.json` would ship the whole file,
 * engine-named keys included, to the client. A unit test keeps both in step.
 */
export const MAX_MEDIA_DURATION_SECONDS = 180;
export const MAX_TRANSCRIPT_LENGTH = 8_000;
export const MEDIA_SIZE_LIMIT_LABEL = "20 MiB";
export const GEMINI_MEDIA_SIZE_LIMIT_LABEL = "5 MiB";
