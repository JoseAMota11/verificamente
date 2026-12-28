// E05-E8.2: error transparency, mode accuracy, result metadata, transcript presentation and responsible use.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CatalogRevision } from "@/components/results/CatalogRevision";
import { TranscriptDisclosure } from "@/components/results/TranscriptDisclosure";
import { VerificationDesk, VerificationView, type DeskState } from "@/components/verification/VerificationDesk";
import { failureGuidance, withoutEnrollment } from "@/lib/analysis/failure-guidance";
import { publicErrorCategorySchema } from "@/types/analysis";
import * as publicLimits from "@/lib/media/public-limits";
import { describeLiveAnalysis } from "@/lib/analysis/live-mode";
import { ACQUISITION_DEADLINE_MS, GEMINI_MAX_MEDIA_BYTES, MAX_MEDIA_BYTES, MAX_MEDIA_DURATION_SECONDS } from "@/lib/media/limits";
import type { LiveAnalysis, Platform, PublicAnalysisResult } from "@/types/analysis";
import { failureReasonSchema, type FailureReason } from "@/types/analysis-internal";
import { browserResult } from "../fixtures/analysis/browser-results";

vi.mock("server-only", () => ({}));

afterEach(() => { vi.unstubAllEnvs(); });

const noop = () => {};
const unavailableBecause = (reason: FailureReason) => {
  const { category, message, next } = failureGuidance[reason];
  return { kind: "unavailable" as const, category, message, next };
};
const failedBecause = (reason: FailureReason, textInput = false) => {
  const { category, message, mediaMessage, next, mediaNext } = failureGuidance[reason];
  return {
    kind: "error" as const, category, message: (textInput ? undefined : mediaMessage) ?? message,
    next: (textInput ? undefined : mediaNext) ?? next,
  };
};
const reel = "https://www.instagram.com/reels/Synthetic1";
const render = (state: DeskState, { platform = "instagram", value = reel, liveAnalysis = null }:
  { platform?: Platform; value?: string; liveAnalysis?: LiveAnalysis } = {}) =>
  renderToStaticMarkup(
    <VerificationView
      state={state} platform={platform} value={value} liveAnalysis={liveAnalysis}
      onPlatformChange={noop} onValueChange={noop} onSubmit={noop}
      onCancel={noop} onReset={noop} onRetry={noop}
    />,
  );

