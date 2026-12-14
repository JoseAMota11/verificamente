import { resolveClaimSpan, type SpanResolution } from "./claim-text.ts";

const spanishSentences = new Intl.Segmenter("es", { granularity: "sentence" });
// An abbreviation's period is not a sentence end. Titles precede a name, so the next token starts with a letter.
// Quantity abbreviations such as "aprox." and "pág." also precede numbers. Ambiguous ones such as "etc." are
// deliberately absent: they can close a sentence.
const titleAtEnd = /(?:^|[^\p{L}])(?:Sr|Sra|Srta|Dr|Dra|Prof|Profa|Dña|Lic|Ing|Ud|Uds|Vd|Vds)\.[^\S\r\n\u0085\u2028\u2029]*$/iu;
const quantityAtEnd = /(?:^|[^\p{L}])(?:aprox|núm|pág|págs|fig|cap|art|tel|vol|ej)\.[^\S\r\n\u0085\u2028\u2029]*$/iu;

export const MAX_CLAIM_SEGMENTS = 2;

type SourceSegment = {
  id: string;
  start: number;
  end: number;
  text: string;
};

/** Segment already validated source text without trimming or normalizing any characters. */
export function prepareSourceSegments(content: string): SourceSegment[] {
  const segments: SourceSegment[] = [];
  let abbreviation: "title" | "quantity" | null = null;
  for (const { segment, index } of spanishSentences.segment(content)) {
    const end = index + segment.length;
    const previous = segments.at(-1);
    const joins: RegExp | null = abbreviation === "title" ? /^[^\S\r\n\u0085\u2028\u2029]*\p{L}/u
      : abbreviation === "quantity" ? /^[^\S\r\n\u0085\u2028\u2029]*[\p{L}\p{N}]/u : null;
    if (previous && joins?.test(segment)) {
      previous.end = end;
      previous.text += segment;
    } else {
      segments.push({ id: `s${segments.length + 1}`, start: index, end, text: segment });
    }
    abbreviation = titleAtEnd.test(segment) ? "title" : quantityAtEnd.test(segment) ? "quantity" : null;
  }
  return segments;
}

/** Require the smallest referenced region and exactly one literal match within it. */
export function resolveSegmentedClaimSpan(
  segments: ReadonlyMap<string, SourceSegment>,
  segmentIds: readonly string[],
  quotation: string,
): SpanResolution {
  const [firstId, secondId] = segmentIds;
  if (segmentIds.length > MAX_CLAIM_SEGMENTS) return { failure: "invalid_segment_order" };
  if (!firstId) return { failure: "unknown_segment" };

  const first = segments.get(firstId);
  if (!first) return { failure: "unknown_segment" };
  const second = segmentIds.length === 2 ? segments.get(secondId) : undefined;
  if (segmentIds.length === 2) {
    if (!second) return { failure: "unknown_segment" };
    if (second.start !== first.end) return { failure: "invalid_segment_order" };
  }

  const match = resolveClaimSpan(first.text + (second?.text ?? ""), quotation);
  if ("failure" in match) return match;
  const start = first.start + match.start;
  const end = first.start + match.end;
  if (second && (start >= second.start || end <= second.start)) return { failure: "redundant_segment" };
  return { start, end };
}
