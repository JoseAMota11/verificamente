// Academic presentation: prepared cases, public bibliography and navigation integrity.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import CasePage, { generateStaticParams } from "@/app/casos/[slug]/page";
import CasesPage from "@/app/casos/page";
import SourcesPage from "@/app/fuentes/page";
import HomePage from "@/app/page";
import { Tally } from "@/components/cases/status";
import { primaryNav } from "@/components/layout/navigation";
import { analysisCases } from "@/content/cases";
import { sourceNotes } from "@/content/source-notes";
import academic from "@/data/examples/academic.json";
import catalogData from "@/data/evidence/academic-2/catalog.json";
import { caseClaims, resolveCase } from "@/lib/cases";
import { loadAcademicEvidence } from "@/lib/evidence/catalog";
import { loadPublicCatalog } from "@/lib/evidence/public-sources";

vi.mock("server-only", () => ({}));

const { sources, criteria } = loadPublicCatalog();
const criteriaById = new Map(criteria.map((criterion) => [criterion.id, criterion]));
const visible = (markup: string) => markup.replace(/<[^>]+>/g, " ");
const casePage = async (slug: string) => renderToStaticMarkup(await CasePage({ params: Promise.resolve({ slug }) }));

describe("navigation", () => {
  it("offers the six destinations in the presentation order", () => {
    expect(primaryNav.map(({ href, label }) => [label, href])).toEqual([
      ["Inicio", "/"], ["Verificar", "/verificar"], ["Casos de análisis", "/casos"],
      ["Fuentes científicas", "/fuentes"], ["Aprende", "/aprender"], ["Orientación", "/orientacion"],
    ]);
  });
});

describe("prepared cases", () => {
  it("has four to six uniquely addressed cases", () => {
    expect(analysisCases.length).toBeGreaterThanOrEqual(4);
    expect(analysisCases.length).toBeLessThanOrEqual(6);
    expect(new Set(analysisCases.map(({ slug }) => slug)).size).toBe(analysisCases.length);
    expect(generateStaticParams()).toEqual(analysisCases.map(({ slug }) => ({ slug })));
  });

  it.each(analysisCases.map((entry) => [entry.slug, entry] as const))("%s cites only evaluable criteria of its topic", (_, entry) => {
    for (const claim of caseClaims(entry)) {
      for (const id of [...claim.criterionIds, ...(claim.relatedIds ?? [])]) {
        expect(criteriaById.get(id), id).toMatchObject({ evaluable: true, topic: entry.topic });
      }
      // A conclusion needs evidence; an abstention never cites a criterion as if it decided the claim.
      if (claim.status === "INSUFFICIENT_EVIDENCE") expect(claim.criterionIds).toEqual([]);
      else expect(claim.criterionIds.length).toBeGreaterThan(0);
      expect(claim.reason !== undefined).toBe(claim.status === "UNSUPPORTED");
    }
    for (const id of entry.readingIds ?? []) expect(criteriaById.get(id)?.evaluable).toBe(false);
  });

  it("shows every kind of conclusion and counts claims with the production scoring", () => {
    const statuses = new Set(analysisCases.flatMap((entry) => caseClaims(entry).map(({ status }) => status)));
    expect([...statuses].sort()).toEqual(["INSUFFICIENT_EVIDENCE", "PARTIAL", "SUPPORTED", "UNSUPPORTED"]);
    for (const entry of analysisCases) {
      expect(resolveCase(entry).summary.totalClaims).toBe(caseClaims(entry).length);
    }
  });

  it.each([
    ["Si sientes palpitaciones, seguro es ansiedad.", "anxiety-physical"],
    ["Si ya no disfrutas tu pasatiempo favorito, tienes depresión.", "depression-interest"],
  ])("treats an isolated symptom as insufficient for a diagnosis: %s", (text, related) => {
    const claim = analysisCases.flatMap(caseClaims).find((entry) => entry.text === text)!;
    expect(claim).toMatchObject({ status: "INSUFFICIENT_EVIDENCE", criterionIds: [], relatedIds: [related] });
    expect(claim.reason).toBeUndefined();
    expect(claim.explanation).toContain("diagnóstico");
  });

  // EVIDENCE_METHODOLOGY §4: a supported core with a scope the evidence does not reach is PARTIAL, not contradicted.
  it("keeps the universal therapy claim as partially supported", () => {
    const claim = analysisCases.flatMap(caseClaims).find(({ text }) => text.includes("todos los trastornos"))!;
    expect(claim).toMatchObject({ status: "PARTIAL", criterionIds: ["anxiety-cbt"] });
    expect(claim.reason).toBeUndefined();
    expect(claim.wording).toContain("no demuestra eficacia en cada uno");
  });

  it("counts the two reclassified cases from their claims", () => {
    const counts = (slug: string) => resolveCase(analysisCases.find((entry) => entry.slug === slug)!).summary;
    expect(counts("palpitaciones")).toMatchObject({ totalClaims: 3, supported: 2, unsupported: 0, insufficientEvidence: 1 });
    expect(counts("perdida-de-interes")).toMatchObject({ totalClaims: 3, supported: 1, unsupported: 0, insufficientEvidence: 2 });
  });

  it("carries over every earlier academic example with the same conclusion and criteria", () => {
    const claims = analysisCases.flatMap(caseClaims);
    for (const example of academic.examples.flatMap(({ claims: list }) => list)) {
      expect(claims.find(({ text }) => text === example.originalText), example.originalText)
        .toMatchObject({ status: example.status, criterionIds: example.criterionIds });
    }
  });

  it.each(analysisCases.map(({ slug }) => slug))("%s renders as a prepared demonstration with traceable references", async (slug) => {
    const markup = await casePage(slug);
    expect(markup).toContain("Demostración educativa preparada");
    expect(markup).toContain("no es un análisis en vivo");
    expect(markup.match(/<h1\b/g)).toHaveLength(1);
    expect(visible(markup)).not.toContain("%");
    const links = [...markup.matchAll(/href="\/fuentes#(fuente|criterio)-([a-z0-9-]+)"/g)];
    expect(links.length).toBeGreaterThan(0);
    for (const [, kind, id] of links) {
      expect(kind === "fuente" ? sources.some((source) => source.id === id) : criteriaById.has(id), id).toBe(true);
    }
  });

  it("lists every case in the library as prepared, not generated", () => {
    const markup = renderToStaticMarkup(<CasesPage />);
    for (const { slug } of analysisCases) expect(markup).toContain(`href="/casos/${slug}"`);
    expect(markup).toContain("No son resultados generados en vivo");
  });
});

