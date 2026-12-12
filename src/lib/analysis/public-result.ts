import "server-only";
import type { AnalysisResult, PublicAnalysisResult } from "../../types/analysis";
import { catalogRevision } from "../evidence/revisions";

/**
 * The only shape of a result that leaves the server. Every object is rebuilt field by field, at every level,
 * so a field added to an internal result stays private until it is copied here. Scientific content is passed
 * through unchanged. A catalog with no registered public revision is refused rather than exposed by digest.
 */
export function toPublicResult(result: AnalysisResult): PublicAnalysisResult {
  const { status, mode, inputOrigin, summary, claims, sources, evidenceVersion, evidencePolicy, transcript } = result;
  const revision = catalogRevision(evidenceVersion);
  if (!revision) throw new Error("Unregistered catalog revision");
  return {
    status, mode, inputOrigin, catalogRevision: revision,
    ...(evidencePolicy ? { evidencePolicy } : {}),
    summary: {
      totalClaims: summary.totalClaims,
      evaluatedClaims: summary.evaluatedClaims,
      supported: summary.supported,
      partial: summary.partial,
      unsupported: summary.unsupported,
      insufficientEvidence: summary.insufficientEvidence,
      unsupportedPercentage: summary.unsupportedPercentage,
      coveragePercentage: summary.coveragePercentage,
    },
    sources: sources.map(({ id, title, organization, url, publishedAt, updatedAt }) => ({
      id, title, organization, url,
      ...(publishedAt ? { publishedAt } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    })),
    claims: claims.map(({ id, originalText, topic, status, unsupportedReason, explanation, evidenceIds, citations }) => ({
      id, originalText, topic, status, unsupportedReason, explanation, evidenceIds: [...evidenceIds],
      ...(citations ? {
        citations: citations.map(({ sourceId, relevantSection }) => ({
          sourceId, ...(relevantSection ? { relevantSection } : {}),
        })),
      } : {}),
    })),
    ...(transcript ? { transcript: { content: transcript.content } } : {}),
  };
}
