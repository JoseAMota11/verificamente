/**
 * Public presentation notes for each catalog source, keyed by its stable ID. Titles, dates, URLs, sections and
 * limitations stay in the catalog; only what the catalog does not hold lives here (enforced by tests).
 * `revisedYear` and `reportNumber` restate what the catalog records in the source's own notes.
 */
export type SourceNote = {
  /** Why the source matters, in plain language. Authored for this project, not professionally reviewed. */
  relevance: string;
  /** Group author as written in the reference. */
  apaAuthor: string;
  /** APA sentence case, only where the official title uses title case. */
  apaTitle?: string;
  /** Site name, when it differs from the author. */
  apaSite?: string;
  revisedYear?: number;
  reportNumber?: string;
  /** Update date printed on the source page itself, for pages the catalog leaves undated. Keep the check date. */
  pageUpdate?: { year: number; month: number; checkedOn: string };
};

export const sourceNotes: Record<string, SourceNote> = {
  "who-anxiety": {
    relevance:
      "Distingue entre sentir ansiedad y tener un trastorno de ansiedad, describe manifestaciones posibles, factores de riesgo y tratamientos con respaldo. Es la base de los criterios generales sobre ansiedad.",
    apaAuthor: "Organización Mundial de la Salud",
  },
  "who-depression": {
    relevance:
      "Describe cómo se caracteriza un episodio depresivo en términos generales, cómo puede afectar la vida diaria, qué factores intervienen y qué tratamientos contempla la OMS.",
    apaAuthor: "Organización Mundial de la Salud",
  },
  "nimh-gad": {
    relevance:
      "Detalla manifestaciones del trastorno de ansiedad generalizada. Permite contrastar afirmaciones concretas sobre preocupación, sueño, cansancio o concentración, y sobre su coexistencia con la depresión.",
    apaAuthor: "National Institute of Mental Health",
    revisedYear: 2025,
  },
  "nccih-anxiety-complementary": {
    relevance:
      "Resume la investigación sobre enfoques complementarios, como la atención plena y la manzanilla. Sirve para contrastar promesas sobre remedios y técnicas que circulan en redes.",
    apaAuthor: "National Center for Complementary and Integrative Health",
    apaTitle: "Anxiety and complementary health approaches",
    // The official page ends with «Last Updated: September 2024».
    pageUpdate: { year: 2024, month: 9, checkedOn: "2026-12-16" },
  },
  "nimh-depression": {
    relevance:
      "Explica qué se explora al evaluar una depresión y qué otras explicaciones pueden producir síntomas parecidos. Apoya el material sobre los límites del autodiagnóstico.",
    apaAuthor: "National Institute of Mental Health",
    revisedYear: 2024,
    reportNumber: "NIH Publication No. 24-MH-8079",
  },
  "medlineplus-evaluating-health": {
    relevance:
      "Propone preguntas para evaluar información de salud en internet y redes sociales. Apoya la guía práctica de la sección Aprende.",
    apaAuthor: "Biblioteca Nacional de Medicina de EE. UU.",
    apaSite: "MedlinePlus",
  },
};
