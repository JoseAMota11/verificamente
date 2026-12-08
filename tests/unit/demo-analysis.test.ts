import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveDemoAnalysis } from "@/lib/analysis/demo";
import { resolveReviewedContent } from "@/lib/analysis/resolve-content";
import { validateReviewedFixtures } from "@/lib/analysis/reviewed-fixtures";
import { loadApprovedEvidence, loadEvidenceCatalog } from "@/lib/evidence/catalog";
import { validateAnalyzeRequest } from "@/lib/validation/analyze-request";
import { fixtureEvidence, syntheticFixture } from "../fixtures/analysis/reviewed-shape";

vi.mock("server-only", () => ({}));

function request(input: unknown) {
  const result = validateAnalyzeRequest(input);
  if (!result.ok) throw new Error("Test requires valid request data");
  return result.request;
}

afterEach(() => vi.unstubAllGlobals());

describe("reviewed fixture resolution", () => {
  const fixtures = validateReviewedFixtures([syntheticFixture], fixtureEvidence);
  if (!fixtures) throw new Error("Synthetic fixture shape must be valid");

  it.each([
    { inputType: "url", content: syntheticFixture.canonicalUrl },
    { inputType: "example", exampleId: syntheticFixture.id },
    { inputType: "text", content: `  ${syntheticFixture.content}  ` },
  ])("matches a synthetic fixture only through its own %s input", (input) => {
    expect(resolveReviewedContent(request({ platform: "tiktok", ...input }), fixtures))
      .toEqual(syntheticFixture);
  });

  it.each([
    { platform: "tiktok", inputType: "url", content: syntheticFixture.canonicalUrl + "?source=other" },
    { platform: "tiktok", inputType: "url", content: syntheticFixture.canonicalUrl.replace("www.", "") },
    { platform: "tiktok", inputType: "text", content: syntheticFixture.content.toLowerCase() },
    { platform: "whatsapp", inputType: "text", content: syntheticFixture.content },
    { platform: "instagram", inputType: "example", exampleId: syntheticFixture.id },
    { platform: "tiktok", inputType: "example", exampleId: "unknown-example" },
  ])("has no fallback for %j", (input) => {
    expect(resolveReviewedContent(request(input), fixtures)).toBeUndefined();
  });

  it.each([
    { authorization: undefined },
    { authorization: { status: "pending", permissionRef: "test-only", provenance: "test-only" } },
    { review: { status: "draft", reviewedAt: "2026-01-01", reviewRef: "test-only" } },
    { review: { status: "approved", reviewedAt: "2026-02-30", reviewRef: "test-only" } },
    { platform: "instagram" },
    { canonicalUrl: "https://vm.tiktok.com/short/" },
    { canonicalUrl: " " + syntheticFixture.canonicalUrl },
    { reviewedResult: { claims: [], evidenceVersion: "wrong-version" } },
    { reviewedResult: { ...syntheticFixture.reviewedResult, summary: { coveragePercentage: 100 } } },
    {
      reviewedResult: {
        ...syntheticFixture.reviewedResult,
        claims: [{
          id: "invented",
          originalText: syntheticFixture.content,
          topic: "anxiety",
          status: "SUPPORTED",
          unsupportedReason: null,
          explanation: "Synthetic invalid reference.",
          evidenceIds: ["unapproved"],
        }],
      },
    },
  ])("rejects a malformed, unreviewed or mismatched inventory entry", (override) => {
    expect(validateReviewedFixtures([{ ...syntheticFixture, ...override }], fixtureEvidence)).toBeNull();
  });

  it("rejects ambiguous identities, URLs and text", () => {
    const base = { ...syntheticFixture };
    for (const duplicate of [
      base,
      { ...base, id: "distinct-id", content: "Different content." },
      { ...base, id: "distinct-id", canonicalUrl: undefined },
    ]) {
      expect(validateReviewedFixtures([base, duplicate], fixtureEvidence)).toBeNull();
    }
  });
});

it("fails closed in production without invoking network or activating draft evidence", () => {
  const fetch = vi.fn(() => { throw new Error("Unexpected network access"); });
  vi.stubGlobal("fetch", fetch);

  for (const input of [
    { inputType: "example", exampleId: syntheticFixture.id },
    { inputType: "url", content: syntheticFixture.canonicalUrl },
    { inputType: "text", content: syntheticFixture.content },
  ]) {
    expect(resolveDemoAnalysis(request({ platform: "tiktok", ...input })))
      .toMatchObject({ ok: false, error: { code: "CONTENT_UNAVAILABLE" } });
  }
  expect(fetch).not.toHaveBeenCalled();
  expect(loadApprovedEvidence()).toMatchObject({ criteria: [], sources: [] });
  const { criteria } = loadEvidenceCatalog();
  expect(criteria).toHaveLength(18);
  expect(criteria.every(({ reviewStatus }) => reviewStatus === "draft")).toBe(true);
});
