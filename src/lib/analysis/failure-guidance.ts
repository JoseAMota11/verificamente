import "server-only";

/**
 * The server-side mapping from each internal failure cause to what the public response may say: a neutral
 * category plus Spanish copy (`message`, `next`). The cause itself is never serialized.
 *
 * `temporarily_unavailable` is a failure after which the same request can plausibly succeed. `temporary_limit` and
 * `daily_limit` are not failures of the content or the analysis. Nothing retries automatically.
 */
import type { FailureReason, PublicErrorCategory } from "../../types/analysis";
import { GEMINI_MEDIA_SIZE_LIMIT_LABEL, MAX_MEDIA_DURATION_SECONDS, MAX_TRANSCRIPT_LENGTH, MEDIA_SIZE_LIMIT_LABEL } from "../media/public-limits";

export type FailureGuidance = {
  category: Exclude<PublicErrorCategory, "invalid_input">;
  message: string;
  /** Replaces `message` for video links when a text-specific message would be misleading. */
  mediaMessage?: string;
  next: string;
  /** Replaces `next` when the failed input was a video link. */
  mediaNext?: string;
};

const tryAnother = "Prueba con otra publicación habilitada.";
const retryLater = "Espera unos minutos y vuelve a intentarlo.";
/** The same copy for an installation that accepts any public Reel, where nothing has to be enrolled. */
export const withoutEnrollment = (copy: string) => copy.replace(/ habilitad[oa]s?(?: por el equipo)?/gu, "");

const askTeam = "Avisa al equipo del proyecto o revisa un caso de análisis preparado.";

