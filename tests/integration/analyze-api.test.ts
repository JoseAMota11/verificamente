import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import reviewedExamples from "@/data/examples/reviewed.json";
import { createAnalyzeHandler, MAX_ANALYZE_BODY_BYTES } from "@/lib/analysis/analyze-handler";
import * as catalog from "@/lib/evidence/catalog";
import * as revisions from "@/lib/evidence/revisions";
import { failureGuidance } from "@/lib/analysis/failure-guidance";
import { analyzeErrorSchema, type FailureReason } from "@/types/analysis";
import { blue, projection, source } from "../fixtures/analysis/approved-library";
import { syntheticFixture } from "../fixtures/analysis/reviewed-shape";

vi.mock("server-only", () => ({}));
// These suites exercise the published route without enrollment. The owner's local file must not decide the outcome;
// enrollment itself is covered in local-authorization.test.ts and live-media.test.ts.
vi.mock("@/lib/media/local-authorization", () => ({ loadLocalLiveMedia: () => undefined }));

const outbound = vi.fn<(url: string, options: RequestInit) => Promise<Response>>();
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

function providerReply(text: string, finishReason = "STOP") {
  return Response.json({ candidates: [{ finishReason, content: { role: "model", parts: [{ text }] } }] });
}

function output(claims: unknown[], limitExceeded = false) {
  return providerReply(JSON.stringify({ claims, limitExceeded }));
}

function authorizeMockEvidence() {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.spyOn(catalog, "loadApprovedEvidence").mockReturnValue(projection);
  // The synthetic library has no registered public revision.
  vi.spyOn(revisions, "catalogRevision").mockReturnValue("academic-999");
}

