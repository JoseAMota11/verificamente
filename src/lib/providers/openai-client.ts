import "server-only";
import OpenAI from "openai";

type ProviderErrorCode = "SERVICE_UNAVAILABLE" | "ANALYSIS_TIMEOUT" | "ANALYSIS_CANCELLED" | "PROVIDER_ERROR";
type ProviderFailure = "failed" | "refused" | "invalid_output";

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly reason?: ProviderFailure;

  constructor(code: ProviderErrorCode, reason?: ProviderFailure) {
    super(code);
    this.code = code;
    this.reason = reason;
    this.name = "ProviderError";
  }
}

const TIMEOUT_MS = 30_000;

export function createOpenAIClient(purpose: "analysis" | "transcription") {
  const { ANALYSIS_MODE, OPENAI_API_KEY, OPENAI_ANALYSIS_MODEL, OPENAI_TRANSCRIPTION_MODEL } = process.env;
  const apiKey = OPENAI_API_KEY?.trim();
  const model = (purpose === "analysis" ? OPENAI_ANALYSIS_MODEL : OPENAI_TRANSCRIPTION_MODEL)?.trim();
  if ((purpose === "analysis" && ANALYSIS_MODE !== "ai")
      || !apiKey || !/^[\x21-\x7e]+$/.test(apiKey)
      || !model || !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]*$/.test(model)) {
    throw new ProviderError("SERVICE_UNAVAILABLE");
  }

  try {
    const client = new OpenAI({
      apiKey,
      baseURL: "https://api.openai.com/v1",
      fetchOptions: { redirect: "error" },
      maxRetries: 0,
      timeout: TIMEOUT_MS,
      logLevel: "off",
    });
    return { client, model };
  } catch {
    throw new ProviderError("SERVICE_UNAVAILABLE");
  }
}

export async function runProviderRequest<T>(
  request: (signal: AbortSignal) => PromiseLike<T>,
  signal?: AbortSignal,
): Promise<T> {
  const deadline = AbortSignal.timeout(TIMEOUT_MS);
  const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  try {
    requestSignal.throwIfAborted();
    const response = await request(requestSignal);
    requestSignal.throwIfAborted();
    return response;
  } catch (error) {
    if (signal?.aborted) throw new ProviderError("ANALYSIS_CANCELLED");
    if (deadline.aborted || error instanceof OpenAI.APIConnectionTimeoutError) {
      throw new ProviderError("ANALYSIS_TIMEOUT");
    }
    throw new ProviderError("PROVIDER_ERROR", "failed");
  }
}
