import "server-only";
import type { ExternalService, LiveAnalysis } from "../../types/analysis";
import { GEMINI_MEDIA_SIZE_LIMIT_LABEL, MEDIA_SIZE_LIMIT_LABEL } from "../media/limits";
import { hostedLiveRequested } from "./hosted-gate";
import { acceptsAnyPublicReel } from "./live-media";
import { loadLiveMedia } from "./hosted-live";
import { selectTranscriptionProvider, transcriptionConfigured } from "../media/transcription-provider";
import { whisperInstalled } from "../media/whisper-transcription";
import { resolveVerificationProvider } from "../providers/verification-provider";

/**
 * What the privacy notice says about each external recipient. Source pages read on 2026-12-12:
 * the Gemini API terms (effective 2026-03-23) and Groq's "Your Data in GroqCloud". The account's billing and
 * data-control settings are not verified by the application, so no retention guarantee is stated.
 */
const SERVICES = {
  gemini: {
    conditions: "No confirmamos que esta cuenta tenga facturación activa. En el servicio sin facturación, el contenido enviado y las respuestas pueden usarse para mejorar los productos del servicio y someterse a revisión humana. En el servicio con facturación, pueden registrarse por un tiempo limitado para detectar abusos. Evita compartir información personal, confidencial o sensible.",
    termsUrl: "https://ai.google.dev/gemini-api/terms",
    privacyUrl: "https://policies.google.com/privacy",
  },
  groq: {
    conditions: "Ante fallas o sospecha de abuso, el servicio puede registrar las solicitudes hasta 30 días, o más si la ley lo exige. No confirmamos que esta cuenta tenga activada la retención cero de datos.",
    termsUrl: "https://console.groq.com/docs/your-data",
    privacyUrl: "https://groq.com/privacy-policy/",
  },
} as const satisfies Record<"gemini" | "groq", ExternalService>;

/**
 * Available live verification modes for page copy only. It uses the same checks as
 * the analysis path and authorizes nothing. Provider identifiers stay on the server: the page
 * receives who gets the content, their data conditions and the enforced size limit.
 */
export function describeLiveAnalysis(
  load = loadLiveMedia, installed: () => boolean = whisperInstalled,
): LiveAnalysis {
  if (process.env.VERIFICAMENTE_DEMO_ONLY === "1" || (process.env.VERCEL && !hostedLiveRequested())) return null;
  const verification = resolveVerificationProvider();
  if (!verification) return null;
  const config = load();
  if (!config) return null;
  const provider = config.transcriptionProvider ?? selectTranscriptionProvider();
  // The hosted service carries its own model: there is nothing to look for on the application's side.
  const anyPublicReel = acceptsAnyPublicReel(config);
  const transcriptionProvider = (config.enrolled.length || anyPublicReel) && provider
    && (config.remoteTranscribe || transcriptionConfigured(provider, installed)) ? provider : undefined;
  if (!transcriptionProvider && !config.allowWhatsAppText) return null;
  const media = transcriptionProvider === "gemini"
    ? { sizeLimit: GEMINI_MEDIA_SIZE_LIMIT_LABEL, transcription: SERVICES.gemini }
    : transcriptionProvider ? { sizeLimit: MEDIA_SIZE_LIMIT_LABEL } : undefined;
  return {
    verification: SERVICES[verification.name],
    ...(media ? { media: { ...media, ...(anyPublicReel ? { anyPublicReel } : {}) } } : {}),
    ...(config.allowWhatsAppText ? { allowWhatsAppText: true } : {}),
    ...(verification.name === "groq" ? { shortInputGuidance: true } : {}),
    ...(config.hosted ? { hosted: true } : {}),
  };
}
