import { expect, it, vi } from "vitest";
import { MAX_TRANSCRIPT_LENGTH } from "@/lib/media/limits";
import { transcriptToContent } from "@/lib/media/transcript";

vi.mock("server-only", () => ({}));

const segment = (text: string, index = 0) => ({ start: index, end: index + 1, text });

it("freezes ordered segments as one source text, one segment per line", () => {
  expect(transcriptToContent({ status: "transcribed", segments: [
    segment("  Sentir ansiedad   ocasional no basta. "), segment("Los trastornos pueden incluir palpitaciones.", 1),
  ] })).toBe("Sentir ansiedad ocasional no basta.\nLos trastornos pueden incluir palpitaciones.");
});

it.each([
  ["no intelligible speech", { status: "no_intelligible_speech" as const, segments: [] }, "CONTENT_UNAVAILABLE"],
  ["an uncertain span", { status: "transcribed" as const, segments: [segment("Esto [inaudible] cura")] }, "CONTENT_UNAVAILABLE"],
  ["spaced marker", { status: "transcribed" as const, segments: [segment("Esto [ INAUDIBLE ] cura")] }, "CONTENT_UNAVAILABLE"],
  ["an over-limit transcript", { status: "transcribed" as const, segments: [segment("a".repeat(MAX_TRANSCRIPT_LENGTH + 1))] }, "INPUT_TOO_LONG"],
])("fails closed for %s without truncating", (_name, transcript, code) => {
  expect(() => transcriptToContent(transcript)).toThrow(expect.objectContaining({ code }));
});

it.each([["control character", "a\u0000b"], ["lone surrogate", "a\ud800b"], ["whitespace only", " \n "]])(
  "rejects invalid provider text: %s",
  (_name, text) => {
    expect(() => transcriptToContent({ status: "transcribed", segments: [segment(text)] }))
      .toThrow(expect.objectContaining({ code: "PROVIDER_ERROR" }));
  },
);

it("accepts the exact UTF-16 transcript limit without dropping supplementary characters", () => {
  const text = "📚".repeat(MAX_TRANSCRIPT_LENGTH / 2);
  expect(transcriptToContent({ status: "transcribed", segments: [segment(text)] })).toBe(text);
});

// E05-E8 / F1: audio chunk boundaries must not become grammatical sentence boundaries.
import { prepareSourceSegments, resolveSegmentedClaimSpan } from "@/lib/analysis/source-segments";
import { normalizeTranscript } from "@/lib/media/transcript";

const fragments = (...lines: string[]) => ({ status: "transcribed" as const, segments: lines.map((text, i) => segment(text, i)) });
const sourceOf = (content: string) => new Map(prepareSourceSegments(content).map((s) => [s.id, s]));

it("joins fragments of one sentence with a space and keeps a newline only after a closed sentence", () => {
  expect(transcriptToContent(fragments("Cuando duermes mal,", "el cortisol aumenta.", "Es importante dormir", "bien."))).toBe(
    "Cuando duermes mal, el cortisol aumenta.\nEs importante dormir bien.");
  expect(transcriptToContent(fragments("¿Sabías que sí?", "¡Claro!", "Dijo «sí.»", "Y siguió"))).toBe("¿Sabías que sí?\n¡Claro!\nDijo «sí.»\nY siguió");
});

it("does not invent punctuation or words", () => {
  const content = transcriptToContent(fragments("la ansiedad puede causar palpitaciones", "y sudoración", "la depresión quita el interés"));
  expect(content).toBe("la ansiedad puede causar palpitaciones y sudoración la depresión quita el interés");
  expect(content.split(" ").sort()).toEqual(
    "la ansiedad puede causar palpitaciones y sudoración la depresión quita el interés".split(" ").sort());
});

it("keeps the confirmed F1 case, a sentence split over three Whisper fragments, as one quotable unit", () => {
  const lines = ["Dormir poco", "durante semanas aumenta el cortisol", "y eso favorece los trastornos de ansiedad."];
  const content = transcriptToContent(fragments(...lines));
  const segments = prepareSourceSegments(content);
  expect(segments).toHaveLength(1);
  expect(resolveSegmentedClaimSpan(sourceOf(content), ["s1"], lines.join(" "))).toEqual({ start: 0, end: content.length });
});

it("keeps a two-fragment sentence quotable in its natural spaced form (the old newline join made this fail)", () => {
  const content = transcriptToContent(fragments("Cuando duermes mal durante varias noches,", "el cortisol aumenta y eso puede provocar ansiedad.", "Es importante dormir bien."));
  const segments = prepareSourceSegments(content);
  expect(segments.map(({ text }) => text)).toEqual([
    "Cuando duermes mal durante varias noches, el cortisol aumenta y eso puede provocar ansiedad.\n", "Es importante dormir bien."]);
  expect(resolveSegmentedClaimSpan(sourceOf(content), ["s1"],
    "Cuando duermes mal durante varias noches, el cortisol aumenta y eso puede provocar ansiedad.")).toHaveProperty("start", 0);
});

it("still limits a claim to two grammatical segments and never joins non-adjacent ones", () => {
  const content = transcriptToContent(fragments("Primera frase.", "Segunda frase.", "Tercera frase."));
  const byId = sourceOf(content);
  expect(resolveSegmentedClaimSpan(byId, ["s1", "s2", "s3"], content)).toEqual({ failure: "invalid_segment_order" });
  expect(resolveSegmentedClaimSpan(byId, ["s1", "s3"], content)).toEqual({ failure: "invalid_segment_order" });
  expect(resolveSegmentedClaimSpan(byId, ["s1", "s2"], "Primera frase.\nSegunda frase.")).toEqual({ start: 0, end: 29 });
  expect(resolveSegmentedClaimSpan(byId, ["s1", "s2"], "Primera frase. Segunda frase.")).toEqual({ failure: "no_literal_match" });
});

it("preserves provenance: original timestamps and deterministic UTF-16 offsets", () => {
  const input = { status: "transcribed" as const, segments: [
    { start: 0.5, end: 2, text: "  Hola   mundo " }, { start: 2, end: 4.25, text: "📚 y más." }, { start: 4.25, end: 6, text: "Fin" }] };
  const first = normalizeTranscript(input);
  expect(first).toEqual(normalizeTranscript(input));
  expect(first.content).toBe("Hola mundo 📚 y más.\nFin");
  expect(first.fragments.map(({ start, end }) => [start, end])).toEqual([[0.5, 2], [2, 4.25], [4.25, 6]]);
  expect(first.fragments.map(({ offsetStart, offsetEnd }) => first.content.slice(offsetStart, offsetEnd))).toEqual(["Hola mundo", "📚 y más.", "Fin"]);
  expect(input.segments[0].text).toBe("  Hola   mundo "); // the original is not mutated
});
