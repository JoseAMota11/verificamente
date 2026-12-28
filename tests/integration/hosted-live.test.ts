import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import { PrivacyNotice } from "@/components/verification/PrivacyNotice";
import { failureGuidance } from "@/lib/analysis/failure-guidance";
import { HOSTED_MEDIA_BUDGET_MS, loadHostedLiveMedia } from "@/lib/analysis/hosted-live";
import { describeLiveAnalysis } from "@/lib/analysis/live-mode";
import { s2OutputSchema } from "@/lib/analysis/safeguard";
import { groqConfigured } from "@/lib/providers/groq-analysis";
import { createGroqQuota, MINUTE } from "@/lib/providers/groq-quota";
import { ACQUIRE_LEASE_SCRIPT } from "@/lib/quota/shared-lease";
import { OBSERVE_SCRIPT, RESERVE_SCRIPT } from "@/lib/quota/shared-groq-quota";
import { publicAnalysisResultSchema, type FailureReason } from "@/types/analysis";
import s2Development from "../fixtures/analysis/s2-development-cases.json";

vi.mock("server-only", () => ({}));
// These suites cover the preserved live implementation. The academic lock is tested in academic-deployment.test.ts.
vi.mock("@/lib/analysis/academic-presentation", () => ({ ACADEMIC_PRESENTATION: false }));

const reel = "https://www.instagram.com/reels/Demo01";
const sentence = "Los trastornos de ansiedad pueden incluir palpitaciones.";
const service = "http://transcription.internal:8080";
const hosted = {
  VERCEL: "1", HOSTED_LIVE_ANALYSIS: "enabled", ANALYSIS_MODE: "ai", LIVE_VERIFICATION_PROVIDER: "groq",
  GROQ_API_KEY: "fake-groq-token", HOSTED_LIVE_INSTAGRAM_REELS: reel, HOSTED_LIVE_WHATSAPP_TEXT: "enabled",
  TRANSCRIPTION_SERVICE_URL: service, TRANSCRIPTION_SERVICE_TOKEN: "fake-service-key-0123456789abcdefghij",
  UPSTASH_REDIS_REST_URL: "https://store.example.test", UPSTASH_REDIS_REST_TOKEN: "fake-store-token",
};
const link = { platform: "instagram", inputType: "url", content: reel };
const message = { platform: "whatsapp", inputType: "text", content: sentence };

const done = (stdout: unknown, code = 0) => ({ code, expired: false, overflow: false, stdout: JSON.stringify(stdout) });
const acquired = done({
  status: "downloaded", verified_duration_seconds: 41.47,
  verified_tracks: [{ type: "video", codec: "h264" }, { type: "audio", codec: "aac" }],
});
const transcribed = done({ status: "transcribed", segments: [{ start: 0, end: 3, text: sentence }] });

const row = s2Development.cases.find((item) => item.id === "D01")!;
const claim = s2OutputSchema.shape.claims.element.parse({
  originalText: sentence, segmentIds: ["s1"], topic: row.topic, status: row.assumedModelStatus,
  explanation: "substantiated", parts: row.parts,
});
const groqReply = (claims = [claim]) => Response.json({
  model: "openai/gpt-oss-120b", choices: [{
    finish_reason: "stop", message: { role: "assistant", content: JSON.stringify({ limitExceeded: false, claims }) },
  }],
});

