import type { Ref } from "react";
import { Icon } from "@/components/ui/Icon";
import { platformMeta } from "@/components/verification/platforms";
import type { PublicAnalysisResult, Platform } from "@/types/analysis";
import { ClaimMap } from "./ClaimMap";
import { CatalogRevision } from "./CatalogRevision";
import { TranscriptDisclosure } from "./TranscriptDisclosure";
import { claimAnchor, formatPercent, formatPercentNumber, statusMeta, unsupportedReasonLabel } from "./status";

/** A short label for the badge, with the complete methodological statement as readable text below it. */
function methodology(result: PublicAnalysisResult): { label: string; detail: string } {
  if (result.evidencePolicy === "academic-static-v1") {
    return {
      label: "Ejemplo precalculado",
      detail: "Ejemplo académico con un resultado preparado de antemano: no hubo análisis en vivo ni revisión profesional.",
    };
  }
  if (result.mode === "demo") {
    return { label: "Ejemplo preparado · demo", detail: "Resultado de un ejemplo preparado, sin análisis en vivo." };
  }
  if (result.evidencePolicy === "academic-demonstration-v1") {
    return {
      label: "Demostración académica con IA",
      detail: "Resultado orientativo basado en criterios académicos pendientes de revisión profesional. El análisis puede pasar por alto afirmaciones o interpretarlas mal.",
    };
  }
  return { label: "Análisis orientativo con IA", detail: "Resultado generado con IA a partir de criterios con revisión profesional." };
}

export function ResultMetadata({ result, platform }: { result: PublicAnalysisResult; platform: Platform }) {
  const platformInfo = platformMeta[platform];
  const { label, detail } = methodology(result);
  return (
    <div className="result-meta-block">
      <div className="result-meta result-meta-row">
        <span className="tag-demo">{label}</span>
        <span className="chip-platform">
          <Icon name={platformInfo.icon} />
          {platformInfo.name}
        </span>
      </div>
      <p className="small muted result-method">{detail}</p>
    </div>
  );
}

function Summary({ summary }: { summary: PublicAnalysisResult["summary"] }) {
  const { totalClaims, evaluatedClaims, insufficientEvidence, unsupportedPercentage, coveragePercentage } = summary;
  const segments = Array.from({ length: totalClaims }, (_, index) => index < evaluatedClaims);
  return (
    <div>
      <span className="label plain">Sin respaldo</span>
      {unsupportedPercentage === null ? (
        <>
          <p className="big-figure nd">N/D</p>
          <p className="summary-caption">
            Afirmaciones evaluadas: 0. La evidencia disponible o el contexto no permitieron llegar a una conclusión
            sobre las afirmaciones identificadas.
          </p>
        </>
      ) : (
        <>
          <p className="big-figure">
            {formatPercentNumber(unsupportedPercentage)}
            <small>%</small>
          </p>
          <p className="summary-caption">
            de las afirmaciones evaluadas no tienen respaldo, según los criterios utilizados.
          </p>
        </>
      )}
      <div className="coverage">
        <b>Cobertura: {formatPercent(coveragePercentage)}</b> — {evaluatedClaims} de {totalClaims}{" "}
        {totalClaims === 1 ? "afirmación pudo evaluarse" : "afirmaciones pudieron evaluarse"}.
        <div className="coverage-bar" aria-hidden="true">
          {segments.map((evaluated, index) => (
            <i key={index} className={evaluated ? undefined : "out"} />
          ))}
        </div>
        <span className="small muted">
          {evaluatedClaims === 0
            ? "N/D no equivale a 0 %: no sabemos si tienen respaldo."
            : insufficientEvidence > 0
              ? `${insufficientEvidence} ${insufficientEvidence === 1 ? "afirmación con evidencia insuficiente no entra" : "afirmaciones con evidencia insuficiente no entran"} en el porcentaje.`
              : "Todas las afirmaciones encontradas pudieron evaluarse."}
        </span>
      </div>
    </div>
  );
}

function sourceDate(source: PublicAnalysisResult["sources"][number]) {
  return [source.publishedAt && `Publicado ${source.publishedAt}`, source.updatedAt && `Actualizado ${source.updatedAt}`]
    .filter(Boolean).join(" · ");
}

function claimSections(claim: PublicAnalysisResult["claims"][number], sourceId: string) {
  return [...new Set(claim.citations?.flatMap((citation) =>
    citation.sourceId === sourceId && citation.relevantSection ? [citation.relevantSection] : []) ?? [])];
}

