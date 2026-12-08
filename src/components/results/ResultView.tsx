import Link from "next/link";
import type { Ref } from "react";
import { Icon } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";
import { platformMeta } from "@/components/verification/platforms";
import type { AnalysisResult, Platform } from "@/types/analysis";
import { ClaimMap } from "./ClaimMap";
import { claimAnchor, formatPercent, formatPercentNumber, statusMeta, unsupportedReasonLabel } from "./status";

export function IllustrativeNotice() {
  return (
    <p className="illustrative">
      <Icon name="info" />
      Contenido ilustrativo para revisar el diseño. No es un análisis real ni ha sido validado por un profesional.
    </p>
  );
}

function Summary({ summary }: { summary: AnalysisResult["summary"] }) {
  const { totalClaims, evaluatedClaims, insufficientEvidence, unsupportedPercentage, coveragePercentage } = summary;
  const segments = Array.from({ length: totalClaims }, (_, index) => index < evaluatedClaims);
  return (
    <div>
      <span className="label plain">Sin respaldo</span>
      {unsupportedPercentage === null ? (
        <>
          <p className="big-figure nd">N/D</p>
          <p className="summary-caption">
            No hay afirmaciones evaluadas: ninguna pudo contrastarse con los criterios disponibles.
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

function Claims({ result }: { result: AnalysisResult }) {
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
                            {source.organization} · <code>{source.id}</code>
                          </span>
                        </span>
                        {source.url ? (
                          <a className="small" href={source.url} target="_blank" rel="noopener noreferrer">
                            Abrir fuente <span className="sr-only">(se abre en otra pestaña)</span>
                            <Icon name="external" className="ext-icon" />
                          </a>
                        ) : (
                          <span className="pending-link">Enlace pendiente</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <ul className="refs">
                  <li className="ref none">
                    <Icon name="st-insufficient" className="icon icon-insufficient" />
                    <span className="m ref-none-text">
                      Sin fuente: el catálogo actual no contiene criterios para evaluar esta afirmación.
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

export function GuidanceStrip() {
  return (
    <aside className="guidance-strip" aria-labelledby="g-title">
      <Illustration name="guidance" />
      <div>
        <h2 id="g-title">Si este tema te está afectando, no tienes que resolverlo sin apoyo.</h2>
        <p className="mb-0">
          Hablar con un profesional de la salud mental puede ayudarte a entender lo que sientes. Este resultado no es un
          diagnóstico.
        </p>
      </div>
      <Link className="btn secondary" href="/orientacion">
        Ver orientación <Icon name="arrow-right" className="icon icon-go" />
      </Link>
    </aside>
  );
}

type ResultViewProps = {
  result: AnalysisResult;
  platform: Platform;
  illustrative: boolean;
  onReset: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
};

export function ResultView({ result, platform, illustrative, onReset, headingRef }: ResultViewProps) {
  const platformInfo = platformMeta[platform];
  return (
    <section className="result" aria-labelledby="r-title">
      <div className="wrap">
        {illustrative && <IllustrativeNotice />}
        <div className="result-head mt-5">
          <div>
            <span className="label">Resultado</span>
            <h1 id="r-title" className="result-title" tabIndex={-1} ref={headingRef}>
              Lo que encontramos en este contenido
            </h1>
            <div className="result-meta result-meta-row">
              {result.mode === "demo" && <span className="tag-demo">Ejemplo preparado · demo</span>}
              <span className="chip-platform">
                <Icon name={platformInfo.icon} />
                {platformInfo.name}
              </span>
              <span>Catálogo de criterios {result.evidenceVersion}</span>
            </div>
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
              <p>«Evidencia insuficiente» no significa falso: los criterios actuales no permiten evaluarla.</p>
              <p>Un 0 % no significa que todo el contenido sea cierto, ni un 100 % que cada palabra sea falsa.</p>
              <p>El resultado describe el contenido, no a ti ni a quien lo publicó.</p>
            </div>
          </div>
        </div>

        <ClaimMap result={result} />
        <Claims result={result} />
        <GuidanceStrip />

        <div className="reset-row">
          <p className="small muted reset-note">
            {result.mode === "demo" && <span className="tag-demo">Demo</span>}
            {illustrative ? "Vista ilustrativa del diseño." : "Resultado de un ejemplo preparado."} No se guardó ninguna
            información.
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
