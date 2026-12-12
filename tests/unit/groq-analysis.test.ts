import { createHash } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ranks from "js-tiktoken/ranks/o200k_base";
import { providerOutputSchema, verifyEnrolledTranscript, type RequestAnalysis } from "@/lib/analysis/verify-content";
import { groqConfigured, requestGroqAnalysis, serializeGroqRequest } from "@/lib/providers/groq-analysis";
import { groqReservedTokens, groqWireTokens, GROQ_COMPLETION_TOKENS } from "@/lib/providers/groq-token-budget";
import { resolveVerificationProvider, selectVerificationProvider } from "@/lib/providers/verification-provider";
import historical from "../fixtures/analysis/groq-historical-transcript.json";

vi.mock("server-only", () => ({}));

const key = "synthetic-groq-secret";
const text = "En un episodio depresivo pueden cambiar las actividades que una persona disfruta.";
const output = { limitExceeded: false, claims: [] };
const fetchMock = vi.fn<typeof fetch>();
let time = 0;

function reply(content: unknown = JSON.stringify(output), finish_reason = "stop", extra = {}) {
  return Response.json({ model: "openai/gpt-oss-120b", choices: [{
    finish_reason, message: { role: "assistant", content, ...extra },
  }] });
}

async function inputFor(source = text) {
  let input: Parameters<RequestAnalysis>[0] | undefined;
  await verifyEnrolledTranscript(source, async (prepared) => {
    input = prepared;
    return { untrustedOutput: output };
  });
  if (!input) throw new Error("Expected the canonical input");
  return input;
}

const wire = (input: Parameters<RequestAnalysis>[0]) => serializeGroqRequest(input, GROQ_COMPLETION_TOKENS);

