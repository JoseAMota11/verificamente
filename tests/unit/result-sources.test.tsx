import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResultView, consolidateSources } from "../../src/components/results/ResultView";
import type { AnalysisResult } from "../../src/types/analysis";

// Synthetic presentation data only; not an analysis of any content.
const src = (id: string) => ({ id, title: `Fuente ${id}`, organization: "Org de prueba", url: `https://example.org/${id}` });
const claim = (id: string, status: AnalysisResult["claims"][number]["status"], evidenceIds: string[]) => ({
  id, originalText: `Texto ${id}`, topic: "anxiety" as const, status,
  unsupportedReason: status === "UNSUPPORTED" ? ("contradicted" as const) : null,
  explanation: `Explicación ${id}`, evidenceIds,
});
const summary = { totalClaims: 3, evaluatedClaims: 2, supported: 1, partial: 0, unsupported: 1, insufficientEvidence: 1, unsupportedPercentage: 50, coveragePercentage: 66.7 };
const result: AnalysisResult = {
  status: "completed", mode: "demo", inputOrigin: "text", summary, evidenceVersion: "v-test",
  sources: [src("a"), src("b"), src("orphan")],
  claims: [claim("c1", "SUPPORTED", ["a"]), claim("c2", "UNSUPPORTED", ["a", "b"]), claim("c3", "INSUFFICIENT_EVIDENCE", [])],
};

describe("evidence transparency", () => {
  it("deduplicates sources and keeps claim traceability, excluding unassociated sources", () => {
    const entries = consolidateSources(result);
    expect(entries.map((entry) => [entry.source.id, entry.claims])).toEqual([["a", [0, 1]], ["b", [1]]]);
  });

  it("renders claim-level and consolidated sources with safe links and honest missing evidence", () => {
    const markup = renderToStaticMarkup(<ResultView result={result} platform="whatsapp" onReset={() => {}} />);
    expect(markup).toContain("Fuentes utilizadas en este análisis");
    expect(markup).not.toContain("orphan");
    expect(markup).toContain("Sin fuente: esta afirmación no se asoció a un criterio del catálogo.");
    expect(markup).toContain("Texto c1");
    expect(markup).toContain("Explicación c2");
    expect(markup.match(/href="https:\/\/example\.org\/a"/g)).toHaveLength(3); // two claims + consolidated list
    for (const [tag] of markup.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) expect(tag).toContain('rel="noopener noreferrer"');
  });

  it("keeps different sections on the originating claims and combines them under one consolidated source", () => {
    const withSections: AnalysisResult = {
      ...result, mode: "ai", evidencePolicy: "academic-demonstration-v1",
      sources: [{ ...src("a"), publishedAt: "2025-01-01" }, { ...src("b"), updatedAt: "2025-02-01" }],
      claims: result.claims.map((item, index) => ({
        ...item,
        citations: index === 0 ? [
          { sourceId: "a", criterionId: "test-one", relevantSection: "Panorama general" },
          { sourceId: "a", criterionId: "test-two", relevantSection: "Panorama general" },
        ] : index === 1 ? [
          { sourceId: "a", criterionId: "test-three", relevantSection: "Diagnóstico y tratamiento" },
          { sourceId: "b", criterionId: "test-four" },
        ] : [],
      })),
    };
    expect([...consolidateSources(withSections)[0].sections]).toEqual(["Panorama general", "Diagnóstico y tratamiento"]);
    const markup = renderToStaticMarkup(<ResultView result={withSections} platform="whatsapp" onReset={() => {}} />);
    const [, first, second, , consolidated] = markup.split(/<article class="claim"|<section class="claims" aria-labelledby="sources-title"/);
    expect(first).toContain("Panorama general");
    expect(first).not.toContain("Diagnóstico y tratamiento");
    expect(second).toContain("Diagnóstico y tratamiento");
    expect(second).not.toContain("Panorama general");
    expect(consolidated).toContain("Publicado 2025-01-01 · Panorama general · Diagnóstico y tratamiento");
    expect(consolidated).toContain("Actualizado 2025-02-01");
    expect(consolidated.match(/href="https:\/\/example\.org\/a"/g)).toHaveLength(1);
    expect(markup).toContain("Demostración académica con IA");
  });

  it("shows no sources when no claim is associated with evidence", () => {
    const none: AnalysisResult = { ...result, sources: [], claims: [claim("c3", "INSUFFICIENT_EVIDENCE", [])] };
    const markup = renderToStaticMarkup(<ResultView result={none} platform="whatsapp" onReset={() => {}} />);
    expect(markup).toContain("no hay fuentes que mostrar");
  });
});
