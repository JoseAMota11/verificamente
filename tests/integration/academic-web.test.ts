import { afterEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import inventory from "@/data/examples/academic.json";
import { validateAcademicFixtures } from "@/lib/analysis/academic-fixtures";
import { publicAnalysisResultSchema } from "@/types/analysis";

vi.mock("server-only", () => ({}));
// These suites exercise the published route without enrollment. The owner's local file must not decide the outcome;
// enrollment itself is covered in local-authorization.test.ts and live-media.test.ts.
vi.mock("@/lib/media/local-authorization", () => ({ loadLocalLiveMedia: () => undefined }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function submit(body: object) {
  return POST(new Request("http://localhost/api/analyze", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
}

it.each([
  ["tiktok", ["SUPPORTED"], 0, 100, "who-anxiety", "anxiety-physical", "Síntomas y características", "2026-09-15"],
  ["instagram", ["UNSUPPORTED"], 100, 100, "who-anxiety", "anxiety-occasional", "Panorama general", "2026-09-15"],
  ["whatsapp", ["SUPPORTED", "INSUFFICIENT_EVIDENCE"], 0, 50, "who-depression", "depression-interest", "Síntomas y tipologías", "2026-09-11"],
] as const)("serves the authored %s case credential-free", async (platform, statuses, unsupportedPercentage, coveragePercentage, sourceId, criterionId, relevantSection, publishedAt) => {
  vi.stubEnv("ANALYSIS_MODE", "demo");
  vi.stubEnv("GEMINI_API_KEY", "");
  const outbound = vi.fn();
  vi.stubGlobal("fetch", outbound);
  const response = await submit({ platform, inputType: "example", exampleId: `academic-${platform}` });
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const result = publicAnalysisResultSchema.parse(await response.json());
  expect(result).toMatchObject({
    mode: "demo", inputOrigin: "example", evidencePolicy: "academic-static-v1",
    catalogRevision: "academic-1", summary: { unsupportedPercentage, coveragePercentage },
  });
  expect(result.claims.map(({ status }) => status)).toEqual(statuses);
  const fixture = inventory.examples.find((fixture) => fixture.platform === platform)!;
  expect(result.claims.map(({ originalText }) => originalText)).toEqual(fixture.claims.map(({ originalText }) => originalText));
  expect(result.claims[0].citations).toEqual([{ sourceId, relevantSection }]);
  expect(JSON.stringify(result)).not.toContain(criterionId);
  expect(result.sources).toMatchObject([{ id: sourceId, publishedAt, url: expect.stringMatching(/^https:\/\/www\.who\.int\//) }]);
  expect(outbound).not.toHaveBeenCalled();
});

it("rejects mismatched selectors and arbitrary inputs independently of credentials", async () => {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  const outbound = vi.fn();
  vi.stubGlobal("fetch", outbound);
  const { content } = inventory.examples[2];
  expect((await submit({ platform: "instagram", inputType: "example", exampleId: "academic-tiktok" })).status).toBe(422);
  expect((await submit({ platform: "tiktok", inputType: "example", exampleId: "academic-unknown" })).status).toBe(422);
  expect((await submit({ platform: "whatsapp", inputType: "text", content })).status).toBe(503);
  expect((await submit({ platform: "whatsapp", inputType: "text", content, evidencePolicy: "academic-static-v1" })).status).toBe(400);
  expect(outbound).not.toHaveBeenCalled();
});

it.each([
  ["stale version", (data: typeof inventory) => { data.evidenceVersion = "stale"; }],
  ["duplicate ID", (data: typeof inventory) => { data.examples[1].id = data.examples[0].id; }],
  ["nonliteral quote", (data: typeof inventory) => { data.examples[0].claims[0].originalText = "Otra frase."; }],
  ["wrong-topic criterion", (data: typeof inventory) => { data.examples[0].claims[0].criterionIds = ["depression-interest"]; }],
  ["incompatible status", (data: typeof inventory) => { data.examples[0].claims[0].status = "UNSUPPORTED"; }],
  ["invented source", (data: typeof inventory) => Object.assign(data.examples[0].claims[0], { sourceId: "invented" })],
])("fails closed for %s", (_label, corrupt) => {
  const data = structuredClone(inventory);
  corrupt(data);
  expect(validateAcademicFixtures(data)).toEqual([]);
});
