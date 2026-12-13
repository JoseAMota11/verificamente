// The pre-submission notice, built from what the server actually reports for each configuration.
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PrivacyNotice } from "@/components/verification/PrivacyNotice";
import { describeLiveAnalysis } from "@/lib/analysis/live-mode";
import type { Platform } from "@/types/analysis";

vi.mock("server-only", () => ({}));
afterEach(() => { vi.unstubAllEnvs(); });

const enrollment = { enrolled: ["https://www.instagram.com/reels/Synthetic1"], allowWhatsAppText: true };
function notice(transcription: "whisper" | "gemini", verification: "gemini" | "groq", platform: Platform) {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("LIVE_TRANSCRIPTION_PROVIDER", transcription);
  vi.stubEnv("LIVE_VERIFICATION_PROVIDER", verification);
  vi.stubEnv("GEMINI_API_KEY", "synthetic-key");
  vi.stubEnv("GROQ_API_KEY", "synthetic-key");
  vi.stubEnv("VERCEL", undefined);
  const liveAnalysis = describeLiveAnalysis(() => enrollment, () => true);
  const markup = renderToStaticMarkup(<PrivacyNotice platform={platform} liveAnalysis={liveAnalysis} />);
  // Policy URLs can identify the recipient. Only rendered wording must be neutral.
  expect(markup.replace(/<[^>]+>/g, " ")).not.toMatch(/groq|gemini|google|whisper|gpt[- ]?oss|yt-dlp|ffmpeg|llama/i);
  return markup;
}

const DATA = "el texto de la transcripción y los criterios científicos";
const geminiTerms = 'href="https://ai.google.dev/gemini-api/terms"';
const groqTerms = 'href="https://console.groq.com/docs/your-data"';

function expectRetentionDisclosure(markup: string) {
  expect(markup).toContain("pueden conservar información según sus políticas");
  expect(markup).toContain("no puede garantizar que la eliminen ni que apliquen retención cero");
  expect(markup).not.toMatch(/no se conserva|nunca|sin retención|no usa tus datos/i);
}

describe("privacy notice", () => {
  it("demo mode sends nothing and names nobody", () => {
    const markup = renderToStaticMarkup(<PrivacyNotice platform="instagram" liveAnalysis={null} />);
    expect(markup).toContain("el contenido no se envía a servicios externos");
    expect(markup).not.toMatch(/Gemini|Groq|Instagram|<a /);
  });

  it.each([["gemini", geminiTerms], ["groq", groqTerms]] as const)(
    "local transcription with %s verification sends only text", (verification, terms) => {
      const markup = notice("whisper", verification, "instagram");
      expect(markup).toContain("Se contacta a Instagram para descargar temporalmente el video");
      expect(markup).toContain("El servidor de VerificaMente transcribe el audio del video");
      expect(markup).toContain(`el servicio externo de verificación recibe únicamente ${DATA}.`);
      expect(markup).toContain(terms);
      expect(markup).not.toContain("recibe el video, con su audio");
      expect(markup).not.toMatch(/Instagram recibe/);
      expectRetentionDisclosure(markup);
    });

  it("external transcription with Groq verification separates what each one receives", () => {
    const markup = notice("gemini", "groq", "instagram");
    expect(markup).toContain("Un servicio externo recibe el video y su audio para transcribir lo que se dice.");
    expect(markup).toContain(`el servicio externo de verificación recibe únicamente ${DATA}.`);
    expect(markup).toContain(geminiTerms);
    expect(markup).toContain(groqTerms);
    expect(markup).toContain("Política de privacidad del servicio de transcripción ");
    expect(markup).toContain("Política de privacidad del servicio de verificación ");
    expectRetentionDisclosure(markup);
  });

  it("combined Google processing never says Google receives only text", () => {
    const markup = notice("gemini", "gemini", "instagram");
    expect(markup).toContain("Un servicio externo recibe el video y su audio para transcribir lo que se dice.");
    expect(markup).toContain(`Ese mismo servicio también recibe ${DATA} para contrastar las afirmaciones.`);
    expect(markup).not.toMatch(/recibe únicamente/);
    expect(markup).toContain("Política de privacidad del servicio de transcripción y verificación");
    expect(markup.split(geminiTerms)).toHaveLength(2); // one set of conditions per recipient
  });

  it.each(["gemini", "groq"] as const)("pasted text with %s verification involves no video", (verification) => {
    const markup = notice("whisper", verification, "whatsapp");
    expect(markup).toContain("Un servicio externo recibe el texto que pegas y los criterios científicos para contrastar las afirmaciones.");
    expect(markup).not.toMatch(/video|transcri|Instagram/i);
    expectRetentionDisclosure(markup);
  });

  it("states Google's unpaid-service use without assuming paid protections", () => {
    const markup = notice("gemini", "gemini", "instagram");
    expect(markup).toContain("No confirmamos que esta cuenta tenga facturación activa");
    expect(markup).toContain("mejorar los productos del servicio y someterse a revisión humana");
    expect(markup).toContain("Evita compartir información personal, confidencial o sensible");
  });

  it("states Groq's logging window without inferring account settings", () => {
    const markup = notice("whisper", "groq", "whatsapp");
    expect(markup).toContain("hasta 30 días, o más si la ley lo exige");
    expect(markup).toContain("No confirmamos que esta cuenta tenga activada la retención cero");
  });

  it("links each recipient's privacy policy, and Instagram only when it is contacted", () => {
    const media = notice("whisper", "groq", "instagram");
    expect(media).toContain('href="https://groq.com/privacy-policy/"');
    expect(media).toContain('href="https://privacycenter.instagram.com/policy"');
    const text = notice("gemini", "gemini", "whatsapp");
    expect(text).toContain('href="https://policies.google.com/privacy"');
    expect(text).not.toContain("instagram.com");
    expect(media + text).not.toContain("alojamiento");
  });

  it("a platform that is not analyzed live sends nothing", () => {
    expect(notice("gemini", "groq", "tiktok")).toContain("el contenido no se envía a servicios externos");
  });
});
