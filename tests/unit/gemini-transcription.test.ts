import { mkdtempSync, rmSync, truncateSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GEMINI_MAX_MEDIA_BYTES } from "@/lib/media/limits";
import { requestGeminiTranscription } from "@/lib/providers/gemini-transcription";

vi.mock("server-only", () => ({}));

const bytes = Buffer.from("0000ftypisom");
const output = { status: "transcribed", segments: [{ start: 0, end: 1, text: "No es así." }] };
const guard = vi.fn<typeof fetch>();
const transport = vi.fn<typeof fetch>();
let scratch: string;
let path: string;

function reply(value: unknown, finishReason = "STOP") {
  return Response.json({
    candidates: [{ finishReason, content: { role: "model", parts: [{ text: JSON.stringify(value) }] } }],
    usageMetadata: { totalTokenCount: 903 },
  });
}
const run = (overrides: Partial<Parameters<typeof requestGeminiTranscription>[0]> & { bytes?: Buffer } = {}) => {
  const { bytes, ...input } = overrides;
  if (bytes) writeFileSync(path, bytes);
  return requestGeminiTranscription({ path, durationSeconds: 2, transport, ...input });
};

beforeEach(() => {
  scratch = mkdtempSync("/tmp/verificamente-test-gemini-");
  path = join(scratch, "clip.mp4");
  writeFileSync(path, bytes, { mode: 0o600 });
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("GEMINI_API_KEY", "synthetic-key");
  vi.stubGlobal("fetch", guard);
  guard.mockRejectedValue(new Error("global fetch must not be used"));
});

