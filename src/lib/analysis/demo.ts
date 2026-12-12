import "server-only";
import reviewedExamples from "../../data/examples/reviewed.json";
import { loadApprovedEvidence } from "../evidence/catalog";
import type { AnalyzeRequest } from "../validation/analyze-request";
import { loadAcademicFixtures } from "./academic-fixtures";
import { buildAnalysisResult } from "./analysis-result";
import { resolveReviewedContent } from "./resolve-content";
import { validateReviewedFixtures } from "./reviewed-fixtures";

const unavailable = {
  ok: false,
  error: {
    code: "CONTENT_UNAVAILABLE",
    message: "Este contenido no está disponible para verificar.",
  },
} as const;

/** Only selector IDs and platforms can be shared with the verification page. */
export function listReviewedExamples() {
  const evidence = loadApprovedEvidence();
  if (evidence.criteria.length === 0) return [];
  return (validateReviewedFixtures(reviewedExamples, evidence) ?? [])
    .map(({ id, platform }) => ({ id, platform }));
}

/** Share only selection metadata and the authored scenario text. */
export function listDemoExamples() {
  return [
    ...listReviewedExamples(),
    ...loadAcademicFixtures().map(({ id, platform, content }) => ({ id, platform, academicText: content })),
  ];
}

/** Accept only a validated request and an exact match in a bundled inventory. */
export function resolveDemoAnalysis(request: AnalyzeRequest) {
  if (request.inputType === "example" && request.exampleId.startsWith("academic-")) {
    const match = loadAcademicFixtures().find(({ id, platform }) =>
      id === request.exampleId && platform === request.platform);
    return match ? { ok: true, result: match.result } as const : unavailable;
  }

  const evidence = loadApprovedEvidence();
  const fixtures = validateReviewedFixtures(reviewedExamples, evidence);
  const match = fixtures && resolveReviewedContent(request, fixtures);
  if (!match) return unavailable;
  if (evidence.criteria.length === 0) {
    return { ok: false, error: {
      code: "SERVICE_UNAVAILABLE",
      message: "El servicio de análisis no está disponible por ahora.",
    } } as const;
  }

  const inputOrigin = request.inputType === "url" ? "transcript" : request.inputType;
  const result = buildAnalysisResult({
    mode: "demo",
    inputOrigin,
    claims: match.reviewedResult.claims,
  }, evidence);
  return result ? { ok: true, result } as const : unavailable;
}
