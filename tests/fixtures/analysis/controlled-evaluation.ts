import { blue, red } from "./approved-library";

// Preserve the inputs, expected assessments and scores from the second controlled synthetic evaluation.
const wrong = "El estante azul tiene exactamente dos cajas.";
const partial = "En todas las bibliotecas el estante rojo tiene siete cajas.";
const wrongRed = "El estante rojo tiene exactamente nueve cajas.";
const green = "El estante verde tiene cuatro cajas.";
const accented = "El estante azul de la biblioteca de prueba contiene cinco cajas.";

const supported = {
  originalText: blue.statement, topic: "anxiety", status: "SUPPORTED",
  explanation: "substantiated", criterionIds: [blue.id],
};
const contradicted = {
  originalText: wrong, topic: "anxiety", status: "UNSUPPORTED",
  explanation: "contradicted", criterionIds: [blue.id],
};
const abstain = {
  originalText: green, topic: "anxiety", status: "INSUFFICIENT_EVIDENCE",
  explanation: "no_applicable_evidence", criterionIds: [],
};

export const controlledEvaluationCases = [
  { caseNumber: 1, content: blue.statement, expected: [supported], segmentNumbers: [1], percentages: [0, 100] },
  { caseNumber: 2, content: wrong, expected: [contradicted], segmentNumbers: [1], percentages: [100, 100] },
  {
    caseNumber: 3, content: partial,
    expected: [{
      originalText: partial, topic: "depression", status: "PARTIAL",
      explanation: "overgeneralized_scope", criterionIds: [red.id],
    }],
    segmentNumbers: [1], percentages: [0, 100],
  },
  { caseNumber: 4, content: green, expected: [abstain], segmentNumbers: [1], percentages: [null, 0] },
  { caseNumber: 5, content: "¡Qué bonita es esta biblioteca! ¿Vamos a leer?", expected: [], segmentNumbers: [], percentages: [null, null] },
  {
    caseNumber: 6, content: "«El estante azul tiene dos cajas» es un rumor falso. " + blue.statement,
    expected: [supported], segmentNumbers: [2], percentages: [0, 100],
  },
  {
    caseNumber: 7, content: "📚 ¡Atención! 🧪 " + accented,
    expected: [{ ...supported, originalText: accented }], segmentNumbers: [2], percentages: [0, 100],
  },
  {
    caseNumber: 8, content: [blue.statement, blue.statement, wrongRed, green].join(" "),
    expected: [
      supported,
      { ...contradicted, originalText: wrongRed, topic: "depression", criterionIds: [red.id] },
      abstain,
    ],
    segmentNumbers: [1, 3, 4], percentages: [50, 200 / 3],
  },
] as const;