afterEach(() => {
  rmSync(scratch, { recursive: true, force: true });
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("sends one inline-MP4 request to the pinned endpoint without tools, retries or redirects", async () => {
  transport.mockResolvedValue(reply(output));
  await expect(run()).resolves.toEqual(output);
  expect(transport).toHaveBeenCalledOnce();
  expect(guard).not.toHaveBeenCalled();
  const [target, options] = transport.mock.calls[0];
  expect(String(target)).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
  expect(options?.redirect).toBe("error");
  const body = JSON.parse(String(options?.body));
  expect(body.contents[0].parts[0].inlineData).toEqual({ data: bytes.toString("base64"), mimeType: "video/mp4" });
  expect(body.tools).toBeUndefined();
  expect(body.generationConfig).toMatchObject({ candidateCount: 1, maxOutputTokens: 4096, responseMimeType: "application/json" });
  expect(JSON.stringify(body)).not.toContain("synthetic-key");
});

it("accepts an explicit no-speech result", async () => {
  transport.mockResolvedValue(reply({ status: "no_intelligible_speech", segments: [] }));
  await expect(run()).resolves.toEqual({ status: "no_intelligible_speech", segments: [] });
});

it.each([
  ["empty transcribed list", { status: "transcribed", segments: [] }],
  ["speech with no-speech status", { status: "no_intelligible_speech", segments: output.segments }],
  ["overlapping segments", { status: "transcribed", segments: [{ start: 0, end: 1, text: "a" }, { start: 0.5, end: 1.5, text: "b" }] }],
  ["segment beyond duration", { status: "transcribed", segments: [{ start: 0, end: 5, text: "a" }] }],
  ["reversed segment", { status: "transcribed", segments: [{ start: 1, end: 1, text: "a" }] }],
  ["blank text", { status: "transcribed", segments: [{ start: 0, end: 1, text: "  " }] }],
  ["extra field", { status: "transcribed", segments: output.segments, summary: "x" }],
  ["unknown status", { status: "done", segments: [] }],
])("rejects malformed output: %s", async (_name, value) => {
  transport.mockResolvedValue(reply(value));
  await expect(run()).rejects.toMatchObject({ code: "PROVIDER_ERROR", reason: "invalid_output" });
  expect(transport).toHaveBeenCalledOnce();
});

it.each(["MAX_TOKENS", "SAFETY"])("rejects an incomplete or refused candidate (%s)", async (finishReason) => {
  transport.mockResolvedValue(reply(output, finishReason));
  await expect(run()).rejects.toMatchObject({ code: "PROVIDER_ERROR" });
});

it("does not retry a provider failure", async () => {
  transport.mockResolvedValue(Response.json({ error: { code: 500, message: "private-marker" } }, { status: 500 }));
  await expect(run()).rejects.toMatchObject({ code: "PROVIDER_ERROR", reason: "failed" });
  expect(transport).toHaveBeenCalledOnce();
});

it.each([429, 503])("reports upstream HTTP %i as temporary unavailability with no retry", async (status) => {
  transport.mockResolvedValue(Response.json({ error: { code: status, message: "private-marker" } }, { status }));
  await expect(run()).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE", reason: "failed", detail: { httpStatus: status } });
  expect(transport).toHaveBeenCalledOnce();
});

it.each([
  ["invalid ftyp", { bytes: Buffer.from("bad file bytes") }],
  ["tiny file", { bytes: Buffer.from("ftyp") }],
  ["zero duration", { durationSeconds: 0 }],
  ["NaN duration", { durationSeconds: Number.NaN }],
])("makes no request for invalid input: %s", async (_name, overrides) => {
  await expect(run(overrides)).rejects.toMatchObject({ kind: "invalid_media" });
  expect(transport).not.toHaveBeenCalled();
});

it("accepts a 5 MiB clip at 180 seconds with the complete JSON body below 20 MB", async () => {
  truncateSync(path, GEMINI_MAX_MEDIA_BYTES);
  transport.mockResolvedValue(reply(output));
  await expect(run({ durationSeconds: 180 })).resolves.toEqual(output);
  const body = String(transport.mock.calls[0][1]?.body);
  const encoded = JSON.parse(body).contents[0].parts[0].inlineData.data;
  expect(encoded.length).toBe(4 * Math.ceil(GEMINI_MAX_MEDIA_BYTES / 3));
  expect(Buffer.byteLength(body)).toBeGreaterThan(encoded.length);
  expect(Buffer.byteLength(body)).toBeLessThan(20_000_000);
});

it("rejects out-of-bounds size and duration before sending Gemini a request", async () => {
  await expect(run({ durationSeconds: 180.001 })).rejects.toMatchObject({ kind: "too_long" });
  truncateSync(path, GEMINI_MAX_MEDIA_BYTES + 1);
  await expect(run()).rejects.toMatchObject({ code: "CONTENT_UNAVAILABLE", reason: "transcription_media_too_large" });
  expect(transport).not.toHaveBeenCalled();
});

it("maps upstream HTTP 413 to a payload refusal with exactly one request", async () => {
  transport.mockResolvedValue(Response.json({ error: { code: 413, message: "private-marker" } }, { status: 413 }));
  await expect(run()).rejects.toMatchObject({ code: "CONTENT_UNAVAILABLE", reason: "transcription_payload_too_large" });
  expect(transport).toHaveBeenCalledOnce();
});

it.each([
  ["demo mode", () => vi.stubEnv("ANALYSIS_MODE", "demo")],
  ["missing key", () => vi.stubEnv("GEMINI_API_KEY", "")],
  ["unsafe key", () => vi.stubEnv("GEMINI_API_KEY", "bad key")],
])("makes no request without live configuration: %s", async (_name, configure) => {
  configure();
  await expect(run()).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  expect(transport).not.toHaveBeenCalled();
});

it("reports cancellation and the provider deadline distinctly", async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(run({ signal: controller.signal })).rejects.toMatchObject({ code: "ANALYSIS_CANCELLED" });
  expect(transport).not.toHaveBeenCalled();

  const deadline = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(deadline.signal);
  transport.mockImplementation((_url, options) => new Promise((_resolve, reject) => {
    options?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
  }));
  const settled = expect(run()).rejects.toMatchObject({ code: "ANALYSIS_TIMEOUT" });
  await vi.waitFor(() => expect(transport).toHaveBeenCalledOnce());
  expect(timeout).toHaveBeenCalledWith(30_000);
  deadline.abort(new DOMException("Synthetic timeout", "TimeoutError"));
  await settled;
  timeout.mockRestore();
});

it("accepts a signature-only part beside the text part, as the validated experiment did", async () => {
  transport.mockResolvedValue(Response.json({ candidates: [{ finishReason: "STOP", content: { role: "model", parts: [
    { thoughtSignature: "opaque" }, { text: JSON.stringify(output), thoughtSignature: "opaque" },
  ] } }] }));
  await expect(run()).resolves.toEqual(output);
});

it.each([
  ["a non-text part kind", { finishReason: "STOP", content: { role: "model", parts: [{ functionCall: { name: "x" } }] } }, "content_shape"],
  ["a part-less answer", { finishReason: "STOP", content: { role: "model", parts: [{ thoughtSignature: "s" }] } }, "empty_text"],
  ["truncated output", { finishReason: "MAX_TOKENS", content: { role: "model", parts: [{ text: "{" }] } }, "finish_not_stop"],
  ["a safety stop", { finishReason: "SAFETY" }, "candidate_refused"],
])("reports a closed diagnostic category for %s", async (_name, candidate, category) => {
  transport.mockResolvedValue(Response.json({ candidates: [candidate] }));
  const error = await run().catch((caught) => caught);
  expect(error.detail).toMatchObject({ category });
  expect(JSON.stringify(error.detail)).not.toMatch(/functionCall|opaque/);
});

it("records the upstream HTTP status of a provider failure without its message", async () => {
  transport.mockResolvedValue(Response.json({ error: { code: 429, message: "private-marker", status: "RESOURCE_EXHAUSTED" } }, { status: 429 }));
  const error = await run().catch((caught) => caught);
  expect(error.detail).toEqual({ category: "upstream_http", httpStatus: 429, errorName: "ApiError" });
});

it("records a pure transport failure and the response-validation category separately", async () => {
  transport.mockRejectedValue(Object.assign(new TypeError("fetch failed private-marker"), { cause: { code: "ECONNRESET" } }));
  const transportError = await run().catch((caught) => caught);
  expect(transportError.detail).toEqual({ category: "transport", errorName: "TypeError", errorCode: "ECONNRESET" });
  transport.mockResolvedValue(reply({ status: "transcribed", segments: [{ start: 0, end: 5, text: "a" }] }));
  expect((await run().catch((caught) => caught)).detail).toEqual({ category: "segment_beyond_duration" });
});
