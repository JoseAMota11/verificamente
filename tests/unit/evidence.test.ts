import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import s2Catalog from "@/data/evidence/academic-2/catalog.json";
import catalogData from "@/data/evidence/catalog.json";
import reviewedExamples from "@/data/examples/reviewed.json";
import { loadAcademicEvidence, loadApprovedEvidence, loadEvidenceCatalog, selectApprovedEvidence, validateEvidenceCatalog } from "@/lib/evidence/catalog";
import { loadS2Evidence } from "@/lib/evidence/capabilities";
import { CATALOG_REVISIONS, catalogRevision } from "@/lib/evidence/revisions";
import referenceData from "../fixtures/evidence/reference-cases.json";
import { referenceSuite } from "../fixtures/evidence/reference-cases";

vi.mock("server-only", () => ({}));

describe("evidence catalog", () => {
  it("keeps the Gemini evaluation baseline in the draft-only production state", () => {
    const { criteria } = loadEvidenceCatalog();
    const approved = loadApprovedEvidence();
    expect(criteria).toHaveLength(18);
    expect(criteria.every(({ reviewStatus }) => reviewStatus === "draft")).toBe(true);
    expect(approved.criteria).toEqual([]);
    expect(approved.sources).toEqual([]);
    expect(reviewedExamples).toEqual([]);
  });

  it("loads verified sources for each in-scope topic and keeps drafts and contextual criteria out of analysis", () => {
    const { criteria, sources, evidenceVersion } = loadEvidenceCatalog();
    expect(new Set(criteria.map(({ topic }) => topic))).toEqual(new Set([
      "anxiety", "depression", "self-diagnosis", "social-media-literacy",
    ]));
    for (const criterion of criteria) {
      for (const id of criterion.sourceIds) {
        expect(sources.find((source) => source.id === id)?.verificationStatus).toBe("verified");
      }
    }
    const active = loadApprovedEvidence();
    expect(active.evidenceVersion).toBe(evidenceVersion);
    expect(active.criteria.map(({ id }) => id)).toEqual(criteria.filter(({ topic, reviewStatus }) =>
      reviewStatus === "approved" && (topic === "anxiety" || topic === "depression")).map(({ id }) => id));
  });

  it("versions validated data deterministically and changes the hash when source support changes", () => {
    const original = loadEvidenceCatalog();
    expect(original.evidenceVersion).toMatch(/^sha256-[a-f0-9]{64}$/);
    expect(loadEvidenceCatalog()).toEqual(original);
    const { schemaVersion, sources, criteria } = catalogData;
    expect(validateEvidenceCatalog({ criteria, sources, schemaVersion }).evidenceVersion).toBe(original.evidenceVersion);

    const changed = structuredClone(catalogData);
    changed.sources[0].limitations += " Una limitación adicional.";
    expect(validateEvidenceCatalog(changed).evidenceVersion).not.toBe(original.evidenceVersion);
  });

  it("selects the verified clinical drafts reproducibly for academic use without changing their review status", () => {
    const catalog = loadEvidenceCatalog();
    const academic = loadAcademicEvidence();
    expect(academic).toEqual(loadAcademicEvidence());
    expect(academic.evidenceVersion).toBe(catalog.evidenceVersion);
    expect(academic.criteria).toHaveLength(12);
    expect(academic.criteria).toEqual(catalog.criteria.filter(({ topic }) => topic === "anxiety" || topic === "depression"));
    expect(academic.criteria.every(({ reviewStatus, reviewDigest }) => reviewStatus === "draft" && reviewDigest === null)).toBe(true);
    expect(academic.sources.map(({ id }) => id)).toEqual(["who-anxiety", "who-depression"]);
    expect(academic.sources.every(({ verificationStatus }) => verificationStatus === "verified")).toBe(true);
    expect(loadApprovedEvidence().criteria).toEqual([]);
  });

  const invalidCases: [string, (data: typeof catalogData) => void, RegExp][] = [
    ["an invalid schema version", (data) => { data.schemaVersion = 2; }, /schemaVersion/],
    ["duplicate source IDs", (data) => { data.sources.push(data.sources[0]); }, /Duplicate source ID/],
    ["duplicate criterion IDs", (data) => { data.criteria.push(data.criteria[0]); }, /Duplicate catalog ID/],
    ["colliding source and criterion IDs", (data) => { data.criteria[0].id = data.sources[0].id; }, /Duplicate catalog ID/],
    ["missing source IDs", (data) => { data.criteria[0].sourceIds = []; }, /sourceIds/],
    ["unknown references", (data) => { data.criteria[0].sourceIds = ["missing-source"]; }, /Unknown source ID/],
    ["duplicate references", (data) => { data.criteria[0].sourceIds.push(data.criteria[0].sourceIds[0]); }, /Duplicate source reference/],
    ["literacy guidance used clinically", (data) => { data.criteria[0].sourceIds = ["medlineplus-evaluating-health"]; }, /Clinical criteria require clinical sources/],
    ["an unverified source", (data) => { data.sources[0].verificationStatus = "pending"; }, /verificationStatus/],
    ["a non-HTTPS reference", (data) => { data.sources[0].url = "http://example.org"; }, /url/],
    ["a reference with credentials", (data) => { data.sources[0].url = "https://name@example.org"; }, /credentials/],
    ["an invalid calendar date", (data) => { data.sources[0].accessedAt = "2026-02-30"; }, /accessedAt/],
    ["an inconsistent publication date", (data) => { data.sources[0].accessedAt = "2025-12-08"; }, /Publication date/],
    ["an update after source access", (data) => { Object.assign(data.sources[0], { updatedAt: "2026-12-09" }); }, /Update date/],
    ["an update before publication", (data) => { Object.assign(data.sources[0], { updatedAt: "2026-09-01" }); }, /Update date/],
    ["an incomplete criterion", (data) => { data.criteria[0].limitations = " "; }, /limitations/],
    ["an incomplete approval", (data) => { data.criteria[0].reviewStatus = "approved"; }, /Approval requires/],
    ["a draft with review metadata", (data) => { Object.assign(data.criteria[0], { reviewRef: "test-only" }); }, /Approval requires/],
    ...["invalid", "rejected", "withdrawn"].map<[string, (data: typeof catalogData) => void, RegExp]>((status) =>
      [`a criterion marked ${status}`, (data) => { data.criteria[0].reviewStatus = status; }, /reviewStatus/]),
  ];
  it.each(invalidCases)("rejects %s", (_label, mutate, error) => {
    const invalid = structuredClone(catalogData);
    mutate(invalid);
    expect(() => validateEvidenceCatalog(invalid)).toThrow(error);
  });

  it("projects only approved clinical criteria and traces each to its referenced sources", () => {
    const { criteria, sources } = loadEvidenceCatalog();
    const clinical = criteria.find(({ id }) => id === "anxiety-occasional")!;
    const contextual = criteria.find(({ id }) => id === "literacy-provenance")!;
    // Simulated metadata exists only in memory and expires with the test.
    const approve = (criterion: typeof clinical) => {
      const content = Object.fromEntries(Object.entries(criterion)
        .filter(([key]) => !["reviewStatus", "reviewedAt", "reviewRef", "reviewDigest"].includes(key)));
      const decision = "synthetic-test-only";
      const referencedSources = criterion.sourceIds.map((id) => sources.find((source) => source.id === id)!);
      const date = referencedSources.map(({ accessedAt }) => accessedAt).sort().at(-1)!;
      const input = {
        content, sources: referencedSources,
        reviewedAt: date, reviewRef: decision,
      };
      const digest = createHash("sha256").update(JSON.stringify(input)).digest("hex");
      return { ...criterion, reviewStatus: "approved", reviewedAt: date, reviewRef: decision, reviewDigest: digest };
    };
    const approvedClinical = approve(clinical);
    const draft = { ...clinical, id: "synthetic-draft", reviewStatus: "draft", reviewedAt: null, reviewRef: null, reviewDigest: null };
    const data = { schemaVersion: 1, criteria: [draft, approve(contextual), approvedClinical], sources };
    const validated = validateEvidenceCatalog(data);
    const selected = selectApprovedEvidence(validated);

    expect(selected.evidenceVersion).toBe(validated.evidenceVersion);
    expect(selected.criteria.map(({ id }) => id)).toEqual([clinical.id]);
    expect(selected.sources.map(({ id }) => id)).toEqual(clinical.sourceIds);

    approvedClinical.statement += " Texto modificado.";
    expect(() => validateEvidenceCatalog(data)).toThrow(/Review digest does not match/);
    approvedClinical.statement = clinical.statement;
    sources[0].relevantSection += " Sección modificada.";
    expect(() => validateEvidenceCatalog(data)).toThrow(/Review digest does not match/);
  });
});

