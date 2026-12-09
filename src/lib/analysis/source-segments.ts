import { resolveClaimSpan } from "./claim-text.ts";

const spanishSentences = new Intl.Segmenter("es", { granularity: "sentence" });
const titleAtEnd = /(?:^|[^\p{L}])(?:Sr|Sra|Srta|Dr|Dra|Prof|Profa|Dña)\.[^\S\r\n\u0085\u2028\u2029]*$/iu;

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
  let previousWasTitle = false;
  for (const { segment, index } of spanishSentences.segment(content)) {
    const end = index + segment.length;
    const previous = segments.at(-1);
    if (previous && previousWasTitle && /^[^\S\r\n\u0085\u2028\u2029]*\p{L}/u.test(segment)) {
      previous.end = end;
      previous.text += segment;
    } else {
      segments.push({ id: `s${segments.length + 1}`, start: index, end, text: segment });
    }
    previousWasTitle = titleAtEnd.test(segment);
  }
  return segments;
}

/** Require the smallest referenced region and exactly one literal match within it. */
export function resolveSegmentedClaimSpan(
  segments: ReadonlyMap<string, SourceSegment>,
  segmentIds: readonly string[],
  quotation: string,
) {
  const [firstId, secondId] = segmentIds;
  if (!firstId || segmentIds.length > MAX_CLAIM_SEGMENTS) return null;

  const first = segments.get(firstId);
  if (!first) return null;
  const second = segmentIds.length === 2 ? segments.get(secondId) : undefined;
  if (segmentIds.length === 2 && second?.start !== first.end) return null;

  const match = resolveClaimSpan(first.text + (second?.text ?? ""), quotation);
  if (!match) return null;
  const start = first.start + match.start;
  const end = first.start + match.end;
  if (second && (start >= second.start || end <= second.start)) return null;
  return { start, end };
}
