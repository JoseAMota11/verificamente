import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { VerificationView, type DeskState } from "../../src/components/verification/VerificationDesk";
import { browserResult } from "../fixtures/analysis/browser-results";

const noop = () => {};
const render = (state: DeskState, platform: "tiktok" | "instagram" | "whatsapp" = "tiktok", value = "") =>
  renderToStaticMarkup(
    <VerificationView
      state={state}
      platform={platform}
      value={value}
      onPlatformChange={noop}
      onValueChange={noop}
      onSubmit={noop}
      examples={[]}
      onExample={noop}
      onCancel={noop}
      onReset={noop}
      onRetry={noop}
    />,
  );


describe("VerificationView states", () => {
  it("initial: labelled form with three platforms, honest empty inventory, demo notice and no result", () => {
    const markup = render({ kind: "idle" });
    expect(markup).toContain('<label class="qt" for="entrada">Pega el enlace del video</label>');
    expect(markup.match(/type="radio"/g)).toHaveLength(3);
    expect(markup).toContain("Modo demostración.");
    expect(markup).toContain("Todavía no hay ejemplos revisados disponibles.");
    expect(markup).not.toContain("Lo que encontramos");
  });

  it("WhatsApp uses a labelled textarea", () => {
    expect(render({ kind: "idle" }, "whatsapp")).toMatch(/<textarea[^>]*id="entrada"/);
  });

  it("invalid: summary links to the field, which is marked invalid and described by the error", () => {
    const markup = render({ kind: "invalid", message: "Este enlace no es de TikTok." }, "tiktok", "https://x.y");
    expect(markup).toContain('<a href="#entrada">Este enlace no es de TikTok.</a>');
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-describedby="entrada-ayuda entrada-error"');
  });

  it("processing: status role, disabled controls and no fabricated progress figure", () => {
    const markup = render({ kind: "processing" }, "tiktok", "https://www.tiktok.com/@a/video/1");
    expect(markup).toContain('role="status"');
    expect(markup).toMatch(/<button class="btn" type="submit" disabled="">Analizando/);
    expect(markup).not.toMatch(/\d+\s?%/);
  });

  it("unavailable and error: explain the state and keep recovery actions", () => {
    expect(render({ kind: "unavailable" })).toContain("No podemos analizar este contenido");
    const error = render({ kind: "error", message: "El servicio de análisis no está disponible por ahora." });
    expect(error).toContain("No pudimos completar el análisis");
    expect(error).toContain("Intentar de nuevo");
  });

  it("result: score and coverage from the response, map lanes, table and trusted links", () => {
    const result = browserResult("mixed");
    const markup = render({ kind: "result", result });
    expect(markup).toContain("Ejemplo preparado · demo");
    expect(markup).toContain("de las afirmaciones evaluadas no tienen respaldo, según los criterios utilizados.");
    expect(markup).toContain("Catálogo científico · Versión académica 1");
    expect(markup.match(/<li class="lane"/g)).toHaveLength(4);
    expect(markup.match(/<article class="claim"/g)).toHaveLength(result.summary.totalClaims);
    expect(markup).toContain("<caption");
    expect(markup).toContain('href="https://example.org/browser-synthetic-library" target="_blank" rel="noopener noreferrer"');
    expect(markup).toContain("&lt;img");
  });

  it("all insufficient: N/D is distinct from 0 % and coverage is 0 %", () => {
    const markup = render({ kind: "result", result: browserResult("all-insufficient") });
    expect(markup).toContain('<p class="big-figure nd">N/D</p>');
    expect(markup).toContain("Cobertura: 0 %");
    expect(markup).toContain("N/D no equivale a 0 %");
    expect(markup).toContain("Afirmaciones evaluadas: 0");
    expect(markup).toContain("lanes-only");
  });

  it("no claims: dedicated panel with N/D values, not an empty result", () => {
    const markup = render({ kind: "result", result: browserResult("no-evaluable-claims") }, "whatsapp");
    expect(markup).toContain("No encontramos afirmaciones verificables");
    expect(markup).toContain("Porcentaje sin respaldo: N/D · Cobertura: N/D");
    expect(markup).toContain("El análisis puede pasar por alto afirmaciones o su contexto.");
    expect(markup).toContain("Ejemplo preparado · demo");
    expect(markup).toContain('<a href="/orientacion">orientación profesional</a>');
    expect(markup).not.toContain("Mapa de afirmaciones");
  });
});