/** Stands in for the store's replies only. The Lua itself is tested against Redis in shared-quota.test.ts. */
type Step = "lease" | "precheck" | "reserve" | "observe" | "release";
let store: Partial<Record<Step, (args: unknown[]) => unknown>>;
let observed: unknown[];
let firewall: () => Response;
let transcription: () => Response | Promise<Response>;
let groq: () => Response;
const calls: string[] = [];
function storeReply(command: unknown[]) {
  const [name, script, keys, ...rest] = command as [string, string, number, ...unknown[]];
  const args = name === "EVAL" ? rest.slice(keys) : [];
  const step: Step = name === "ZREM" ? "release" : script === ACQUIRE_LEASE_SCRIPT ? "lease"
    : script === OBSERVE_SCRIPT ? "observe" : args[1] === 1 ? "reserve" : "precheck";
  if (name === "EVAL" && ![ACQUIRE_LEASE_SCRIPT, OBSERVE_SCRIPT, RESERVE_SCRIPT].includes(script)) throw new Error("Unknown script");
  calls.push(step);
  if (step === "observe") observed = args;
  const override = store[step]?.(args);
  if (override instanceof Response) return override;
  return Response.json({ result: override ?? (step === "reserve" ? [1, args[0], 1_000] : 1) });
}
const outbound = vi.fn<typeof fetch>(async (input, init) => {
  const target = String(input);
  if (target === hosted.UPSTASH_REDIS_REST_URL) return storeReply(JSON.parse(String(init!.body)));
  if (target.includes("/.well-known/vercel/rate-limit-api/verificamente-live")) { calls.push("firewall"); return firewall(); }
  if (target === `${service}/transcribe`) { calls.push("service"); return transcription(); }
  if (target.startsWith("https://api.groq.com/")) { calls.push("groq"); return groq(); }
  throw new Error("Unexpected outbound request");
});

let cwd: string;
let clock = 0;
beforeEach(() => {
  calls.length = 0;
  store = {};
  observed = [];
  firewall = () => new Response(null, { status: 204 });
  groq = groqReply;
  transcription = () => Response.json({ acquisition: acquired, transcription: transcribed });
  cwd = mkdtempSync(join(tmpdir(), "verificamente-hosted-"));
  const evidence = join(cwd, "src/data/evidence/academic-2");
  mkdirSync(evidence, { recursive: true });
  for (const file of ["catalog.json", "capabilities.json"]) {
    copyFileSync(new URL("../../src/data/evidence/academic-2/" + file, import.meta.url), join(evidence, file));
  }
  vi.spyOn(process, "cwd").mockReturnValue(cwd);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  // Each test starts after any hold a previous one left on the instance.
  clock += 86_400_001;
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.stubEnv("NODE_ENV", "production");
  for (const [name, value] of Object.entries(hosted)) vi.stubEnv(name, value);
  vi.stubGlobal("fetch", outbound);
});

afterEach(() => {
  rmSync(cwd, { recursive: true, force: true });
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  outbound.mockClear();
});

function post(payload: unknown, signal?: AbortSignal) {
  return POST(new Request("https://preview.example.test/api/analyze", {
    method: "POST", body: JSON.stringify(payload), signal,
    headers: { "Content-Type": "application/json", host: "preview.example.test" },
  }));
}

async function expectFailure(response: Response, status: number, reason?: FailureReason) {
  expect(response.status).toBe(status);
  const body = await response.json();
  if (reason) expect(body.category).toBe(failureGuidance[reason].category);
  expect(JSON.stringify(body)).not.toMatch(/instagram\.com|Demo01|fake-|store\.example|transcription\.internal/i);
  return body;
}

it.each([
  ["unset", { HOSTED_LIVE_ANALYSIS: undefined }],
  ["any other value", { HOSTED_LIVE_ANALYSIS: "true" }],
  ["the demo-only restriction", { VERIFICAMENTE_DEMO_ONLY: "1" }],
])("stays disabled on Vercel with %s", async (_name, env) => {
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  expect(loadHostedLiveMedia()).toBeUndefined();
  expect(describeLiveAnalysis()).toBeNull();
  expect(groqConfigured()).toBe(false);
  await expectFailure(await post(link), 422);
  // Without the demo restriction, text reports that live text analysis is disabled.
  await expectFailure(await post(message), process.env.VERIFICAMENTE_DEMO_ONLY === "1" ? 422 : 503);
  expect(calls).toEqual([]);
});

it.each([
  { LIVE_VERIFICATION_PROVIDER: undefined },
  { LIVE_TRANSCRIPTION_PROVIDER: "gemini" },
  { HOSTED_LIVE_INSTAGRAM_REELS: "https://www.instagram.com/p/Demo01" },
  { HOSTED_LIVE_INSTAGRAM_REELS: "", HOSTED_LIVE_WHATSAPP_TEXT: undefined },
  { TRANSCRIPTION_SERVICE_URL: undefined },
  { TRANSCRIPTION_SERVICE_URL: "file:///etc/passwd" },
  { TRANSCRIPTION_SERVICE_TOKEN: undefined },
  { TRANSCRIPTION_SERVICE_TOKEN: "too-short" },
  { UPSTASH_REDIS_REST_URL: undefined },
  { UPSTASH_REDIS_REST_URL: "http://store.example.test" },
  { UPSTASH_REDIS_REST_TOKEN: undefined },
])("refuses an incomplete or unsafe hosted configuration: %o", (env) => {
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  expect(loadHostedLiveMedia()).toBeUndefined();
});

