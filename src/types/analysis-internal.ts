import { z } from "zod";
import { publicAnalysisResultSchema, publicCitationSchema } from "./analysis.ts";

/** Server-side result. Import values from here only in server code, so they stay out of the browser bundle. */
const audiovisualTranscriptSchema = z.strictObject({
  content: z.string().refine((value) => value.trim().length > 0),
  provider: z.enum(["whisper", "gemini"]),
});

const claimSchema = publicAnalysisResultSchema.shape.claims.element.extend({
  citations: z.array(publicCitationSchema.extend({ criterionId: z.string().refine((value) => value.trim().length > 0) })).optional(),
});

export const analysisResultSchema = publicAnalysisResultSchema.omit({ catalogRevision: true }).extend({
  evidenceVersion: z.string().refine((value) => value.trim().length > 0),
  claims: z.array(claimSchema),
  transcript: audiovisualTranscriptSchema.optional(),
});

export type AudiovisualTranscript = z.infer<typeof audiovisualTranscriptSchema>;
export type AnalysisResult = z.infer<typeof analysisResultSchema>;

/**
 * Closed vocabulary of confirmed failure causes. Server only: the public error carries a neutral category
 * and Spanish guidance. Values never carry URLs, paths, provider text or configuration.
 */
export const failureReasonSchema = z.enum([
  // Nothing to analyze on this path
  "link_not_prepared", "text_not_prepared", "text_analysis_disabled", "not_enrolled", "unsupported_publication",
  "live_not_configured", "analysis_in_progress",
  // Acquisition
  "access_denied", "media_unavailable", "media_too_large", "media_too_long", "unsupported_format", "missing_audio", "invalid_media",
  "acquisition_timeout", "acquisition_failed",
  // Transcription
  "no_speech", "unclear_speech", "transcript_too_long", "transcription_timeout", "transcription_failed",
  "transcription_unavailable", "transcription_media_too_large", "transcription_payload_too_large",
  // Scientific verification and providers
  "verification_timeout", "verification_failed", "verification_input_too_large", "too_many_claims", "provider_rate_limited", "provider_daily_limit", "provider_unavailable",
]);
export type FailureReason = z.infer<typeof failureReasonSchema>;
