/** Readable name of the catalog behind a result. It states which criteria were used, not that anyone approved them. */
export function CatalogRevision({ revision }: { revision: string }) {
  return <p className="small muted catalog-revision">Catálogo científico · Versión académica {revision.replace("academic-", "")}</p>;
}
