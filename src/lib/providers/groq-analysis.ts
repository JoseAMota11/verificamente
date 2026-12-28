import "server-only";
import { z } from "zod";
import { ProviderError, providerFailure, transportDetail, type QuotaHold, type StructuredAnalysisInput } from "./analysis-provider.ts";
import { createGroqQuota, GROQ_FREE_TPM, type GroqQuota, type QuotaRefusal } from "./groq-quota.ts";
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

const quotaError = (refusal?: QuotaRefusal) =>
  new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "local_quota", ...refusal });

/**
 * Ask once. A limit can expire between the refusal and the question of how long it lasts: only then, ask once more.
 * Neither a refused reservation nor a check spends quota. A quota that never reports times is not asked again.
 */
async function admitted<Granted>(quota: GroqQuota, tokens: number, ask: () => Granted | Promise<Granted>) {
  let granted = await ask();
  let refusal = granted ? undefined : quota.refusal?.(tokens);
  if (!granted && !refusal && quota.refusal) {
    granted = await ask();
    if (!granted) refusal = quota.refusal(tokens);
  }
  return { granted, refusal };
}

/** `maxWaitMs` admits work that reaches the provider later: it is refused only if the quota would still be short then. */
export async function checkGroqQuota(minimumTokens: number, maxWaitMs = 0) {
  const quota = activeQuota();
  const { granted, refusal } = await admitted(quota, minimumTokens, () => quota.canReserve(minimumTokens));
  if (granted) return;
  if (refusal?.retryAfterMs !== undefined && refusal.retryAfterMs <= maxWaitMs) return;
  throw quotaError(refusal);
}

function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = () => { clearTimeout(timer); reject(signal!.reason); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", stop); resolve(); }, ms);
    if (signal?.aborted) return stop();
    signal?.addEventListener("abort", stop, { once: true });
  });
}

/**
 * Reserve now, or once the minute window clears if the caller allows a wait. Nothing has been sent at this point.
 * `onResume` runs after every wait, before anything else can fail.
 */
async function reserveOrWait(quota: GroqQuota, tokens: number, onResume: () => void, hold?: QuotaHold, signal?: AbortSignal) {
  for (let waited = false; ; waited = true) {
    const { granted: reservation, refusal } = await admitted(quota, tokens, () => quota.reserve(tokens));
    if (reservation) {
      if (waited) hold?.onProgress?.({ status: "processing" });
      return reservation;
    }
    const wait = refusal?.retryAfterMs;
    if (!hold || wait === undefined || performance.now() + wait > hold.until) throw quotaError(refusal);
    hold.onProgress?.({ status: "waiting", retryAfterSeconds: Math.max(1, Math.ceil(wait / 1_000)) });
    await pause(wait, signal);
    onResume();
  }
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
  hold?: QuotaHold,
): Promise<{ untrustedOutput: z.output<Schema> }> {
  const apiKey = configuredKey(process.env);
  if (!apiKey) throw new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "verification_not_configured" });
  let started = performance.now();
  let deadline = AbortSignal.timeout(deadlineMs);
  const bounded = () => input.signal ? AbortSignal.any([input.signal, deadline]) : deadline;
  let signal = bounded();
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
    const reservation = await reserveOrWait(quota, reserved, () => {
      // The 30 s bound the provider request. The wait before it is bounded by `hold.until`, so the timer that ran
      // during the wait says nothing about what follows, including a refusal.
      started = performance.now();
      deadline = AbortSignal.timeout(deadlineMs);
      signal = bounded();
    }, hold, input.signal);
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
      if (response.status === 429) {
        throw new ProviderError("SERVICE_UNAVAILABLE", "failed", {
          ...transportDetail({ status: 429 }), ...quota.refusal?.(reserved),
        });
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