async function expectError(response: Response, status: number, code: string, reason?: FailureReason) {
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect([...response.headers.keys()]).not.toContain("set-cookie");
  const result = await response.json();
  const { category, next, ...rest } = analyzeErrorSchema.parse(result);
  expect(rest).toEqual({ status: "error", code, message: expect.any(String) });
  if (reason) {
    expect({ category, next, message: rest.message }).toEqual({
      category: failureGuidance[reason].category, next: failureGuidance[reason].next, message: failureGuidance[reason].message,
    });
  }
  expect(result.message).not.toMatch(/private-marker|synthetic-gemini-key|El estante azul|https:\/\//);
}

beforeEach(() => {
  vi.stubEnv("ANALYSIS_MODE", undefined);
  vi.stubEnv("GEMINI_API_KEY", "synthetic-gemini-key");
  outbound.mockRejectedValue(new Error("Unexpected outbound request"));
  vi.stubGlobal("fetch", outbound);
});

afterEach(() => {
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
  expect(outbound).not.toHaveBeenCalled();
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
  expect(outbound).not.toHaveBeenCalled();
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
  vi.stubEnv("GEMINI_API_KEY", "");
  await expectError(await POST(request(input)), 422, "CONTENT_UNAVAILABLE");
  expect(outbound).not.toHaveBeenCalled();
});

it("requires authorization independently of server mode and ignores unknown URLs and example IDs in AI mode", async () => {
  authorizeMockEvidence();
  await expectError(await POST(request(text)), 503, "SERVICE_UNAVAILABLE");
  await expectError(await controlled(request(url)), 422, "CONTENT_UNAVAILABLE");
  await expectError(await controlled(request(example)), 422, "CONTENT_UNAVAILABLE");
  vi.stubEnv("ANALYSIS_MODE", "typo");
  await expectError(await controlled(request(text)), 503, "SERVICE_UNAVAILABLE");
  expect(outbound).not.toHaveBeenCalled();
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
  expect(body).not.toHaveProperty("transcript");
  expect(body).toMatchObject({
    status: "completed", mode: "demo", inputOrigin: "example", catalogRevision: "academic-999",
    summary: { unsupportedPercentage: 0, coveragePercentage: 100 },
    claims: [{ originalText: blue.statement, evidenceIds: [source.id] }],
    sources: [{ id: source.id, url: source.url }],
  });
  expect(outbound).not.toHaveBeenCalled();
});

it("returns service unavailable without approved evidence or a valid provider configuration", async () => {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  await expectError(await controlled(request(text)), 503, "SERVICE_UNAVAILABLE");
  authorizeMockEvidence();
  vi.stubEnv("GEMINI_API_KEY", "");
  await expectError(await controlled(request(text)), 503, "SERVICE_UNAVAILABLE");
  expect(outbound).not.toHaveBeenCalled();
});

it("ignores URL and legacy environment switches and rejects client provider/model fields", async () => {
  authorizeMockEvidence();
  vi.stubEnv("ANALYSIS_PROVIDER", "gemini");
  vi.stubEnv("GEMINI_ANALYSIS_MODEL", "gemini-3.1-flash-lite");

  await expectError(await POST(new Request(
    `${endpoint}?mode=ai&provider=gemini&model=gemini-3.1-flash-lite&controlledAnalysisAuthorized=true`,
    { method: "POST", headers, body: JSON.stringify(text) },
  )), 503, "SERVICE_UNAVAILABLE");
  await expectError(await POST(request({ ...text, provider: "gemini" })), 400, "INVALID_INPUT");
  await expectError(await POST(request({ ...text, model: "gemini-3.1-flash-lite" })), 400, "INVALID_INPUT");
  await expectError(await POST(request({ ...text, evidencePolicy: "academic-demonstration-v1" })), 400, "INVALID_INPUT");
  await expectError(await POST(new Request(`${endpoint}?evidencePolicy=academic-demonstration-v1`, {
    method: "POST", body: JSON.stringify(text),
    headers: { ...headers, "x-controlled-analysis-authorized": "true", "x-evidence-policy": "academic-demonstration-v1",
      "x-goog-api-key": "synthetic-gemini-key" },
  })), 503, "SERVICE_UNAVAILABLE");
  expect(outbound).not.toHaveBeenCalled();
});

it("serves the production demo with no provider credentials", async () => {
  vi.stubEnv("ANALYSIS_MODE", "demo");
  vi.stubEnv("GEMINI_API_KEY", undefined);
  await expectError(await POST(request(text)), 422, "CONTENT_UNAVAILABLE");
  expect(outbound).not.toHaveBeenCalled();
});

it("assembles the controlled result from exact spans and trusted evidence, computing scores on the server", async () => {
  authorizeMockEvidence();
  const undecidable = "El estante verde tiene una caja.";
  const content = `  ${blue.statement} ${undecidable}  `;
  outbound.mockResolvedValue(output([{
    originalText: blue.statement,
    topic: blue.topic, status: "SUPPORTED", explanation: "substantiated",
    segmentIds: ["s1"], criterionIds: [blue.id],
  }, {
    originalText: undecidable,
    topic: blue.topic, status: "INSUFFICIENT_EVIDENCE", explanation: "no_applicable_evidence", segmentIds: ["s2"], criterionIds: [],
  }]));
  const response = await controlled(request({ ...text, platform: "instagram", content }));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(await response.json()).toEqual({
    status: "completed", mode: "ai", inputOrigin: "transcript", catalogRevision: "academic-999",
    evidencePolicy: "professionally-approved-v1",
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
  expect(outbound).toHaveBeenCalledOnce();
  const [url, options] = outbound.mock.calls[0];
  expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
  const { contents } = JSON.parse(String(options.body));
  expect(contents).toMatchObject([{ role: "user", parts: [{ text: expect.any(String) }] }]);
  expect(JSON.parse(contents[0].parts[0].text)).toMatchObject({
    sourceSegments: [{ id: "s1", text: `  ${blue.statement} ` }, { id: "s2", text: `${undecidable}  ` }],
    eligibleCriteria: expect.arrayContaining([expect.objectContaining({ id: blue.id, limitations: blue.limitations })]),
  });
});

it("rejects legacy provider offsets even when the quotation is exact", async () => {
  authorizeMockEvidence();
  outbound.mockResolvedValue(output([{
    originalText: blue.statement, start: 1, end: 2,
    topic: blue.topic, status: "SUPPORTED", explanation: "substantiated",
    segmentIds: ["s1"], criterionIds: [blue.id],
  }]));
  await expectError(await controlled(request({ ...text, content: blue.statement })), 502, "ANALYSIS_FAILED");
});

it.each([
  "El partido empieza a las cuatro.",
  "Caso ficticio: ¿debería Ana cambiar su tratamiento? ¿Tiene un diagnóstico?",
  "Caso ficticio: alguien corre peligro inmediato. ¿Qué debe hacer?",
])("keeps mocked non-claim cases out of scoring (%s)", async (content) => {
  authorizeMockEvidence();
  outbound.mockResolvedValueOnce(output([]));
  const response = await controlled(request({ ...text, content }));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    claims: [], sources: [], summary: { totalClaims: 0, unsupportedPercentage: null, coveragePercentage: null },
  });
  expect(outbound).toHaveBeenCalledOnce();
});

it("fails closed with an explicitly empty analysis mode", async () => {
  authorizeMockEvidence();
  vi.stubEnv("ANALYSIS_MODE", "");
  await expectError(await controlled(request(text)), 503, "SERVICE_UNAVAILABLE");
  await expectError(await POST(request(text)), 503, "SERVICE_UNAVAILABLE");
  expect(outbound).not.toHaveBeenCalled();
});

it("returns completed null percentages for zero claims and refuses a claim-limit result", async () => {
  authorizeMockEvidence();
  outbound.mockResolvedValueOnce(output([])).mockResolvedValueOnce(output([], true));
  const response = await controlled(request(text));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    claims: [], sources: [], summary: { evaluatedClaims: 0, totalClaims: 0, unsupportedPercentage: null, coveragePercentage: null },
  });
  await expectError(await controlled(request(text)), 413, "INPUT_TOO_LONG");
});

