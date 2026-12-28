/**
 * Prepared educational cases. Every text is synthetic and every conclusion was written in advance against the
 * criteria it names in the current catalog (enforced by tests). Nothing here is generated live, and none of it
 * has been professionally reviewed.
 */
import type { IconName } from "@/components/ui/Icon";
import type { ClaimStatus, UnsupportedReason } from "@/types/analysis";

export type CaseClaim = {
  kind: "claim";
  text: string;
  status: ClaimStatus;
  reason?: UnsupportedReason;
  /** One-line conclusion shown first. */
  verdict: string;
  explanation: string;
  wording: string;
  limitation: string;
  /** Criteria the conclusion rests on. Empty only when the evidence is insufficient. */
  criterionIds: string[];
  /** Criteria that explain why there is no conclusion. They do not decide the claim. */
  relatedIds?: string[];
};

/** A fragment that is deliberately left out of the evaluation. */
export type CaseAside = { kind: "aside"; text: string; why: string };

export type AnalysisCase = {
  slug: string;
  topic: "anxiety" | "depression";
  title: string;
  /** The reading habit this case trains. */
  skill: string;
  summary: string;
  format: string;
  icon: IconName;
  context: string;
  segments: Array<CaseClaim | CaseAside>;
  takeaway: string;
  /** Catalog criteria outside the verifier's scope, offered as further reading. */
  readingIds?: string[];
};

const personal = "Experiencia personal: no afirma nada general que se pueda contrastar.";
const callToAction = "Invitación a compartir o guardar: no afirma nada sobre salud.";

