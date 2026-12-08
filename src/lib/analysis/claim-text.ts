/** Match literal repetitions despite differences in case, spacing and Unicode composition. */
export function claimTextKey(text: string): string {
  return text.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
}