function Claims({ result }: { result: PublicAnalysisResult }) {
  const sources = new Map(result.sources.map((source) => [source.id, source]));
  return (
    <section className="claims" aria-labelledby="claims-title">
      <h2 id="claims-title">Afirmación por afirmación</h2>
      <p className="muted">Cita textual del contenido, qué dicen los criterios y en qué fuentes se basan.</p>
      {result.claims.map((claim, index) => {
        const meta = statusMeta[claim.status];
        const insufficient = claim.status === "INSUFFICIENT_EVIDENCE";
        const refs = claim.evidenceIds.flatMap((id) => sources.get(id) ?? []);
        return (
          <article className="claim" id={claimAnchor(index)} key={claim.id} aria-label={`Afirmación ${index + 1}: ${meta.label}`}>
            <div className="claim-side">
              <span className="cnum" aria-hidden="true">
                {index + 1}
              </span>
              <span className={`status-chip ${meta.cls}`}>
                <Icon name={meta.icon} />
                {meta.label}
              </span>
              {claim.unsupportedReason && <span className="reason">{unsupportedReasonLabel[claim.unsupportedReason]}</span>}
            </div>
            <div>
              {/* Content is rendered as plain text, never as HTML. */}
              <blockquote className={`quote st-${meta.cls}`}>
                <span>«{claim.originalText}»</span>
              </blockquote>
              <h3>{insufficient ? "Por qué no se pudo evaluar" : "Qué dice la evidencia"}</h3>
              <p className="measure">{claim.explanation}</p>
              {refs.length > 0 ? (
                <>
                  <h3>Fuentes</h3>
                  <ul className="refs">
                    {refs.map((source) => (
                      <li className="ref" key={source.id}>
                        <Icon name="source" />
                        <span>
                          <span className="t">{source.title}</span>
                          <br />
                          <span className="m">
                            {[source.organization, sourceDate(source), ...claimSections(claim, source.id)]
                              .filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        <a className="small" href={source.url} target="_blank" rel="noopener noreferrer">
                          Abrir fuente <span className="sr-only">: {source.title} (se abre en otra pestaña)</span>
                          <Icon name="external" className="ext-icon" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <ul className="refs">
                  <li className="ref none">
                    <Icon name="st-insufficient" className="icon icon-insufficient" />
                    <span className="m ref-none-text">
                      El resultado no cita fuentes del catálogo para esta afirmación.
                    </span>
                    <span />
                  </li>
                </ul>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}

/** Deduplicated sources actually cited by at least one claim, with the claims that cite each one. */
export function consolidateSources(result: PublicAnalysisResult) {
  const byId = new Map(result.sources.map((source) => [source.id, source]));
  const used = new Map<string, { source: PublicAnalysisResult["sources"][number]; claims: number[]; sections: Set<string> }>();
  result.claims.forEach((claim, index) => {
    for (const id of claim.evidenceIds) {
      const source = byId.get(id);
      if (!source) continue;
      const entry = used.get(id) ?? { source, claims: [], sections: new Set<string>() };
      if (!entry.claims.includes(index)) entry.claims.push(index);
      for (const section of claimSections(claim, id)) entry.sections.add(section);
      used.set(id, entry);
    }
  });
  return [...used.values()];
}

function ConsolidatedSources({ result }: { result: PublicAnalysisResult }) {
  const entries = consolidateSources(result);
  return (
    <section className="claims" aria-labelledby="sources-title">
      <h2 id="sources-title">Fuentes utilizadas en este análisis</h2>
      {entries.length === 0 ? (
        <p className="muted">Ninguna afirmación se asoció a fuentes del catálogo, así que no hay fuentes que mostrar.</p>
      ) : (
        <>
          <p className="muted">Solo se listan las fuentes del catálogo asociadas a alguna afirmación, sin repetirlas.</p>
          <ul className="refs">
            {entries.map(({ source, claims, sections }) => (
              <li className="ref" key={source.id}>
                <Icon name="source" />
                <span>
                  <span className="t">{source.title}</span>
                  <br />
                  <span className="m">
                    {[source.organization, sourceDate(source), ...sections].filter(Boolean).join(" · ")}
                    <br />
                    {claims.length === 1 ? "Afirmación" : "Afirmaciones"}{" "}
                    {claims.map((index, position) => (
                      <span key={index}>
                        {position > 0 && ", "}
                        <a href={`#${claimAnchor(index)}`} aria-label={`Ir a la afirmación ${index + 1}`}>
                          {index + 1}
                        </a>
                      </span>
                    ))}
                  </span>
                </span>
                <a className="small" href={source.url} target="_blank" rel="noopener noreferrer">
                  Abrir fuente <span className="sr-only">: {source.title} (se abre en otra pestaña)</span>
                  <Icon name="external" className="ext-icon" />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

type ResultViewProps = {
  result: PublicAnalysisResult;
  platform: Platform;
  onReset: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
};

export function ResultView({ result, platform, onReset, headingRef }: ResultViewProps) {
  return (
    <section className="result" aria-labelledby="r-title">
      <div className="wrap">
        <div className="result-head mt-5">
          <div>
            <span className="label">Resultado</span>
            <h1 id="r-title" className="result-title" tabIndex={-1} ref={headingRef}>
              Lo que encontramos en este contenido
            </h1>
            <ResultMetadata result={result} platform={platform} />
          </div>
          <button className="btn secondary small" type="button" onClick={onReset}>
            <Icon name="reset" />
            Analizar otro contenido
          </button>
        </div>

        <div className="summary">
          <Summary summary={result.summary} />
          <div>
            <h2 className="summary-h2">Cómo leer este resultado</h2>
            <div className="reading-notes">
              <p>
                El porcentaje se calcula solo sobre las afirmaciones evaluadas. Las parcialmente respaldadas cuentan como
                evaluadas, no como sin respaldo.
              </p>
              <p>«Evidencia insuficiente» indica que los criterios disponibles o el contexto no permiten evaluar la afirmación.</p>
              <p>Un 0 % no significa que todo el contenido sea cierto, ni un 100 % que cada palabra sea falsa.</p>
              <p>El resultado describe el contenido, no a ti ni a quien lo publicó.</p>
            </div>
          </div>
        </div>

        {result.transcript && <TranscriptDisclosure transcript={result.transcript} />}
        <ClaimMap result={result} />
        <Claims result={result} />
        <ConsolidatedSources result={result} />
        <CatalogRevision revision={result.catalogRevision} />

        <div className="reset-row">
          <p className="small muted reset-note">
            VerificaMente no guardó lo que compartiste.
            {result.mode === "ai" && " El procesamiento externo se rige por las condiciones de cada servicio."}
          </p>
          <button className="btn" type="button" onClick={onReset}>
            <Icon name="reset" />
            Analizar otro contenido
          </button>
        </div>
      </div>
    </section>
  );
}
