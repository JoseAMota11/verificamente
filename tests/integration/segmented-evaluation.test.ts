import { afterEach, expect, it, vi } from "vitest";
import { providerOutputSchema, verifyContent } from "@/lib/analysis/verify-content";
import * as catalog from "@/lib/evidence/catalog";
import { projection, red, source } from "../fixtures/analysis/approved-library";
import { controlledEvaluationCases } from "../fixtures/analysis/controlled-evaluation";

vi.mock("server-only", () => ({}));

afterEach(() => vi.restoreAllMocks());

it.each(controlledEvaluationCases)("reconciles the controlled case $caseNumber with mock proposals", async (testCase) => {
  vi.spyOn(catalog, "loadApprovedEvidence").mockReturnValue(projection);
  const { caseNumber, content, expected, segmentNumbers, percentages } = testCase;
  const claims = expected.map((claim, index) => ({ ...claim, segmentIds: [`s${segmentNumbers[index]}`] }));
  // The mixed case deliberately proposes both real occurrences of the repeated assertion.
  if (caseNumber === 8) claims.unshift({ ...claims[0], segmentIds: ["s2"] });
  const untrustedOutput = providerOutputSchema.parse({ claims, limitExceeded: false });

  const provider = vi.fn().mockResolvedValue({ untrustedOutput });
  const result = await verifyContent({ content, inputOrigin: "text" }, provider);
  expect(provider).toHaveBeenCalledOnce();
  expect(result.claims).toEqual(expected.map(({ originalText, topic, status, explanation, criterionIds }) => {
    const start = content.indexOf(originalText);
    return expect.objectContaining({
      id: `claim-${start}-${start + originalText.length}`,
      originalText, topic, status,
      unsupportedReason: explanation === "contradicted" ? "contradicted" : null,
      evidenceIds: criterionIds.length > 0 ? [source.id] : [],
    });
  }));
  expect([result.summary.unsupportedPercentage, result.summary.coveragePercentage]).toEqual(percentages);
  expect(result.evidenceVersion).toBe(projection.evidenceVersion);
  if (caseNumber === 3) {
    expect(result.claims[0].explanation).toBe(
      `Hay respaldo para la idea principal en un ámbito más limitado. ${red.statement} ${red.explanation} ${red.limitations}`,
    );
  }
});
