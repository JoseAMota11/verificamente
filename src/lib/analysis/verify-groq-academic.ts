import "server-only";
import { loadS2Evidence } from "../evidence/capabilities.ts";
import { checkGroqQuota, requestGroqAnalysis } from "../providers/groq-analysis.ts";
import { buildAnalysisResult } from "./analysis-result.ts";
import { safeguardClaim, s2OutputSchema } from "./safeguard.ts";
import { s2Instructions } from "./s2-instructions.ts";
import { prepareSourceSegments } from "./source-segments.ts";
import type { LiveAcademicVerifier } from "./live-media.ts";
import { invalidOutput, validateProviderClaims } from "./verify-content.ts";

export const S2_COMPLETION_TOKENS = 3_072;
const policy = "academic-demonstration-v1";

/** Before transcription, only the fixed reserves give a source-independent lower bound. */
export async function checkGroqAcademicMediaQuota(maxWaitMs?: number) {
  const { GROQ_FRAME_TOKENS } = await import("../providers/groq-token-budget.ts");
  await checkGroqQuota(GROQ_FRAME_TOKENS + S2_COMPLETION_TOKENS, maxWaitMs);
}

/** Only the explicitly authorized Groq routes call this verifier. */
export const verifyGroqAcademic: LiveAcademicVerifier["verify"] = async ({ content, inputOrigin, signal, metrics, quotaHold }) => {
  signal?.throwIfAborted();
  if (!content.trim() || !content.isWellFormed()) throw invalidOutput("source_unicode");

  const { evidence, capabilities } = loadS2Evidence();
  const sourceSegments = prepareSourceSegments(content);
  const data = {
    sourceSegments: sourceSegments.map(({ id, text }) => ({ id, text })),
    eligibleCriteria: evidence.criteria.map(({ id, topic, statement, explanation, limitations }) => ({
      id, topic, statement, explanation, limitations,
    })),
  };
  const { untrustedOutput } = await requestGroqAnalysis({
    instructions: s2Instructions, schema: s2OutputSchema, data, signal,
  }, S2_COMPLETION_TOKENS, quotaHold);
  const sentCriteria = new Map(data.eligibleCriteria.map((criterion) => [criterion.id, criterion]));
  const safeguarded = untrustedOutput.claims.map((claim) => safeguardClaim(claim, sentCriteria, capabilities));
  const claims = validateProviderClaims(content, sourceSegments, {
    limitExceeded: untrustedOutput.limitExceeded,
    claims: safeguarded.map(({ claim }) => claim),
  }, evidence, policy, metrics, safeguarded.map(({ publicExplanation }) => publicExplanation));
  const result = buildAnalysisResult({ mode: "ai", inputOrigin, claims }, evidence, policy);
  if (!result) throw invalidOutput("result_assembly");
  return result;
};
