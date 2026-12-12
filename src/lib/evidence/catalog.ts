import { createHash } from "node:crypto";
import { z } from "zod";
import catalogData from "../../data/evidence/catalog.json" with { type: "json" };

const identifier = z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const text = z.string().trim().min(1);
const date = z.iso.date();
const clinicalTopic = z.enum(["anxiety", "depression"]);
const sha256 = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

const sourceSchema = z.strictObject({
  id: identifier,
  title: text,
  organization: text,
  kind: z.enum(["health-agency-fact-sheet", "health-agency-publication", "health-literacy-guidance"]),
  url: z.url({ protocol: /^https$/, hostname: z.regexes.domain }).refine((value) => {
    const url = new URL(value);
    return !url.username && !url.password;
  }, "Source URL must not contain credentials"),
  publishedAt: date.nullable(),
  updatedAt: date.optional(),
  accessedAt: date,
  verificationStatus: z.literal("verified"),
  relevantSection: text,
  limitations: text,
}).refine((source) => !source.publishedAt || source.publishedAt <= source.accessedAt, {
  path: ["publishedAt"],
  message: "Publication date must not follow source access",
}).refine((source) => !source.updatedAt || (
  source.updatedAt <= source.accessedAt && (!source.publishedAt || source.publishedAt <= source.updatedAt)
), {
  path: ["updatedAt"],
  message: "Update date must follow publication and must not follow source access",
});

const criterionSchema = z.strictObject({
  id: identifier,
  topic: z.enum([...clinicalTopic.options, "self-diagnosis", "social-media-literacy"]),
  category: identifier,
  statement: text,
  explanation: text,
  limitations: text,
  sourceIds: z.array(identifier).min(1),
  relevantSection: text,
  reviewStatus: z.enum(["draft", "approved"]),
  reviewedAt: date.nullable(),
  reviewRef: identifier.nullable(),
  reviewDigest: z.hash("sha256").nullable(),
}).refine(
  ({ reviewStatus, reviewedAt, reviewRef, reviewDigest }) =>
    reviewStatus === "approved" ? reviewedAt !== null && reviewRef !== null && reviewDigest !== null
      : reviewedAt === null && reviewRef === null && reviewDigest === null,
  { path: ["reviewStatus"], message: "Approval requires a review date, decision reference and content digest" },
);

const catalogSchema = z.strictObject({
  schemaVersion: z.literal(1),
  sources: z.array(sourceSchema).min(1),
  criteria: z.array(criterionSchema).min(1),
}).superRefine(({ sources, criteria }, ctx) => {
  const sourcesById = new Map<string, EvidenceSource>();
  const issues = (path: (string | number)[], message: string) => {
    ctx.addIssue({ code: "custom", path, message });
  };

  for (const [index, source] of sources.entries()) {
    if (sourcesById.has(source.id)) {
      issues(["sources", index, "id"], "Duplicate source ID");
    }
    sourcesById.set(source.id, source);
  }

  const criterionIds = new Set<string>();
  for (const [index, criterion] of criteria.entries()) {
    const path = ["criteria", index];
    if (criterionIds.has(criterion.id) || sourcesById.has(criterion.id)) {
      issues([...path, "id"], "Duplicate catalog ID");
    }
    criterionIds.add(criterion.id);
    if (new Set(criterion.sourceIds).size !== criterion.sourceIds.length) {
      issues([...path, "sourceIds"], "Duplicate source reference");
    }
    for (const [position, sourceId] of criterion.sourceIds.entries()) {
      const source = sourcesById.get(sourceId);
      if (!source) {
        issues([...path, "sourceIds", position], "Unknown source ID");
        continue;
      }
      if (clinicalTopic.safeParse(criterion.topic).success && source.kind === "health-literacy-guidance") {
        issues([...path, "sourceIds", position], "Clinical criteria require clinical sources");
      }
      if (criterion.reviewedAt && criterion.reviewedAt < source.accessedAt) {
        issues([...path, "reviewedAt"], "Review must cover the recorded source verification");
      }
    }
    const { reviewStatus, reviewedAt, reviewRef, reviewDigest, ...content } = criterion;
    if (reviewStatus === "approved") {
      const reviewedSources = criterion.sourceIds.map((id) => sourcesById.get(id));
      const digest = sha256({ content, sources: reviewedSources, reviewedAt, reviewRef });
      if (reviewDigest !== digest) {
        issues([...path, "reviewDigest"], "Review digest does not match the criterion and sources");
      }
    }
  }
});

export type EvidenceSource = z.infer<typeof sourceSchema>;
export type EvidenceCriterion = z.infer<typeof criterionSchema>;

export function validateEvidenceCatalog(input: unknown) {
  const catalog = catalogSchema.parse(input);
  return { ...catalog, evidenceVersion: `sha256-${sha256(catalog)}` };
}

export function loadEvidenceCatalog() {
  return validateEvidenceCatalog(catalogData);
}

export type EvidencePolicy = "professionally-approved-v1" | "academic-demonstration-v1" | "academic-static-v1";

/** Both policies use the same validated catalog, clinical topics and source constraints. */
function selectEvidence(catalog: ReturnType<typeof validateEvidenceCatalog>, policy: EvidencePolicy) {
  const { evidenceVersion, criteria, sources } = catalog;
  const allowDrafts = policy === "academic-demonstration-v1" || policy === "academic-static-v1";
  const selected = criteria.flatMap((criterion) => {
    const topic = clinicalTopic.safeParse(criterion.topic);
    return topic.success && (criterion.reviewStatus === "approved"
      || (allowDrafts && criterion.reviewStatus === "draft"))
      ? [{ ...criterion, topic: topic.data }]
      : [];
  });
  const sourceIds = new Set(selected.flatMap((criterion) => criterion.sourceIds));
  return { evidenceVersion, criteria: selected, sources: sources.filter(({ id }) => sourceIds.has(id)) };
}

export function selectApprovedEvidence(catalog: ReturnType<typeof validateEvidenceCatalog>) {
  return selectEvidence(catalog, "professionally-approved-v1");
}

/** Server boundary. Load only the bundled catalog and fail closed on invalid data. */
export function loadApprovedEvidence() {
  return selectApprovedEvidence(loadEvidenceCatalog());
}

export function selectAcademicEvidence(catalog: ReturnType<typeof validateEvidenceCatalog>) {
  return selectEvidence(catalog, "academic-demonstration-v1");
}

export function loadAcademicEvidence() {
  return selectAcademicEvidence(loadEvidenceCatalog());
}

export function loadStaticAcademicEvidence() {
  return selectEvidence(loadEvidenceCatalog(), "academic-static-v1");
}
