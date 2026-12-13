import "server-only";
import type { AnalysisResult, AnalyzeError, FailureReason, PublicAnalysisResult, PublicErrorCategory } from "../../types/analysis";
import { canonicalInstagramReel } from "../media/instagram-url";
import { LiveMediaError } from "../media/errors";
import { ProviderError, verificationProviderReason } from "../providers/analysis-provider";
import { geminiConfigured, requestGeminiAnalysis } from "../providers/gemini-analysis";
import { resolveVerificationProvider } from "../providers/verification-provider";
import { validateAnalyzeRequest } from "../validation/analyze-request";
import { resolveDemoAnalysis } from "./demo";
import { failureGuidance } from "./failure-guidance";
import { hostedLiveRequested } from "./hosted-gate";
import { LIVE_MEDIA_BUDGET_MS, runLiveMediaAnalysis, runLiveWhatsAppAnalysis, type LiveAcademicVerifier, type LiveMediaConfig } from "./live-media";
import { toPublicResult } from "./public-result";
import { ClaimLimitError, verifyAcademicContent, verifyContent, type RequestAnalysis } from "./verify-content";
import { checkGroqAcademicMediaQuota, verifyGroqAcademic } from "./verify-groq-academic";

// Accommodates 5,000 UTF-16 code units even when every unit is escaped as \uXXXX.
export const MAX_ANALYZE_BODY_BYTES = 32 * 1024;

/** Internal codes. Only `PROVIDER_ERROR` is renamed before it leaves the server. */
type ErrorCode = Exclude<AnalyzeError["code"], "ANALYSIS_FAILED"> | "PROVIDER_ERROR";
const errors = {
  INVALID_INPUT: [400, "Envía una solicitud JSON válida."],
  INPUT_TOO_LONG: [413, "El contenido supera el límite permitido para el análisis."],
  CONTENT_UNAVAILABLE: [422, "Este contenido no está disponible para verificar."],
  RATE_LIMITED: [429, "Hay demasiadas solicitudes. Espera unos minutos antes de intentar de nuevo."],
  PROVIDER_ERROR: [502, "No pudimos completar el análisis. Intenta de nuevo."],
  SERVICE_UNAVAILABLE: [503, "El servicio de análisis no está disponible por ahora."],
  ANALYSIS_TIMEOUT: [504, "El análisis se interrumpió o tardó demasiado. Intenta de nuevo."],
} as const satisfies Record<ErrorCode, readonly [number, string]>;

function json(body: PublicAnalysisResult | AnalyzeError, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Every successful response goes through the public projection. */
function succeed(result: AnalysisResult) {
  return json(toPublicResult(result));
}

type Failure = { category?: PublicErrorCategory; message?: string; next?: string };

/** The only shape of an error that leaves the server. */
function fail(code: ErrorCode, { category, message = errors[code][1], next }: Failure = {}) {
  return json({
    status: "error", code: code === "PROVIDER_ERROR" ? "ANALYSIS_FAILED" : code, message,
    ...(category ? { category } : {}), ...(next ? { next } : {}),
  }, errors[code][0]);
}

/** A confirmed cause becomes a neutral category and its copy. Without one, the message stays generic. */
function failBecause(code: ErrorCode, reason: FailureReason | undefined, textInput: boolean) {
  if (!reason) return fail(code);
  const { category, message, mediaMessage, next, mediaNext } = failureGuidance[reason];
  return fail(code, {
    category, message: (textInput ? undefined : mediaMessage) ?? message, next: (textInput ? undefined : mediaNext) ?? next,
  });
}

/** Problems with the request itself belong to the form field. A timeout does not. */
function failInput(code: "INVALID_INPUT" | "INPUT_TOO_LONG" | "ANALYSIS_TIMEOUT", message?: string) {
  return fail(code, { message, ...(code === "ANALYSIS_TIMEOUT" ? {} : { category: "invalid_input" as const }) });
}

async function readJson(request: Request, signal: AbortSignal) {
  const mediaType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json" || !request.body) return { ok: false, code: "INVALID_INPUT" } as const;

  const length = request.headers.get("content-length");
  if (length !== null && /^\d+$/.test(length) && Number(length) > MAX_ANALYZE_BODY_BYTES) {
    return { ok: false, code: "INPUT_TOO_LONG" } as const;
  }

  const reader = request.body.getReader();
  const cancel = () => { void reader.cancel().catch(() => {}); };
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  signal.addEventListener("abort", cancel, { once: true });
  try {
    signal.throwIfAborted();
    for (;;) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_ANALYZE_BODY_BYTES) {
        cancel();
        return { ok: false, code: "INPUT_TOO_LONG" } as const;
      }
      text += decoder.decode(value, { stream: true });
    }
    const body: unknown = JSON.parse(text + decoder.decode());
    return { ok: true, body } as const;
  } catch {
    cancel();
    return { ok: false, code: signal.aborted ? "ANALYSIS_TIMEOUT" : "INVALID_INPUT" } as const;
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}

