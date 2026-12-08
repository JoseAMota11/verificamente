import { createHash } from "node:crypto";
import { selectApprovedEvidence, validateEvidenceCatalog } from "@/lib/evidence/catalog";

// Synthetic library statements exercise evidence mechanics without clinical assertions or real approvals.
export const source = {
  id: "synthetic-library", title: "Inventario sintético", organization: "Biblioteca de prueba",
  kind: "health-agency-publication", url: "https://example.org/synthetic-library",
  publishedAt: null, accessedAt: "2026-01-01", verificationStatus: "verified",
  relevantSection: "Estantes", limitations: "Solo inventario de prueba.",
};
export const blue = {
  id: "synthetic-blue-shelf", topic: "anxiety", category: "inventory",
  statement: "El estante azul tiene cinco cajas.", explanation: "Las cajas se contaron en enero.",
  limitations: "El recuento solo aplica a la biblioteca de prueba.", sourceIds: [source.id],
  relevantSection: "Estante azul",
};
export const red = {
  ...blue, id: "synthetic-red-shelf", topic: "depression",
  statement: "El estante rojo tiene siete cajas.", relevantSection: "Estante rojo",
};
export const contextual = { ...blue, id: "synthetic-contextual", topic: "self-diagnosis" };
export const draft = { ...blue, id: "synthetic-draft" };

function approve(content: typeof blue) {
  const reviewedAt = "2026-01-02";
  const reviewRef = "synthetic-test-only";
  const reviewDigest = createHash("sha256")
    .update(JSON.stringify({ content, sources: [source], reviewedAt, reviewRef })).digest("hex");
  return { ...content, reviewStatus: "approved", reviewedAt, reviewRef, reviewDigest };
}

export const projection = selectApprovedEvidence(validateEvidenceCatalog({
  schemaVersion: 1,
  sources: [source],
  criteria: [approve(blue), approve(red), approve(contextual), {
    ...draft, reviewStatus: "draft", reviewedAt: null, reviewRef: null, reviewDigest: null,
  }],
}));
