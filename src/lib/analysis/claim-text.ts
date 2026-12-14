export const SPAN_FAILURES = [
  "unknown_segment",
  "invalid_segment_order",
  "blank_quote",
  "ill_formed_quote",
  "no_literal_match",
  "multiple_literal_matches",
  "redundant_segment",
  "source_slice_mismatch",
] as const;

export type SpanFailure = (typeof SPAN_FAILURES)[number];
export type SpanResolution = { start: number; end: number } | { failure: SpanFailure };
export const REPEATED_OCCURRENCE_CATEGORY = "repeated_occurrence_needs_context_adjudication";

/** Locate exactly one verbatim occurrence, including overlaps when checking for ambiguity. */
export function resolveClaimSpan(content: string, quotation: string): SpanResolution {
  if (!quotation.trim()) return { failure: "blank_quote" };
  if (!quotation.isWellFormed()) return { failure: "ill_formed_quote" };

  const start = content.indexOf(quotation);
  if (start === -1) return { failure: "no_literal_match" };
  if (content.indexOf(quotation, start + 1) !== -1) return { failure: "multiple_literal_matches" };
  return { start, end: start + quotation.length };
}

/** Match literal repetitions despite differences in case, spacing and Unicode composition. */
export function claimTextKey(text: string): string {
  return text.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
}
