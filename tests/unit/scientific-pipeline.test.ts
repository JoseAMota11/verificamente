import { expect, it, vi } from "vitest";
import { prepareSourceSegments } from "@/lib/analysis/source-segments";
import { validateProviderClaims, verifyEnrolledTranscript, type RequestAnalysis, type VerificationMetrics } from "@/lib/analysis/verify-content";
import { loadAcademicEvidence } from "@/lib/evidence/catalog";
import { transcriptToContent } from "@/lib/media/transcript";

vi.mock("server-only", () => ({}));

const frag = (...lines: string[]) => ({ status: "transcribed" as const, segments: lines.map((text, i) => ({ start: i, end: i + 1, text })) });
const claim = (originalText: string, over: object = {}) => ({
  originalText, segmentIds: ["s1"], topic: "anxiety", status: "SUPPORTED", explanation: "substantiated", criterionIds: ["anxiety-physical"], ...over,
});
const insufficient = { status: "INSUFFICIENT_EVIDENCE", explanation: "no_applicable_evidence", criterionIds: [] };

async function run(lines: string[], claims: object[], metrics?: VerificationMetrics) {
  const request = vi.fn<RequestAnalysis>().mockResolvedValue({ untrustedOutput: { limitExceeded: false, claims } });
  const result = await verifyEnrolledTranscript(transcriptToContent(frag(...lines)), request, undefined, metrics);
  return { result, request };
}
const rejection = (lines: string[], claims: object[]) => run(lines, claims).catch((error: unknown) => error);

it("classifies supported, partial, unsupported, insufficient-evidence and out-of-domain content under one scoring rule", async () => {
  const lines = [
    "Los trastornos de ansiedad pueden incluir palpitaciones.",
    "Sentir ansiedad ocasional basta para confirmar un trastorno de ansiedad.",
    "Las experiencias adversas explican todos los casos de ansiedad.",
    "Las personas con ansiedad suelen preferir el color azul.",
    "Hoy entrenamos tríceps con tres series de doce repeticiones.",
  ];
  const metrics: VerificationMetrics = {};
  const { result } = await run(lines, [
    claim(lines[0], { segmentIds: ["s1"] }),
    claim(lines[1], { segmentIds: ["s2"], status: "UNSUPPORTED", explanation: "contradicted", criterionIds: ["anxiety-occasional"] }),
    claim(lines[2], { segmentIds: ["s3"], status: "PARTIAL", explanation: "overgeneralized_scope", criterionIds: ["anxiety-risk"] }),
    claim(lines[3], { segmentIds: ["s4"], ...insufficient }),
  ], metrics);
  expect(result.claims.map(({ status }) => status)).toEqual(["SUPPORTED", "UNSUPPORTED", "PARTIAL", "INSUFFICIENT_EVIDENCE"]);
  expect(result.summary).toMatchObject({ totalClaims: 4, evaluatedClaims: 3, insufficientEvidence: 1, coveragePercentage: 75 });
  expect(metrics.proposedClaims).toBe(4);
  // The out-of-domain sentence produced no claim at all, and still sits unchanged in the source text.
  expect(result.claims.some(({ originalText }) => originalText.includes("tríceps"))).toBe(false);
});

it("returns no score for an out-of-domain transcript", async () => {
  const { result } = await run(["Hoy entrenamos tríceps con tres series de doce repeticiones."], []);
  expect(result.summary).toMatchObject({ totalClaims: 0, unsupportedPercentage: null, coveragePercentage: null });
});

it("accepts a semantically complete quotation that includes its antecedent across two grammatical segments", async () => {
  const lines = ["Las experiencias adversas ocurren en la infancia.", "Eso puede aumentar el riesgo de un trastorno de ansiedad."];
  const whole = `${lines[0]}\n${lines[1]}`;
  const { result } = await run(lines, [claim(whole, { segmentIds: ["s1", "s2"], criterionIds: ["anxiety-risk"] })]);
  expect(result.claims[0].originalText).toBe(whole);
});

