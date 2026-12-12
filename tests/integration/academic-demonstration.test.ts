import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runAcademicDemonstration, type RequestAnalysis } from "@/lib/analysis/verify-content";
import { loadAcademicEvidence, loadEvidenceCatalog } from "@/lib/evidence/catalog";
import { requestGeminiAnalysis } from "@/lib/providers/gemini-analysis";
import { analysisResultSchema } from "@/types/analysis-internal";

vi.mock("server-only", () => ({}));

const outbound = vi.fn<typeof fetch>();
const proposals = [{
  originalText: "Sentir ansiedad ocasional no basta para afirmar que existe un trastorno de ansiedad.",
  segmentIds: ["s1"], topic: "anxiety", status: "SUPPORTED", explanation: "substantiated",
  criterionIds: ["anxiety-occasional"],
}, {
  originalText: "Los trastornos de ansiedad pueden incluir palpitaciones.",
  segmentIds: ["s2"], topic: "anxiety", status: "SUPPORTED", explanation: "substantiated",
  criterionIds: ["anxiety-physical"],
}];

beforeEach(() => {
  vi.stubGlobal("fetch", outbound);
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("GEMINI_API_KEY", "synthetic-key");
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("uses only the fixed text and projected criteria with the mocked Gemini transport", async () => {
  outbound.mockResolvedValue(Response.json({ candidates: [{
    finishReason: "STOP", content: { role: "model", parts: [{
      text: JSON.stringify({ limitExceeded: false, claims: proposals }),
    }] },
  }] }));

  const result = analysisResultSchema.parse(await runAcademicDemonstration(requestGeminiAnalysis));
  expect(outbound).toHaveBeenCalledOnce();
  const wire = JSON.parse(String(outbound.mock.calls[0][1]?.body));
  const { sourceSegments, eligibleCriteria } = JSON.parse(wire.contents[0].parts[0].text);
  const evidence = loadAcademicEvidence();
  expect(sourceSegments.map(({ text }: { text: string }) => text).join("")).toBe(
    proposals.map(({ originalText }) => originalText).join(" "),
  );
  expect(eligibleCriteria).toEqual(evidence.criteria.map(({ id, topic, statement, explanation, limitations }) =>
    ({ id, topic, statement, explanation, limitations })));
  const source = evidence.sources.find(({ id }) => id === "who-anxiety")!;
  const { id, title, organization, url, publishedAt } = source;
  expect(result).toMatchObject({
    mode: "ai", evidencePolicy: "academic-demonstration-v1", evidenceVersion: loadEvidenceCatalog().evidenceVersion,
    summary: { supported: 2, evaluatedClaims: 2, unsupportedPercentage: 0, coveragePercentage: 100 },
  });
  expect(result.sources).toEqual([{ id, title, organization, url, publishedAt }]);
  expect(result.claims.map(({ citations }) => citations)).toEqual([
    [{ criterionId: "anxiety-occasional", sourceId: id, relevantSection: "Panorama general" }],
    [{ criterionId: "anxiety-physical", sourceId: id, relevantSection: "Síntomas y características" }],
  ]);
  expect(result.claims[0].explanation).toContain(evidence.criteria[0].limitations);
});

it.each(["literacy-provenance", "depression-interest", "missing-criterion"])(
  "rejects context, wrong-topic and unknown IDs (%s) before scoring",
  async (criterionId) => {
    const provider: RequestAnalysis = async () => ({
      untrustedOutput: { limitExceeded: false, claims: [{ ...proposals[0], criterionIds: [criterionId] }] },
    });
    await expect(runAcademicDemonstration(provider)).rejects.toMatchObject({ reason: "invalid_output" });
    expect(outbound).not.toHaveBeenCalled();
  },
);

it("rejects provider-supplied source metadata", async () => {
  await expect(runAcademicDemonstration(async () => ({
    untrustedOutput: { limitExceeded: false, claims: [{ ...proposals[0], relevantSection: "Fabricado" }] },
  }))).rejects.toMatchObject({ reason: "invalid_output" });
  expect(outbound).not.toHaveBeenCalled();
});
