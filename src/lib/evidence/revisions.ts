/**
 * Public names of the scientific catalog. Each one is bound to the exact catalog digest it was issued for.
 *
 * Append only. A material change to the catalog changes its digest and needs a new revision number; never point
 * an existing number at another digest. A revision names content, not a professional review or approval.
 */
export const CATALOG_REVISIONS = Object.freeze({
  "academic-1": "sha256-10bd7c171a76cc86304599eed0a6ad711164fb6bddc5535131242cd9ddb0c300",
  "academic-2": "sha256-b1db8e226507637ff68208cf9ef85532e2e27e684c6e3954ea655b4507476c14",
});

export function catalogRevision(evidenceVersion: string): string | undefined {
  return Object.entries(CATALOG_REVISIONS).find(([, digest]) => digest === evidenceVersion)?.[0];
}