describe("failure explanations", () => {
  const reasons = failureReasonSchema.options;

  it("covers every internal cause with safe Spanish copy and a neutral category", () => {
    expect(Object.keys(failureGuidance).sort()).toEqual([...reasons].sort());
    for (const reason of reasons) {
      const { message, mediaMessage, next, mediaNext, category } = failureGuidance[reason];
      const copy = `${message} ${mediaMessage ?? ""} ${next} ${mediaNext ?? ""}`;
      expect(copy).not.toMatch(/https?:|\/tmp|\/home|API_KEY|\.json|Error:|undefined/);
      expect(copy).not.toMatch(/gemini|groq|whisper|token|cuota|proveedor/i);
      expect(publicErrorCategorySchema.options).toContain(category);
      expect(category).not.toBe("invalid_input");
    }
  });

  it("states the enforced limits from the shared contract and never invents a duration limit", () => {
    expect(failureGuidance.media_too_large.message).toContain("20 MiB");
    expect(failureGuidance.transcription_media_too_large.message).toContain("5 MiB");
    expect(failureGuidance.media_too_long.message).toContain("180 segundos");
    expect(failureGuidance.transcript_too_long.message).toContain("8000");
    expect(reasons.filter((reason) => /duration/.test(reason))).toEqual([]);
  });

  it.each(["access_denied", "not_enrolled", "media_too_large", "missing_audio", "no_speech"] as const)(
    "never offers to retry %s", (reason) => {
      const markup = render(unavailableBecause(reason));
      expect(markup).toContain(failureGuidance[reason].message);
      expect(markup).not.toContain("Intentar de nuevo");
      expect(markup).toContain('href="#entrada"');
    });

  it.each(["acquisition_timeout", "transcription_timeout", "verification_timeout", "provider_unavailable"] as const)(
    "offers a manual retry for %s and keeps the entered link", (reason) => {
      const markup = render(failedBecause(reason));
      expect(markup).toContain(failureGuidance[reason].message);
      expect(markup).toContain("Intentar de nuevo");
      expect(markup).toContain(`value="${reel}"`);
    });

  it("says the cause is unknown when the server sends no category", () => {
    const unavailable = render({ kind: "unavailable", message: "Este contenido no está disponible para verificar." });
    expect(unavailable).toContain("no tenemos más detalles sobre la causa");
    expect(unavailable).not.toContain("Intentar de nuevo");
    const error = render({ kind: "error", message: "El servicio de análisis no está disponible por ahora." });
    expect(error).toContain("El servicio de análisis no está disponible por ahora.");
    expect(error).toContain("Intentar de nuevo");
  });

  it("guides structural budget recovery according to the input and preserves it", () => {
    const media = render(failedBecause("verification_input_too_large"));
    const pasted = render(failedBecause("verification_input_too_large", true), { platform: "whatsapp", value: "Texto de prueba" });
    expect(media).toContain("Prueba con otra publicación habilitada que tenga menos contenido hablado.");
    expect(media).toContain("aunque el video cumpla los límites de tamaño y duración");
    expect(media).toContain(reel);
    expect(pasted).toContain("fragmento más breve que conserve la afirmación y su contexto");
    expect(pasted).toContain("Texto de prueba");
    for (const markup of [media, pasted]) {
      expect(markup).toContain("podemos analizar en una sola solicitud");
      expect(markup).not.toMatch(/token|proveedor|cuota/i);
      expect(markup).not.toContain("Intentar de nuevo");
    }
    expect(pasted).not.toContain("transcripción supera");
  });

  it("labels the panel and describes it with the explanation for assistive technology", () => {
    const markup = render(unavailableBecause("access_denied"));
    expect(markup).toMatch(/role="group" tabindex="-1" aria-labelledby="st-unavailable" aria-describedby="st-unavailable-detail"/);
    expect(markup).toContain('id="st-unavailable-detail"');
  });

  it("sends an unavailable analysis to the prepared cases, never to cards on this page", () => {
    const markup = render(unavailableBecause("link_not_prepared"));
    expect(markup).toContain('href="/casos"');
    expect(markup).not.toContain('href="#ejemplos-titulo"');
  });
});

