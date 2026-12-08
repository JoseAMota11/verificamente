// ILLUSTRATIVE DESIGN PLACEHOLDERS — E01-D only.
//
// These objects exist solely to render the result shell designed in E01-C.
// They are NOT analyses, NOT evidence and NOT reviewed by a Psychology
// professional. Every screen that renders them shows an explicit
// "contenido ilustrativo" notice. E03 must replace them with reviewed fixtures
// whose summaries are recomputed by the common score function
// (EVIDENCE_METHODOLOGY.md §5–6) and delete this module.

import type { AnalysisResult, ClaimAnalysis, Platform, SourceReference } from "@/types/analysis";

export type IllustrativeExample = {
  id: string;
  platform: Platform;
  title: string;
  description: string;
  result: AnalysisResult;
};

const placeholderSources: SourceReference[] = [
  { id: "SRC-000", title: "Título de la fuente del catálogo aprobado", organization: "Organización · Año · Sección consultada", url: "" },
  { id: "SRC-001", title: "Segunda fuente del catálogo aprobado", organization: "Organización · Año · Sección consultada", url: "" },
];

const quote = (n: number) => `Afirmación ilustrativa ${n}: frase tal como aparecería en el contenido analizado.`;

const mixedClaims: ClaimAnalysis[] = [
  {
    id: "c1",
    originalText: quote(1),
    topic: "anxiety",
    status: "UNSUPPORTED",
    unsupportedReason: "contradicted",
    explanation:
      "Aquí se explicará, en lenguaje claro, qué indican los criterios aprobados y por qué esta afirmación no tiene respaldo. Texto de ejemplo para el diseño.",
    evidenceIds: ["SRC-000"],
  },
  {
    id: "c2",
    originalText: quote(2),
    topic: "depression",
    status: "SUPPORTED",
    unsupportedReason: null,
    explanation:
      "Explicación breve de por qué los criterios respaldan esta afirmación tal como está planteada. Texto de ejemplo para el diseño.",
    evidenceIds: ["SRC-000", "SRC-001"],
  },
  {
    id: "c3",
    originalText: quote(3),
    topic: "anxiety",
    status: "INSUFFICIENT_EVIDENCE",
    unsupportedReason: null,
    explanation:
      "Explicación de la limitación: la afirmación es ambigua o los criterios actuales no la cubren. No la consideramos falsa.",
    evidenceIds: [],
  },
  {
    id: "c4",
    originalText: quote(4),
    topic: "depression",
    status: "PARTIAL",
    unsupportedReason: null,
    explanation: "Qué parte tiene respaldo y qué matiz, contexto o alcance le falta. Texto de ejemplo para el diseño.",
    evidenceIds: ["SRC-000"],
  },
  {
    id: "c5",
    originalText: quote(5),
    topic: "anxiety",
    status: "UNSUPPORTED",
    unsupportedReason: "not_supported_by_consulted_evidence",
    explanation:
      "Explicación de por qué la evidencia consultada no respalda esta afirmación concreta. Texto de ejemplo para el diseño.",
    evidenceIds: ["SRC-000"],
  },
];

const insufficientClaims: ClaimAnalysis[] = [1, 2, 3].map((n) => ({
  id: `c${n}`,
  originalText: quote(n),
  topic: n === 2 ? "depression" : "anxiety",
  status: "INSUFFICIENT_EVIDENCE",
  unsupportedReason: null,
  explanation:
    "Explicación de la limitación: la afirmación es ambigua o los criterios actuales no la cubren. No la consideramos falsa.",
  evidenceIds: [],
}));

const base = { status: "completed", mode: "demo", inputOrigin: "example", evidenceVersion: "v0 · borrador" } as const;

export const illustrativeExamples: IllustrativeExample[] = [
  {
    id: "ilustrativo-tiktok",
    platform: "tiktok",
    title: "Ejemplo de TikTok",
    description: "Vista ilustrativa con estados mixtos · sin contenido real",
    result: {
      ...base,
      summary: {
        totalClaims: 5,
        evaluatedClaims: 4,
        supported: 1,
        partial: 1,
        unsupported: 2,
        insufficientEvidence: 1,
        unsupportedPercentage: 50,
        coveragePercentage: 80,
      },
      claims: mixedClaims,
      sources: placeholderSources,
    },
  },
  {
    id: "ilustrativo-instagram",
    platform: "instagram",
    title: "Ejemplo de Instagram",
    description: "Vista ilustrativa con evidencia insuficiente · sin contenido real",
    result: {
      ...base,
      summary: {
        totalClaims: 3,
        evaluatedClaims: 0,
        supported: 0,
        partial: 0,
        unsupported: 0,
        insufficientEvidence: 3,
        unsupportedPercentage: null,
        coveragePercentage: 0,
      },
      claims: insufficientClaims,
      sources: [],
    },
  },
  {
    id: "ilustrativo-whatsapp",
    platform: "whatsapp",
    title: "Ejemplo de WhatsApp",
    description: "Vista ilustrativa sin afirmaciones verificables · sin contenido real",
    result: {
      ...base,
      summary: {
        totalClaims: 0,
        evaluatedClaims: 0,
        supported: 0,
        partial: 0,
        unsupported: 0,
        insufficientEvidence: 0,
        unsupportedPercentage: null,
        coveragePercentage: null,
      },
      claims: [],
      sources: [],
    },
  },
];
