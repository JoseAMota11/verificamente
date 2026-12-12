import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test, vi } from "vitest";
import { bindCapabilities, loadS2Evidence } from "@/lib/evidence/capabilities";
import { catalogRevision } from "@/lib/evidence/revisions";
import { loadAcademicEvidence, selectApprovedEvidence, validateEvidenceCatalog } from "@/lib/evidence/catalog";
import { safeguardClaim, s2OutputSchema, type S2Claim } from "@/lib/analysis/safeguard";
import { ProviderError } from "@/lib/providers/analysis-provider";
import development from "../fixtures/analysis/s2-development-cases.json";

vi.mock("server-only", () => ({}));

const category = (name: string) => (error: unknown) => error instanceof ProviderError && error.detail?.category === name;

const { evidence, capabilities } = loadS2Evidence();
const sent = new Map(evidence.criteria.map((criterion) => [criterion.id, criterion]));
const assumptions = {
  SUPPORTED: "substantiated", PARTIAL: "missing_qualification", UNSUPPORTED: "contradicted",
  INSUFFICIENT_EVIDENCE: "no_applicable_evidence",
} as const;
function fromDesign(row: (typeof development.cases)[number]): S2Claim {
  return s2OutputSchema.shape.claims.element.parse({
    originalText: row.text, segmentIds: ["s1"], topic: row.topic, status: row.assumedModelStatus,
    explanation: assumptions[row.assumedModelStatus as keyof typeof assumptions], parts: row.parts,
  });
}

function example(id: string) {
  return fromDesign(development.cases.find((row) => row.id === id)!);
}

for (const row of development.cases) {
  test(row.id + " " + row.kind, () => {
    const claim = fromDesign(row);
    const decision = safeguardClaim(claim, sent, capabilities);
    // These two supplied criteria describe a different relationship or intervention.
    const explanation = ["D07", "D09"].includes(row.id) ? "no_applicable_evidence" : row.expected.explanation;
    assert.deepEqual({ status: decision.claim.status, explanation: decision.claim.explanation }, { ...row.expected, explanation });
    assert.equal(decision.claim.originalText, row.text);
    assert.deepEqual(decision.claim.segmentIds, ["s1"]);
    assert.equal(decision.decision.downgraded, row.assumedModelStatus !== row.expected.status);
  });
}

test("all feature combinations are downgrade-only and require applicable citations for unsupported", () => {
  const base = example("D01");
  const shape = s2OutputSchema.shape.claims.element.shape.parts.element.shape;
  const rank = { SUPPORTED: 2, PARTIAL: 1, UNSUPPORTED: 0, INSUFFICIENT_EVIDENCE: 0 };
  const statuses = Object.keys(rank) as (keyof typeof rank)[];
  let checked = 0;
  for (const condition of shape.condition.options)
    for (const reach of shape.reach.options)
      for (const link of shape.link.options)
        for (const intervention of shape.intervention.options)
          for (const figure of [false, true])
            for (const guarantee of [false, true])
              for (const status of statuses) {
                const explanation = status === "INSUFFICIENT_EVIDENCE" ? "insufficient_evidence" : assumptions[status];
                const { decision, claim } = safeguardClaim({
                  ...base, status, explanation: explanation as S2Claim["explanation"],
                  parts: [{ ...base.parts[0], condition, reach, link, intervention, figure, guarantee }],
                }, sent, capabilities);
                assert(rank[claim.status] <= rank[status]);
                if (status === "INSUFFICIENT_EVIDENCE") {
                  assert.equal(claim.status, status);
                  assert.equal(claim.explanation, claim.criterionIds.length ? explanation : "no_applicable_evidence");
                } else if (status === "UNSUPPORTED") {
                  assert.equal(claim.status, claim.criterionIds.length ? "UNSUPPORTED" : "INSUFFICIENT_EVIDENCE");
                } else assert.notEqual(claim.status, "UNSUPPORTED");
                assert.equal(decision.downgraded, status !== claim.status);
                checked++;
              }
  assert.equal(checked, 16_128);
});

test("narrow evidence plus an unsupported component warrants abstention", () => {
  const narrowed = example("D05");
  const missing = example("D11").parts[1];
  const proposal = { ...narrowed, parts: [...narrowed.parts, missing] };
  const { claim, decision } = safeguardClaim(proposal, sent, capabilities);
  assert.equal(claim.status, "INSUFFICIENT_EVIDENCE");
  assert.deepEqual(decision.reasons, ["population_scope", "missing_criterion"]);
});

test("a criterion's components cannot be combined to establish a full fit", () => {
  const proposal = example("D08");
  proposal.parts[0].criterionIds = ["anxiety-physical", "anxiety-risk"];
  const { claim } = safeguardClaim(proposal, sent, capabilities);
  assert.equal(claim.status, "PARTIAL");
  assert.equal(claim.explanation, "missing_qualification");
});