describe("processing, waiting, limits and failures are different states", () => {
  const failed = "No pudimos completar el análisis";
  const seconds = (count: number) => Date.now() + count * 1_000;

  it("processing says so and shows no time", () => {
    const markup = render({ kind: "processing" });
    expect(markup).toContain("<h2>Analizando el contenido…</h2>");
    expect(markup).not.toMatch(/En espera|countdown/);
  });

  it("a paused analysis shows the time left, continues by itself and can be cancelled", () => {
    const markup = render({ kind: "waiting", until: seconds(42) });
    expect(markup).toContain("En espera: tu análisis sigue en curso");
    expect(markup).toContain('<strong class="countdown">0:42</strong>');
    expect(markup).toContain("El análisis continuará solo");
    expect(markup).toContain("Cancelar análisis");
    expect(markup).toMatch(/role="status">En espera por el límite por minuto/);
    expect(markup).toMatch(/<button class="btn" type="submit" disabled="">En espera/);
    expect(markup).not.toMatch(/Analizando|No pudimos|Intentar de nuevo/);
  });

  it("a short limit blocks the retry until the known time, then allows it by hand", () => {
    const early = render({ ...failedBecause("provider_rate_limited"), retryAt: seconds(75) });
    expect(early).toContain("Hay que esperar un momento");
    expect(early).toContain('Podrás intentarlo de nuevo en <strong class="countdown">1:15</strong>');
    expect(early).toMatch(/<button class="btn" type="button" disabled="">/);
    const ready = render({ ...failedBecause("provider_rate_limited"), retryAt: seconds(-1) });
    expect(ready).toContain("Ya puedes intentarlo de nuevo.");
    expect(ready).not.toMatch(/countdown|<button class="btn" type="button" disabled=""/);
    for (const markup of [early, ready]) {
      expect(markup).toContain("Tu contenido no tiene ningún problema");
      expect(markup).not.toContain(failed);
    }
  });

  it.each(["provider_rate_limited", "analysis_in_progress"] as const)("%s without a known time invents none", (reason) => {
    const markup = render(failedBecause(reason));
    expect(markup).toContain("Hay que esperar un momento");
    expect(markup).toContain(failureGuidance[reason].message);
    expect(markup).toContain("Intentar de nuevo");
    expect(markup).toContain(`value="${reel}"`);
    expect(markup).not.toMatch(/countdown|Podrás intentarlo|Ya puedes|minutos/);
  });

  it("a daily limit offers the prepared cases instead of a retry", () => {
    const markup = render(failedBecause("provider_daily_limit"));
    expect(markup).toContain("Se alcanzó el límite de análisis de hoy");
    expect(markup).toContain('href="/casos"');
    expect(markup).not.toMatch(/Intentar de nuevo|countdown|Hay que esperar un momento/);
    expect(markup).not.toContain(failed);
  });

  it("a genuine failure keeps its own panel", () => {
    const markup = render(failedBecause("verification_failed"));
    expect(markup).toContain(failed);
    expect(markup).not.toMatch(/Hay que esperar|límite de análisis de hoy|countdown/);
  });
});

describe("any public Reel", () => {
  const live = (extra = {}) => {
    vi.stubEnv("ANALYSIS_MODE", "ai");
    vi.stubEnv("LIVE_VERIFICATION_PROVIDER", "groq");
    vi.stubEnv("GROQ_API_KEY", "synthetic-key");
    vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "whisper");
    return describeLiveAnalysis(() => ({ enrolled: [], allowAnyPublicInstagramReel: true, ...extra }), () => true);
  };

  it("states before submission that a result is not guaranteed and drops the enrollment wording", () => {
    const markup = render({ kind: "idle" }, { liveAnalysis: live() });
    expect(markup).toContain("Puedes probar con cualquier Reel público de Instagram. No garantizamos un resultado:");
    expect(markup).toContain("el análisis puede fallar, no encontrar afirmaciones sobre ansiedad o depresión, o no hallar evidencia suficiente");
    expect(markup).toContain("Reels privados o que piden iniciar sesión:</b> no se procesan");
    expect(markup).toContain("Solo se descargan Reels públicos, con un máximo de 20 MiB y 180 segundos");
    expect(markup).toContain("descargar temporalmente el video del Reel que indiques");
    expect(markup).not.toMatch(/habilitad|habilitó/);
  });

  it("starts on the only platform it can analyze and offers no TikTok analysis", () => {
    const desk = (liveAnalysis: LiveAnalysis) => renderToStaticMarkup(<VerificationDesk liveAnalysis={liveAnalysis} />);
    const checked = (platform: string) => new RegExp(`name="platform" checked="" value="${platform}"`);
    expect(desk(live())).toMatch(checked("instagram"));
    expect(desk(null)).toMatch(checked("tiktok"));
    expect(render({ kind: "idle" }, { platform: "tiktok", liveAnalysis: live() })).toContain("Este tipo de contenido no se analiza.");
  });

  it("is never described for a hosted configuration", () => {
    expect(live({ hosted: true })).toBeNull();
    expect(live({ hosted: true, enrolled: [reel] })?.media).not.toHaveProperty("anyPublicReel");
    expect(live({ enrolled: [reel], allowAnyPublicInstagramReel: undefined })?.media).not.toHaveProperty("anyPublicReel");
  });

  it("removes the enrollment wording from every message without breaking it", () => {
    for (const { message, mediaMessage, next, mediaNext } of Object.values(failureGuidance)) {
      for (const copy of [message, mediaMessage, next, mediaNext]) {
        if (copy) expect(withoutEnrollment(copy)).not.toMatch(/habilitad[oa]s? por|publicación habilitada|Reels? habilitad| {2}| \./);
      }
    }
    expect(withoutEnrollment(failureGuidance.unsupported_publication.message)).toBe("El análisis en vivo solo admite Reels.");
  });
});