it("authorizes every listed publication, with no numerical cap", () => {
  const reels = Array.from({ length: 12 }, (_, id) => `${reel}${id}`);
  vi.stubEnv("HOSTED_LIVE_INSTAGRAM_REELS", reels.join(","));
  expect(loadHostedLiveMedia()?.enrolled).toEqual(reels);
});

const mediaCalls = ["lease", "precheck", "service", "reserve", "groq", "observe", "release"];

it("takes capacity, prechecks, transcribes, then reserves exact capacity before dispatch", async () => {
  expect(loadHostedLiveMedia()).toMatchObject({ enrolled: [reel], budgetMs: HOSTED_MEDIA_BUDGET_MS, hosted: true });
  expect(HOSTED_MEDIA_BUDGET_MS).toBeLessThan(300_000);
  const response = await post(link);
  expect(response.status).toBe(200);
  const result = publicAnalysisResultSchema.parse(await response.json());
  expect(result).toMatchObject({ mode: "ai", inputOrigin: "transcript", catalogRevision: "academic-2" });
  expect(result.transcript).toEqual({ content: sentence });
  expect(calls).toEqual(mediaCalls);
  const [, init] = outbound.mock.calls.find(([target]) => String(target) === `${service}/transcribe`)!;
  expect(init).toMatchObject({ method: "POST", redirect: "error" });
  expect(JSON.parse(String(init!.body))).toEqual({ url: reel });
  expect(init!.headers).toMatchObject({ "x-verificamente-service-key": hosted.TRANSCRIPTION_SERVICE_TOKEN });
  expect(JSON.stringify(init!.headers)).not.toContain("fake-groq");
  // Only counters and opaque identifiers reach the store.
  const stored = outbound.mock.calls.filter(([target]) => String(target) === hosted.UPSTASH_REDIS_REST_URL)
    .map(([, request]) => String(request!.body)).join("");
  expect(stored).not.toMatch(/Demo01|instagram\.com|ansiedad|palpitaciones|preview\.example|fake-groq|fake-service/i);
});

it("verifies pasted text under the same shared limits without the transcription service", async () => {
  expect((await post(message)).status).toBe(200);
  expect(calls).toEqual(["lease", "reserve", "groq", "observe", "release"]);
});

it("publishes a valid insufficient-evidence judgment after one call", async () => {
  groq = () => groqReply([{ ...claim, status: "INSUFFICIENT_EVIDENCE", explanation: "insufficient_context" }]);
  const response = await post(message);
  expect(response.status).toBe(200);
  expect(publicAnalysisResultSchema.parse(await response.json()).claims[0].status).toBe("INSUFFICIENT_EVIDENCE");
  expect(calls).toEqual(["lease", "reserve", "groq", "observe", "release"]);
});

it.each([true, false])("refuses a second S2 reservation in the same minute, with next candidate valid=%s", async (valid) => {
  const quota = createGroqQuota(() => clock);
  store.reserve = ([tokens]) => {
    expect(tokens).toBe(7_590);
    const reservation = quota.reserve(Number(tokens));
    return reservation ? [reservation.sequence, reservation.total, reservation.at] : 0;
  };
  const invented = "Private synthetic quotation absent from the input.";
  const invalidClaim = { ...claim, originalText: invented };
  const scripted = vi.fn()
    .mockReturnValueOnce(groqReply([invalidClaim]))
    .mockReturnValueOnce(groqReply(valid ? [claim] : [invalidClaim]));
  groq = scripted;

  const invalidOutput = await expectFailure(await post(message), 502, "verification_failed");
  expect(calls).toEqual(["lease", "reserve", "groq", "observe", "release"]);
  calls.length = 0;
  const refusal = await expectFailure(await post(message), 503, "provider_rate_limited");
  expect(calls).toEqual(["lease", "reserve", "release"]);
  expect(scripted).toHaveBeenCalledOnce();

  clock += MINUTE;
  calls.length = 0;
  const next = await post(message);
  expect(next.status).toBe(valid ? 200 : 502);
  expect(calls).toEqual(["lease", "reserve", "groq", "observe", "release"]);
  expect(scripted).toHaveBeenCalledTimes(2);
  const body = await next.json();
  if (valid) expect(publicAnalysisResultSchema.parse(body).claims[0].originalText).toBe(sentence);
  else expect(body).toEqual(invalidOutput);
  expect(JSON.stringify([invalidOutput, refusal])).not.toMatch(/Private synthetic|palpitaciones|span_unresolved|local_quota/);
  expect(diagnosticLines().join("\n")).not.toMatch(/Private synthetic|palpitaciones|fake-/);
});

