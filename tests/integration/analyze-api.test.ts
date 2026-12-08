import OpenAI from "openai";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import reviewedExamples from "@/data/examples/reviewed.json";
import { createAnalyzeHandler, MAX_ANALYZE_BODY_BYTES } from "@/lib/analysis/analyze-handler";
import * as catalog from "@/lib/evidence/catalog";
import { blue, projection, source } from "../fixtures/analysis/approved-library";
import { syntheticFixture } from "../fixtures/analysis/reviewed-shape";

const sdk = vi.hoisted(() => ({ construct: vi.fn(), create: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("openai", async (importOriginal) => {
  const { default: Original } = await importOriginal<typeof import("openai")>();
  class MockOpenAI extends Original {
    constructor(options: ConstructorParameters<typeof Original>[0]) {
      super(options);
      sdk.construct(options);
      this.responses.create = sdk.create;
    }
  }
  return { default: MockOpenAI };
});

const outbound = vi.fn(() => { throw new Error("Unexpected outbound request"); });
const endpoint = "http://localhost/api/analyze";
const text = { platform: "whatsapp", inputType: "text", content: blue.statement };
const url = { platform: "tiktok", inputType: "url", content: "https://www.tiktok.com/@test/video/123" };
const example = { platform: "tiktok", inputType: "example", exampleId: "unknown-example" };
const controlled = createAnalyzeHandler({ controlledAnalysisAuthorized: true });
const headers = { "Content-Type": "application/json" };
const inventory: unknown[] = reviewedExamples;

function request(payload: unknown, signal?: AbortSignal) {
  return new Request(endpoint, { method: "POST", body: JSON.stringify(payload), headers, signal });
}

function providerReply(part: object) {
  return { status: "completed", output: [{ type: "message", role: "assistant", status: "completed", content: [part] }] };
}

function output(claims: unknown[], limitExceeded = false) {
  return providerReply({ type: "output_text", text: JSON.stringify({ claims, limitExceeded }) });
}

function authorizeMockEvidence() {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.spyOn(catalog, "loadApprovedEvidence").mockReturnValue(projection);
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect([...response.headers.keys()]).not.toContain("set-cookie");
  const result = await response.json();
  expect(result).toEqual({ status: "error", code, message: expect.any(String) });
  expect(result.message).not.toMatch(/private-marker|test-placeholder|El estante azul|https:\/\//);
}

beforeEach(() => {
  vi.stubEnv("ANALYSIS_MODE", undefined);
  vi.stubEnv("ANALYSIS_PROVIDER", undefined);
  vi.stubEnv("OPENAI_API_KEY", "test-placeholder");
  vi.stubEnv("OPENAI_ANALYSIS_MODEL", "test-model");
  vi.stubGlobal("fetch", outbound);
});

afterEach(() => {
  expect(outbound).not.toHaveBeenCalled();
  inventory.length = 0;
  vi.resetAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it.each([
  ["{", "application/json"],
  ["null", "application/json"],
  ["[]", "application/json"],
  [JSON.stringify(text), "text/plain"],
  [JSON.stringify(text), "application/jsonp"],
  ["", "application/json"],
])("rejects malformed or unsupported request %s (%s)", async (body, contentType) => {
  await expectError(await POST(new Request(endpoint, { method: "POST", body, headers: { "Content-Type": contentType } })),
    400, "INVALID_INPUT");
  expect(sdk.construct).not.toHaveBeenCalled();
});

it("rejects an absent content type and invalid UTF-8", async () => {
  await expectError(await POST(new Request(endpoint, { method: "POST", body: new Uint8Array([123]) })), 400, "INVALID_INPUT");
  await expectError(await POST(new Request(endpoint, {
    method: "POST", headers, body: new Uint8Array([0x22, 0xff, 0x22]),
  })), 400, "INVALID_INPUT");
});

it.each([
  { ...url, platform: "whatsapp" },
  { ...url, content: "https://tiktok.com.example.org/@test/video/123" },
  { ...text, content: "   " },
  { ...text, mode: "ai" },
  { ...text, controlledAnalysisAuthorized: true },
])("uses authoritative validation before resolution (%j)", async (payload) => {
  const evidence = vi.spyOn(catalog, "loadApprovedEvidence");
  await expectError(await POST(request(payload)), 400, "INVALID_INPUT");
  expect(evidence).not.toHaveBeenCalled();
  expect(sdk.construct).not.toHaveBeenCalled();
});

it("rejects an oversized declared body and cancels an oversized stream even with a misleading length", async () => {
  await expectError(await POST(new Request(endpoint, {
    method: "POST", headers: { ...headers, "Content-Length": String(MAX_ANALYZE_BODY_BYTES + 1) }, body: "{}",
  })), 413, "INPUT_TOO_LONG");

  const cancel = vi.fn();
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(MAX_ANALYZE_BODY_BYTES).fill(32));
      controller.enqueue(new Uint8Array([32]));
    },
    cancel,
  });
  const init = { method: "POST", headers: { ...headers, "Content-Length": "2" }, body, duplex: "half" };
  await expectError(await POST(new Request(endpoint, init)), 413, "INPUT_TOO_LONG");
  expect(cancel).toHaveBeenCalledOnce();
});

it("allows a fully escaped maximum-length field and rejects an oversized decoded field", async () => {
  const body = `{"platform":"whatsapp","inputType":"text","content":"${"\\u00f1".repeat(5_000)}"}`;
  await expectError(await POST(new Request(endpoint, {
    method: "POST", body, headers: { "Content-Type": "Application/JSON; charset=utf-8" },
  })), 422, "CONTENT_UNAVAILABLE");
  await expectError(await POST(request({ ...text, content: "ñ".repeat(5_001) })), 413, "INPUT_TOO_LONG");
});

it.each([text, url, example])("fails closed against the empty demo inventory (%j)", async (input) => {
  vi.stubEnv("OPENAI_API_KEY", "");
  await expectError(await POST(request(input)), 422, "CONTENT_UNAVAILABLE");
  expect(sdk.construct).not.toHaveBeenCalled();
});

it("requires authorization independently of server mode and ignores unknown URLs and example IDs in AI mode", async () => {
  authorizeMockEvidence();
  await expectError(await POST(request(text)), 503, "SERVICE_UNAVAILABLE");
  await expectError(await controlled(request(url)), 422, "CONTENT_UNAVAILABLE");
  await expectError(await controlled(request(example)), 422, "CONTENT_UNAVAILABLE");
  vi.stubEnv("ANALYSIS_MODE", "typo");
  await expectError(await controlled(request(text)), 503, "SERVICE_UNAVAILABLE");
  expect(sdk.construct).not.toHaveBeenCalled();
});

it("returns only the matching prepared fixture, labeled demo even in controlled AI mode", async () => {
  authorizeMockEvidence();
  inventory.push({
    ...syntheticFixture,
    content: blue.statement,
    reviewedResult: {
      evidenceVersion: projection.evidenceVersion,
      claims: [{
        id: "test-claim", originalText: blue.statement, topic: blue.topic, status: "SUPPORTED",
        explanation: "Descripción sintética de prueba.", evidenceIds: [blue.id], unsupportedReason: null,
      }],
    },
  });
  const input = { ...example, exampleId: syntheticFixture.id };
  await expectError(await controlled(request({ ...input, platform: "instagram" })), 422, "CONTENT_UNAVAILABLE");
  const response = await controlled(request(input));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const body = await response.json();
  expect(body).not.toHaveProperty("ok");
  expect(body).toMatchObject({
    status: "completed", mode: "demo", inputOrigin: "example", evidenceVersion: projection.evidenceVersion,
    summary: { unsupportedPercentage: 0, coveragePercentage: 100 },
    claims: [{ originalText: blue.statement, evidenceIds: [source.id] }],
    sources: [{ id: source.id, url: source.url }],
  });
  expect(sdk.construct).not.toHaveBeenCalled();
});

it("returns service unavailable without approved evidence or a valid provider configuration", async () => {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  await expectError(await controlled(request(text)), 503, "SERVICE_UNAVAILABLE");
  authorizeMockEvidence();
  vi.stubEnv("OPENAI_API_KEY", "");
  await expectError(await controlled(request(text)), 503, "SERVICE_UNAVAILABLE");
  expect(sdk.construct).not.toHaveBeenCalled();
});

it.each(["gemini", "", "unknown"])("fails closed with server provider selection %j", async (provider) => {
  authorizeMockEvidence();
  vi.stubEnv("ANALYSIS_PROVIDER", provider);
  vi.stubEnv("GEMINI_API_KEY", "synthetic-gemini-key");
  vi.stubEnv("GEMINI_ANALYSIS_MODEL", "gemini-3.1-flash-lite");

  await expectError(await POST(request(text)), 503, "SERVICE_UNAVAILABLE");
  await expectError(await controlled(request(text)), 503, "SERVICE_UNAVAILABLE");
  await expectError(await controlled(request({ ...text, provider: "openai" })), 400, "INVALID_INPUT");
  expect(sdk.construct).not.toHaveBeenCalled();
});

it("serves the production demo with no provider credentials", async () => {
  vi.stubEnv("ANALYSIS_MODE", "demo");
  vi.stubEnv("ANALYSIS_PROVIDER", "gemini");
  vi.stubEnv("GEMINI_API_KEY", undefined);
  vi.stubEnv("OPENAI_API_KEY", undefined);
  await expectError(await POST(request(text)), 422, "CONTENT_UNAVAILABLE");
  expect(sdk.construct).not.toHaveBeenCalled();
});

it("assembles the controlled result from exact spans and trusted evidence, computing scores on the server", async () => {
  authorizeMockEvidence();
  const undecidable = "El estante verde tiene una caja.";
  const content = `  ${blue.statement} ${undecidable}  `;
  sdk.create.mockResolvedValue(output([{
    originalText: blue.statement,
    topic: blue.topic, status: "SUPPORTED", explanation: "substantiated",
    evidence: [{ criterionId: blue.id, excerpt: blue.statement }],
  }, {
    originalText: undecidable,
    topic: blue.topic, status: "INSUFFICIENT_EVIDENCE", explanation: "no_applicable_evidence", evidence: [],
  }]));
  const response = await controlled(request({ ...text, platform: "instagram", content }));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(await response.json()).toEqual({
    status: "completed", mode: "ai", inputOrigin: "transcript", evidenceVersion: projection.evidenceVersion,
    summary: {
      totalClaims: 2, evaluatedClaims: 1, supported: 1, partial: 0, unsupported: 0,
      insufficientEvidence: 1, unsupportedPercentage: 0, coveragePercentage: 50,
    },
    sources: [{ id: source.id, url: source.url, title: source.title, organization: source.organization }],
    claims: [
      expect.objectContaining({
        id: `claim-2-${2 + blue.statement.length}`, originalText: blue.statement, evidenceIds: [source.id],
      }),
      expect.objectContaining({
        id: `claim-${3 + blue.statement.length}-${content.length - 2}`, originalText: undecidable, evidenceIds: [],
      }),
    ],
  });
  expect(sdk.create).toHaveBeenCalledWith(expect.objectContaining({
    store: false, input: [{ role: "user", content: JSON.stringify({ content }) }],
  }), expect.anything());
});

it("rejects legacy OpenAI offsets even when the quotation is exact", async () => {
  authorizeMockEvidence();
  sdk.create.mockResolvedValue(output([{
    originalText: blue.statement, start: 1, end: 2,
    topic: blue.topic, status: "SUPPORTED", explanation: "substantiated",
    evidence: [{ criterionId: blue.id, excerpt: blue.statement }],
  }]));
  await expectError(await controlled(request({ ...text, content: blue.statement })), 502, "PROVIDER_ERROR");
});

it("returns completed null percentages for zero claims and refuses a claim-limit result", async () => {
  authorizeMockEvidence();
  sdk.create.mockResolvedValueOnce(output([])).mockResolvedValueOnce(output([], true));
  const response = await controlled(request(text));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    claims: [], sources: [], summary: { evaluatedClaims: 0, totalClaims: 0, unsupportedPercentage: null, coveragePercentage: null },
  });
  await expectError(await controlled(request(text)), 413, "INPUT_TOO_LONG");
});