describe("case tallies", () => {
  const tally = (count: number) => visible(renderToStaticMarkup(
    <Tally summary={{
      totalClaims: count * 4, evaluatedClaims: count * 3, supported: count, partial: count, unsupported: count,
      insufficientEvidence: count, unsupportedPercentage: null, coveragePercentage: null,
    }} />,
  )).replace(/\s+/g, " ").trim();

  it("agrees with the count for every kind of conclusion", () => {
    expect(tally(0)).toBe("");
    expect(tally(1)).toBe("1 respaldada 1 parcialmente respaldada 1 sin respaldo 1 con evidencia insuficiente");
    expect(tally(2)).toBe("2 respaldadas 2 parcialmente respaldadas 2 sin respaldo 2 con evidencia insuficiente");
  });

  it("agrees in the sentence about how many claims could be evaluated", async () => {
    expect(visible(await casePage("perdida-de-interes")).replace(/\s+/g, " ")).toContain("Se pudo evaluar 1 de 3");
    expect(visible(await casePage("palpitaciones")).replace(/\s+/g, " ")).toContain("Se pudieron evaluar 2 de 3");
  });
});

describe("scientific bibliography", () => {
  const markup = renderToStaticMarkup(<SourcesPage />);

  it("lists every catalog source once, with its own URL and a public note", () => {
    expect(sources.map(({ id }) => id)).toEqual(catalogData.sources.map(({ id }) => id));
    expect(Object.keys(sourceNotes).sort()).toEqual(catalogData.sources.map(({ id }) => id).sort());
    for (const source of sources) {
      expect(markup.split(`id="fuente-${source.id}"`)).toHaveLength(2);
      expect(markup).toContain(`href="${source.url}"`);
      expect(source.apa.text).toContain(source.url);
      expect(source.apa.title.toLowerCase()).toBe(source.title.toLowerCase());
    }
    for (const { id } of catalogData.criteria) expect(markup.split(`id="criterio-${id}"`)).toHaveLength(2);
  });

  it("never dates a reference beyond what the catalog records", () => {
    for (const source of sources) {
      const note = sourceNotes[source.id];
      if (note.revisedYear) expect(source.limitations).toContain(String(note.revisedYear));
      if (note.reportNumber) expect(source.limitations).toContain(note.reportNumber);
      if (!source.publishedAt && !source.updatedAt && !note.revisedYear && !note.pageUpdate) {
        expect(source.apa.text).toContain("(s. f.)");
        expect(source.dating).toBeNull();
      }
    }
  });

  it("dates the NCCIH reference from its official page, leaving the catalog undated", () => {
    const nccih = sources.find(({ id }) => id === "nccih-anxiety-complementary")!;
    expect(nccih).toMatchObject({ publishedAt: null, dating: { label: "Actualizado", value: "septiembre de 2024", year: 2024 } });
    expect(nccih.apa.text).toContain("(2024, septiembre). ");
    expect(nccih.apa.text).not.toMatch(/s\. f\.|Recuperado/);
  });

  it("separates verifier evidence from educational support and claims no professional review", () => {
    expect(sources.filter((source) => source.usedByVerifier).map(({ id }) => id).sort())
      .toEqual(["nccih-anxiety-complementary", "nimh-gad", "who-anxiety", "who-depression"]);
    expect(criteria.filter(({ approved }) => approved)).toEqual([]);
    expect(markup).toContain("Borrador sin revisión profesional");
    expect(markup.indexOf('id="fuente-nimh-depression"')).toBeGreaterThan(markup.indexOf('id="apoyo"'));
    expect(markup).not.toMatch(/oasis\.intec|presidencia\.gob/);
  });

  it("keeps every criterion of the earlier revision unchanged inside the current one", () => {
    const current = new Map(catalogData.criteria.map((criterion) => [criterion.id, criterion.statement]));
    for (const { id, statement } of loadAcademicEvidence().criteria) expect(current.get(id)).toBe(statement);
  });
});

describe("public copy", () => {
  it("keeps provider names out of the new pages and does not advertise live verification", async () => {
    const pages = [
      renderToStaticMarkup(<HomePage />), renderToStaticMarkup(<CasesPage />), renderToStaticMarkup(<SourcesPage />),
      ...await Promise.all(analysisCases.map(({ slug }) => casePage(slug))),
    ];
    for (const page of pages) {
      expect(visible(page)).not.toMatch(/groq|gemini|whisper|gpt[- ]?oss|yt-dlp|gallery-dl|ffmpeg/i);
      expect(visible(page)).not.toMatch(/análisis en vivo disponible|verifica tu video|validado clínicamente|avalad[oa] por/i);
    }
  });
});