it.each([
  { originalText: sentence, segmentIds: ["unknown"], spanFailure: "unknown_segment" },
  { originalText: sentence, segmentIds: ["s1", "unknown"], spanFailure: "unknown_segment" },
  { originalText: sentence, segmentIds: ["s2", "s1"], spanFailure: "invalid_segment_order" },
  { originalText: sentence, segmentIds: ["s1", "s1"], spanFailure: "invalid_segment_order" },
  { originalText: "", segmentIds: ["s2"], spanFailure: "blank_quote" },
  { originalText: " \t\n", segmentIds: ["s2"], spanFailure: "blank_quote" },
  { originalText: "\ud83e", segmentIds: ["s2"], spanFailure: "ill_formed_quote" },
  { originalText: sentence, segmentIds: ["s1"], spanFailure: "no_literal_match", quoteExistsElsewhere: true },
  { originalText: "Palpitaciones inventadas.", segmentIds: ["s2"], spanFailure: "no_literal_match", quoteExistsElsewhere: false },
  { originalText: "aba", segmentIds: ["s1"], spanFailure: "multiple_literal_matches" },
  { originalText: "ababa.", segmentIds: ["s1", "s2"], spanFailure: "redundant_segment" },
  { originalText: sentence, segmentIds: ["s1", "s2"], spanFailure: "redundant_segment" },
])("keeps the hosted response private for $spanFailure ($segmentIds)", async (
  { originalText, segmentIds, spanFailure, quoteExistsElsewhere },
) => {
  groq = () => groqReply([{ ...claim, originalText, segmentIds }]);
  const publicError = await expectFailure(await post({ ...message, content: `ababa. ${sentence}` }), 502, "verification_failed");
  const { category, message: errorMessage, next } = failureGuidance.verification_failed;
  expect(publicError).toEqual({ status: "error", code: "ANALYSIS_FAILED", category, message: errorMessage, next });
  expect(calls).toEqual(["lease", "reserve", "groq", "observe", "release"]);
  const expectedMeta = quoteExistsElsewhere === undefined ? {} : { quoteExistsElsewhere };
  const warn = vi.mocked(console.warn);
  expect(warn).toHaveBeenCalledOnce();
  expect(JSON.parse(String(warn.mock.calls[0][0]).replace("[live-media] ", ""))).toEqual({
    event: "live_media", stage: "verification", outcome: "failed", ms: expect.any(Number),
    error: "provider", code: "PROVIDER_ERROR", reason: "invalid_output", category: "span_unresolved", spanFailure, ...expectedMeta,
  });
});

it("runs the optional Firewall check only for authorized work that already holds capacity", async () => {
  vi.stubEnv("HOSTED_FIREWALL_RATE_LIMIT", "enabled");
  expect((await post(link)).status).toBe(200);
  expect(calls).toEqual(["lease", "precheck", "firewall", ...mediaCalls.slice(2)]);
});

it("never sends an unlisted publication anywhere", async () => {
  await expectFailure(await post({ ...link, content: `${reel}other` }), 422, "not_enrolled");
  expect(calls).toEqual([]);
});

it("spends no capacity, quota or firewall token when the verifier is not configured", async () => {
  vi.stubEnv("HOSTED_FIREWALL_RATE_LIMIT", "enabled");
  vi.stubEnv("GROQ_API_KEY", "");
  await expectFailure(await post(link), 503, "live_not_configured");
  await expectFailure(await post(message), 503, "live_not_configured");
  expect(calls).toEqual([]);
});

