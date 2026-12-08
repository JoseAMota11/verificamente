import type { AnalysisResult, ClaimStatus } from "../../../src/types/analysis";
import referenceCases from "../evidence/reference-cases.json" with { type: "json" };

const source = {
  id: "browser-synthetic-library",
  title: "Inventario de prueba",
  organization: "Biblioteca de prueba",
  url: "https://example.org/browser-synthetic-library",
};

// Browser interception and component rendering only. Retain the independent E02 arithmetic oracles.
export function browserResult(id: string): AnalysisResult {
  const fixture = referenceCases.cases.find((entry) => entry.id === id);
  if (!fixture) throw new Error(`Missing synthetic test case: ${id}`);
  return {
    status: "completed",
    mode: "demo",
    inputOrigin: "text",
    summary: fixture.expected,
    evidenceVersion: referenceCases.evidenceVersion,
    sources: fixture.expected.evaluatedClaims ? [source] : [],
    claims: fixture.claims.map((claim, index) => ({
      id: claim.id,
      originalText: index === 0 ? "<img src=x onerror=alert(1)>" : claim.originalText,
      status: claim.status as ClaimStatus,
      unsupportedReason: claim.unsupportedReason as AnalysisResult["claims"][number]["unsupportedReason"],
      topic: "anxiety",
      explanation: "Explicación sintética de prueba.",
      evidenceIds: claim.status === "INSUFFICIENT_EVIDENCE" ? [] : [source.id],
    })),
  };
}