test("numeric claims and guarantees are independently restricted", () => {
  for (const field of ["figure", "guarantee"] as const) {
    const proposal = example("D10");
    proposal.parts[0] = { ...proposal.parts[0], figure: false, guarantee: false, [field]: true };
    const { claim, decision } = safeguardClaim(proposal, sent, capabilities);
    assert.equal(claim.status, "INSUFFICIENT_EVIDENCE");
    assert.deepEqual(decision.reasons, [field]);
  }
});

test("removes incompatible population and relationship citations even when the classification stays", () => {
  const base = example("D01");
  const unrelated = ["anxiety-risk", "anxiety-gad-sleep"];
  for (const status of ["SUPPORTED", "PARTIAL", "UNSUPPORTED", "INSUFFICIENT_EVIDENCE"] as const) {
    const explanation = status === "INSUFFICIENT_EVIDENCE" ? "insufficient_context" : assumptions[status];
    const decision = safeguardClaim({
      ...base, status, explanation,
      parts: [{ ...base.parts[0], condition: "everyday", criterionIds: ["anxiety-occasional", ...unrelated] }],
    }, sent, capabilities);
    assert.equal(decision.claim.status, status);
    assert.deepEqual(decision.claim.criterionIds, ["anxiety-occasional"]);
  }
});

test("preserves absent context when the suggested intervention citation is filtered", () => {
  const base = example("D09");
  const { claim } = safeguardClaim({ ...base, status: "INSUFFICIENT_EVIDENCE", explanation: "insufficient_context" }, sent, capabilities);
  assert.equal(claim.explanation, "insufficient_context");
  assert.deepEqual(claim.criterionIds, []);
});

test("a possible symptom description cannot license an asserted belief, even in a compound", () => {
  const originalText = "La depresión puede incluir pensamientos suicidas.";
  const proposal: S2Claim = {
    ...example("D03"), originalText,
    parts: [{ condition: "depression", reach: "limited", link: "feature", intervention: "none",
      figure: false, guarantee: false, criterionIds: ["depression-suicidal-thoughts"] }],
  };
  assert.equal(safeguardClaim(proposal, sent, capabilities).claim.status, "SUPPORTED");
  const belief = { ...proposal.parts[0], link: "belief_content" as const };
  const { claim, decision } = safeguardClaim({ ...proposal, parts: [...proposal.parts, belief] }, sent, capabilities);
  assert.equal(claim.status, "INSUFFICIENT_EVIDENCE");
  assert.deepEqual(decision.reasons, ["belief_endorsement"]);
});

test("catalog and metadata validation rejects identity, completeness, version, fields and invalid values", () => {
  const catalog = readFileSync(new URL("../../src/data/evidence/academic-2/catalog.json", import.meta.url));
  const raw = () => JSON.parse(readFileSync(new URL("../../src/data/evidence/academic-2/capabilities.json", import.meta.url), "utf8"));
  assert.equal(bindCapabilities(catalog, raw()).capabilities.size, 24);
  assert.equal(evidence.criteria.length, 24);
  assert.equal(evidence.sources.length, 4);
  assert(evidence.criteria.every(({ reviewStatus }) => reviewStatus === "draft"));
  assert.equal(selectApprovedEvidence(validateEvidenceCatalog(JSON.parse(catalog.toString()))).criteria.length, 0);
  const invalid = [
    (draft: ReturnType<typeof raw>) => { draft.criteria.pop(); },
    (draft: ReturnType<typeof raw>) => { draft.criteria[1].id = draft.criteria[0].id; },
    (draft: ReturnType<typeof raw>) => { draft.criteria[1].id = "unknown-id"; },
    (draft: ReturnType<typeof raw>) => { draft.criteria[1].field = true; },
    (draft: ReturnType<typeof raw>) => { draft.criteria[1].links.push("cause"); },
    (draft: ReturnType<typeof raw>) => { draft.criteria[1].conditions.push(draft.criteria[1].conditions[0]); },
    (draft: ReturnType<typeof raw>) => { draft.criteria[1].certainty = "guaranteed"; },
    (draft: ReturnType<typeof raw>) => { draft.catalog.evidenceVersion = "wrong-revision"; },
    (draft: ReturnType<typeof raw>) => { draft.catalog.fileSha256 = "wrong-file"; },
    (draft: ReturnType<typeof raw>) => { draft.catalog.unknown = true; },
    (draft: ReturnType<typeof raw>) => { draft.schemaVersion = 2; },
    (draft: ReturnType<typeof raw>) => { draft.extra = true; },
  ];
  for (const mutate of invalid) {
    const draft = raw();
    mutate(draft);
    assert.throws(() => bindCapabilities(catalog, draft), category("catalog_capability_integrity"));
  }
  assert.throws(() => bindCapabilities(Buffer.concat([catalog, Buffer.from(" ")]), raw()), category("catalog_capability_integrity"));
  assert.equal(catalogRevision(loadAcademicEvidence().evidenceVersion), "academic-1");
  assert.equal(catalogRevision(evidence.evidenceVersion), "academic-2");
});
