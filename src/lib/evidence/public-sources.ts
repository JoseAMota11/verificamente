import "server-only";
import catalogData from "../../data/evidence/academic-2/catalog.json" with { type: "json" };
import { formatDate, months } from "../format-date.ts";
import { sourceNotes, type SourceNote } from "../../content/source-notes.ts";
import { selectAcademicEvidence, validateEvidenceCatalog, type EvidenceCriterion, type EvidenceSource } from "./catalog.ts";
import { catalogRevision } from "./revisions.ts";

/**
 * Read-only public projection of the current scientific catalog for the bibliography and the prepared cases.
 * It authorizes nothing and changes nothing: eligibility comes from the same policy selection the verifier uses.
 */
export const PUBLIC_REVISION = "academic-2";

export type PublicCriterion = Pick<EvidenceCriterion, "id" | "topic" | "statement" | "explanation" | "limitations" | "relevantSection" | "sourceIds"> & {
  /** Eligible for the academic demonstration verifier. Eligibility is not professional approval. */
  evaluable: boolean;
  approved: boolean;
};

export type ApaReference = { lead: string; title: string; tail: string; text: string };

export type PublicSource = EvidenceSource & Pick<SourceNote, "relevance" | "reportNumber"> & {
  criteria: PublicCriterion[];
  topics: PublicCriterion["topic"][];
  /** At least one of its criteria is eligible for the verifier. The rest only support educational material. */
  usedByVerifier: boolean;
  dating: { label: "Publicado" | "Actualizado" | "Revisado"; value: string; year: number } | null;
  apa: ApaReference;
};

export const topicLabel: Record<PublicCriterion["topic"], string> = {
  anxiety: "Ansiedad",
  depression: "Depresión",
  "self-diagnosis": "Autodiagnóstico",
  "social-media-literacy": "Información en redes",
};

export const sourceKindLabel: Record<EvidenceSource["kind"], string> = {
  "health-agency-fact-sheet": "Nota informativa de un organismo de salud",
  "health-agency-publication": "Publicación de un organismo de salud",
  "health-literacy-guidance": "Guía para evaluar información de salud",
};

const parts = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month: months[month - 1], day };
};
export { formatDate };

function dating(source: EvidenceSource, note: SourceNote): PublicSource["dating"] {
  const full = source.updatedAt ?? source.publishedAt;
  if (full) return { label: source.updatedAt ? "Actualizado" : "Publicado", value: formatDate(full), year: parts(full).year };
  if (note.pageUpdate) {
    const { year, month } = note.pageUpdate;
    return { label: "Actualizado", value: `${months[month - 1]} de ${year}`, year };
  }
  return note.revisedYear ? { label: "Revisado", value: String(note.revisedYear), year: note.revisedYear } : null;
}

/** APA 7, group author. Undated pages use «s. f.» with the retrieval date the catalog records. */
export function apaReference(source: EvidenceSource, note: SourceNote): ApaReference {
  const full = source.updatedAt ?? source.publishedAt;
  const date = full
    ? `${parts(full).year}, ${parts(full).day} de ${parts(full).month}`
    : note.pageUpdate ? `${note.pageUpdate.year}, ${months[note.pageUpdate.month - 1]}`
      : note.revisedYear ? String(note.revisedYear) : "s. f.";
  const lead = `${note.apaAuthor.replace(/\.?$/, ".")} (${date}). `;
  const title = note.apaTitle ?? source.title;
  const tail = [
    note.reportNumber ? ` (${note.reportNumber})` : "",
    ". ",
    note.apaSite ? `${note.apaSite}. ` : "",
    date === "s. f." ? `Recuperado el ${formatDate(source.accessedAt)}, de ${source.url}` : source.url,
  ].join("");
  return { lead, title, tail, text: `${lead}${title}${tail}` };
}

export function loadPublicCatalog() {
  const catalog = validateEvidenceCatalog(catalogData);
  if (catalogRevision(catalog.evidenceVersion) !== PUBLIC_REVISION) throw new Error("Unexpected public catalog revision");
  const eligible = new Set(selectAcademicEvidence(catalog).criteria.map(({ id }) => id));
  const criteria: PublicCriterion[] = catalog.criteria.map((criterion) => ({
    id: criterion.id,
    topic: criterion.topic,
    statement: criterion.statement,
    explanation: criterion.explanation,
    limitations: criterion.limitations,
    relevantSection: criterion.relevantSection,
    sourceIds: criterion.sourceIds,
    evaluable: eligible.has(criterion.id),
    approved: criterion.reviewStatus === "approved",
  }));
  const sources: PublicSource[] = catalog.sources.map((source) => {
    const note = sourceNotes[source.id];
    if (!note) throw new Error(`Missing public note for source ${source.id}`);
    const own = criteria.filter(({ sourceIds }) => sourceIds.includes(source.id));
    return {
      ...source,
      relevance: note.relevance,
      reportNumber: note.reportNumber,
      criteria: own,
      topics: [...new Set(own.map(({ topic }) => topic))],
      usedByVerifier: own.some(({ evaluable }) => evaluable),
      dating: dating(source, note),
      apa: apaReference(source, note),
    };
  });
  return { revision: PUBLIC_REVISION, sources, criteria };
}

export const sourceAnchor = (id: string) => `fuente-${id}`;
export const criterionAnchor = (id: string) => `criterio-${id}`;
export const sourceHref = (id: string) => `/fuentes#${sourceAnchor(id)}`;
export const criterionHref = (id: string) => `/fuentes#${criterionAnchor(id)}`;
