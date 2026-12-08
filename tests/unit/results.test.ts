import { describe, expect, it } from "vitest";
import { formatPercent } from "../../src/components/results/status";
import { illustrativeExamples } from "../../src/data/illustrative-results";

describe("formatPercent", () => {
  it("displays null as N/D, whole numbers as integers and others with one decimal", () => {
    expect(formatPercent(null)).toBe("N/D");
    expect(formatPercent(0)).toBe("0 %");
    expect(formatPercent(50)).toBe("50 %");
    expect(formatPercent(100 / 3)).toBe("33,3 %");
  });
});

describe("illustrative placeholders", () => {
  // Guards the design placeholders against internally inconsistent numbers (EVIDENCE_METHODOLOGY.md §5).
  it.each(illustrativeExamples.map((example) => [example.id, example.result] as const))(
    "%s has a summary consistent with its claims",
    (_id, result) => {
      const by = (status: string) => result.claims.filter((claim) => claim.status === status).length;
      const R = by("SUPPORTED"), P = by("PARTIAL"), U = by("UNSUPPORTED"), I = by("INSUFFICIENT_EVIDENCE");
      const T = R + P + U + I, E = R + P + U;
      expect(result.summary).toEqual({
        totalClaims: T,
        evaluatedClaims: E,
        supported: R,
        partial: P,
        unsupported: U,
        insufficientEvidence: I,
        unsupportedPercentage: E > 0 ? (100 * U) / E : null,
        coveragePercentage: T > 0 ? (100 * E) / T : null,
      });
    },
  );

  it("covers the mixed, all-insufficient and no-claims designs and never links a placeholder source", () => {
    const totals = illustrativeExamples.map(({ result }) => [result.summary.totalClaims, result.summary.unsupportedPercentage]);
    expect(totals).toEqual([[5, 50], [3, null], [0, null]]);
    for (const { result } of illustrativeExamples) {
      for (const source of result.sources) expect(source.url).toBe("");
    }
  });
});
