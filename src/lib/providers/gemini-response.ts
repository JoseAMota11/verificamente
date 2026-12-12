import "server-only";
import { z } from "zod";
import { ProviderError } from "./analysis-provider.ts";

const unspecifiedBlockReasons = new Set(["BLOCK_REASON_UNSPECIFIED", "BLOCKED_REASON_UNSPECIFIED"]);
const refusedFinishReasons = new Set([
  "SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "ESCALATION", "PUP_LIMITED_DISABLED",
]);
const envelopeSchema = z.object({
  promptFeedback: z.object({ blockReason: z.string().min(1).optional() }).optional(),
  candidates: z.array(z.unknown()).optional(),
});
const candidateSchema = z.object({
  finishReason: z.string(),
  content: z.unknown().optional(),
  safetyRatings: z.array(z.object({ blocked: z.boolean().optional() })).optional(),
});
// Gemini 3 can deliver a thought signature in a part of its own. The validated transcription
// experiment read only text parts, so such a part is accepted and ignored. Any other part kind fails.
const contentSchema = z.object({
  role: z.literal("model"),
  parts: z.array(z.union([
    z.strictObject({ text: z.string(), thought: z.boolean().optional(), thoughtSignature: z.string().optional() }),
    z.strictObject({ thoughtSignature: z.string() }),
  ])).min(1),
});

/** Validate a Gemini envelope and return the decoded JSON of its single completed candidate. */
export function parseStructuredCandidate(response: unknown): unknown {
  const invalid = (category: string, finishReason?: string) =>
    new ProviderError("PROVIDER_ERROR", "invalid_output", { category, ...(finishReason ? { finishReason } : {}) });
  const envelope = envelopeSchema.safeParse(response);
  if (!envelope.success) throw invalid("envelope_shape");
  const { promptFeedback, candidates } = envelope.data;
  if (promptFeedback?.blockReason && !unspecifiedBlockReasons.has(promptFeedback.blockReason)) {
    throw new ProviderError("PROVIDER_ERROR", "refused", { category: "prompt_blocked" });
  }
  if (candidates?.length !== 1) throw invalid("candidate_count");

  const candidate = candidateSchema.safeParse(candidates[0]);
  if (!candidate.success) throw invalid("candidate_shape");
  const finishReason = /^[A-Z_]{1,40}$/.test(candidate.data.finishReason) ? candidate.data.finishReason : "OTHER";
  if (refusedFinishReasons.has(candidate.data.finishReason) || candidate.data.safetyRatings?.some(({ blocked }) => blocked)) {
    throw new ProviderError("PROVIDER_ERROR", "refused", { category: "candidate_refused", finishReason });
  }
  if (candidate.data.finishReason !== "STOP") throw invalid("finish_not_stop", finishReason);

  const content = contentSchema.safeParse(candidate.data.content);
  if (!content.success) throw invalid("content_shape", finishReason);
  const text = content.data.parts.flatMap((part) => "text" in part && !part.thought ? [part.text] : []).join("");
  try {
    return JSON.parse(text);
  } catch {
    throw invalid(text ? "json_parse" : "empty_text", finishReason);
  }
}