describe("mode and data-handling copy", () => {
  it("unavailable: says so, points to the cases and sends nothing to external services", () => {
    const markup = render({ kind: "idle" });
    expect(markup).toContain("La verificación automática no está disponible");
    expect(markup).toContain('href="/casos"');
    expect(markup).not.toMatch(/precalculad|Ejemplo de|Ver resultado de|<details/);
    expect(markup).toContain("el contenido no se envía a servicios externos");
    expect(markup).toContain("No descargamos videos");
    expect(markup).not.toMatch(/Gemini|Faster-Whisper|análisis en vivo\.<\/strong>/);
  });

  const config = { enrolled: [reel] };
  it("reports live behavior only with enrollment and independently configured providers", () => {
    vi.stubEnv("ANALYSIS_MODE", "ai");
    vi.stubEnv("LIVE_VERIFICATION_PROVIDER", undefined);
    vi.stubEnv("GEMINI_API_KEY", "synthetic-key");
    vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "");
    expect(describeLiveAnalysis(() => config, () => true)).toMatchObject({ media: { sizeLimit: "20 MiB" }, verification: { termsUrl: "https://ai.google.dev/gemini-api/terms" } });
    expect(describeLiveAnalysis(() => config, () => false)).toBeNull();
    expect(describeLiveAnalysis(() => undefined, () => true)).toBeNull();
    vi.stubEnv("LIVE_VERIFICATION_PROVIDER", "groq");
    vi.stubEnv("GROQ_API_KEY", "synthetic-key");
    vi.stubEnv("GEMINI_API_KEY", undefined);
    expect(describeLiveAnalysis(() => config, () => true)).toMatchObject({ media: { sizeLimit: "20 MiB" }, verification: { termsUrl: "https://console.groq.com/docs/your-data" } });
    vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "gemini");
    expect(describeLiveAnalysis(() => config, () => true)).toBeNull();
    vi.stubEnv("GEMINI_API_KEY", "synthetic-key");
    expect(describeLiveAnalysis(() => config, () => false)).toMatchObject({ media: { sizeLimit: "5 MiB", transcription: { termsUrl: "https://ai.google.dev/gemini-api/terms" } }, verification: { termsUrl: "https://console.groq.com/docs/your-data" } });
    vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "auto");
    expect(describeLiveAnalysis(() => config, () => true)).toBeNull();
    vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "whisper");
    vi.stubEnv("VERCEL", "1");
    expect(describeLiveAnalysis(() => config, () => true)).toBeNull();
  });

  it("shows practical length guidance only for the enabled local Groq inputs", () => {
    vi.stubEnv("ANALYSIS_MODE", "ai");
    vi.stubEnv("GROQ_API_KEY", "synthetic-key");
    vi.stubEnv("GEMINI_API_KEY", "synthetic-key");
    vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", "whisper");
    vi.stubEnv("LIVE_VERIFICATION_PROVIDER", "groq");
    const load = () => ({ ...config, allowWhatsAppText: true });
    const liveAnalysis = describeLiveAnalysis(load, () => true);
    const whatsapp = render({ kind: "idle" }, { platform: "whatsapp", liveAnalysis });
    expect(whatsapp).toContain("unos 900 caracteres");
    expect(whatsapp).toContain("no garantiza que el fragmento pueda analizarse");
    expect(whatsapp).toContain("la complejidad del texto, los criterios de evidencia y el tamaño total de la solicitud");
    expect(render({ kind: "idle" }, { platform: "instagram", liveAnalysis })).toContain("la transcripción puede ser demasiado extensa");
    expect(render({ kind: "idle" }, { platform: "tiktok", liveAnalysis })).not.toMatch(/900 caracteres|puede ser demasiado extensa/);
    vi.stubEnv("LIVE_VERIFICATION_PROVIDER", "gemini");
    expect(render({ kind: "idle" }, { platform: "whatsapp", liveAnalysis: describeLiveAnalysis(load, () => true) }))
      .not.toContain("unos 900 caracteres");
    expect(render({ kind: "idle" })).not.toContain("la transcripción puede ser demasiado extensa");
  });

  it.each([["demo mode", "demo", "synthetic-key"], ["a missing key", "ai", ""]])(
    "stays in demo and never reads the enrollment file in %s", (_name, mode, key) => {
      vi.stubEnv("ANALYSIS_MODE", mode);
      vi.stubEnv("GEMINI_API_KEY", key);
      const load = vi.fn(() => config);
      expect(describeLiveAnalysis(load, () => true)).toBeNull();
      expect(load).not.toHaveBeenCalled();
    });
});

