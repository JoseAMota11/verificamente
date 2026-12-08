import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { ProviderError, type StructuredAnalysisInput } from "./analysis-provider";

const origin = "https://generativelanguage.googleapis.com";
const unspecifiedBlockReasons = new Set(["BLOCK_REASON_UNSPECIFIED", "BLOCKED_REASON_UNSPECIFIED"]);
const refusedFinishReasons = new Set([
  "SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "ESCALATION", "PUP_LIMITED_DISABLED",
]);
const envelopeSchema = z.object({
  promptFeedback: z.object({ blockReason: z.string().min(1).optional() }).optional(),
  candidates: z.array(z.unknown()).optional(),
});
const candidateSchema = z.object({
  finishReason: z.string(),
  content: z.unknown().optional(),
  safetyRatings: z.array(z.object({ blocked: z.boolean().optional() })).optional(),
});
const contentSchema = z.object({
  role: z.literal("model"),
  parts: z.array(z.strictObject({
    text: z.string(),
    thought: z.boolean().optional(),
    thoughtSignature: z.string().optional(),
  })).min(1),
});

/** Candidate for a separately authorized synthetic evaluation. The analysis route does not import this adapter. */
export async function requestGeminiAnalysis<Schema extends z.ZodObject>(
  input: StructuredAnalysisInput<Schema>,
): Promise<{ untrustedOutput: z.output<Schema> }> {
  const { ANALYSIS_MODE, ANALYSIS_PROVIDER, GEMINI_API_KEY, GEMINI_ANALYSIS_MODEL } = process.env;
  const apiKey = GEMINI_API_KEY?.trim();
  const model = GEMINI_ANALYSIS_MODEL?.trim();
  if (ANALYSIS_MODE !== "ai" || ANALYSIS_PROVIDER !== "gemini"
      || !apiKey || !/^[\x21-\x7e]+$/.test(apiKey) || !model || !/^gemini-[a-z0-9][a-z0-9.-]*$/.test(model)) {
    throw new ProviderError("SERVICE_UNAVAILABLE");
  }

  const deadline = AbortSignal.timeout(30_000);
  const signal = input.signal ? AbortSignal.any([input.signal, deadline]) : deadline;
  const invalidOutput = new ProviderError("PROVIDER_ERROR", "invalid_output");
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
      contents: [{ role: "user", parts: [{ text: JSON.stringify({ content: input.content }) }] }],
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
  } catch {
    if (input.signal?.aborted) throw new ProviderError("ANALYSIS_CANCELLED");
    if (deadline.aborted) throw new ProviderError("ANALYSIS_TIMEOUT");
    throw new ProviderError("PROVIDER_ERROR", "failed");
  }

  const envelope = envelopeSchema.safeParse(response);
  if (!envelope.success) throw invalidOutput;
  const { promptFeedback, candidates } = envelope.data;
  if (promptFeedback?.blockReason && !unspecifiedBlockReasons.has(promptFeedback.blockReason)) {
    throw new ProviderError("PROVIDER_ERROR", "refused");
  }
  if (candidates?.length !== 1) throw invalidOutput;

  const candidate = candidateSchema.safeParse(candidates[0]);
  if (!candidate.success) throw invalidOutput;
  if (refusedFinishReasons.has(candidate.data.finishReason) || candidate.data.safetyRatings?.some(({ blocked }) => blocked)) {
    throw new ProviderError("PROVIDER_ERROR", "refused");
  }
  if (candidate.data.finishReason !== "STOP") throw invalidOutput;

  const content = contentSchema.safeParse(candidate.data.content);
  if (!content.success) throw invalidOutput;
  const text = content.data.parts.filter((part) => !part.thought).map((part) => part.text).join("");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw invalidOutput;
  }
  const parsed = input.schema.safeParse(data);
  if (!parsed.success) throw invalidOutput;
  return { untrustedOutput: parsed.data };
}
