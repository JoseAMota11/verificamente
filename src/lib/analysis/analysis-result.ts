import { analysisResultSchema, type AnalysisResult, type SourceReference } from "../../types/analysis";
import type { loadApprovedEvidence } from "../evidence/catalog";
import { scoreClaims } from "./scoring";

type ResultClaims = Pick<AnalysisResult, "mode" | "inputOrigin" | "claims">;
type ApprovedEvidence = ReturnType<typeof loadApprovedEvidence>;

/** Resolve validated criterion IDs into result source IDs and compute the summary. */
export function buildAnalysisResult(result: ResultClaims, evidence: ApprovedEvidence): AnalysisResult | null {
  const sourcesById = new Map(evidence.sources.map((source) => [source.id, source]));
  const criteriaById = new Map(evidence.criteria.map((criterion) => [criterion.id, criterion]));
  const sources = new Map<string, SourceReference>();
  const claims: AnalysisResult["claims"] = [];

  for (const claim of result.claims) {
    const sourceIds = new Set<string>();
    for (const id of claim.evidenceIds) {
      const criterion = criteriaById.get(id);
      if (criterion?.topic !== claim.topic) return null;
      for (const sourceId of criterion.sourceIds) {
        const source = sourcesById.get(sourceId);
        if (!source) return null;
        const { id, title, organization, url } = source;
        sources.set(id, { id, title, organization, url });
        sourceIds.add(id);
      }
    }
    claims.push({ ...claim, evidenceIds: [...sourceIds] });
  }

  const parsed = analysisResultSchema.safeParse({
    status: "completed",
    mode: result.mode,
    inputOrigin: result.inputOrigin,
    claims,
    sources: [...sources.values()],
    summary: scoreClaims(claims),
    evidenceVersion: evidence.evidenceVersion,
  });
  return parsed.success ? parsed.data : null;
}