it.each([
  providerReply({ type: "refusal", refusal: "private-marker" }),
  providerReply({ type: "output_text", text: "private-marker" }),
  { ...output([]), status: "incomplete" },
])("maps unusable provider responses to a sanitized 502", async (reply) => {
  authorizeMockEvidence();
  sdk.create.mockResolvedValue(reply);
  await expectError(await controlled(request(text)), 502, "PROVIDER_ERROR");
});

it("maps provider timeouts and sanitizes unexpected failures without application logs", async () => {
  authorizeMockEvidence();
  sdk.create.mockRejectedValueOnce(new OpenAI.APIConnectionTimeoutError()).mockRejectedValueOnce(new Error("private-marker"));
  const logs = [vi.spyOn(console, "log"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  await expectError(await controlled(request(text)), 504, "ANALYSIS_TIMEOUT");
  await expectError(await controlled(request(text)), 502, "PROVIDER_ERROR");
  vi.mocked(catalog.loadApprovedEvidence).mockImplementation(() => { throw new Error("private-marker"); });
  await expectError(await controlled(request(text)), 503, "SERVICE_UNAVAILABLE");
  for (const log of logs) expect(log).not.toHaveBeenCalled();
});

it("cancels both a stalled request body and active provider work when the caller disconnects", async () => {
  const bodyCancellation = new AbortController();
  const cancel = vi.fn();
  const init = {
    method: "POST", headers, body: new ReadableStream({ cancel }),
    duplex: "half", signal: bodyCancellation.signal,
  };
  const reading = POST(new Request(endpoint, init));
  bodyCancellation.abort();
  await expectError(await reading, 504, "ANALYSIS_TIMEOUT");
  expect(cancel).toHaveBeenCalledOnce();

  authorizeMockEvidence();
  const abort = new AbortController();
  const started = Promise.withResolvers<AbortSignal>();
  sdk.create.mockImplementation((_input, { signal }: { signal: AbortSignal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    started.resolve(signal);
  }));
  const analyzing = controlled(request(text, abort.signal));
  const providerSignal = await started.promise;
  abort.abort();
  await expectError(await analyzing, 504, "ANALYSIS_TIMEOUT");
  expect(providerSignal.aborted).toBe(true);
});