describe("result metadata", () => {
  it("names the catalog revision and shows no digest", () => {
    expect(renderToStaticMarkup(<CatalogRevision revision="academic-1" />)).toContain("Catálogo científico · Versión académica 1");
    expect(renderToStaticMarkup(<CatalogRevision revision="academic-2" />)).toContain("Catálogo científico · Versión académica 2");
    const markup = render({ kind: "result", result: browserResult("mixed") });
    expect(markup).toContain("Catálogo científico · Versión académica 1");
    expect(markup).not.toMatch(/sha256|Versión de criterios|profesionalmente/);
  });

  it.each([
    ["academic-static-v1", "demo", "Ejemplo precalculado", "ni revisión profesional"],
    ["academic-demonstration-v1", "ai", "Demostración académica con IA", "pendientes de revisión profesional"],
  ] as const)("uses a short badge for %s and keeps the full disclosure as text", (evidencePolicy, mode, label, detail) => {
    const result: PublicAnalysisResult = { ...browserResult("mixed"), evidencePolicy, mode };
    const markup = render({ kind: "result", result });
    expect(markup).toContain(`<span class="tag-demo">${label}</span>`);
    expect(markup).toContain(detail);
  });
});

describe("transcript presentation", () => {
  it("splits lines into blocks without changing a single character", () => {
    const content = "Primera línea.\nSegunda <b>línea</b>. \n\nTercera 🍜";
    const markup = renderToStaticMarkup(<TranscriptDisclosure transcript={{ content }} />);
    const body = /<div class="transcript-content">([\s\S]*?)<\/div>/.exec(markup)![1];
    const text = body.replace(/<\/?span>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
    expect(text).toBe(content);
    expect(markup).not.toContain("<b>");
    expect(markup).not.toContain("<details open");
    expect(markup).toContain("Puede contener errores u omisiones.");
    expect(markup).toContain("sin revisión humana");
    expect(markup).toMatch(/role="region" aria-label="Texto de la transcripción" tabindex="0"/);
  });

  it("keeps the zero-claim transcript outside the column beside the illustration", () => {
    const result = { ...browserResult("no-evaluable-claims"), transcript: { content: "Texto." } };
    const markup = render({ kind: "result", result });
    expect(markup).toContain('<div class="state-full"><details class="transcript-disclosure">');
    expect(markup).toContain('<div class="status-col wide">');
  });
});

describe("responsible use", () => {
  const section = '<section class="care" aria-labelledby="care-title">';

  it.each<[string, DeskState]>([
    ["a scored result", { kind: "result", result: browserResult("mixed") }],
    ["an all-insufficient result", { kind: "result", result: browserResult("all-insufficient") }],
    ["a zero-claim result", { kind: "result", result: browserResult("no-evaluable-claims") }],
    ["unavailable content", { kind: "unavailable" }],
    ["a failure", { kind: "error", message: "Error sintético." }],
  ])("appears once after %s, with the orientation link", (_name, state) => {
    const markup = render(state);
    expect(markup.split(section)).toHaveLength(2);
    expect(markup).toContain("Tu salud mental importa");
    expect(markup).toContain("proyecto académico");
    expect(markup).toContain("pueden contener errores u omisiones");
    expect(markup).toContain("No son conclusiones clínicas");
    expect(markup).toContain("diagnosticarte, modificar un tratamiento");
    expect(markup).toContain("evaluación de un profesional");
    expect(markup).toMatch(/href="\/orientacion">Buscar orientación profesional/);
    expect(markup).toMatch(/<img class="care-art" src="\/illustrations\/responsible-use\.svg" alt=""/);
    expect(markup).not.toMatch(/href="(tel|mailto):/);
  });

  it.each<[string, DeskState]>([
    ["before any analysis", { kind: "idle" }],
    ["while processing", { kind: "processing" }],
    ["on a field error", { kind: "invalid", message: "Revisa el enlace." }],
  ])("is not shown %s", (_name, state) => {
    expect(render(state)).not.toContain(section);
  });
});

it("shows the same limits the server and tools enforce", () => {
  expect(Object.fromEntries(Object.entries(publicLimits))).toEqual({
    MAX_MEDIA_DURATION_SECONDS, MAX_TRANSCRIPT_LENGTH: 8_000,
    MEDIA_SIZE_LIMIT_LABEL: `${MAX_MEDIA_BYTES / (1024 * 1024)} MiB`,
    GEMINI_MEDIA_SIZE_LIMIT_LABEL: `${GEMINI_MAX_MEDIA_BYTES / (1024 * 1024)} MiB`,
  });
});

it("uses one static file for the Python and TypeScript media limits", () => {
  expect(JSON.parse(readFileSync("tools/media-limits.json", "utf8"))).toMatchObject({
    whisperMaxBytes: MAX_MEDIA_BYTES, geminiMaxBytes: GEMINI_MAX_MEDIA_BYTES, maxDurationSeconds: MAX_MEDIA_DURATION_SECONDS,
  });
  const tool = readFileSync("tools/media-acquisition/acquire.py", "utf8");
  expect(tool).toContain('"media-limits.json"');
  expect(readFileSync("tools/transcription/whisper_transcribe.py", "utf8")).toContain('"media-limits.json"');
  const timeout = Number(/^TIMEOUT = (\d+)$/m.exec(tool)?.[1]);
  expect(timeout * 1000).toBeLessThan(ACQUISITION_DEADLINE_MS);
});

it("describes text-only authorization without probing the transcriber or exposing credentials", () => {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("LIVE_VERIFICATION_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "private-groq-canary");
  const installed = vi.fn(() => false);
  const liveAnalysis = describeLiveAnalysis(() => ({ enrolled: [], allowWhatsAppText: true }), installed);
  expect(liveAnalysis).toMatchObject({ verification: { termsUrl: "https://console.groq.com/docs/your-data" }, allowWhatsAppText: true });
  expect(installed).not.toHaveBeenCalled();
  const markup = render({ kind: "idle" }, { platform: "whatsapp", liveAnalysis });
  expect(markup).toContain("Un servicio externo recibe el texto que pegas y los criterios científicos");
  expect(markup).toContain("números de teléfono, encabezados del chat");
  expect(markup).toContain("retención cero");
  expect(markup).not.toMatch(/lo transcribe|se descarga temporalmente|private-groq-canary/);
  expect(render({ kind: "idle" }, { platform: "instagram", liveAnalysis })).toContain("Este tipo de contenido no se analiza.");
});
