import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/ui/CopyButton";
import { Icon } from "@/components/ui/Icon";
import { RevealTarget } from "@/components/ui/RevealTarget";
import { casesCiting } from "@/lib/cases";
import {
  criterionAnchor, formatDate, loadPublicCatalog, sourceAnchor, sourceKindLabel, topicLabel, type PublicSource,
} from "@/lib/evidence/public-sources";

export const metadata: Metadata = { title: "Fuentes científicas" };

function Source({ source }: { source: PublicSource }) {
  const cases = casesCiting(source.id);
  const evaluable = source.criteria.filter((criterion) => criterion.evaluable).length;
  return (
    <article className="source" id={sourceAnchor(source.id)} aria-labelledby={`${sourceAnchor(source.id)}-titulo`}>
      <div className="source-side">
        <span className="source-year">{source.dating ? source.dating.year : "s. f."}</span>
        <span className="small muted">
          {source.dating ? `${source.dating.label} ${source.dating.value}` : "La fuente no registra fecha"}
        </span>
        <ul className="topics" aria-label="Temas">
          {source.topics.map((topic) => (
            <li key={topic}>{topicLabel[topic]}</li>
          ))}
        </ul>
      </div>
      <div className="source-main">
        <p className="source-org">{source.organization}</p>
        <h3 id={`${sourceAnchor(source.id)}-titulo`}>{source.title}</h3>
        <p className="small muted">{sourceKindLabel[source.kind]}</p>
        <p>{source.relevance}</p>
        <dl className="source-facts">
          <div>
            <dt>Secciones consultadas</dt>
            <dd>{source.relevantSection}</dd>
          </div>
          <div>
            <dt>Alcance y limitaciones</dt>
            <dd>{source.limitations}</dd>
          </div>
          <div>
            <dt>Consultada</dt>
            <dd>{formatDate(source.accessedAt)}</dd>
          </div>
        </dl>
        <div className="apa">
          <div className="apa-head">
            <h4>Cita en formato APA 7</h4>
            <CopyButton
              text={source.apa.text}
              label="Copiar cita"
              success="Cita copiada al portapapeles."
              failure="No pudimos copiar la cita. Puedes seleccionar el texto y copiarlo manualmente."
            />
          </div>
          <p>
            {source.apa.lead}
            <i>{source.apa.title}</i>
            {source.apa.tail}
          </p>
        </div>
        <p>
          <a href={source.url} target="_blank" rel="noopener noreferrer">
            Abrir la fuente original <span className="sr-only">: {source.title} (se abre en otra pestaña)</span>
            <Icon name="external" className="ext-icon" />
          </a>
        </p>
        <details className="criteria">
          <summary>
            Criterios asociados ({source.criteria.length})
            <span className="small muted">
              {evaluable > 0 ? " · evaluables en la demostración académica" : " · solo material educativo"}
            </span>
          </summary>
          <ul>
            {source.criteria.map((criterion) => (
              <li key={criterion.id} id={criterionAnchor(criterion.id)}>
                <p className="criterion-status">
                  <span className={criterion.evaluable ? "flag on" : "flag"}>
                    {criterion.evaluable ? "Evaluable" : "No evaluable por el verificador"}
                  </span>
                  <span className="flag draft">{criterion.approved ? "Revisado" : "Borrador sin revisión profesional"}</span>
                </p>
                <p className="evidence-statement">{criterion.statement}</p>
                <p>{criterion.explanation}</p>
                <p className="small muted">
                  <b>Límite:</b> {criterion.limitations} <b>Sección:</b> {criterion.relevantSection}
                </p>
              </li>
            ))}
          </ul>
        </details>
        {cases.length > 0 && (
          <p className="cited-in">
            <b>Aparece en:</b>{" "}
            {cases.map((entry, index) => (
              <span key={entry.slug}>
                {index > 0 && " · "}
                <Link href={`/casos/${entry.slug}`}>{entry.title}</Link>
              </span>
            ))}
          </p>
        )}
      </div>
    </article>
  );
}

export default function SourcesPage() {
  const { sources, criteria, revision } = loadPublicCatalog();
  const verifier = sources.filter((source) => source.usedByVerifier);
  const support = sources.filter((source) => !source.usedByVerifier);
  const evaluable = criteria.filter((criterion) => criterion.evaluable);
  const approved = criteria.filter((criterion) => criterion.approved).length;
  const groups = (["anxiety", "depression"] as const).map((topic) => ({
    topic,
    sources: verifier.filter((source) => source.topics[0] === topic),
  }));

  return (
    <>
      <RevealTarget />
      <header className="sources-head">
        <div className="wrap">
          <span className="label">Fuentes científicas</span>
          <h1>
            Cada conclusión tiene <em>un origen que puedes abrir</em>.
          </h1>
          <p className="lead">
            Esta es la bibliografía completa del catálogo que VerificaMente usa hoy, con lo que cada fuente permite
            decir y lo que no.
          </p>
          <dl className="ledger">
            <div>
              <dt>Fuentes de evidencia del verificador</dt>
              <dd>{verifier.length}</dd>
            </div>
            <div>
              <dt>Criterios evaluables</dt>
              <dd>{evaluable.length}</dd>
            </div>
            <div>
              <dt>Criterios revisados por un profesional</dt>
              <dd>{approved}</dd>
            </div>
          </dl>
          <p className="small muted">Catálogo científico · Versión académica {revision.replace("academic-", "")}</p>
        </div>
      </header>

      <section className="sources-read" aria-labelledby="read-title">
        <div className="wrap">
          <h2 id="read-title">Cómo leer esta bibliografía</h2>
          <ul>
            <li>
              Un <b>criterio</b> es una frase breve redactada a partir de una fuente. No reemplaza el texto original.
            </li>
            <li>
              <b>Evaluable</b> significa que la demostración académica puede usarlo para contrastar una afirmación. No
              significa que un profesional lo haya validado.
            </li>
            <li>
              Ningún criterio permite evaluar mecanismos cerebrales ni causas únicas de un caso individual, y el catálogo
              solo cubre ansiedad y depresión.
            </li>
          </ul>
          <nav aria-label="Grupos de fuentes">
            {groups.map(({ topic }) => (
              <a key={topic} href={`#tema-${topic}`}>
                {topicLabel[topic]}
              </a>
            ))}
            <a href="#apoyo">Apoyo educativo</a>
          </nav>
        </div>
      </section>

      {groups.map(({ topic, sources: list }) => (
        <section className="source-group" key={topic} aria-labelledby={`tema-${topic}`}>
          <div className="wrap">
            <h2 id={`tema-${topic}`}>
              Evidencia del verificador: <em>{topicLabel[topic].toLowerCase()}</em>
            </h2>
            {list.map((source) => (
              <Source key={source.id} source={source} />
            ))}
          </div>
        </section>
      ))}

      <section className="source-group support" aria-labelledby="apoyo">
        <div className="wrap">
          <h2 id="apoyo">Apoyo educativo</h2>
          <p className="measure">
            Estas fuentes sostienen los materiales sobre autodiagnóstico y evaluación de publicaciones. El verificador no
            las usa como evidencia para clasificar afirmaciones.
          </p>
          {support.map((source) => (
            <Source key={source.id} source={source} />
          ))}
          <p className="small muted">
            Los canales de atención y apoyo no son fuentes científicas y están en{" "}
            <Link href="/orientacion">Orientación</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
