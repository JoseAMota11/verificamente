import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { ProviderError, providerFailure, type StructuredAnalysisInput } from "./analysis-provider.ts";
import { parseStructuredCandidate } from "./gemini-response.ts";

const model = "gemini-3.5-flash-lite";
const origin = "https://generativelanguage.googleapis.com";
/** True when the server holds a usable key and live mode. Never reads or returns the key itself. */
export function geminiConfigured(env: Record<string, string | undefined> = process.env): boolean {
  const apiKey = env.GEMINI_API_KEY?.trim();
  return env.ANALYSIS_MODE === "ai" && !!apiKey && /^[\x21-\x7e]+$/.test(apiKey);
}

/** Server-only transport. The caller must independently authorize controlled analysis. */
export async function requestGeminiAnalysis<Schema extends z.ZodObject>(
  input: StructuredAnalysisInput<Schema>,
): Promise<{ untrustedOutput: z.output<Schema> }> {
  const { ANALYSIS_MODE, GEMINI_API_KEY } = process.env;
  const apiKey = GEMINI_API_KEY?.trim();
  if (ANALYSIS_MODE !== "ai" || !apiKey || !/^[\x21-\x7e]+$/.test(apiKey)) {
    throw new ProviderError("SERVICE_UNAVAILABLE");
  }

  const deadline = AbortSignal.timeout(30_000);
  const signal = input.signal ? AbortSignal.any([input.signal, deadline]) : deadline;
  let response: unknown;
  try {
    signal.throwIfAborted();
    const responseJsonSchema = z.toJSONSchema(input.schema);
    delete responseJsonSchema.$schema;
    const client = new GoogleGenAI({
      apiKey,
      enterprise: false,
      apiVersion: "v1beta",
      httpOptions: {
        baseUrl: origin,
        retryOptions: { attempts: 1 },
        fetch: (url, options) => {
          if (new URL(url instanceof Request ? url.url : url).origin !== origin) throw new Error();
          return fetch(url, { ...options, redirect: "error" });
        },
      },
    });
    response = await client.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: JSON.stringify(input.data) }] }],
      config: {
        systemInstruction: input.instructions,
        responseMimeType: "application/json",
        responseJsonSchema,
        candidateCount: 1,
        maxOutputTokens: 4096,
        automaticContinuation: false,
        automaticFunctionCalling: { disable: true },
        abortSignal: signal,
      },
    });
    signal.throwIfAborted();
  } catch (error) {
    if (input.signal?.aborted) throw new ProviderError("ANALYSIS_CANCELLED");
    if (deadline.aborted) throw new ProviderError("ANALYSIS_TIMEOUT");
    throw providerFailure(error);
  }

  const data = parseStructuredCandidate(response);
  const parsed = input.schema.safeParse(data);
  if (!parsed.success) throw new ProviderError("PROVIDER_ERROR", "invalid_output", { category: "analysis_schema" });
  return { untrustedOutput: parsed.data };
}
