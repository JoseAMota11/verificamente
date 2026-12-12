import { analysisResultSchema } from "../../types/analysis-internal.ts";
import type { AnalysisResult, SourceReference } from "../../types/analysis.ts";
import type { EvidencePolicy, loadApprovedEvidence } from "../evidence/catalog";
import { scoreClaims } from "./scoring.ts";

type ResultClaims = Pick<AnalysisResult, "mode" | "inputOrigin" | "claims">;
type EvidenceProjection = ReturnType<typeof loadApprovedEvidence>;

/** Resolve validated criterion IDs into result source IDs and compute the summary. */
export function buildAnalysisResult(
  result: ResultClaims, evidence: EvidenceProjection, evidencePolicy: EvidencePolicy = "professionally-approved-v1",
): AnalysisResult | null {
  const sourcesById = new Map(evidence.sources.map((source) => [source.id, source]));
  const criteriaById = new Map(evidence.criteria.map((criterion) => [criterion.id, criterion]));
  const sources = new Map<string, SourceReference>();
  const claims: AnalysisResult["claims"] = [];

  for (const claim of result.claims) {
    const sourceIds = new Set<string>();
    const citations: NonNullable<AnalysisResult["claims"][number]["citations"]> = [];
    for (const id of claim.evidenceIds) {
      const criterion = criteriaById.get(id);
      if (criterion?.topic !== claim.topic) return null;
      for (const sourceId of criterion.sourceIds) {
        const source = sourcesById.get(sourceId);
        if (!source) return null;
        const { id, title, organization, url, publishedAt, updatedAt } = source;
        sources.set(id, { id, title, organization, url,
          ...(publishedAt ? { publishedAt } : {}),
          ...(updatedAt ? { updatedAt } : {}),
        });
        sourceIds.add(id);
        // A criterion with several sources may name a section in only one of them.
        const relevantSection = criterion.sourceIds.length === 1
          || source.relevantSection.split(";").some((section) => section.trim() === criterion.relevantSection)
          ? criterion.relevantSection : undefined;
        citations.push({ criterionId: criterion.id, sourceId,
          ...(relevantSection ? { relevantSection } : {}),
        });
      }
    }
    claims.push({ ...claim, evidenceIds: [...sourceIds], ...(citations.length > 0 ? { citations } : {}) });
  }

  const parsed = analysisResultSchema.safeParse({
    status: "completed",
    mode: result.mode,
    inputOrigin: result.inputOrigin,
    claims,
    sources: [...sources.values()],
    summary: scoreClaims(claims),
    evidenceVersion: evidence.evidenceVersion,
    evidencePolicy,
  });
  return parsed.success ? parsed.data : null;
}