beforeEach(() => {
  time += 86_400_001;
  vi.spyOn(performance, "now").mockImplementation(() => time);
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("GROQ_API_KEY", key);
  vi.stubEnv("VERCEL", undefined);
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => reply());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("selects only exact server values with Gemini as the absent default", () => {
  expect(selectVerificationProvider({})).toBe("gemini");
  for (const value of ["", " ", "invalid", "GROQ", " groq "]) {
    expect(selectVerificationProvider({ LIVE_VERIFICATION_PROVIDER: value })).toBeUndefined();
  }
  expect(resolveVerificationProvider({ ANALYSIS_MODE: "ai", GEMINI_API_KEY: "fake" })?.name).toBe("gemini");
  expect(resolveVerificationProvider({ ANALYSIS_MODE: "ai", LIVE_VERIFICATION_PROVIDER: "groq", GROQ_API_KEY: key })?.name).toBe("groq");
  expect(resolveVerificationProvider({ ANALYSIS_MODE: "ai", LIVE_VERIFICATION_PROVIDER: "groq", GEMINI_API_KEY: "fake" })).toBeUndefined();
  for (const env of [{ ANALYSIS_MODE: "demo" }, { VERCEL: "1" }, { GROQ_API_KEY: "invalid key" }]) {
    expect(groqConfigured({ ANALYSIS_MODE: "ai", GROQ_API_KEY: key, ...env })).toBe(false);
  }
});

it("posts one strict, complete native-fetch request without tools, streaming or reasoning disclosure", async () => {
  const input = await inputFor();
  await expect(requestGroqAnalysis(input)).resolves.toEqual({ untrustedOutput: output });
  expect(fetchMock).toHaveBeenCalledOnce();
  const [destination, init] = fetchMock.mock.calls[0];
  expect(destination).toBe("https://api.groq.com/openai/v1/chat/completions");
  expect(init).toMatchObject({ method: "POST", cache: "no-store", redirect: "error", headers: { authorization: `Bearer ${key}` } });
  const body = JSON.parse(String(init?.body));
  expect(body).toMatchObject({
    model: "openai/gpt-oss-120b", reasoning_effort: "low", include_reasoning: false,
    tool_choice: "none", stream: false, max_completion_tokens: 4096,
    response_format: { type: "json_schema", json_schema: { strict: true, schema: {
      required: ["limitExceeded", "claims"], additionalProperties: false,
      properties: { claims: { items: {
        required: ["originalText", "segmentIds", "topic", "status", "explanation", "criterionIds"],
        additionalProperties: false,
      } } },
    } } },
  });
  for (const parameter of ["tools", "temperature", "seed", "reasoning_format"]) expect(body).not.toHaveProperty(parameter);
  const payload = JSON.parse(body.messages[1].content);
  expect(payload).toEqual(input.data);
  expect(payload.eligibleCriteria).toHaveLength(12);
  expect(String(init?.body)).not.toContain(key);
});

it.each([
  [400, "PROVIDER_ERROR", "upstream_http"],
  [401, "SERVICE_UNAVAILABLE", "verification_not_configured"],
  [403, "SERVICE_UNAVAILABLE", "verification_not_configured"],
  [429, "SERVICE_UNAVAILABLE", "upstream_http"],
  [503, "SERVICE_UNAVAILABLE", "upstream_http"],
])("sanitizes HTTP %s and dispatches only once", async (status, code, category) => {
  fetchMock.mockImplementation(async () => new Response("private-marker", { status }));
  const error = await requestGroqAnalysis(await inputFor()).catch((reason: unknown) => reason);
  expect(error).toMatchObject({ code, detail: { category, httpStatus: status } });
  expect(String(error)).not.toMatch(/private-marker|synthetic-groq-secret/);
  expect(fetchMock).toHaveBeenCalledOnce();
});

it.each([
  ["envelope", () => Response.json({ choices: [] }), "groq_response_envelope"],
  ["invalid response JSON", () => new Response("{"), "groq_response_envelope"],
  ["invalid candidate JSON", () => reply("private-marker"), "candidate_json"],
  ["schema", () => reply('{"claims":{},"limitExceeded":false}'), "analysis_schema"],
  ["local bounds", () => reply(JSON.stringify({ ...output, claims: [{
    originalText: text, topic: "depression", status: "SUPPORTED", explanation: "substantiated",
    segmentIds: ["s1", "s2", "s3"], criterionIds: ["depression-interest"],
  }] })), "analysis_schema"],
  ["length", () => reply(null, "length"), "candidate_truncated"],
  ["tool execution", () => reply(undefined, "tool_calls"), "candidate_finish"],
  ["refusal", () => reply(null, "content_filter"), "candidate_refused"],
  ["reasoning", () => reply(undefined, "stop", { reasoning: "private-marker" }), "candidate_unexpected_content"],
  ["citations", () => reply(undefined, "stop", { citations: ["private-marker"] }), "candidate_unexpected_content"],
] as const)("fails closed on %s", async (_name, fixture, category) => {
  fetchMock.mockImplementation(async () => fixture());
  const error = await requestGroqAnalysis(await inputFor()).catch((reason: unknown) => reason);
  expect(error).toMatchObject({ code: "PROVIDER_ERROR", detail: { category } });
  expect(String(error)).not.toContain("private-marker");
  expect(fetchMock).toHaveBeenCalledOnce();
});

it.each(["caller", "deadline", "body"] as const)("aborts %s without exposing abort text", async (kind) => {
  const controller = new AbortController();
  if (kind !== "caller") vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
  fetchMock.mockImplementation(async (_url, init) => {
    const stall = () => new Promise<never>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
      controller.abort(new Error("private-marker"));
    });
    return kind === "body" ? Object.assign(new Response(), { json: stall }) : stall();
  });
  const input = await inputFor();
  await expect(requestGroqAnalysis({ ...input, signal: kind === "caller" ? controller.signal : undefined }))
    .rejects.toMatchObject({ code: kind === "caller" ? "ANALYSIS_CANCELLED" : "ANALYSIS_TIMEOUT" });
  expect(fetchMock).toHaveBeenCalledOnce();
});

it("does not dispatch with an invalid key or when already cancelled", async () => {
  const input = await inputFor();
  vi.stubEnv("GROQ_API_KEY", "bad key");
  await expect(requestGroqAnalysis(input)).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  vi.stubEnv("GROQ_API_KEY", key);
  await expect(requestGroqAnalysis({ ...input, signal: AbortSignal.abort() })).rejects.toMatchObject({ code: "ANALYSIS_CANCELLED" });
  expect(fetchMock).not.toHaveBeenCalled();
});

