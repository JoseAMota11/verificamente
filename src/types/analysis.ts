import { z } from "zod";

export const platformSchema = z.enum(["tiktok", "instagram", "whatsapp"]);
export const MAX_CLAIMS = 20;

const claimStatusSchema = z.enum(["SUPPORTED", "PARTIAL", "UNSUPPORTED", "INSUFFICIENT_EVIDENCE"]);
const unsupportedReasonSchema = z.enum(["contradicted", "not_supported_by_consulted_evidence"]);
const nonemptyText = z.string().refine((value) => value.trim().length > 0);
const publicTranscriptSchema = z.strictObject({ content: nonemptyText });

/** Server-side provider selections. Types only: the values never reach the public response. */
export type TranscriptionProviderName = "whisper" | "gemini";
export type VerificationProviderName = "gemini" | "groq";
export type PublicTranscript = z.infer<typeof publicTranscriptSchema>;

export const claimAnalysisSchema = z.strictObject({
  id: nonemptyText,
  originalText: nonemptyText,
  topic: z.enum(["anxiety", "depression"]),
  status: claimStatusSchema,
  unsupportedReason: unsupportedReasonSchema.nullable(),
  explanation: nonemptyText,
  evidenceIds: z.array(nonemptyText),
});

export const publicCitationSchema = z.strictObject({
  sourceId: nonemptyText,
  relevantSection: nonemptyText.optional(),
});

const publicClaimSchema = claimAnalysisSchema.extend({
  citations: z.array(publicCitationSchema).optional(),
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

/**
 * The `/api/analyze` success contract. Strict, so the client rejects a response that carries
 * internal metadata. `analysis-internal.ts` extends it with what only the server needs.
 */
export const publicAnalysisResultSchema = z.strictObject({
  status: z.literal("completed"),
  mode: z.enum(["demo", "ai"]),
  inputOrigin: z.enum(["example", "transcript", "text"]),
  summary: summarySchema,
  claims: z.array(publicClaimSchema),
  sources: z.array(sourceReferenceSchema),
  /** Readable revision of the scientific catalog. The server keeps the content digest it stands for. */
  catalogRevision: z.string().regex(/^academic-[1-9]\d*$/),
  evidencePolicy: z.enum(["professionally-approved-v1", "academic-demonstration-v1", "academic-static-v1"]).optional(),
  transcript: publicTranscriptSchema.optional(),
});

/**
 * Neutral public failure categories. Each one stands for a recovery behavior, not a cause inside the system.
 * The specific causes and their mapping stay on the server (`analysis-internal.ts`, `failure-guidance.ts`).
 */
export const publicErrorCategorySchema = z.enum([
  "invalid_input",           // fix what was typed in the field
  "temporarily_unavailable", // the analysis failed, and the same request can succeed later
  "temporary_limit",         // nothing failed: wait for capacity, then retry by hand
  "daily_limit",             // nothing failed: no more analyses for now; prepared examples are an alternative
  "analysis_unavailable",    // not offered for this content; prepared examples are an alternative
  "content_too_large",       // shorten or use lighter content
  "content_not_supported",   // use different content
]);
export type PublicErrorCategory = z.infer<typeof publicErrorCategorySchema>;

/** An external service that receives submitted content, as the privacy notice presents it. */
export type ExternalService = { conditions: string; termsUrl: string; privacyUrl: string };

/** Available live modes, as the page needs them. Null means prepared examples only. */
export type LiveAnalysis = {
  /** Receives the text to verify it. */
  verification: ExternalService;
  /** Present when videos can be analyzed. */
  media?: {
    /** Any public Reel is accepted (local installations only). Absent means only the enrolled ones. */
    anyPublicReel?: true;
    sizeLimit: string;
    /** Receives the video. Absent when it is transcribed on this device. */
    transcription?: ExternalService;
  };
  allowWhatsAppText?: true;
  /** Adds the practical length guidance for the bounded local verifier. */
  shortInputGuidance?: true;
  /** The application runs on a hosting provider, not on the operator's machine. */
  hosted?: true;
} | null;

const retrySeconds = z.number().int().positive().max(600);

export const analyzeErrorSchema = z.strictObject({
  status: z.literal("error"),
  code: z.enum([
    "INVALID_INPUT", "INPUT_TOO_LONG", "CONTENT_UNAVAILABLE", "RATE_LIMITED",
    "ANALYSIS_FAILED", "SERVICE_UNAVAILABLE", "ANALYSIS_TIMEOUT",
  ]),
  message: nonemptyText,
  category: publicErrorCategorySchema.optional(),
  /** What the person can do next. Sent with every categorized failure that is not about the field. */
  next: nonemptyText.optional(),
  /** Seconds until a retry fits the limits. Sent only when that time is known. */
  retryAfterSeconds: retrySeconds.optional(),
});

/**
 * Progress of a running analysis that has to wait for capacity. Sent as NDJSON lines before the final response,
 * and only to a client that accepts `application/x-ndjson`.
 */
export const PROGRESS_MEDIA_TYPE = "application/x-ndjson";
export const analyzeProgressSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("waiting"), retryAfterSeconds: retrySeconds }),
  z.strictObject({ status: z.literal("processing") }),
]);
export type AnalyzeProgress = z.infer<typeof analyzeProgressSchema>;

export const analyzeResponseSchema = z.discriminatedUnion("status", [publicAnalysisResultSchema, analyzeErrorSchema]);
export type AnalyzeError = z.infer<typeof analyzeErrorSchema>;

export type Platform = z.infer<typeof platformSchema>;
export type ClaimStatus = z.infer<typeof claimStatusSchema>;
export type UnsupportedReason = z.infer<typeof unsupportedReasonSchema>;
export type ClaimAnalysis = z.infer<typeof claimAnalysisSchema>;
export type AnalysisSummary = z.infer<typeof summarySchema>;
export type SourceReference = z.infer<typeof sourceReferenceSchema>;
export type PublicAnalysisResult = z.infer<typeof publicAnalysisResultSchema>;
export type { AnalysisResult, AudiovisualTranscript, FailureReason } from "./analysis-internal";
