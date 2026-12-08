/** Locate exactly one verbatim occurrence, including overlaps when checking for ambiguity. */
export function resolveClaimSpan(content: string, quotation: string) {
  if (!quotation.trim() || !quotation.isWellFormed()) return null;

  const start = content.indexOf(quotation);
  if (start === -1 || content.indexOf(quotation, start + 1) !== -1) return null;
  return { start, end: start + quotation.length };
}

/** Match literal repetitions despite differences in case, spacing and Unicode composition. */
export function claimTextKey(text: string): string {
  return text.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
}
