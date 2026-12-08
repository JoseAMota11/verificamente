import { z } from "zod";
import type { AnalysisSummary, ClaimStatus, Platform, UnsupportedReason } from "@/types/analysis";

const text = z.string().trim().min(1);
const platform = z.enum(["tiktok", "instagram", "whatsapp"] satisfies Platform[]);
const status = z.enum(["SUPPORTED", "PARTIAL", "UNSUPPORTED", "INSUFFICIENT_EVIDENCE"] satisfies ClaimStatus[]);
const unsupportedReason = z.enum(["contradicted", "not_supported_by_consulted_evidence"] satisfies UnsupportedReason[]);
const claim = z.strictObject({
  id: text,
  originalText: text,
  status,
  unsupportedReason: unsupportedReason.nullable(),
}).refine(({ status, unsupportedReason }) => (status === "UNSUPPORTED") === (unsupportedReason !== null), {
  path: ["unsupportedReason"],
  message: "Only unsupported claims carry an unsupported reason",
});

const count = z.int().nonnegative();
const percentage = z.number().min(0).max(100).nullable();
const expected = z.strictObject({
  totalClaims: count,
  evaluatedClaims: count,
  supported: count,
  partial: count,
  unsupported: count,
  insufficientEvidence: count,
  unsupportedPercentage: percentage,
  coveragePercentage: percentage,
} satisfies Record<keyof AnalysisSummary, z.ZodType>);

const referenceCase = z.strictObject({
  id: text,
  platform,
  content: text,
  claims: z.array(claim),
  expected,
}).superRefine(({ content, claims }, ctx) => {
  const seenIds = new Set<string>();
  const seenSpans = new Set<string>();
  for (const [index, claim] of claims.entries()) {
    if (seenIds.has(claim.id)) {
      ctx.addIssue({ code: "custom", path: ["claims", index, "id"], message: "Duplicate claim ID" });
    }
    if (seenSpans.has(claim.originalText) || !content.includes(claim.originalText)) {
      ctx.addIssue({ code: "custom", path: ["claims", index, "originalText"], message: "Expected a distinct span in the fixture text" });
    }
    seenIds.add(claim.id);
    seenSpans.add(claim.originalText);
  }
});

export const referenceSuite = z.strictObject({
  kind: z.literal("synthetic-nonclinical"),
  mediaProvenance: z.literal("invented-for-tests"),
  extractionSource: z.literal("manual"),
  scenario: text,
  canonicalUrl: z.null(),
  reviewStatus: z.literal("synthetic-test-only"),
  reviewedAt: z.null(),
  reviewRef: z.null(),
  evidenceVersion: z.templateLiteral(["sha256-", z.hash("sha256")]),
  cases: z.array(referenceCase).min(1),
}).refine(({ cases }) => new Set(cases.map(({ id }) => id)).size === cases.length, {
  path: ["cases"], message: "Duplicate reference case ID",
});
