import type { IllustrationName } from "@/components/ui/Illustration";

/**
 * E04 educational content (Spanish product copy). Factual statements paraphrase the verified sources
 * in src/data/evidence/catalog.json; `sourceIds` must exist there (enforced by tests).
 * Not professionally reviewed: see PROJECT_STATUS.md (D17) and the visible review label.
 */
export type EducationPiece = {
  id: string;
  kicker: string;
  title: string;
  summary: string;
  takeaway: string;
  art: IllustrationName;
  artClass?: string;
  body: string[];
  sourceIds: string[];
};

export const pieces: EducationPiece[] = [
  {
    id: "pieza-ansiedad",
    kicker: "Pieza 1 · Ansiedad",
    title: "¿Qué es la ansiedad y qué no lo es?",
    summary: "Sentir ansiedad de vez en cuando es común. Un trastorno de ansiedad es otra cosa.",
    takeaway: "Sentir ansiedad no equivale a tener un trastorno. Solo una evaluación profesional puede aclararlo.",
    art: "anxiety",
    body: [
      "Preocuparte antes de un examen o de una presentación es una reacción habitual. Según la Organización Mundial de la Salud (OMS), esa ansiedad ocasional no basta para hablar de un trastorno de ansiedad.",
      "Los trastornos de ansiedad se asocian con un miedo o una preocupación excesivos y difíciles de manejar, que pueden interferir con las actividades cotidianas. Pueden incluir señales físicas, como palpitaciones, y evitar situaciones que provocan ansiedad.",
      "Las experiencias adversas pueden aumentar el riesgo. También existen tratamientos con respaldo: la OMS señala que las intervenciones basadas en terapia cognitivo-conductual se usan en varios trastornos de ansiedad.",
      "Esta pieza no sirve para saber si tú tienes ansiedad. Para eso, la persona indicada es un profesional de la salud mental.",
    ],
    sourceIds: ["who-anxiety"],
  },
  {
    id: "pieza-depresion",
    kicker: "Pieza 2 · Depresión",
    title: "¿Qué sabemos sobre la depresión?",
    summary: "La depresión no es un mal día: es un patrón que dura y afecta la vida diaria.",
    takeaway: "Un mal día no es depresión, pero un patrón que persiste y afecta tu vida merece atención profesional.",
    art: "depression",
    artClass: "cover-art-linen",
    body: [
      "Según la OMS, un episodio depresivo se distingue de las variaciones habituales del ánimo por un patrón de síntomas persistente. La pérdida de interés o de disfrute puede ser una manifestación central.",
      "La depresión puede interferir con el funcionamiento cotidiano, y esa repercusión en la vida diaria es uno de los factores que se consideran al valorar su gravedad. Las circunstancias vitales adversas pueden aumentar el riesgo.",
      "Existen tratamientos psicológicos eficaces. Que haya ayuda disponible es una razón para consultar, no para esperar a que «se pase».",
      "Hablar de depresión no es una señal de debilidad. Tampoco puedes deducirla tú solo a partir de una lista.",
    ],
    sourceIds: ["who-depression"],
  },
  {
    id: "pieza-autodiagnostico",
    kicker: "Pieza 3 · Autodiagnóstico",
    title: "¿Por qué un video no puede diagnosticarte?",
    summary: "Reconocerte en un video no es un diagnóstico. Falta el contexto que solo una evaluación aporta.",
    takeaway: "Reconocerte en una publicación no es un diagnóstico: una evaluación considera mucho más contexto.",
    art: "self-diagnosis",
    artClass: "cover-art-soft",
    body: [
      "Un video puede describir algo que te suena familiar. Pero reconocer una experiencia en una publicación no aporta todo el contexto que se considera en una evaluación de depresión, según el Instituto Nacional de Salud Mental de EE. UU. (NIMH).",
      "Atribuirte depresión solo por reconocer síntomas puede pasar por alto otras explicaciones. Una evaluación profesional considera, por ejemplo, desde cuándo y con qué intensidad ocurren las cosas, y qué más está pasando en tu vida.",
      "Antes de compartir, MedlinePlus sugiere revisar de dónde viene la información, quién la financia y con qué propósito, si cita referencias y su fecha. Si no has podido aclarar su fiabilidad, recomienda no compartirla.",
      "Ninguna herramienta, incluida VerificaMente, te diagnostica. Evalúa afirmaciones de un contenido, no a personas.",
    ],
    sourceIds: ["nimh-depression", "medlineplus-evaluating-health"],
  },
];

export const guideIntro = "Cinco preguntas para revisar cualquier publicación sobre salud mental antes de creerla o compartirla.";

export const guide: Array<{ title: string; text: string }> = [
  { title: "¿De dónde viene?", text: "Identifica quién publica y de qué fuente proviene la información. Si no se sabe, es una señal de cautela." },
  { title: "¿Con qué propósito?", text: "Averigua quién la financia o qué quiere lograr: informar, vender o llamar la atención." },
  { title: "¿Cita referencias y fecha?", text: "Busca instituciones o estudios que puedas abrir tú mismo, y comprueba que la información sea reciente." },
  { title: "¿Te invita a diagnosticarte?", text: "Una lista de síntomas en redes no sustituye una evaluación profesional ni considera tu contexto." },
  { title: "¿Pudiste confirmarla? Si no, no la compartas", text: "Contrasta con organizaciones de salud reconocidas o con VerificaMente. Si sigue sin aclararse, mejor no reenviarla." },
];

export const educationDisclaimer =
  "Estos materiales tienen fines educativos e informativos y forman parte de un prototipo académico. Sin revisión profesional. No sustituyen una evaluación psicológica profesional.";
