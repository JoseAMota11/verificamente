import "server-only";
import { z } from "zod";
import { ProviderError, providerFailure, type StructuredAnalysisInput } from "./analysis-provider.ts";
import { createGroqQuota, GROQ_FREE_TPM, type GroqQuota } from "./groq-quota.ts";
import { sharedStore } from "../quota/redis-store.ts";
import { createSharedGroqQuota } from "../quota/shared-groq-quota.ts";
import { hostedLiveRequested } from "../analysis/hosted-gate.ts";

const model = "openai/gpt-oss-120b";
const endpoint = "https://api.groq.com/openai/v1/chat/completions";
const deadlineMs = 30_000;
const localQuota = createGroqQuota();
/** One process owns the account locally. Hosted instances share the store and refuse work without it. */
const activeQuota = (): GroqQuota => process.env.VERCEL ? createSharedGroqQuota(sharedStore()) : localQuota;

function configuredKey(env: Record<string, string | undefined>) {
  const key = env.GROQ_API_KEY?.trim();
  return env.ANALYSIS_MODE === "ai" && (!env.VERCEL || hostedLiveRequested(env)) && key && /^[\x21-\x7e]+$/u.test(key)
    ? key : undefined;
}

export function groqConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return configuredKey(env) !== undefined;
}

export async function checkGroqQuota(minimumTokens: number) {
  if (!await activeQuota().canReserve(minimumTokens)) throw new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "local_quota" });
}

/** Use the same strict wire subset tested experimentally. Full bounds remain enforced by Zod locally. */
export function serializeGroqRequest<Schema extends z.ZodObject>(
  { schema, instructions, data }: StructuredAnalysisInput<Schema>, completionTokens: number,
): string {
  return JSON.stringify({
    model,
    messages: [{ role: "system", content: instructions }, { role: "user", content: JSON.stringify(data) }],
    reasoning_effort: "low",
    include_reasoning: false,
    response_format: {
      type: "json_schema",
      json_schema: { name: "verificamente_claims", strict: true, schema: z.toJSONSchema(schema, { target: "draft-7" }) },
    },
    stream: false,
    tool_choice: "none",
    max_completion_tokens: completionTokens,
  }, (key, value: unknown) => ["$schema", "minLength", "minItems", "maxItems"].includes(key) ? undefined : value);
}

const envelope = z.object({
  model: z.literal(model),
  choices: z.tuple([z.object({
    finish_reason: z.string(),
    message: z.object({
      role: z.literal("assistant"),
      content: z.unknown().optional(),
      refusal: z.unknown().optional(),
      tool_calls: z.unknown().optional(),
      function_call: z.unknown().optional(),
      executed_tools: z.unknown().optional(),
      reasoning: z.unknown().optional(),
      annotations: z.unknown().optional(),
      citations: z.unknown().optional(),
    }),
  })]),
});

const present = (value: unknown) => value != null && value !== "" && (!Array.isArray(value) || value.length > 0);
const invalid = (category: string) => new ProviderError("PROVIDER_ERROR", "invalid_output", { category });

function parseGroqCandidate(raw: unknown): unknown {
  const parsed = envelope.safeParse(raw);
  if (!parsed.success) throw invalid("groq_response_envelope");
  const [{ finish_reason, message }] = parsed.data.choices;
  if (present(message.refusal) || finish_reason === "content_filter") {
    throw new ProviderError("PROVIDER_ERROR", "refused", { category: "candidate_refused" });
  }
  if (finish_reason !== "stop") throw invalid(finish_reason === "length" ? "candidate_truncated" : "candidate_finish");
  if ([message.tool_calls, message.function_call, message.executed_tools, message.reasoning,
    message.annotations, message.citations].some(present)) throw invalid("candidate_unexpected_content");
  if (typeof message.content !== "string") throw invalid("candidate_json");
  try {
    return JSON.parse(message.content);
  } catch {
    throw invalid("candidate_json");
  }
}

/** Server-only transport. Authorization stays in the analysis handler and enrollment. */
export async function requestGroqAnalysis<Schema extends z.ZodObject>(
  input: StructuredAnalysisInput<Schema>,
  completionTokens?: number,
): Promise<{ untrustedOutput: z.output<Schema> }> {
  const apiKey = configuredKey(process.env);
  if (!apiKey) throw new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "verification_not_configured" });
  const started = performance.now();
  const deadline = AbortSignal.timeout(deadlineMs);
  const signal = input.signal ? AbortSignal.any([input.signal, deadline]) : deadline;
  try {
    signal.throwIfAborted();
    const { GROQ_COMPLETION_TOKENS, groqReservedTokens } = await import("./groq-token-budget.ts");
    const completion = completionTokens ?? GROQ_COMPLETION_TOKENS;
    const body = serializeGroqRequest(input, completion);
    const reserved = groqReservedTokens(body, completion);
    signal.throwIfAborted();
    if (performance.now() - started >= deadlineMs) throw new ProviderError("ANALYSIS_TIMEOUT");
    if (reserved > GROQ_FREE_TPM) {
      throw new ProviderError("INPUT_TOO_LONG", "failed", { category: "verification_input_too_large" });
    }
    // Reserve atomically immediately before dispatch. Failed or ambiguous attempts keep their reservation.
    const quota = activeQuota();
    const reservation = await quota.reserve(reserved);
    if (!reservation) throw new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "local_quota" });
    signal.throwIfAborted();
    const response = await fetch(endpoint, {
      method: "POST", redirect: "error", cache: "no-store", signal,
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body,
    });
    await quota.observe(reservation, response);
    if (response.status !== 200) {
      void response.body?.cancel().catch(() => {});
      if (response.status === 401 || response.status === 403) {
        throw new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "verification_not_configured", httpStatus: response.status });
      }
      throw providerFailure({ status: response.status });
    }
    let raw: unknown;
    try {
      raw = await response.json();
    } catch {
      signal.throwIfAborted();
      throw invalid("groq_response_envelope");
    }
    signal.throwIfAborted();
    if (performance.now() - started >= deadlineMs) throw new ProviderError("ANALYSIS_TIMEOUT");
    const verified = input.schema.safeParse(parseGroqCandidate(raw));
    if (!verified.success) throw invalid("analysis_schema");
    return { untrustedOutput: verified.data };
  } catch (error) {
    if (input.signal?.aborted) throw new ProviderError("ANALYSIS_CANCELLED");
    if (deadline.aborted) throw new ProviderError("ANALYSIS_TIMEOUT");
    if (error instanceof ProviderError) throw error;
    // Native fetch exceptions can contain transport internals. Expose only a fixed category.
    throw new ProviderError("PROVIDER_ERROR", "failed", { category: "transport" });
  }
}