it("accepts a complete quotation that spans three original Whisper fragments", async () => {
  const lines = ["Los trastornos de ansiedad", "pueden incluir", "palpitaciones."];
  const { result } = await run(lines, [claim(lines.join(" "))]);
  expect(result.claims).toHaveLength(1);
});

it("stays fail-closed: invalid, ambiguous and overlapping claims reject the analysis and are never silently dropped", async () => {
  const good = "Los trastornos de ansiedad pueden incluir palpitaciones.";
  expect(await rejection([good, "Otra cosa."], [claim(good), claim("Texto inventado.", { segmentIds: ["s2"] })]))
    .toMatchObject({ detail: { category: "span_unresolved" } });
  expect(await rejection(["Hay palpitaciones y más palpitaciones."], [claim("palpitaciones")])).toMatchObject({ detail: { category: "span_unresolved" } });
  expect(await rejection(["Los trastornos de ansiedad pueden incluir palpitaciones y sudoración."],
    [claim("Los trastornos de ansiedad pueden incluir palpitaciones"), claim("palpitaciones y sudoración")]))
    .toMatchObject({ detail: { category: "claim_overlap" } });
  expect(await rejection([good], [claim(good, { criterionIds: ["depression-interest"] })])).toMatchObject({ detail: { category: "criterion_topic" } });
  expect(await rejection([good], [claim(good, { segmentIds: ["s1", "s2", "s3"] })])).toMatchObject({ detail: { category: "analysis_schema" } });
});

it("reports source-slice disagreement without exposing inconsistent offsets", () => {
  const content = "📚 Ansiedad. Otra frase.";
  const segments = prepareSourceSegments(content);
  segments[0].start += 1;
  expect(() => validateProviderClaims(content, segments,
    { limitExceeded: false, claims: [claim("Ansiedad.", insufficient)] },
    loadAcademicEvidence(), "academic-demonstration-v1")).toThrow(expect.objectContaining({
    code: "PROVIDER_ERROR",
    reason: "invalid_output",
    detail: { category: "span_unresolved", spanFailure: "source_slice_mismatch" },
  }));
});

it("states the decision order, complete-quotation rule and examples in the trusted instructions only", async () => {
  const { request } = await run(["Los trastornos de ansiedad pueden incluir palpitaciones."], []);
  const { instructions, data } = request.mock.calls[0][0];
  const positions = ["Step 1, scope", "Step 2, essential context", "Step 3, evidence"].map((marker) => instructions.indexOf(marker));
  expect(positions.every((position) => position >= 0)).toBe(true);
  expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  expect(instructions).toContain("semantically complete");
  expect(instructions).toContain("EXAMPLES (synthetic illustrations of the rules; extract claims only from sourceSegments).");
  expect(instructions).not.toContain("do not copy them into output");
  expect(instructions).toContain("Never infer them from a criterion");
  expect(instructions).toContain("multiple contributions can contradict exclusivity");
  expect(instructions).toContain("no_applicable_evidence");
  expect(instructions).toContain("Never add, remove, correct or reorder words or punctuation");
  expect(JSON.stringify(data)).not.toContain("EXAMPLES");
  expect(prepareSourceSegments("a").length).toBe(1);
});


it("preserves unseen catalog-absent and unresolved assertions in scoring and excludes the unrelated passage", async () => {
  const lines = [
    "Los adultos con depresión suelen usar cuadernos de color verde.",
    "Eso también puede aumentar el riesgo de ansiedad.",
    "El cuaderno tiene cuarenta páginas.",
  ];
  const { result, request } = await run(lines, [
    claim(lines[0], { topic: "depression", ...insufficient }),
    claim(lines[1], { segmentIds: ["s2"], ...insufficient, explanation: "insufficient_context" }),
  ]);
  expect(result.claims.map(({ originalText }) => originalText)).toEqual(lines.slice(0, 2));
  expect(result.summary).toMatchObject({ totalClaims: 2, insufficientEvidence: 2, unsupportedPercentage: null, coveragePercentage: 0 });
  for (const line of lines) expect(request.mock.calls[0][0].instructions).not.toContain(line);
});