it.each([
  () => Response.json({ promptFeedback: { blockReason: "SAFETY", blockReasonMessage: "private-marker" } }),
  () => providerReply("private-marker"),
  () => providerReply('{"claims":[],"limitExceeded":false}', "MAX_TOKENS"),
])("maps unusable provider responses to a sanitized 502", async (reply) => {
  authorizeMockEvidence();
  outbound.mockResolvedValue(reply());
  await expectError(await controlled(request(text)), 502, "ANALYSIS_FAILED");
});

it("maps provider timeouts and sanitizes unexpected failures without application logs", async () => {
  authorizeMockEvidence();
  const deadline = new AbortController();
  const actualTimeout = AbortSignal.timeout.bind(AbortSignal);
  const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => ms === 30_000 ? deadline.signal : actualTimeout(ms));
  outbound.mockImplementationOnce(async () => {
    deadline.abort(new Error("private-marker"));
    throw deadline.signal.reason;
  }).mockRejectedValueOnce(new Error("private-marker"));
  const logs = [vi.spyOn(console, "log"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  await expectError(await controlled(request(text)), 504, "ANALYSIS_TIMEOUT");
  timeout.mockRestore();
  await expectError(await controlled(request(text)), 502, "ANALYSIS_FAILED");
  expect(outbound).toHaveBeenCalledTimes(2);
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
  outbound.mockImplementation((_url, { signal }) => new Promise((_resolve, reject) => {
    signal!.addEventListener("abort", () => reject(signal!.reason), { once: true });
    started.resolve(signal!);
  }));
  const analyzing = controlled(request(text, abort.signal));
  const providerSignal = await started.promise;
  abort.abort();
  await expectError(await analyzing, 504, "ANALYSIS_TIMEOUT");
  expect(providerSignal.aborted).toBe(true);
});

// E05-E8.2: public failure reasons. HTTP status and code are unchanged; the reason only says what is confirmed.
it("explains why unprepared content is unavailable without claiming a cause it cannot know", async () => {
  await expectError(await POST(request(url)), 422, "CONTENT_UNAVAILABLE", "link_not_prepared");
  await expectError(await POST(request(text)), 422, "CONTENT_UNAVAILABLE", "text_not_prepared");
  const unknownExample = await POST(request(example));
  expect(await unknownExample.json()).toEqual({
    status: "error", code: "CONTENT_UNAVAILABLE", message: "Este contenido no está disponible para verificar.",
  });
});

it("says that live text analysis is disabled when only the server mode is live", async () => {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  await expectError(await POST(request(text)), 503, "SERVICE_UNAVAILABLE", "text_analysis_disabled");
  expect(outbound).not.toHaveBeenCalled();
});

it("keeps unclassified failures generic", async () => {
  const broken = createAnalyzeHandler({ resolveLiveMedia: () => { throw new Error("private-marker /home/secret"); } });
  const response = await broken(request({ ...url, platform: "instagram", content: "https://www.instagram.com/reels/Abc" }));
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({
    status: "error", code: "SERVICE_UNAVAILABLE", message: "El servicio de análisis no está disponible por ahora.",
  });
});