/** Authorization is fixed by server wiring, independently of mode, credentials and request fields. */
export function createAnalyzeHandler({
  controlledAnalysisAuthorized = false,
  requestAnalysis,
  resolveLiveMedia = () => undefined,
  verificationReady = requestAnalysis === requestGeminiAnalysis ? geminiConfigured : () => true,
}: {
  controlledAnalysisAuthorized?: boolean;
  requestAnalysis?: RequestAnalysis;
  /** Server-owned authorization for the local academic demonstration. */
  resolveLiveMedia?: () => LiveMediaConfig | undefined;
  /** Additional server-owned readiness check for audiovisual analysis. */
  verificationReady?: () => boolean;
} = {}) {
  const resolveAnalysis = () => requestAnalysis ?? resolveVerificationProvider()?.request;
  const resolveAcademicAnalysis = (): LiveAcademicVerifier | undefined => {
    if (requestAnalysis) return { verify: (input) => verifyAcademicContent(input, requestAnalysis) };
    const provider = resolveVerificationProvider();
    if (!provider) return undefined;
    if (provider.name === "groq") return { verify: verifyGroqAcademic, checkMediaQuota: checkGroqAcademicMediaQuota };
    return { verify: (input) => verifyAcademicContent(input, provider.request) };
  };
  return async function analyze(request: Request): Promise<Response> {
    const started = performance.now();
    let signal = AbortSignal.any([request.signal, AbortSignal.timeout(60_000)]);
    let textInput = false;
    try {
      const payload = await readJson(request, signal);
      if (!payload.ok) return failInput(payload.code);
      const input = validateAnalyzeRequest(payload.body);
      if (!input.ok) return failInput(input.error.code, input.error.message);
      textInput = input.request.platform === "whatsapp";
      signal.throwIfAborted();

      const demo = resolveDemoAnalysis(input.request);
      if (demo.ok) return succeed(demo.result);
      if (demo.error.code !== "CONTENT_UNAVAILABLE") return fail(demo.error.code);

      const demoOnly = process.env.VERIFICAMENTE_DEMO_ONLY === "1";
      const mode = demoOnly ? "demo" : process.env.ANALYSIS_MODE ?? "demo";
      const live = input.request.inputType === "url" && input.request.platform === "instagram"
        ? canonicalInstagramReel(input.request.content) : null;
      const academicText = input.request.inputType === "text" && input.request.platform === "whatsapp"
        && mode === "ai" && (!process.env.VERCEL || hostedLiveRequested()) ? input.request : undefined;
      const liveConfig = !demoOnly && (academicText || (input.request.inputType === "url" && (live || mode === "ai")))
        ? resolveLiveMedia() : undefined;
      if (academicText && liveConfig?.allowWhatsAppText === true) {
        const verifier = resolveAcademicAnalysis();
        if (!verifier || !verificationReady()) return failBecause("SERVICE_UNAVAILABLE", "live_not_configured", textInput);
        const result = await runLiveWhatsAppAnalysis(academicText.content, verifier.verify, signal,
          { lease: liveConfig.lease, admit: () => liveConfig.admit?.(request) ?? Promise.resolve() });
        signal.throwIfAborted();
        return succeed(result);
      }
      if (live && liveConfig?.enrolled.includes(live)) {
        if (mode !== "ai") return failBecause("SERVICE_UNAVAILABLE", "live_not_configured", textInput);
        // Audiovisual analysis has its own bounded budget, still cancelled by the client.
        const budgetMs = liveConfig.budgetMs ?? LIVE_MEDIA_BUDGET_MS;
        const remainingMs = Math.max(0, budgetMs - Math.ceil(performance.now() - started));
        signal = AbortSignal.any([request.signal, AbortSignal.timeout(remainingMs)]);
        const result = await runLiveMediaAnalysis(live, liveConfig, resolveAcademicAnalysis(), signal, verificationReady,
          () => liveConfig.admit?.(request) ?? Promise.resolve());
        signal.throwIfAborted();
        return succeed(result);
      }
      if (input.request.inputType !== "text" || mode === "demo") {
        // The reason says what this server does with such input. It never lists or hints at enrolled publications.
        let reason: FailureReason | undefined;
        if (input.request.inputType === "text") reason = "text_not_prepared";
        else if (input.request.inputType === "url") {
          reason = mode !== "ai" || !liveConfig ? "link_not_prepared" : live ? "not_enrolled" : "unsupported_publication";
        }
        return failBecause("CONTENT_UNAVAILABLE", reason, textInput);
      }
      if (mode !== "ai" || !controlledAnalysisAuthorized) return failBecause("SERVICE_UNAVAILABLE", "text_analysis_disabled", textInput);

      const verify = resolveAnalysis();
      if (!verify) return fail("SERVICE_UNAVAILABLE");
      const result = await verifyContent({
        content: input.request.content,
        inputOrigin: input.request.platform === "whatsapp" ? "text" : "transcript",
        signal,
      }, verify);
      signal.throwIfAborted();
      return succeed(result);
    } catch (error) {
      if (signal.aborted) return fail("ANALYSIS_TIMEOUT");
      if (error instanceof ClaimLimitError) return failBecause("INPUT_TOO_LONG", "too_many_claims", textInput);
      if (error instanceof LiveMediaError) return failBecause(error.code, error.reason, textInput);
      if (error instanceof ProviderError) {
        return failBecause(error.code === "ANALYSIS_CANCELLED" ? "ANALYSIS_TIMEOUT" : error.code,
          verificationProviderReason(error), textInput);
      }
      return fail("SERVICE_UNAVAILABLE");
    }
  };
}
