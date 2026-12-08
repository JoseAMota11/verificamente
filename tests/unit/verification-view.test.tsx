import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { VerificationView, type DeskState } from "../../src/components/verification/VerificationDesk";
import { illustrativeExamples } from "../../src/data/illustrative-results";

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
      onExample={noop}
      onReset={noop}
      onRetry={noop}
    />,
  );
const [mixed, insufficient, noClaims] = illustrativeExamples;

describe("VerificationView states", () => {
  it("initial: labelled form with three platforms, examples, demo notice and no result", () => {
    const markup = render({ kind: "idle" });
    expect(markup).toContain('<label class="qt" for="entrada">Pega el enlace del video</label>');
    expect(markup.match(/type="radio"/g)).toHaveLength(3);
    expect(markup).toContain("Modo demostración.");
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
    const error = render({ kind: "error" });
    expect(error).toContain("No pudimos completar el análisis");
    expect(error).toContain("Intentar de nuevo");
  });

  it("result: illustrative notice, 50 % with denominator, coverage, map lanes, table and five claims", () => {
    const markup = render({ kind: "result", example: mixed });
    expect(markup).toContain("Contenido ilustrativo para revisar el diseño");
    expect(markup).toContain('<p class="big-figure">50<small>%</small></p>');
    expect(markup).toContain("de las afirmaciones evaluadas no tienen respaldo, según los criterios utilizados.");
    expect(markup).toContain("Cobertura: 80 %");
    expect(markup).toContain("4 de 5 afirmaciones pudieron evaluarse");
    expect(markup.match(/<li class="lane"/g)).toHaveLength(4);
    expect(markup.match(/<article class="claim"/g)).toHaveLength(5);
    expect(markup).toContain("<caption");
    expect(markup).toContain("Contradicha por la evidencia consultada");
    expect(markup).not.toMatch(/href="https?:/);
  });

  it("all insufficient: N/D is distinct from 0 % and coverage is 0 %", () => {
    const markup = render({ kind: "result", example: insufficient });
    expect(markup).toContain('<p class="big-figure nd">N/D</p>');
    expect(markup).toContain("Cobertura: 0 %");
    expect(markup).toContain("N/D no equivale a 0 %");
    expect(markup).toContain("lanes-only");
  });

  it("no claims: dedicated panel with N/D values, not an empty result", () => {
    const markup = render({ kind: "result", example: noClaims }, "whatsapp");
    expect(markup).toContain("No encontramos afirmaciones verificables");
    expect(markup).toContain("Porcentaje sin respaldo: N/D · Cobertura: N/D");
    expect(markup).toContain("Contenido ilustrativo");
    expect(markup).not.toContain("Mapa de afirmaciones");
  });
});
