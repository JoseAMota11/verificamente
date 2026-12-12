import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { selectAcademicEvidence, validateEvidenceCatalog } from "./catalog.ts";
import { CATALOG_REVISIONS } from "./revisions.ts";
import { ProviderError } from "../providers/analysis-provider.ts";

export const conditions = ["gad", "anxiety_disorders", "anxiety", "depression", "everyday"] as const;
export const links = ["feature", "contributes", "treatment"] as const;
export const interventions = ["cbt", "psychological_therapy", "mindfulness", "chamomile", "medication"] as const;
const metadataStatus = "draft-academic-metadata-not-professionally-reviewed";
const catalogFileSha256 = "b0f5b4ea2e22d7002d6ad61e3d60f12bc8601d784c1fdc33c13c9ac1b04d1063";
const capabilityFileSha256 = "fcd669260ec6d93f8b37bd6ba9939f3865ca1059d831bd272f990341eacb6cf0";
const evidenceVersion = CATALOG_REVISIONS["academic-2"];
const unique = <T>(values: readonly T[]) => new Set(values).size === values.length;
const documentation = z.string().trim().min(1);
const recordSchema = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/),
  conditions: z.array(z.enum(conditions)).refine(unique),
  links: z.array(z.enum(links)).refine(unique),
  certainty: z.enum(["possible", "stated"]),
  interventions: z.array(z.enum(interventions)).refine(unique),
  figure: z.boolean(),
  review: z.array(documentation),
});
const metadataSchema = z.strictObject({
  schemaVersion: z.literal(1),
  status: z.literal(metadataStatus),
  catalog: z.strictObject({
    file: z.literal("candidate/catalog.json in verificamente-scientific-correspondence"),
    fileSha256: z.literal(catalogFileSha256),
    evidenceVersion: z.literal(evidenceVersion),
  }),
  semantics: z.strictObject({
    conditions: documentation, links: documentation, certainty: documentation,
    interventions: documentation, figure: documentation, review: documentation,
  }),
  criteria: z.array(recordSchema),
});

export type Capability = z.infer<typeof recordSchema>;
export const sha256 = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

export function loadS2Evidence() {
  try {
    const catalog = readFileSync(join(process.cwd(), "src/data/evidence/academic-2/catalog.json"));
    const metadata = readFileSync(join(process.cwd(), "src/data/evidence/academic-2/capabilities.json"));
    if (sha256(metadata) !== capabilityFileSha256) throw new Error();
    return bindCapabilities(catalog, JSON.parse(metadata.toString("utf8")));
  } catch {
    throw new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "catalog_capability_integrity" });
  }
}

/** Verify the raw catalog and its production semantic revision before binding draft capability records. */
export function bindCapabilities(catalogBytes: Buffer, metadata: unknown) {
  try {
    if (sha256(catalogBytes) !== catalogFileSha256) throw new Error();
    const catalog = validateEvidenceCatalog(JSON.parse(catalogBytes.toString("utf8")));
    const evidence = selectAcademicEvidence(catalog);
    const draft = metadataSchema.parse(metadata);
    if (draft.catalog.evidenceVersion !== evidence.evidenceVersion || evidence.criteria.length !== 24) throw new Error();

    const capabilities = new Map(draft.criteria.map((record) => [record.id, record]));
    if (capabilities.size !== draft.criteria.length || capabilities.size !== evidence.criteria.length
      || evidence.criteria.some(({ id }) => !capabilities.has(id))) throw new Error();
    return { evidence, capabilities };
  } catch {
    throw new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "catalog_capability_integrity" });
  }
}
