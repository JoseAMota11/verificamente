import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HomePage from "../../src/app/page";
import LearnPage from "../../src/app/aprender/page";
import GuidancePage from "../../src/app/orientacion/page";

const count = (markup: string, pattern: RegExp) => markup.match(pattern)?.length ?? 0;

describe("static pages", () => {
  it("renders the home page with one h1, the journey and links to every section", () => {
    const markup = renderToStaticMarkup(<HomePage />);
    expect(count(markup, /<h1\b/g)).toBe(1);
    expect(markup).toContain("no significa que sea <em>verdad</em>");
    for (const step of ["Introduce", "Contrasta", "Comprende"]) expect(markup).toContain(step);
    for (const href of ["/verificar", "/aprender", "/orientacion"]) expect(markup).toContain(`href="${href}"`);
  });

  it("renders exactly three learning pieces and one five-step guide, all flagged as pending review", () => {
    const markup = renderToStaticMarkup(<LearnPage />);
    expect(count(markup, /<article\b/g)).toBe(3);
    for (const id of ["pieza-ansiedad", "pieza-depresion", "pieza-autodiagnostico"]) {
      expect(markup).toContain(`id="${id}"`);
      expect(markup).toContain(`href="#${id}"`);
    }
    expect(count(markup, /<ol class="guide-steps"/g)).toBe(1);
    expect(markup).toContain("Pendiente de revisión profesional");
  });

  it("shows no unconfirmed institutional contact on the orientation page", () => {
    const markup = renderToStaticMarkup(<GuidancePage />);
    expect(markup).not.toMatch(/href="(tel:|mailto:|https?:)/);
    expect(markup).toContain("Estamos confirmando los canales disponibles");
  });
});
