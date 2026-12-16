import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HomePage from "../../src/app/page";
import LearnPage from "../../src/app/aprender/page";
import { educationDisclaimer, guide, pieces } from "../../src/content/education";
import { loadEvidenceCatalog } from "../../src/lib/evidence/catalog";
import GuidancePage from "../../src/app/orientacion/page";

const count = (markup: string, pattern: RegExp) => markup.match(pattern)?.length ?? 0;

describe("static pages", () => {
  it.each([HomePage, LearnPage, GuidancePage])("keeps provider and tool names out of rendered page copy", (Page) => {
    const visible = renderToStaticMarkup(<Page />).replace(/<[^>]+>/g, " ");
    expect(visible).not.toMatch(/groq|gemini|whisper|gpt[- ]?oss|yt-dlp|gallery-dl|ffmpeg/i);
  });

  it("renders the home page with one h1, the journey and links to every section", () => {
    const markup = renderToStaticMarkup(<HomePage />);
    expect(count(markup, /<h1\b/g)).toBe(1);
    expect(markup).toContain("no significa que sea <em>verdad</em>");
    for (const step of ["Introduce", "Contrasta", "Comprende"]) expect(markup).toContain(step);
    for (const href of ["/casos", "/fuentes", "/verificar", "/aprender", "/orientacion"]) expect(markup).toContain(`href="${href}"`);
  });

  it("renders exactly three learning pieces and one five-step guide, all flagged as pending review", () => {
    const markup = renderToStaticMarkup(<LearnPage />);
    expect(count(markup, /<article\b/g)).toBe(3);
    for (const id of ["pieza-ansiedad", "pieza-depresion", "pieza-autodiagnostico"]) {
      expect(markup).toContain(`id="${id}"`);
      expect(markup).toContain(`href="#${id}"`);
    }
    expect(count(markup, /<ol class="guide-steps"/g)).toBe(1);
    expect(markup).toContain(educationDisclaimer);
    expect(count(markup, /fines educativos e informativos/g)).toBe(1);
    expect(count(markup, /Sin revisión profesional/g)).toBe(1);
    expect(markup).toContain("Actualizado el 10 de octubre de 2024");
    expect(markup).not.toContain("Publicado el 10 de octubre de 2024");
    expect(markup).not.toMatch(/aprobad[oa] por (un|una) profesional/i);
    expect(count(markup, /<li><div><h3>/g)).toBe(5);
    // every external link is safe and comes from the verified catalog
    const links = [...markup.matchAll(/<a class="small" href="([^"]+)" target="_blank" rel="([^"]+)"/g)];
    expect(links.length).toBe(4);
    const catalogUrls = new Set(loadEvidenceCatalog().sources.map((source) => source.url));
    for (const [, href, rel] of links) {
      expect(catalogUrls.has(href)).toBe(true);
      expect(rel).toBe("noopener noreferrer");
    }
  });

  it("only cites catalog sources from the education content", () => {
    const ids = new Set(loadEvidenceCatalog().sources.map((source) => source.id));
    expect(pieces).toHaveLength(3);
    expect(guide).toHaveLength(5);
    for (const piece of pieces) {
      expect(piece.sourceIds.length).toBeGreaterThan(0);
      for (const id of piece.sourceIds) expect(ids.has(id)).toBe(true);
    }
  });

  it("shows no unconfirmed institutional contact on the orientation page", () => {
    const markup = renderToStaticMarkup(<GuidancePage />);
    expect(markup).not.toMatch(/href="(tel:|mailto:)/);
    expect(markup).not.toMatch(/\b(809|829|849)[-\s]?\d{3}/);
    const hrefs = [...markup.matchAll(/href="(https?:[^"]+)"/g)].map((match) => match[1]);
    expect(hrefs).toEqual([
      "https://oasis.intec.edu.do/salud-y-bienestar/descubrimiento-emocional",
      "https://presidencia.gob.do/noticias/presidente-abinader-encabeza-presentacion-de-avances-en-salud-mental-nivel-nacional-y-se",
    ]);
    expect(count(markup, /rel="noopener noreferrer"/g)).toBe(2);
    expect(markup).toContain("OASIS — Descubrimiento Emocional");
    expect(markup).toContain("811");
    expect(markup).toContain("No confirmamos su disponibilidad");
    expect(markup).toContain("no ha sido confirmado de forma independiente");
    expect(markup).toContain("no es un");
    expect(markup).toContain("contacta a los servicios de emergencia de tu localidad");
  });
});
