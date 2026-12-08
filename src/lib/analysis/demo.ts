import "server-only";
import reviewedExamples from "../../data/examples/reviewed.json";
import { loadApprovedEvidence } from "../evidence/catalog";
import type { AnalyzeRequest } from "../validation/analyze-request";
import { resolveReviewedContent } from "./resolve-content";
import { validateReviewedFixtures } from "./reviewed-fixtures";

const unavailable = {
  ok: false,
  error: {
    code: "CONTENT_UNAVAILABLE",
    message: "Este contenido no está disponible para verificar.",
  },
} as const;

/** Accept only a validated request and the bundled, reviewed production inventory. */
export function resolveDemoAnalysis(request: AnalyzeRequest) {
  const fixtures = validateReviewedFixtures(reviewedExamples, loadApprovedEvidence());
  const match = fixtures && resolveReviewedContent(request, fixtures);
  if (!match) return unavailable;

  const inputOrigin = request.inputType === "url" ? "transcript" : request.inputType;
  return {
    ok: true,
    mode: "demo",
    inputOrigin,
    claims: match.reviewedResult.claims,
    evidenceVersion: match.reviewedResult.evidenceVersion,
  } as const;
}
