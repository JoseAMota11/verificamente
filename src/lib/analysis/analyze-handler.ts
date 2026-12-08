import "server-only";
import type { AnalysisResult, AnalyzeError } from "../../types/analysis";
import { ProviderError } from "../providers/analysis-provider";
import { requestGeminiAnalysis } from "../providers/gemini-analysis";
import { validateAnalyzeRequest } from "../validation/analyze-request";
import { resolveDemoAnalysis } from "./demo";
import { ClaimLimitError, verifyContent, type RequestAnalysis } from "./verify-content";

// Accommodates 5,000 UTF-16 code units even when every unit is escaped as \uXXXX.
export const MAX_ANALYZE_BODY_BYTES = 32 * 1024;

type ErrorCode = AnalyzeError["code"];
const errors = {
  INVALID_INPUT: [400, "Envía una solicitud JSON válida."],
  INPUT_TOO_LONG: [413, "El contenido supera el límite permitido para el análisis."],
  CONTENT_UNAVAILABLE: [422, "Este contenido no está disponible para verificar."],
  RATE_LIMITED: [429, "Hay demasiadas solicitudes. Espera unos minutos antes de intentar de nuevo."],
  PROVIDER_ERROR: [502, "No pudimos completar el análisis. Intenta de nuevo."],
  SERVICE_UNAVAILABLE: [503, "El servicio de análisis no está disponible por ahora."],
  ANALYSIS_TIMEOUT: [504, "El análisis se interrumpió o tardó demasiado. Intenta de nuevo."],
} as const satisfies Record<ErrorCode, readonly [number, string]>;

function json(body: AnalysisResult | AnalyzeError, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function fail(code: ErrorCode, message: string = errors[code][1]) {
  return json({ status: "error", code, message }, errors[code][0]);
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
  requestAnalysis = requestGeminiAnalysis,
}: { controlledAnalysisAuthorized?: boolean; requestAnalysis?: RequestAnalysis } = {}) {
  return async function analyze(request: Request): Promise<Response> {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(60_000)]);
    try {
      const payload = await readJson(request, signal);
      if (!payload.ok) return fail(payload.code);
      const input = validateAnalyzeRequest(payload.body);
      if (!input.ok) return fail(input.error.code, input.error.message);
      signal.throwIfAborted();

      const demo = resolveDemoAnalysis(input.request);
      if (demo.ok) return json(demo.result);
      if (demo.error.code !== "CONTENT_UNAVAILABLE") return fail(demo.error.code);

      const mode = process.env.ANALYSIS_MODE ?? "demo";
      if (input.request.inputType !== "text" || mode === "demo") return fail("CONTENT_UNAVAILABLE");
      if (mode !== "ai" || !controlledAnalysisAuthorized) return fail("SERVICE_UNAVAILABLE");

      const result = await verifyContent({
        content: input.request.content,
        inputOrigin: input.request.platform === "whatsapp" ? "text" : "transcript",
        signal,
      }, requestAnalysis);
      signal.throwIfAborted();
      return json(result);
    } catch (error) {
      if (signal.aborted) return fail("ANALYSIS_TIMEOUT");
      if (error instanceof ClaimLimitError) return fail("INPUT_TOO_LONG");
      if (error instanceof ProviderError) {
        return fail(error.code === "ANALYSIS_CANCELLED" ? "ANALYSIS_TIMEOUT" : error.code);
      }
      return fail("SERVICE_UNAVAILABLE");
    }
  };
}
