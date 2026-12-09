import "server-only";
import { z } from "zod";
import inventory from "../../data/examples/academic.json";
import { MAX_CLAIMS, platformSchema } from "../../types/analysis";
import { loadStaticAcademicEvidence } from "../evidence/catalog";
import { exampleIdSchema, MAX_TEXT_LENGTH } from "../validation/analyze-request";
import { buildStaticAcademicResult, providerOutputSchema } from "./verify-content";

const inventorySchema = z.strictObject({
  evidenceVersion: z.string(),
  examples: z.array(z.strictObject({
    id: exampleIdSchema.refine((id) => id.startsWith("academic-")),
    platform: platformSchema,
    content: z.string().min(1).max(MAX_TEXT_LENGTH).refine((text) => text === text.trim()),
    claims: providerOutputSchema.shape.claims.min(1).max(MAX_CLAIMS),
  })),
});

/** An invalid entry disables the bundled academic inventory. */
export function validateAcademicFixtures(input: unknown) {
  const parsed = inventorySchema.safeParse(input);
  if (!parsed.success) return [];
  try {
    const evidence = loadStaticAcademicEvidence();
    const { evidenceVersion, examples } = parsed.data;
    if (evidenceVersion !== evidence.evidenceVersion) return [];
    const ids = new Set(examples.map(({ id }) => id));
    if (ids.size !== examples.length) return [];

    return examples.map(({ claims, ...example }) => {
      const result = buildStaticAcademicResult(example.content, { limitExceeded: false, claims }, evidence);
      if (!result || result.claims.length !== claims.length) throw new Error("Invalid academic fixture");
      return { ...example, result };
    });
  } catch {
    return [];
  }
}

export function loadAcademicFixtures() {
  return validateAcademicFixtures(inventory);
}
