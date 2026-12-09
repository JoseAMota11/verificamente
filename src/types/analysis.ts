import { z } from "zod";

export const platformSchema = z.enum(["tiktok", "instagram", "whatsapp"]);
export const MAX_CLAIMS = 20;

const claimStatusSchema = z.enum(["SUPPORTED", "PARTIAL", "UNSUPPORTED", "INSUFFICIENT_EVIDENCE"]);
const unsupportedReasonSchema = z.enum(["contradicted", "not_supported_by_consulted_evidence"]);
const nonemptyText = z.string().refine((value) => value.trim().length > 0);

export const claimAnalysisSchema = z.strictObject({
  id: nonemptyText,
  originalText: nonemptyText,
  topic: z.enum(["anxiety", "depression"]),
  status: claimStatusSchema,
  unsupportedReason: unsupportedReasonSchema.nullable(),
  explanation: nonemptyText,
  evidenceIds: z.array(nonemptyText),
});

const resultClaimSchema = claimAnalysisSchema.extend({
  citations: z.array(z.strictObject({
    criterionId: nonemptyText,
    sourceId: nonemptyText,
    relevantSection: nonemptyText.optional(),
  })).optional(),
});

const count = z.number().int().nonnegative();
const percentage = z.number().min(0).max(100).nullable();
const summarySchema = z.strictObject({
  totalClaims: count,
  evaluatedClaims: count,
  supported: count,
  partial: count,
  unsupported: count,
  insufficientEvidence: count,
  unsupportedPercentage: percentage,
  coveragePercentage: percentage,
});

const sourceReferenceSchema = z.strictObject({
  id: nonemptyText,
  title: nonemptyText,
  organization: nonemptyText,
  url: z.url({ protocol: /^https$/ }),
  publishedAt: z.iso.date().optional(),
  updatedAt: z.iso.date().optional(),
});

export const analysisResultSchema = z.strictObject({
  status: z.literal("completed"),
  mode: z.enum(["demo", "ai"]),
  inputOrigin: z.enum(["example", "transcript", "text"]),
  summary: summarySchema,
  claims: z.array(resultClaimSchema),
  sources: z.array(sourceReferenceSchema),
  evidenceVersion: nonemptyText,
  evidencePolicy: z.enum(["professionally-approved-v1", "academic-demonstration-v1", "academic-static-v1"]).optional(),
});

export const analyzeErrorSchema = z.strictObject({
  status: z.literal("error"),
  code: z.enum([
    "INVALID_INPUT", "INPUT_TOO_LONG", "CONTENT_UNAVAILABLE", "RATE_LIMITED",
    "PROVIDER_ERROR", "SERVICE_UNAVAILABLE", "ANALYSIS_TIMEOUT",
  ]),
  message: nonemptyText,
});

export const analyzeResponseSchema = z.discriminatedUnion("status", [analysisResultSchema, analyzeErrorSchema]);
export type AnalyzeError = z.infer<typeof analyzeErrorSchema>;

export type Platform = z.infer<typeof platformSchema>;
export type ClaimStatus = z.infer<typeof claimStatusSchema>;
export type UnsupportedReason = z.infer<typeof unsupportedReasonSchema>;
export type ClaimAnalysis = z.infer<typeof claimAnalysisSchema>;
export type AnalysisSummary = z.infer<typeof summarySchema>;
export type SourceReference = z.infer<typeof sourceReferenceSchema>;
export type AnalysisResult = z.infer<typeof analysisResultSchema>;