describe("synthetic E02 reference cases", () => {
  const suite = referenceSuite.parse(referenceData);

  it("binds the synthetic cases to the catalog version and includes each platform", () => {
    expect(suite.evidenceVersion).toBe(loadEvidenceCatalog().evidenceVersion);
    expect(new Set(suite.cases.map(({ platform }) => platform))).toEqual(new Set(["tiktok", "instagram", "whatsapp"]));
  });

  it.each(suite.cases)("$id has consistent expected counts and percentages", ({ claims, expected }) => {
    const supported = claims.filter(({ status }) => status === "SUPPORTED").length;
    const partial = claims.filter(({ status }) => status === "PARTIAL").length;
    const unsupported = claims.filter(({ status }) => status === "UNSUPPORTED").length;
    const insufficientEvidence = claims.filter(({ status }) => status === "INSUFFICIENT_EVIDENCE").length;
    const evaluated = claims.length - insufficientEvidence;

    expect(expected).toEqual({
      totalClaims: claims.length,
      evaluatedClaims: evaluated,
      supported,
      partial,
      unsupported,
      insufficientEvidence,
      unsupportedPercentage: evaluated ? (100 * unsupported) / evaluated : null,
      coveragePercentage: claims.length ? (100 * evaluated) / claims.length : null,
    });
  });

  it("rejects publication metadata, duplicate cases, mismatched spans, and unsupported statuses without a reason", () => {
    const withUrl = { ...referenceData, canonicalUrl: "https://example.org/post" };
    expect(referenceSuite.safeParse(withUrl).success).toBe(false);
    const duplicate = structuredClone(referenceData);
    duplicate.cases.push(duplicate.cases[0]);
    expect(referenceSuite.safeParse(duplicate).success).toBe(false);
    const wrongSpan = structuredClone(referenceData);
    wrongSpan.cases[0].claims[0].originalText = "No existe este fragmento.";
    expect(referenceSuite.safeParse(wrongSpan).success).toBe(false);
    const missingReason = structuredClone(referenceData);
    missingReason.cases[1].claims[0].unsupportedReason = null;
    expect(referenceSuite.safeParse(missingReason).success).toBe(false);
  });
});