it.each([
  ["an unreachable store", () => { throw new Error("offline"); }],
  ["a rejected command", () => Response.json({ error: "ERR limit" }, { status: 400 })],
  ["an unexpected reply", () => "OK"],
])("fails closed on %s before any platform or provider request", async (_name, reply) => {
  store.lease = reply;
  await expectFailure(await post(link), 503);
  await expectFailure(await post(message), 503);
  // The slot is released in case the script ran before the reply was lost.
  expect(calls).toEqual(["lease", "release", "lease", "release"]);
});

it("refuses when the deployment-wide capacity is taken", async () => {
  store.lease = () => 0;
  await expectFailure(await post(link), 429, "analysis_in_progress");
  await expectFailure(await post(message), 429, "analysis_in_progress");
  expect(calls).toEqual(["lease", "lease"]);
});

it("releases capacity when the quota precheck or the exact reservation refuses", async () => {
  store = { precheck: () => 0, reserve: () => 0 };
  await expectFailure(await post(link), 503, "provider_rate_limited");
  await expectFailure(await post(message), 503, "provider_rate_limited");
  expect(calls).toEqual(["lease", "precheck", "release", "lease", "reserve", "release"]);
});

it("does not dispatch to the provider when the reservation cannot be confirmed", async () => {
  store.reserve = () => { throw new Error("offline"); };
  await expectFailure(await post(link), 503);
  expect(calls).toEqual(["lease", "precheck", "service", "reserve", "release"]);
});

it("records an upstream 429 and its Retry-After in the shared store", async () => {
  groq = () => new Response(null, { status: 429, headers: { "retry-after": "90" } });
  await expectFailure(await post(message), 503, "provider_rate_limited");
  expect(calls).toEqual(["lease", "reserve", "groq", "observe", "release"]);
  expect(observed[3]).toBe(90_000);
});

it.each(["throws", "returns an unexpected acknowledgement"])("keeps the 429 hold on the instance when the store %s", async (failure) => {
  groq = () => new Response(null, { status: 429, headers: { "retry-after": "90" } });
  store.observe = () => {
    if (failure === "throws") throw new Error("offline");
    return "OK";
  };
  await expectFailure(await post(message), 503, "provider_rate_limited");
  calls.length = 0;
  await expectFailure(await post(message), 503, "provider_rate_limited");
  expect(calls).toEqual(["lease", "release"]);
  clock += 90_000;
  calls.length = 0;
  groq = groqReply;
  expect((await post(message)).status).toBe(200);
  expect(calls).toEqual(["lease", "reserve", "groq", "observe", "release"]);
});

it("returns the result when only the outcome report fails", async () => {
  store.observe = () => { throw new Error("offline"); };
  store.release = () => { throw new Error("offline"); };
  expect((await post(message)).status).toBe(200);
});

it("releases capacity when the caller cancels during the service call", async () => {
  const stop = new AbortController();
  transcription = () => { stop.abort(); return Promise.reject(new DOMException("aborted", "AbortError")); };
  await expectFailure(await post(link, stop.signal), 504);
  expect(calls).toEqual(["lease", "precheck", "service", "release"]);
});

it.each(["caller cancellation", "verification deadline"])("releases the text lease after %s during verification", async (kind) => {
  const stop = new AbortController();
  groq = () => {
    if (kind === "caller cancellation") stop.abort(new Error("private abort reason"));
    else clock += 30_000;
    return groqReply();
  };
  const body = await expectFailure(await post(message, stop.signal), 504);
  expect(calls).toEqual(["lease", "reserve", "groq", "observe", "release"]);
  expect(JSON.stringify(body) + diagnosticLines().join("\n")).not.toContain("private abort reason");
});

