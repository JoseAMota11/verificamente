import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { providerOutputSchema } from "@/lib/analysis/verify-content";
import { ProviderError } from "@/lib/providers/analysis-provider";
import { requestGeminiAnalysis } from "@/lib/providers/gemini-analysis";

vi.mock("server-only", () => ({}));

const candidate = (text: string, finishReason = "STOP") => ({
  finishReason,
  content: { role: "model", parts: [{ text }] },
});
const valid = { claims: [], limitExceeded: false };
const validJson = JSON.stringify(valid);
const instructions = "Synthetic analysis instructions.";
const content = "🧪 El estante azul tiene dos cajas.";
const data = { sourceSegments: [{ id: "s1", text: content }], eligibleCriteria: [] };
const input = { schema: providerOutputSchema, instructions, data };
const outbound = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const reply = (data: unknown, status = 200) => outbound.mockResolvedValue(Response.json(data, { status }));

beforeEach(() => {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("GEMINI_API_KEY", "synthetic-gemini-key");
  vi.stubGlobal("fetch", outbound);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("sends the canonical JSON schema and separate roles through the SDK with a fixed origin", async () => {
  vi.stubEnv("GOOGLE_GEMINI_BASE_URL", "https://example.invalid");
  vi.stubEnv("GOOGLE_GENAI_API_VERSION", "v1alpha");
  vi.stubEnv("GOOGLE_GENAI_USE_VERTEXAI", "true");
  vi.stubEnv("GEMINI_ANALYSIS_MODEL", "gemini-test-version");
  vi.stubEnv("ANALYSIS_PROVIDER", "other");
  const claim = {
    originalText: content.slice(3),
    topic: "anxiety", status: "INSUFFICIENT_EVIDENCE", explanation: "no_applicable_evidence", segmentIds: ["s1"], criterionIds: [],
  };
  reply({ candidates: [candidate(JSON.stringify({ ...valid, claims: [claim] }))] });
  await expect(requestGeminiAnalysis(input)).resolves.toEqual({ untrustedOutput: { ...valid, claims: [claim] } });

  expect(outbound).toHaveBeenCalledTimes(1);
  const [url, init] = outbound.mock.calls[0];
  expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
  expect(init.redirect).toBe("error");
  expect(new Headers(init.headers).get("x-goog-api-key")).toBe("synthetic-gemini-key");
  const sent = JSON.parse(String(init.body));
  expect(sent).toMatchObject({
    contents: [{ role: "user", parts: [{ text: JSON.stringify(data) }] }],
    systemInstruction: { parts: [{ text: instructions }] },
    generationConfig: {
      candidateCount: 1,
      maxOutputTokens: 4096,
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        additionalProperties: false,
        required: expect.arrayContaining(["claims", "limitExceeded"]),
        properties: {
          claims: {
            type: "array",
            items: {
              additionalProperties: false,
              properties: {
                originalText: { type: "string" },
                segmentIds: { minItems: 1, maxItems: 2, items: { type: "string" } },
                criterionIds: { items: { type: "string" } },
              },
            },
          },
        },
      },
    },
  });
  const claimProperties = sent.generationConfig.responseJsonSchema.properties.claims.items.properties;
  expect(Object.keys(claimProperties).sort()).toEqual(["criterionIds", "explanation", "originalText", "segmentIds", "status", "topic"]);
  expect(sent.generationConfig.responseJsonSchema).not.toHaveProperty("$schema");
  expect(sent).not.toHaveProperty("tools");
});

it("assembles visible text parts while excluding thinking text", async () => {
  reply({ candidates: [{ finishReason: "STOP", content: { role: "model", parts: [
    { text: "synthetic thinking", thought: true }, { text: '{"claims":[],' }, { text: '"limitExceeded":false}' },
  ] } }] });
  await expect(requestGeminiAnalysis(input)).resolves.toEqual({ untrustedOutput: valid });
});

it.each(["BLOCK_REASON_UNSPECIFIED", "BLOCKED_REASON_UNSPECIFIED", undefined])(
  "accepts a valid candidate with prompt block reason %s",
  async (blockReason) => {
    reply({ promptFeedback: { blockReason }, candidates: [candidate(validJson)] });
    await expect(requestGeminiAnalysis(input)).resolves.toEqual({ untrustedOutput: valid });
  },
);

it.each([
  ["malformed JSON", { candidates: [candidate("{")] }],
  ["prose refusal", { candidates: [candidate("No puedo completar la solicitud.")] }],
  ["missing fields", { candidates: [candidate('{"claims":[]}')] }],
  ["wrong types", { candidates: [candidate('{"claims":[],"limitExceeded":"false"}')] }],
  ["obsolete claim position fields", { candidates: [candidate(JSON.stringify({
    ...valid, claims: [{ originalText: content.slice(3), start: 0, end: 1,
      topic: "anxiety", status: "INSUFFICIENT_EVIDENCE", explanation: "no_applicable_evidence", segmentIds: ["s1"], criterionIds: [],
    }],
  }))] }],
  ["injected trusted metadata", { candidates: [candidate(JSON.stringify({
    ...valid, sources: [{ url: "https://example.invalid" }], reviewStatus: "approved", score: 0, evidenceVersion: "false",
  }))] }],
  ["no candidates", {}],
  ["unspecified block reason without candidates", { promptFeedback: { blockReason: "BLOCKED_REASON_UNSPECIFIED" } }],
  ["invalid prompt feedback", { promptFeedback: { blockReason: null }, candidates: [candidate(validJson)] }],
  ["multiple candidates", { candidates: [candidate(validJson), candidate(validJson)] }],
  ["missing finish reason", { candidates: [{ content: candidate(validJson).content }] }],
  ["missing content", { candidates: [{ finishReason: "STOP" }] }],
  ["unexpected role", { candidates: [{ finishReason: "STOP", content: { role: "user", parts: [{ text: validJson }] } }] }],
  ["unexpected part", { candidates: [{ finishReason: "STOP", content: { role: "model", parts: [
    { text: validJson }, { functionCall: { name: "syntheticTool" } },
  ] } }] }],
  ["truncation with valid-looking JSON", { candidates: [candidate(validJson, "MAX_TOKENS")] }],
  ["incomplete continuation", { candidates: [candidate(validJson, "CONTINUATION")] }],
])("rejects %s as invalid output", async (_label, data) => {
  reply(data);
  await expect(requestGeminiAnalysis(input)).rejects.toMatchObject({ code: "PROVIDER_ERROR", reason: "invalid_output" });
});

it.each([
  { promptFeedback: { blockReason: "SAFETY" } },
  { promptFeedback: { blockReason: "BLOCKLIST" }, candidates: [candidate(validJson)] },
  { promptFeedback: { blockReason: "UNRECOGNIZED_REASON" }, candidates: [candidate(validJson)] },
  { candidates: [{ finishReason: "SAFETY" }] },
  { candidates: [candidate(validJson, "RECITATION")] },
  { candidates: [candidate(validJson, "PROHIBITED_CONTENT")] },
  { candidates: [{ ...candidate(validJson), safetyRatings: [{ blocked: true }] }] },
])("reports an explicit prompt or candidate block as a sanitized refusal", async (data) => {
  reply(data);
  await expect(requestGeminiAnalysis(input)).rejects.toMatchObject({ code: "PROVIDER_ERROR", reason: "refused" });
});

it("rejects a continuation token without sending a second request", async () => {
  outbound.mockResolvedValueOnce(Response.json({
    candidates: [{ ...candidate(validJson, "CONTINUATION"), continuationToken: "synthetic-continuation" }],
  })).mockResolvedValueOnce(Response.json({ candidates: [candidate(validJson)] }));
  await expect(requestGeminiAnalysis(input)).rejects.toMatchObject({ code: "PROVIDER_ERROR", reason: "invalid_output" });
  expect(outbound).toHaveBeenCalledTimes(1);
});

it.each([400, 403, 500])("sanitizes HTTP %i with no retry", async (status) => {
  reply({ error: { code: status, message: "synthetic-private-upstream-detail" } }, status);
  await expect(requestGeminiAnalysis(input)).rejects.toEqual(new ProviderError("PROVIDER_ERROR", "failed"));
  expect(outbound).toHaveBeenCalledTimes(1);
});

it.each([429, 503])("reports upstream HTTP %i as temporary unavailability with no retry", async (status) => {
  reply({ error: { code: status, message: "synthetic-private-upstream-detail" } }, status);
  const error = await requestGeminiAnalysis(input).catch((caught: unknown) => caught);
  expect(error).toEqual(new ProviderError("SERVICE_UNAVAILABLE", "failed"));
  expect(error).toMatchObject({ detail: { category: "upstream_http", httpStatus: status } });
  expect(JSON.stringify(error)).not.toContain("synthetic-private");
  expect(outbound).toHaveBeenCalledTimes(1);
});

it("sanitizes a transport failure without logging or retaining its cause", async () => {
  const errorLog = vi.spyOn(console, "error");
  const warnLog = vi.spyOn(console, "warn");
  outbound.mockRejectedValue(new Error("synthetic-private-transport-detail"));
  const error = requestGeminiAnalysis(input);
  await expect(error).rejects.toMatchObject({ message: "PROVIDER_ERROR", reason: "failed" });
  await expect(error).rejects.not.toHaveProperty("cause");
  expect(errorLog).not.toHaveBeenCalled();
  expect(warnLog).not.toHaveBeenCalled();
});

it.each([
  ["ANALYSIS_MODE", "demo"], ["ANALYSIS_MODE", "invalid-mode"],
  ["GEMINI_API_KEY", undefined], ["GEMINI_API_KEY", "invalid key"],
  ["GEMINI_API_KEY", ""], ["GEMINI_API_KEY", "test\nplaceholder"],
])("requires explicitly valid server configuration for %s (%s)", async (name, value) => {
  vi.stubEnv("GOOGLE_API_KEY", "synthetic-other-sdk-key");
  vi.stubEnv("NEXT_PUBLIC_GEMINI_API_KEY", "synthetic-browser-key");
  vi.stubEnv(name, value);
  await expect(requestGeminiAnalysis(input)).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  expect(outbound).not.toHaveBeenCalled();
});

function pendingUntilAbort() {
  let started!: () => void;
  const inFlight = new Promise<void>((resolve) => { started = resolve; });
  outbound.mockImplementation((_url, { signal }) => new Promise((_resolve, reject) => {
    signal!.addEventListener("abort", () => reject(signal!.reason), { once: true });
    started();
  }));
  return inFlight;
}

it("does not issue a request after caller pre-cancellation", async () => {
  await expect(requestGeminiAnalysis({ ...input, signal: AbortSignal.abort("opaque") }))
    .rejects.toMatchObject({ code: "ANALYSIS_CANCELLED" });
  expect(outbound).not.toHaveBeenCalled();
});

it("passes caller cancellation to the SDK transport", async () => {
  const started = pendingUntilAbort();
  const controller = new AbortController();
  const result = requestGeminiAnalysis({ ...input, signal: controller.signal });
  await started;
  controller.abort(new Error("synthetic-cancel-detail"));
  await expect(result).rejects.toEqual(new ProviderError("ANALYSIS_CANCELLED"));
});

it("bounds the SDK request and distinguishes a deadline from caller cancellation", async () => {
  const started = pendingUntilAbort();
  const deadline = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(deadline.signal);
  const result = requestGeminiAnalysis(input);
  await started;
  expect(timeout).toHaveBeenCalledWith(30_000);
  deadline.abort(new DOMException("Synthetic timeout", "TimeoutError"));
  await expect(result).rejects.toEqual(new ProviderError("ANALYSIS_TIMEOUT"));
});
