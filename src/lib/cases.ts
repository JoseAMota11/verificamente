import "server-only";
import { analysisCases, type AnalysisCase, type CaseClaim } from "../content/cases.ts";
import { loadPublicCatalog, type PublicCriterion, type PublicSource } from "./evidence/public-sources.ts";
import { scoreClaims } from "./analysis/scoring.ts";

export const caseClaims = (entry: AnalysisCase) => entry.segments.filter((segment): segment is CaseClaim => segment.kind === "claim");

export const findCase = (slug: string) => analysisCases.find((entry) => entry.slug === slug);

/** A case joined with the catalog records it names. An unknown reference fails the build instead of rendering. */
export function resolveCase(entry: AnalysisCase) {
  const { sources, criteria, revision } = loadPublicCatalog();
  const byId = new Map(criteria.map((criterion) => [criterion.id, criterion]));
  const lookup = (id: string): PublicCriterion => {
    const criterion = byId.get(id);
    if (!criterion) throw new Error(`Unknown criterion ${id} in case ${entry.slug}`);
    return criterion;
  };
  const claims = caseClaims(entry).map((claim) => ({
    ...claim,
    criteria: claim.criterionIds.map(lookup),
    related: (claim.relatedIds ?? []).map(lookup),
  }));
  const reading = (entry.readingIds ?? []).map(lookup);
  const used = new Set([...claims.flatMap((claim) => [...claim.criteria, ...claim.related]), ...reading].flatMap(({ sourceIds }) => sourceIds));
  return {
    revision,
    claims,
    reading,
    summary: scoreClaims(claims),
    sources: sources.filter(({ id }) => used.has(id)) as PublicSource[],
  };
}

/** Cases whose conclusions, limits or further reading rest on a source. */
export function casesCiting(sourceId: string) {
  return analysisCases.filter((entry) => resolveCase(entry).sources.some(({ id }) => id === sourceId));
}