it.each([
  ["the rule is missing", () => new Response(null, { status: 404 }), 503, "live_not_configured"],
  ["the bucket is full", () => new Response(null, { status: 429 }), 429, "analysis_in_progress"],
  ["the firewall blocks", () => new Response(null, { status: 403 }), 429, "analysis_in_progress"],
  ["the check errors", () => new Response(null, { status: 500 }), 503, undefined],
  ["the check is unreachable", () => { throw new Error("offline"); }, 503, undefined],
] as const)("with the Firewall enabled, fails closed and releases capacity when %s", async (_name, reply, status, reason) => {
  vi.stubEnv("HOSTED_FIREWALL_RATE_LIMIT", "enabled");
  firewall = reply;
  await expectFailure(await post(message), status, reason);
  expect(calls).toEqual(["lease", "firewall", "release"]);
});

const failed = (report: Record<string, unknown>) => () => Response.json({ acquisition: done(report, 1) });
it.each([
  ["platform denial", failed({ status: "access_denied", http_status: 403 }), 422, "access_denied"],
  ["refused destination", failed({ status: "egress_blocked" }), 503, "acquisition_failed"],
  ["oversized media", failed({ status: "too_large" }), 422, "media_too_large"],
  ["a busy service", () => new Response(null, { status: 429 }), 429, "analysis_in_progress"],
  ["a refused service credential", () => new Response(null, { status: 401 }), 503, "transcription_unavailable"],
  ["a failed service", () => new Response(null, { status: 500 }), 503, "transcription_unavailable"],
  ["a redirect or transport failure", () => Promise.reject(new TypeError("redirect")), 503, "transcription_unavailable"],
  ["an unexpected body", () => Response.json({ acquisition: acquired, extra: true }), 503, "transcription_unavailable"],
  ["a missing transcript", () => Response.json({ acquisition: acquired }), 503, "transcription_unavailable"],
  ["a transcription timeout", () => Response.json({ acquisition: acquired, transcription: { code: null, expired: true, overflow: false, stdout: "" } }), 504, "transcription_timeout"],
] as const)("reports %s from the service without reaching the verifier", async (_name, reply, status, reason) => {
  transcription = reply;
  await expectFailure(await post(link), status, reason);
  expect(calls).toEqual(["lease", "precheck", "service", "release"]);
});

const diagnosticLines = () => vi.mocked(console.warn).mock.calls.map(([line]) => String(line));

it.each([
  ["with diagnostics", { denial_trigger: "form", denial_step: "publication" }, { denialTrigger: "form", denialStep: "publication" }],
  ["from a tool without diagnostics", {}, {}],
  ["with unexpected diagnostic values", { denial_trigger: "https://private.invalid", denial_step: ["home"] }, {}],
])("logs a service denial %s privately and keeps the public response unchanged", async (_name, fields, logged) => {
  transcription = failed({ status: "access_denied", denial_kind: "access_interstitial", ...fields });
  const body = await expectFailure(await post(link), 422, "access_denied");
  expect(JSON.stringify(body)).not.toMatch(/denial|trigger|publication"|interstitial|private\.invalid/i);
  const line = diagnosticLines().find((entry) => entry.includes('"stage":"remote_media"'))!;
  expect(JSON.parse(line.replace("[live-media] ", ""))).toEqual({
    event: "live_media", stage: "remote_media", outcome: "failed", ms: expect.any(Number), error: "acquisition",
    category: "denied", toolStatus: "access_denied", denialKind: "access_interstitial", exitCode: 1, ...logged,
  });
  expect(diagnosticLines().join("\n")).not.toContain("private.invalid");
});

it("discloses the hosting provider and keeps the server-side transcription wording", () => {
  const liveAnalysis = describeLiveAnalysis()!;
  expect(liveAnalysis).toMatchObject({ hosted: true, media: { sizeLimit: "20 MiB" }, allowWhatsAppText: true });
  const notice = renderToStaticMarkup(createElement(PrivacyNotice, { platform: "instagram", liveAnalysis }));
  expect(notice).toContain("un servicio de alojamiento externo, que recibe tu solicitud y procesa temporalmente el video");
  expect(notice).toContain('href="https://vercel.com/legal/privacy-notice"');
  expect(notice.replace(/<[^>]+>/g, " ")).not.toMatch(/vercel|upstash|redis|groq/i);
  expect(notice).toContain("El servidor de VerificaMente transcribe el audio");
  expect(JSON.stringify(liveAnalysis)).not.toMatch(/Demo01|transcription\.internal|fake-groq/);
});
