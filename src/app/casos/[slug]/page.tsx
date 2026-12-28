import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusChip, Tally } from "@/components/cases/status";
import { claimAnchor, statusMeta, unsupportedReasonLabel } from "@/components/results/status";
import { Icon } from "@/components/ui/Icon";
import { analysisCases, type CaseAside } from "@/content/cases";
import { findCase, resolveCase } from "@/lib/cases";
import { criterionHref, sourceHref, type PublicCriterion, type PublicSource } from "@/lib/evidence/public-sources";

export const dynamicParams = false;

export function generateStaticParams() {
  return analysisCases.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = findCase((await params).slug);
  return { title: entry ? `Caso: ${entry.title}` : "Caso de análisis" };
}

function Evidence({ criteria, sources, note }: { criteria: PublicCriterion[]; sources: Map<string, PublicSource>; note?: string }) {
  return (
    <>
      {note && <p className="small muted">{note}</p>}
      <ul className="evidence">
        {criteria.map((criterion) => (
          <li key={criterion.id}>
            <p className="evidence-statement">{criterion.statement}</p>
            <p>{criterion.explanation}</p>
            <p className="small muted">
              <b>Límite del criterio:</b> {criterion.limitations}
            </p>
            <ul className="evidence-refs">
              {criterion.sourceIds.map((id) => {
                const source = sources.get(id)!;
                return (
                  <li key={id}>
                    <Icon name="source" />
                    <span>
                      <Link href={sourceHref(id)}>
                        {source.organization}: «{source.title}»
                      </Link>
                      <br />
                      <span className="small muted">
                        Sección: {criterion.relevantSection} ·{" "}
                        <Link href={criterionHref(criterion.id)}>Ver el criterio en la bibliografía</Link>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}

export default async function CasePage({ params }: Props) {
  const entry = findCase((await params).slug);
  if (!entry) notFound();
  const { claims, reading, summary, sources, revision } = resolveCase(entry);
  const sourcesById = new Map(sources.map((source) => [source.id, source]));
  const asides = entry.segments.filter((segment): segment is CaseAside => segment.kind === "aside");
  const position = analysisCases.indexOf(entry);
  const previous = analysisCases[position - 1];
  const next = analysisCases[position + 1];
  let number = 0;

  return (
    <article className="case">
      <header className="case-head">
        <div className="wrap">
          <nav aria-label="Ruta">
            <Link href="/casos">Casos de análisis</Link> <span aria-hidden="true">/</span> {entry.skill}
          </nav>
          <span className="tag-demo">Demostración educativa preparada</span>
          <h1>{entry.title}</h1>
          <p className="lead">{entry.context}</p>
          <p className="small muted">
            Contenido ficticio y conclusiones preparadas de antemano: no es un análisis en vivo y no tiene revisión
            profesional.
          </p>
        </div>
      </header>

      <section className="case-original" aria-labelledby="original-title">
        <div className="wrap case-original-grid">
          <figure className="post">
            <figcaption>
              <Icon name={entry.icon} />
              {entry.format} · texto ficticio
            </figcaption>
            <h2 id="original-title" className="sr-only">
              Contenido original
            </h2>
            <p className="post-text">
              {entry.segments.map((segment) => {
                if (segment.kind === "aside") {
                  return (
                    <span key={segment.text}>
                      <span className="frag-aside">{segment.text}</span>{" "}
                    </span>
                  );
                }
                const index = number++;
                return (
                  <span key={segment.text}>
                    <a className={`frag st-${statusMeta[segment.status].cls}`} href={`#${claimAnchor(index)}`}>
                      {segment.text}
                      <sup>
                        <span className="sr-only"> (afirmación </span>
                        {index + 1}
                        <span className="sr-only">)</span>
                      </sup>
                    </a>{" "}
                  </span>
                );
              })}
            </p>
          </figure>
          <div className="case-overview">
            <h2>Antes de ver las respuestas</h2>
            <p>¿Qué frases te parecen afirmaciones que se puedan comprobar? Toca una para ir a su análisis.</p>
            <label className="debate">
              <input type="checkbox" className="debate-toggle" />
              <span>Ocultar conclusiones para debatirlas primero</span>
            </label>
            <div className="reveal">
              <Tally summary={summary} />
              <p className="small">
                {summary.evaluatedClaims === 1 ? "Se pudo" : "Se pudieron"} evaluar <b>{summary.evaluatedClaims}</b> de <b>{summary.totalClaims}</b> afirmaciones. Este
                recuento describe frases sueltas, no dice que la publicación completa sea verdadera o falsa.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="case-claims" aria-labelledby="claims-title">
        <div className="wrap">
          <h2 id="claims-title">Afirmación por afirmación</h2>
          {claims.map((claim, index) => (
            <section className="case-claim" id={claimAnchor(index)} key={claim.text} aria-labelledby={`${claimAnchor(index)}-titulo`}>
              <header>
                <span className="cnum" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h3 id={`${claimAnchor(index)}-titulo`} className="sr-only">
                    Afirmación {index + 1}
                  </h3>
                  <blockquote>«{claim.text}»</blockquote>
                </div>
              </header>
              <div className="case-body reveal">
                <div className={`verdict st-${statusMeta[claim.status].cls}`}>
                  <StatusChip status={claim.status} />
                  <p>
                    {claim.verdict}
                    {claim.reason && <span className="reason">{unsupportedReasonLabel[claim.reason]}</span>}
                  </p>
                </div>
                <div className="case-columns">
                  <div>
                    <h4>En palabras sencillas</h4>
                    <p>{claim.explanation}</p>
                    <h4>Por qué importan las palabras</h4>
                    <p className="wording">{claim.wording}</p>
                    <h4>Qué no permite concluir</h4>
                    <p>{claim.limitation}</p>
                  </div>
                  <div className="case-evidence">
                    <h4>Evidencia consultada</h4>
                    {claim.criteria.length > 0 ? (
                      <Evidence criteria={claim.criteria} sources={sourcesById} />
                    ) : claim.related.length > 0 ? (
                      <Evidence
                        criteria={claim.related}
                        sources={sourcesById}
                        note="Criterio relacionado: ayuda a entender el límite, pero no decide esta afirmación."
                      />
                    ) : (
                      <p className="no-evidence">
                        <Icon name="st-insufficient" />
                        Ningún criterio del catálogo se aplica a esta frase.
                      </p>
                    )}
                  </div>
                </div>
              </div>
              {index + 1 < claims.length && (
                <a className="claim-next" href={`#${claimAnchor(index + 1)}`}>
                  Siguiente afirmación <Icon name="arrow-down" />
                </a>
              )}
            </section>
          ))}
        </div>
      </section>

      {asides.length > 0 && (
        <section className="case-asides" aria-labelledby="asides-title">
          <div className="wrap">
            <h2 id="asides-title">Lo que no se evalúa</h2>
            <ul>
              {asides.map((aside) => (
                <li key={aside.text}>
                  <q>{aside.text}</q>
                  <span>{aside.why}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="case-takeaway" aria-labelledby="takeaway-title">
        <div className="wrap">
          <span className="label">Para llevarte</span>
          <h2 id="takeaway-title">{entry.takeaway}</h2>
          {reading.length > 0 && (
            <div className="reading">
              <h3>Lectura de apoyo</h3>
              <p className="small muted">Material educativo del catálogo que el verificador no usa para clasificar.</p>
              {reading.map((criterion) => (
                <p key={criterion.id}>
                  {criterion.statement} <Link href={criterionHref(criterion.id)}>Ver fuente</Link>
                </p>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="case-sources" aria-labelledby="case-sources-title">
        <div className="wrap">
          <h2 id="case-sources-title">Fuentes de este caso</h2>
          <ul>
            {sources.map((source) => (
              <li key={source.id}>
                <Icon name="source" />
                <span>
                  <Link href={sourceHref(source.id)}>{source.title}</Link>
                  <br />
                  <span className="small muted">
                    {source.organization}
                    {source.dating ? ` · ${source.dating.label} ${source.dating.value}` : " · Sin fecha registrada"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="small muted">
            Catálogo científico · Versión académica {revision.replace("academic-", "")}. Sus criterios son borradores sin
            revisión profesional.
          </p>
          <nav className="case-pager" aria-label="Otros casos">
            {previous ? (
              <Link href={`/casos/${previous.slug}`}>
                <span>Caso anterior</span>
                {previous.title}
              </Link>
            ) : (
              <Link href="/casos">
                <span>Volver</span>
                Todos los casos
              </Link>
            )}
            {next ? (
              <Link className="next" href={`/casos/${next.slug}`}>
                <span>Caso siguiente</span>
                {next.title}
              </Link>
            ) : (
              <Link className="next" href="/fuentes">
                <span>Continuar</span>
                Fuentes científicas
              </Link>
            )}
          </nav>
        </div>
      </section>
    </article>
  );
}