describe("public catalog revisions", () => {
  // Append a pair here when a revision is added. Never edit an existing one: it has been issued.
  it("keeps every issued revision bound to its digest", () => {
    expect(CATALOG_REVISIONS).toEqual({
      "academic-1": "sha256-10bd7c171a76cc86304599eed0a6ad711164fb6bddc5535131242cd9ddb0c300",
      "academic-2": "sha256-b1db8e226507637ff68208cf9ef85532e2e27e684c6e3954ea655b4507476c14",
    });
    const digests = Object.values(CATALOG_REVISIONS);
    expect(new Set(digests).size).toBe(digests.length);
    expect(Object.isFrozen(CATALOG_REVISIONS)).toBe(true);
  });

  it("registers the current catalog, so a material change cannot ship under an old name", () => {
    const { evidenceVersion } = loadEvidenceCatalog();
    expect(catalogRevision(evidenceVersion)).toBe("academic-1");
    expect(catalogRevision(`${evidenceVersion.slice(0, -1)}f`)).toBeUndefined();
  });

  it("binds the corrected catalog and all 24 draft capabilities without changing approved eligibility", () => {
    const { evidence, capabilities } = loadS2Evidence();
    expect(catalogRevision(evidence.evidenceVersion)).toBe("academic-2");
    expect(evidence.criteria).toHaveLength(24);
    expect(evidence.criteria.every(({ reviewStatus }) => reviewStatus === "draft")).toBe(true);
    expect(new Set(capabilities.keys())).toEqual(new Set(evidence.criteria.map(({ id }) => id)));
    expect(selectApprovedEvidence(validateEvidenceCatalog(s2Catalog)).criteria).toEqual([]);
    expect(catalogRevision(loadAcademicEvidence().evidenceVersion)).toBe("academic-1");
  });
});
