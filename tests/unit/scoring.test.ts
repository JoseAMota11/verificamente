import { describe, expect, it } from "vitest";
import { formatPercent } from "@/components/results/status";
import { scoreClaims } from "@/lib/analysis/scoring";
import type { ClaimStatus } from "@/types/analysis";
import referenceData from "../fixtures/evidence/reference-cases.json";
import { referenceSuite } from "../fixtures/evidence/reference-cases";

describe("deterministic scoring", () => {
  it.each(referenceSuite.parse(referenceData).cases)("matches the E02 oracle for $id", ({ claims, expected }) => {
    expect(scoreClaims(claims)).toEqual(expected);
  });

  it.each(["INVALID", "toString", ["SUPPORTED"], undefined])("rejects an invalid classification %j", (status) => {
    expect(() => scoreClaims([{ status: "SUPPORTED" }, { status: status as ClaimStatus }])).toThrow(TypeError);
  });

  it.each([
    { evaluated: 16, total: 20, unsupportedDisplay: "6,3 %", coverageDisplay: "80 %" },
    { evaluated: 17, total: 19, unsupportedDisplay: "5,9 %", coverageDisplay: "89,5 %" },
    { evaluated: 18, total: 20, unsupportedDisplay: "5,6 %", coverageDisplay: "90 %" },
  ])("keeps raw proportions until display formatting with $evaluated/$total", ({
    evaluated, total, unsupportedDisplay, coverageDisplay,
  }) => {
    const claims = Array.from({ length: total }, (_, index) => ({
      status: index === 0 ? "UNSUPPORTED" : index < evaluated ? "PARTIAL" : "INSUFFICIENT_EVIDENCE",
    } as const));
    const score = scoreClaims(claims);

    expect(score.unsupportedPercentage).toBe(100 / evaluated);
    expect(score.coveragePercentage).toBe(100 * evaluated / total);
    expect(formatPercent(score.unsupportedPercentage)).toBe(unsupportedDisplay);
    expect(formatPercent(score.coveragePercentage)).toBe(coverageDisplay);
  });
});
