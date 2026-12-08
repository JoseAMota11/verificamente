import type { AnalysisSummary, ClaimAnalysis, ClaimStatus } from "../../types/analysis";

/** Score distinct, validated claims. Keep full precision for the presentation layer. */
export function scoreClaims(claims: readonly Pick<ClaimAnalysis, "status">[]): AnalysisSummary {
  const counts: Record<ClaimStatus, number> = {
    SUPPORTED: 0,
    PARTIAL: 0,
    UNSUPPORTED: 0,
    INSUFFICIENT_EVIDENCE: 0,
  };
  for (const { status } of claims) {
    if (typeof status !== "string" || !Object.hasOwn(counts, status)) {
      throw new TypeError("Invalid claim classification");
    }
    counts[status]++;
  }

  const { SUPPORTED: supported, PARTIAL: partial, UNSUPPORTED: unsupported,
    INSUFFICIENT_EVIDENCE: insufficientEvidence } = counts;
  const totalClaims = claims.length;
  const evaluatedClaims = supported + partial + unsupported;
  return {
    totalClaims,
    evaluatedClaims,
    supported,
    partial,
    unsupported,
    insufficientEvidence,
    unsupportedPercentage: evaluatedClaims > 0 ? (100 * unsupported) / evaluatedClaims : null,
    coveragePercentage: totalClaims > 0 ? (100 * evaluatedClaims) / totalClaims : null,
  };
}
