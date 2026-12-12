import { z } from "zod";
import { claimAnalysisSchema, MAX_CLAIMS, platformSchema } from "../../types/analysis";
import { analysisResultSchema } from "../../types/analysis-internal";
import { analyzeRequestSchema, exampleIdSchema, MAX_TEXT_LENGTH } from "../validation/analyze-request";
import { claimTextKey } from "./claim-text";

const text = z.string().trim().min(1);
const fixtureSchema = z.strictObject({
  id: exampleIdSchema.refine((id) => !id.startsWith("academic-")),
  platform: platformSchema,
  canonicalUrl: z.string().optional(),
  content: text.max(MAX_TEXT_LENGTH),
  extraction: z.enum(["manual", "provider-transcription"]),
  authorization: z.strictObject({
    status: z.literal("authorized"),
    provenance: text,
    permissionRef: text,
  }),
  review: z.strictObject({
    status: z.literal("approved"),
    reviewedAt: z.iso.date(),
    reviewRef: text,
  }),
  reviewedResult: analysisResultSchema.pick({ claims: true, evidenceVersion: true })
    .extend({ claims: z.array(claimAnalysisSchema) }),
}).refine((fixture) => {
  if (fixture.platform === "whatsapp" && fixture.extraction !== "manual") return false;
  if (!analyzeRequestSchema.safeParse({
    platform: fixture.platform, inputType: "text", content: fixture.content,
  }).success) return false;
  if (fixture.canonicalUrl === undefined) return true;
  const input = analyzeRequestSchema.safeParse({
    platform: fixture.platform, inputType: "url", content: fixture.canonicalUrl,
  });
  return input.success && input.data.inputType === "url" && input.data.content === fixture.canonicalUrl;
});

type ReviewedFixture = z.infer<typeof fixtureSchema>;

type FixtureEvidence = {
  evidenceVersion: string;
  criteria: ReadonlyArray<{ id: string; topic: "anxiety" | "depression" }>;
};

export function validateReviewedFixtures(input: unknown, evidence: FixtureEvidence): ReviewedFixture[] | null {
  const parsed = z.array(fixtureSchema).safeParse(input);
  if (!parsed.success) return null;

  const ids = new Set<string>();
  const urls = new Set<string>();
  const texts = new Set<string>();
  const topics = new Map(evidence.criteria.map(({ id, topic }) => [id, topic]));

  for (const fixture of parsed.data) {
    const { id, canonicalUrl, content, platform, reviewedResult } = fixture;
    const textKey = `${platform}:${content}`;
    if (ids.has(id) || (canonicalUrl && urls.has(canonicalUrl)) || texts.has(textKey)
        || reviewedResult.evidenceVersion !== evidence.evidenceVersion
        || reviewedResult.claims.length > MAX_CLAIMS) return null;
    ids.add(id);
    if (canonicalUrl) urls.add(canonicalUrl);
    texts.add(textKey);

    const claimIds = new Set<string>();
    const claimTexts = new Set<string>();
    for (const claim of reviewedResult.claims) {
      const key = claimTextKey(claim.originalText);
      if (claimIds.has(claim.id) || claimTexts.has(key) || !content.includes(claim.originalText)
          || (claim.status === "UNSUPPORTED") !== (claim.unsupportedReason !== null)
          || (claim.status !== "INSUFFICIENT_EVIDENCE" && claim.evidenceIds.length === 0)
          || new Set(claim.evidenceIds).size !== claim.evidenceIds.length
          || claim.evidenceIds.some((id) => topics.get(id) !== claim.topic)) return null;
      claimIds.add(claim.id);
      claimTexts.add(key);
    }
  }
  return parsed.data;
}