it("retains quota after transport failure and immediately refuses another full reservation", async () => {
  fetchMock.mockRejectedValue(new Error("private-marker"));
  const input = await inputFor();
  await expect(requestGroqAnalysis(input)).rejects.toMatchObject({ code: "PROVIDER_ERROR", detail: { category: "transport" } });
  await expect(requestGroqAnalysis(input)).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE", detail: { category: "local_quota" } });
  expect(fetchMock).toHaveBeenCalledOnce();
});

it("uses all 199,998 ordinary ranks with the official o200k_base SHA-256", () => {
  const entries = ranks.bpe_ranks.trim().split("\n").flatMap((line) => {
    const [, position, ...tokens] = line.split(" ");
    return tokens.map((token, index) => ({ token, rank: Number(position) + index }));
  }).sort((a, b) => a.rank - b.rank);
  const canonical = entries.map(({ token, rank }) => `${token} ${rank}\n`).join("");
  expect(entries).toHaveLength(199_998);
  expect(createHash("sha256").update(canonical).digest("hex")).toBe("446a9538cb6c348e3516120d7c08b09f57c36495e2acfffe59a5bf8b0cfb1a2d");
});

const exactly8000 = (unit: string) => unit.repeat(Math.ceil(8_000 / unit.length)).slice(0, 8_000).toWellFormed();
const samples = {
  static: "",
  short: text,
  historical: historical.source,
  prose: exactly8000("Al terminar la clase, comentamos cómo había transcurrido la mañana en el barrio y qué actividades estaban previstas para la tarde. "),
  dense: exactly8000("¿Sí? 鬱𠮷🧪🫨/q7ø "),
  segmented: exactly8000("Sí. No. Claro. Así es. "),
  escaped: "Explicó: \"la palabra ansiedad\".\n📚 漢字 𠮷 \\tab\t <|startoftext|>.",
};

it("matches independent o200k_harmony ordinary encoding counts for full serialized fixtures", async () => {
  const counts: Record<string, number> = {};
  const reservations: Record<string, number> = {};
  for (const [name, source] of Object.entries(samples)) {
    const input = await inputFor(source);
    const serialized = wire(input);
    const body = JSON.parse(serialized);
    expect(JSON.parse(body.messages[1].content).sourceSegments.map(({ text }: { text: string }) => text).join("")).toBe(source);
    counts[name] = groqWireTokens(serialized);
    reservations[name] = groqReservedTokens(serialized);
  }
  // tiktoken 0.14.0 o200k_harmony encode_ordinary over the identical, complete serialized bodies.
  expect(counts).toEqual({ static: 2164, short: 2187, historical: 3214, prose: 4372, dense: 15826, segmented: 19607, escaped: 2221 });
  expect(reservations).toEqual({
    static: 6772, short: 6795, historical: 7822, prose: 8980, dense: 20434, segmented: 24215, escaped: 6829,
  });
  expect(historical.source.length).toBe(3112);
});

it.each([7_999, 8_000, 8_001])("applies admission to exactly %i reserved tokens before fetch", async (target) => {
  const input = { instructions: "Literal assertions only.", schema: providerOutputSchema,
    data: { eligibleCriteria: [], sourceSegments: [{ id: "s1", text: "" }] } };
  const initial = groqReservedTokens(wire(input));
  const segment = input.data.sourceSegments[0];
  for (let length = target - initial - 4; length <= target - initial + 4; length++) {
    segment.text = " a".repeat(length);
    if (groqReservedTokens(wire(input)) === target) break;
  }
  expect(groqReservedTokens(wire(input))).toBe(target);
  const result = requestGroqAnalysis(input);
  if (target > 8_000) {
    await expect(result).rejects.toMatchObject({ code: "INPUT_TOO_LONG", detail: { category: "verification_input_too_large" } });
    expect(fetchMock).not.toHaveBeenCalled();
  } else {
    await expect(result).resolves.toEqual({ untrustedOutput: output });
    expect(fetchMock).toHaveBeenCalledOnce();
  }
});
