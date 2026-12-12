// The browser-visible contract: scientific content unchanged, implementation metadata absent.
import { describe, expect, it, vi } from "vitest";
import { createAnalyzeHandler } from "@/lib/analysis/analyze-handler";
import * as demo from "@/lib/analysis/demo";
import { toPublicResult } from "@/lib/analysis/public-result";
import { CATALOG_REVISIONS } from "@/lib/evidence/revisions";
import { analyzeResponseSchema, publicAnalysisResultSchema } from "@/types/analysis";
import { analysisResultSchema, type AnalysisResult } from "@/types/analysis-internal";
import { browserResult } from "../fixtures/analysis/browser-results";

vi.mock("server-only", () => ({}));

const digest = CATALOG_REVISIONS["academic-1"];
/** The same synthetic result as the server holds it: a catalog digest instead of its public revision. */
const asInternal = (result: ReturnType<typeof browserResult>): AnalysisResult => analysisResultSchema.parse(
  { ...Object.fromEntries(Object.entries(result).filter(([key]) => key !== "catalogRevision")), evidenceVersion: digest });
const base = asInternal(browserResult("mixed"));
const internal: AnalysisResult = {
  ...base,
  evidencePolicy: "academic-demonstration-v1",
  transcript: { content: "Primera línea.\nSegunda línea.", provider: "whisper" },
  claims: base.claims.map((claim, index) => index ? claim : {
    ...claim, citations: [{ criterionId: "private-criterion", sourceId: claim.evidenceIds[0], relevantSection: "Panorama general" }],
  }),
};

/** `internal` as the public contract should show it. */
const expected = {
  ...Object.fromEntries(Object.entries(internal).filter(([key]) => key !== "evidenceVersion")),
  catalogRevision: "academic-1",
  transcript: { content: internal.transcript!.content },
  claims: internal.claims.map((claim) => claim.citations
    ? { ...claim, citations: claim.citations.map(({ sourceId, relevantSection }) => ({ sourceId, relevantSection })) }
    : claim),
};

/** One unexpected field at every object level of the result. */
function contaminate(result: AnalysisResult): AnalysisResult {
  const leak = (where: string) => ({ [`leak_${where}`]: `private-${where}` });
  return {
    ...result, ...leak("result"),
    summary: { ...result.summary, ...leak("summary") },
    sources: result.sources.map((source) => ({ ...source, ...leak("source") })),
    claims: result.claims.map((claim) => ({
      ...claim, ...leak("claim"),
      ...(claim.citations ? { citations: claim.citations.map((citation) => ({ ...citation, ...leak("citation") })) } : {}),
    })),
    ...(result.transcript ? { transcript: { ...result.transcript, ...leak("transcript") } } : {}),
  };
}

describe("public analysis result", () => {
  it("removes internal metadata and changes nothing else", () => {
    const result = toPublicResult(internal);
    expect(publicAnalysisResultSchema.parse(result)).toEqual(result);
    expect(result).toEqual(expected);
    expect(JSON.stringify(result)).not.toMatch(/private-criterion|criterionId|whisper|provider|sha256|evidenceVersion/);
  });

  it("drops unexpected fields at every level", () => {
    expect(toPublicResult(contaminate(internal))).toEqual(expected);
  });

  it("drops them before HTTP serialization, without relying on the browser parser", async () => {
    vi.spyOn(demo, "resolveDemoAnalysis").mockReturnValue({ ok: true, result: contaminate(internal) });
    const response = await createAnalyzeHandler()(new Request("http://localhost/api/analyze", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platform: "tiktok", inputType: "example", exampleId: "academic-tiktok" }),
    }));
    const body = await response.text();
    vi.restoreAllMocks();
    expect(response.status).toBe(200);
    expect(body).not.toMatch(/leak_|private-|sha256|criterionId|whisper/);
    expect(JSON.parse(body)).toEqual(expected);
  });

  it.each(["mixed", "all-insufficient", "no-evaluable-claims"])("keeps the %s summary, including N/D values", (id) => {
    const source = browserResult(id);
    expect(toPublicResult(asInternal(source))).toEqual(source);
  });

  it("refuses a catalog without a registered revision instead of exposing its digest", () => {
    expect(() => toPublicResult({ ...internal, evidenceVersion: "sha256-unregistered" })).toThrow("Unregistered catalog revision");
  });

  it("is enforced by the client contract, which rejects an unprojected result", () => {
    expect(analysisResultSchema.safeParse(internal).success).toBe(true);
    expect(analyzeResponseSchema.safeParse(internal).success).toBe(false);
  });
});