export const failureGuidance: Record<FailureReason, FailureGuidance> = {
  link_not_prepared: {
    category: "analysis_unavailable",
    message: "Esta demostración no analiza enlaces nuevos: solo muestra resultados preparados.",
    next: "Puedes revisar los casos de análisis preparados.",
  },
  text_not_prepared: {
    category: "analysis_unavailable",
    message: "Esta demostración no analiza textos nuevos: solo muestra resultados preparados.",
    next: "Puedes revisar los casos de análisis preparados.",
  },
  text_analysis_disabled: {
    category: "analysis_unavailable",
    message: "El análisis en vivo de texto no está habilitado.",
    next: "Puedes revisar los casos de análisis preparados.",
  },
  not_enrolled: {
    category: "analysis_unavailable",
    message: "Esta publicación no está habilitada para la demostración controlada.",
    next: "Revisa que el enlace sea el de una publicación que el equipo habilitó.",
  },
  unsupported_publication: {
    category: "analysis_unavailable",
    message: "El análisis en vivo solo admite Reels habilitados por el equipo.",
    next: "Usa el enlace de un Reel habilitado o revisa un caso de análisis preparado.",
  },
  live_not_configured: {
    category: "analysis_unavailable",
    message: "El análisis en vivo no está disponible en esta demostración.",
    next: askTeam,
  },
  analysis_in_progress: {
    category: "temporary_limit",
    message: "La capacidad para este tipo de análisis está ocupada.",
    next: "Vuelve a intentarlo cuando termine un análisis en curso.",
  },
  access_denied: {
    category: "analysis_unavailable",
    message: "La plataforma negó o restringió el acceso a esta publicación.",
    next: `No intentamos saltar esa restricción. ${tryAnother}`,
  },
  media_unavailable: {
    category: "content_not_supported",
    message: "No encontramos un video disponible en esta publicación.",
    next: `Comprueba que la publicación siga disponible. ${tryAnother}`,
  },
  media_too_large: {
    category: "content_too_large",
    message: `El video supera el límite de ${MEDIA_SIZE_LIMIT_LABEL} de esta demostración.`,
    next: "Usa una publicación habilitada con un video más ligero.",
  },
  media_too_long: {
    category: "content_too_large",
    message: `El video supera el límite de ${MAX_MEDIA_DURATION_SECONDS} segundos de esta demostración.`,
    next: "Usa una publicación habilitada con un video más corto.",
  },
  transcription_media_too_large: {
    category: "content_too_large",
    message: `El video supera el límite de ${GEMINI_MEDIA_SIZE_LIMIT_LABEL} de esta demostración.`,
    next: "Usa una publicación habilitada con un video más ligero.",
  },
  transcription_payload_too_large: {
    category: "content_too_large",
    message: "El video es demasiado pesado para transcribirlo.",
    next: "Usa una publicación habilitada con un video más ligero.",
  },
  unsupported_format: {
    category: "content_not_supported",
    message: "El formato del video no es compatible con esta demostración.",
    next: tryAnother,
  },
  missing_audio: {
    category: "content_not_supported",
    message: "El video no tiene una pista de audio que podamos transcribir.",
    next: "Usa una publicación habilitada en la que se escuche a alguien hablar.",
  },
  invalid_media: {
    category: "content_not_supported",
    message: "El archivo recibido no pasó la validación de video y audio.",
    next: tryAnother,
  },
  acquisition_timeout: {
    category: "temporarily_unavailable",
    message: "La descarga del video tardó demasiado y se detuvo.",
    next: "Revisa tu conexión y vuelve a intentarlo.",
  },
  acquisition_failed: {
    category: "temporarily_unavailable",
    message: "No pudimos descargar la publicación y no conocemos la causa exacta.",
    next: "Comprueba que la publicación siga disponible antes de intentarlo de nuevo.",
  },
  no_speech: {
    category: "content_not_supported",
    message: "No detectamos habla inteligible en el audio, así que no hay transcripción que verificar.",
    next: "Usa una publicación habilitada en la que se escuche a alguien hablar.",
  },
  unclear_speech: {
    category: "content_not_supported",
    message: "Parte del audio no se entendió con claridad y no verificamos transcripciones incompletas.",
    next: "Usa una publicación habilitada con un audio más claro.",
  },
  transcript_too_long: {
    category: "content_too_large",
    message: `La transcripción supera el límite de ${MAX_TRANSCRIPT_LENGTH} caracteres y no la recortamos.`,
    next: "Usa una publicación habilitada más corta.",
  },
  verification_input_too_large: {
    category: "content_too_large",
    message: "El fragmento supera lo que podemos analizar en una sola solicitud.",
    mediaMessage: "La transcripción supera lo que podemos analizar en una sola solicitud, aunque el video cumpla los límites de tamaño y duración.",
    next: "Prueba con un fragmento más breve que conserve la afirmación y su contexto.",
    mediaNext: "Prueba con otra publicación habilitada que tenga menos contenido hablado.",
  },
  transcription_timeout: {
    category: "temporarily_unavailable",
    message: "La transcripción del audio tardó demasiado y se detuvo.",
    next: "Puedes intentarlo de nuevo. Si vuelve a ocurrir, usa un video más corto.",
  },
  transcription_failed: {
    category: "temporarily_unavailable",
    message: "No pudimos transcribir el audio de este video.",
    next: "Puedes intentarlo de nuevo o usar otra publicación habilitada.",
  },
  transcription_unavailable: {
    category: "analysis_unavailable",
    message: "La transcripción del contenido no está disponible en este momento.",
    next: askTeam,
  },
  verification_timeout: {
    category: "temporarily_unavailable",
    message: "La verificación científica tardó demasiado y se detuvo.",
    next: retryLater,
  },
  verification_failed: {
    category: "temporarily_unavailable",
    message: "No pudimos completar la verificación científica con una respuesta válida.",
    next: "No mostramos resultados parciales. Puedes intentarlo de nuevo.",
  },
  too_many_claims: {
    category: "content_too_large",
    message: "El contenido tiene más afirmaciones de las que podemos evaluar completas.",
    next: "Usa un contenido más corto.",
  },
  provider_rate_limited: {
    category: "temporary_limit",
    message: "El servicio de análisis admite una cantidad limitada de contenido por minuto y ahora está al máximo.",
    next: "Tu contenido no tiene ningún problema. Cuando pase la espera, vuelve a intentarlo.",
  },
  provider_daily_limit: {
    category: "daily_limit",
    message: "El servicio de análisis ya no admite más contenido por ahora: se alcanzó su límite diario.",
    next: "Esperar unos minutos no lo resuelve. Vuelve a intentarlo más tarde o mañana. Mientras tanto, puedes revisar los casos de análisis preparados.",
  },
  provider_unavailable: {
    category: "temporarily_unavailable",
    message: "El servicio de análisis no está disponible en este momento.",
    next: retryLater,
  },
};
