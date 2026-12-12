import { expect, it } from "vitest";
import { prepareSourceSegments } from "@/lib/analysis/source-segments";

it("keeps every UTF-16 code unit with stable, contiguous request-local IDs", () => {
  const content = " \t📚 ¿Cafe\u0301?\r\n\nDijo: «aquí».  \t";
  const segments = prepareSourceSegments(content);
  expect(segments.map(({ text }) => text).join("")).toBe(content);
  expect(segments).toEqual(prepareSourceSegments(content));
  let cursor = 0;
  for (const [index, segment] of segments.entries()) {
    expect(segment.id).toBe(`s${index + 1}`);
    expect(segment.start).toBe(cursor);
    expect(segment.end).toBe(cursor + segment.text.length);
    expect(segment.text).toBe(content.slice(segment.start, segment.end));
    expect(segment.text.isWellFormed()).toBe(true);
    cursor = segment.end;
  }
  expect(cursor).toBe(content.length);
  expect(segments.some(({ text }) => text.includes("📚") && text.includes("Cafe\u0301"))).toBe(true);
});

it("recognizes Spanish sentence punctuation and joins fragmented titles on the same line", () => {
  const segments = prepareSourceSegments("¿Llegó la Dra. Pérez? ¡Sí! El Sr. Gómez llegó también.");
  expect(segments.map(({ text }) => text)).toEqual([
    "¿Llegó la Dra. Pérez? ", "¡Sí! ", "El Sr. Gómez llegó también.",
  ]);
  expect(prepareSourceSegments("El Dr.\nOtro texto").map(({ text }) => text)).toEqual(["El Dr.\n", "Otro texto"]);
});

it("preserves unpunctuated content and repeated sentences as separate localization units", () => {
  const unpunctuated = "  Una línea sin puntuación   ";
  expect(prepareSourceSegments(unpunctuated)).toEqual([{ id: "s1", start: 0, end: unpunctuated.length, text: unpunctuated }]);
  expect(prepareSourceSegments("Caja azul. Caja azul.")).toEqual([
    { id: "s1", start: 0, end: 11, text: "Caja azul. " },
    { id: "s2", start: 11, end: 21, text: "Caja azul." },
  ]);
});

it("does not split after abbreviations, and keeps real sentence boundaries", () => {
  const texts = (value: string) => prepareSourceSegments(value).map(({ text }) => text);
  expect(texts("Aprox. 3.5 millones de personas lo sufren.")).toEqual(["Aprox. 3.5 millones de personas lo sufren."]);
  expect(texts("Ver pág. 12 y fig. 3 del texto. Luego sigue.")).toEqual(["Ver pág. 12 y fig. 3 del texto. ", "Luego sigue."]);
  expect(texts("Habló la Lic. Ruiz. Después, el Ing. Soto.")).toEqual(["Habló la Lic. Ruiz. ", "Después, el Ing. Soto."]);
  expect(texts("Hay ansiedad, estrés, etc. Luego sigue.")).toHaveLength(2);
});