export const analysisCases: AnalysisCase[] = [
  {
    slug: "ansiedad-cotidiana",
    topic: "anxiety",
    title: "¿Sentir ansiedad ya es un trastorno?",
    skill: "Cuidado con «basta» y «todos»",
    summary:
      "Un video mezcla una experiencia personal con tres afirmaciones: una contradicha, una respaldada y una que exagera.",
    format: "Guion de video corto",
    icon: "video-square",
    context:
      "Un video promete explicar cómo saber si tienes un trastorno de ansiedad. Habla con seguridad y encadena varias frases sin citar fuentes.",
    segments: [
      { kind: "aside", text: "Te voy a contar algo que casi nadie explica.", why: "Frase de enganche: no afirma nada verificable." },
      {
        kind: "claim",
        text: "Sentir ansiedad ocasional basta para confirmar un trastorno de ansiedad.",
        status: "UNSUPPORTED",
        reason: "contradicted",
        verdict: "La evidencia consultada lo contradice.",
        explanation:
          "La OMS separa la ansiedad que se siente de forma ocasional del miedo o la preocupación excesivos y difíciles de manejar que suelen aparecer en un trastorno. Haberla sentido alguna vez no basta para afirmar que existe un trastorno.",
        wording:
          "El problema está en «basta para confirmar». La frase convierte una experiencia común en un diagnóstico.",
        limitation:
          "Que la frase sea incorrecta no resta importancia a la ansiedad de nadie. Valorar un caso concreto corresponde a un profesional.",
        criterionIds: ["anxiety-occasional"],
      },
      { kind: "aside", text: "A mí me pasaba antes de cada examen.", why: personal },
      {
        kind: "claim",
        text: "Los trastornos de ansiedad pueden interferir con las actividades cotidianas.",
        status: "SUPPORTED",
        verdict: "Coincide con la evidencia consultada.",
        explanation:
          "La descripción de la OMS señala que la interferencia puede aparecer en la vida familiar, social, escolar o laboral.",
        wording:
          "«Pueden» describe algo posible, no algo que ocurra siempre. «Siempre impiden estudiar» sería una afirmación distinta y mucho más fuerte.",
        limitation:
          "Tener dificultades para estudiar o trabajar admite muchas explicaciones. Por sí solo no permite deducir un trastorno.",
        criterionIds: ["anxiety-functioning"],
      },
      {
        kind: "claim",
        text: "Y la terapia cognitivo-conductual tiene respaldo para tratar todos los trastornos de ansiedad.",
        status: "PARTIAL",
        verdict: "Parte de la idea tiene respaldo, pero la frase va más lejos que la fuente.",
        explanation:
          "La parte respaldada: la OMS incluye las intervenciones basadas en la terapia cognitivo-conductual entre las de mayor respaldo para distintos trastornos de ansiedad. La parte que excede la fuente: el criterio habla de «diversos» trastornos, no de «todos».",
        wording:
          "Tener respaldo para varios trastornos no demuestra eficacia en cada uno. La fuente tampoco dice que falle en alguno: solo no permite afirmar «todos».",
        limitation:
          "El respaldo general no garantiza una respuesta individual ni indica qué intervención corresponde a una persona.",
        criterionIds: ["anxiety-cbt"],
      },
    ],
    takeaway:
      "Antes de ponerte una etiqueta, mira si la frase describe algo posible o promete algo seguro: «puede», «basta», «todos».",
  },
  {
    slug: "regla-3-3-3",
    topic: "anxiety",
    title: "La «regla 3-3-3» y la promesa inmediata",
    skill: "Una promesa no hereda la evidencia de algo parecido",
    summary: "Una técnica viral se presenta como solución instantánea. La evidencia cercana habla de otra cosa.",
    format: "Guion de video corto",
    icon: "video-vertical",
    context:
      "Un video muy compartido enseña una técnica exprés y la presenta como una solución para cualquier momento de ansiedad.",
    segments: [
      {
        kind: "claim",
        text: "La regla 3-3-3 elimina la ansiedad al instante.",
        status: "INSUFFICIENT_EVIDENCE",
        verdict: "Con este catálogo no se puede evaluar. No equivale a decir que es falso.",
        explanation:
          "Ningún criterio evalúa la «regla 3-3-3». El más cercano resume resultados de programas de atención plena y advierte que no validan esa regla ni beneficios inmediatos de cualquier ejercicio.",
        wording:
          "«Elimina» y «al instante» prometen un efecto total e inmediato. La investigación citada habla de reducir síntomas, a corto plazo y con programas concretos.",
        limitation:
          "Con esta evidencia no sabemos si la técnica ayuda o no a alguien. Solo que no podemos confirmar la promesa.",
        criterionIds: [],
        relatedIds: ["anxiety-mindfulness"],
      },
      {
        kind: "claim",
        text: "Algunos programas de atención plena pueden reducir síntomas de ansiedad a corto plazo.",
        status: "SUPPORTED",
        verdict: "Coincide con la evidencia consultada.",
        explanation:
          "El NCCIH resume resultados favorables de determinados programas, incluidas intervenciones en adultos con trastornos de ansiedad, y señala que hacen falta investigaciones de mayor calidad.",
        wording: "«Algunos», «pueden» y «a corto plazo» mantienen la frase dentro de lo que dice la fuente.",
        limitation:
          "Los resultados dependen del programa, la población y el comparador. No establecen una eficacia permanente.",
        criterionIds: ["anxiety-mindfulness"],
      },
      { kind: "aside", text: "Yo la uso a diario y me encanta.", why: personal },
    ],
    takeaway:
      "La evidencia sobre unos programas no se transfiere automáticamente a cualquier técnica que se les parezca.",
  },
  {
    slug: "manzanilla",
    topic: "anxiety",
    title: "¿Un té de manzanilla «cura» la ansiedad?",
    skill: "Preliminar no es probado ni refutado",
    summary: "Un mensaje reenviado promete una cura natural. La evidencia disponible es sobre otra cosa y no es concluyente.",
    format: "Mensaje reenviado",
    icon: "message",
    context: "En un grupo familiar circula un mensaje que recomienda un remedio natural y pide reenviarlo.",
    segments: [
      { kind: "aside", text: "¡Pásalo a quien lo necesite!", why: callToAction },
      {
        kind: "claim",
        text: "Un té de manzanilla cura la ansiedad generalizada.",
        status: "INSUFFICIENT_EVIDENCE",
        verdict: "Con este catálogo no se puede evaluar. No equivale a decir que es falso.",
        explanation:
          "Lo que resume el NCCIH se refiere a suplementos de manzanilla estudiados para el trastorno de ansiedad generalizada, con resultados preliminares y no concluyentes. Eso no permite evaluar un té ni una promesa de cura.",
        wording:
          "Un té no es un suplemento, y «cura» es mucho más que un posible beneficio. Cada cambio aleja la frase de lo que se estudió.",
        limitation:
          "No demuestra que sea ineficaz en todos los casos, y tampoco permite presentarlo como tratamiento.",
        criterionIds: [],
        relatedIds: ["anxiety-chamomile-evidence"],
      },
      {
        kind: "claim",
        text: "Los estudios sobre suplementos de manzanilla para la ansiedad generalizada todavía no son concluyentes.",
        status: "SUPPORTED",
        verdict: "Coincide con la evidencia consultada.",
        explanation:
          "Algunos estudios sugieren posibles beneficios. Una revisión de 2019 de tres ensayos aleatorizados no encontró una reducción significativa de la ansiedad situacional.",
        wording: "«Todavía no son concluyentes» conserva la incertidumbre. «No sirve» la borraría en sentido contrario.",
        limitation: "Los resultados no se extrapolan entre tipos de ansiedad, preparaciones, dosis o infusiones.",
        criterionIds: ["anxiety-chamomile-evidence"],
      },
      { kind: "aside", text: "A mi tía le funcionó de maravilla.", why: "Testimonio de una persona: no permite saber si algo funciona." },
    ],
    takeaway:
      "Desconfía de la palabra «cura». Un remedio visto en un mensaje no sustituye la atención profesional.",
  },
  {
    slug: "palpitaciones",
    topic: "anxiety",
    title: "Señales del cuerpo: lo que indican y lo que no",
    skill: "«Puede incluir» no funciona al revés",
    summary: "Dos descripciones respaldadas terminan en una conclusión que las invierte.",
    format: "Guion de video corto",
    icon: "video-vertical",
    context: "Un video enumera señales de ansiedad con música de fondo y cierra con una conclusión tajante.",
    segments: [
      {
        kind: "claim",
        text: "Los trastornos de ansiedad pueden incluir palpitaciones.",
        status: "SUPPORTED",
        verdict: "Coincide con la evidencia consultada.",
        explanation:
          "La descripción de la OMS incluye manifestaciones físicas, como palpitaciones, además del miedo o la preocupación excesivos.",
        wording: "La frase habla de lo que un trastorno puede incluir. No dice que toda palpitación venga de la ansiedad.",
        limitation: "El criterio no describe todas las manifestaciones físicas posibles.",
        criterionIds: ["anxiety-physical"],
      },
      {
        kind: "claim",
        text: "En los trastornos de ansiedad puede haber evitación de situaciones que provocan ansiedad.",
        status: "SUPPORTED",
        verdict: "Coincide con la evidencia consultada.",
        explanation: "La OMS describe la evitación como un patrón posible y da ejemplos en varios tipos de trastorno.",
        wording: "«Puede haber» describe una posibilidad, no una regla.",
        limitation: "Evitar una situación aislada tiene múltiples explicaciones.",
        criterionIds: ["anxiety-avoidance"],
      },
      {
        kind: "claim",
        text: "Si sientes palpitaciones, seguro es ansiedad.",
        status: "INSUFFICIENT_EVIDENCE",
        verdict: "Un síntoma aislado no basta para saber la causa. No equivale a decir que no sea ansiedad.",
        explanation:
          "El criterio sobre manifestaciones físicas advierte que las palpitaciones por sí solas no identifican su causa. Un síntoma no es un diagnóstico: puede presentarse por motivos distintos, y distinguirlos requiere que un profesional valore el conjunto de la situación.",
        wording:
          "La frase da la vuelta a la anterior: pasa de «la ansiedad puede incluir palpitaciones» a «palpitaciones es ansiedad». No son equivalentes.",
        limitation:
          "Este caso no puede decir qué causa unas palpitaciones concretas: ante un síntoma físico que preocupa, consulta a un profesional de la salud.",
        criterionIds: [],
        relatedIds: ["anxiety-physical"],
      },
      { kind: "aside", text: "Guarda este video.", why: callToAction },
    ],
    takeaway: "Una lista de señales describe posibilidades. No sirve al revés como prueba.",
  },
  {
    slug: "una-sola-causa",
    topic: "depression",
    title: "¿La depresión tiene una sola causa?",
    skill: "Sospecha de las explicaciones únicas",
    summary: "Una publicación reduce la depresión a una causa y la mezcla con dos afirmaciones respaldadas.",
    format: "Publicación con texto",
    icon: "video-square",
    context: "Una publicación explica el origen de la depresión en una sola frase y añade datos sobre tratamiento.",
    segments: [
      {
        kind: "claim",
        text: "La depresión tiene una sola causa: un desequilibrio químico en el cerebro.",
        status: "UNSUPPORTED",
        reason: "contradicted",
        verdict: "La evidencia consultada contradice que exista una sola causa.",
        explanation:
          "La OMS describe su origen como una interacción compleja de factores biológicos, psicológicos y sociales, incompatible con atribuir siempre el trastorno a una sola causa.",
        wording:
          "Lo que se contradice es «una sola causa». La conclusión no se pronuncia sobre el papel concreto de la química cerebral: el catálogo no evalúa mecanismos.",
        limitation: "El criterio no determina la causa de un episodio en una persona.",
        criterionIds: ["depression-multifactorial"],
      },
      {
        kind: "claim",
        text: "Las circunstancias vitales adversas pueden aumentar el riesgo de depresión.",
        status: "SUPPORTED",
        verdict: "Coincide con la evidencia consultada.",
        explanation:
          "La OMS describe una combinación de factores y relaciona las experiencias adversas con un riesgo mayor.",
        wording: "«Pueden aumentar el riesgo» no es «causan depresión». Un riesgo mayor no predice un caso concreto.",
        limitation: "La asociación no determina un diagnóstico ni demuestra una causa individual.",
        criterionIds: ["depression-risk"],
      },
      {
        kind: "claim",
        text: "Existen tratamientos psicológicos eficaces para la depresión.",
        status: "SUPPORTED",
        verdict: "Coincide con la evidencia consultada.",
        explanation:
          "La OMS los describe como una opción de primera línea y contempla combinarlos con medicación en ciertos casos.",
        wording: "La frase afirma que existen. No dice cuál corresponde a una persona ni que funcionen igual en todas.",
        limitation:
          "La eficacia general no determina qué atención corresponde a cada persona. No inicies, suspendas ni cambies un tratamiento por algo visto en redes.",
        criterionIds: ["depression-psychological-treatment"],
      },
      { kind: "aside", text: "Comparte para crear conciencia.", why: callToAction },
    ],
    takeaway: "Las explicaciones de una sola causa son fáciles de compartir. La evidencia consultada describe algo más complejo.",
  },
  {
    slug: "perdida-de-interes",
    topic: "depression",
    title: "Perder el interés no es un diagnóstico",
    skill: "El salto de «puede ser» a «tienes»",
    summary: "Un mensaje une una afirmación respaldada, una curiosidad sin evidencia y un diagnóstico a distancia.",
    format: "Mensaje reenviado",
    icon: "message",
    context: "Un mensaje reenviado combina un dato conocido, una curiosidad y una conclusión sobre quien lo lee.",
    segments: [
      {
        kind: "claim",
        text: "La pérdida de interés puede ser una manifestación central de un episodio depresivo.",
        status: "SUPPORTED",
        verdict: "Coincide con la evidencia consultada.",
        explanation: "La OMS la identifica como una manifestación central que puede aparecer en lugar del ánimo deprimido.",
        wording: "«Puede ser» deja abierto que existan otras explicaciones y que no siempre aparezca.",
        limitation: "El desinterés aislado por una actividad no establece un diagnóstico.",
        criterionIds: ["depression-interest"],
      },
      {
        kind: "claim",
        text: "Durante un episodio depresivo se recuerdan mejor las letras de canciones recién aprendidas.",
        status: "INSUFFICIENT_EVIDENCE",
        verdict: "No hay criterios para evaluarlo. No significa que sea falso.",
        explanation:
          "El catálogo no incluye nada sobre memoria de canciones. Sin evidencia aplicable, la respuesta honesta es abstenerse.",
        wording:
          "Que suene extraña no basta para llamarla falsa, y aparecer junto a una frase correcta no basta para creerla.",
        limitation: "Es una limitación de este catálogo, no un resultado de investigación.",
        criterionIds: [],
      },
      {
        kind: "claim",
        text: "Si ya no disfrutas tu pasatiempo favorito, tienes depresión.",
        status: "INSUFFICIENT_EVIDENCE",
        verdict: "Un cambio aislado no basta para un diagnóstico. No equivale a descartar una depresión.",
        explanation:
          "El criterio sobre pérdida de interés advierte que el desinterés aislado por una actividad no establece un diagnóstico. Dejar de disfrutar algo puede tener explicaciones distintas, y saber cuál corresponde requiere que un profesional valore el conjunto de la situación.",
        wording: "La frase salta de «puede ser una manifestación» a «tienes depresión».",
        limitation: "Este caso no evalúa a ninguna persona. Si algo así te preocupa, un profesional puede valorarlo.",
        criterionIds: [],
        relatedIds: ["depression-interest"],
      },
    ],
    takeaway: "Reconocerte en una frase puede ser motivo para consultar, no para darte un diagnóstico.",
    readingIds: ["self-diagnosis-alternative-causes"],
  },
];
