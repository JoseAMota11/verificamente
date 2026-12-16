import { formatDate } from "@/lib/format-date";
import type { Metadata } from "next";
import { Fragment } from "react";
import { Icon } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";
import { educationDisclaimer, guide, guideIntro, pieces } from "@/content/education";
import { loadEvidenceCatalog } from "@/lib/evidence/catalog";

export const metadata: Metadata = { title: "Aprende" };

const catalog = loadEvidenceCatalog();
const sourcesById = new Map(catalog.sources.map((source) => [source.id, source]));

export default function LearnPage() {
  const [lead, ...side] = pieces;
  return (
    <>
      <header className="mag-head">
        <div className="wrap grid">
          <div className="copy">
            <span className="label">Aprende</span>
            <h1>
              Lecturas breves para <em>entender antes de compartir</em>.
            </h1>
            <p className="lead lead-52">
              Tres piezas cortas y una guía práctica, basadas en fuentes de salud verificables.
            </p>
          </div>
          <p className="issue">
            Edición 01
            <br />
            Prototipo académico
          </p>
        </div>
      </header>

      <p className="wrap small muted edu-disclaimer" role="note">
        {educationDisclaimer}
      </p>

      <section className="covers" aria-label="Lecturas">
        <div className="wrap grid">
          <a className="cover lead" href={`#${lead.id}`}>
            <div className="art">
              <Illustration name={lead.art} />
            </div>
            <div className="kicker">
              <span className="label plain">{lead.kicker}</span>
            </div>
            <h2>{lead.title}</h2>
            <p>{lead.summary}</p>
          </a>
          <div className="cover-side">
            {side.map((piece, index) => (
              <Fragment key={piece.id}>
                {index > 0 && <hr className="rule" />}
                <a className="cover side" href={`#${piece.id}`}>
                  <div className={`art ${piece.artClass ?? ""}`}>
                    <Illustration name={piece.art} />
                  </div>
                  <div className="stack">
                    <div className="kicker">
                      <span className="label plain">{piece.kicker}</span>
                    </div>
                    <h2>{piece.title}</h2>
                    <p className="small muted mb-0">{piece.summary}</p>
                  </div>
                </a>
              </Fragment>
            ))}
          </div>
        </div>
      </section>

      <section className="guide-sec section on-dark" aria-labelledby="guia">
        <div className="wrap grid">
          <div className="intro">
            <span className="label">Guía práctica</span>
            <h2 id="guia" className="my-head">
              Antes de creer o compartir, <em className="guide-accent">haz una pausa</em>.
            </h2>
            <p>{guideIntro}</p>
          </div>
          <ol className="guide-steps">
            {guide.map(({ title, text }) => (
              <li key={title}>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {pieces.map((piece) => (
        <article key={piece.id} className="article" id={piece.id} aria-labelledby={`${piece.id}-titulo`}>
          <div className="wrap grid">
            <header className="article-head">
              <div className="art">
                <Illustration name={piece.art} />
              </div>
              <span className="label">{piece.kicker}</span>
              <h2 id={`${piece.id}-titulo`}>{piece.title}</h2>
              <p className="small muted">
                Lectura breve
              </p>
            </header>
            <aside className="takeaway" aria-label="En breve">
              <b>En breve</b>
              <p className="mb-0">{piece.takeaway}</p>
            </aside>
            <div className="article-body">
              {piece.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <h3 className="refs-heading">Fuentes</h3>
              <ul className="refs">
                {piece.sourceIds.flatMap((id) => sourcesById.get(id) ?? []).map((source) => (
                  <li className="ref" key={source.id}>
                    <Icon name="source" />
                    <span>
                      <span className="t">{source.title}</span>
                      <br />
                      <span className="m">
                        {[
                          source.organization,
                          source.publishedAt && `Publicado el ${formatDate(source.publishedAt)}`,
                          source.updatedAt && `Actualizado el ${formatDate(source.updatedAt)}`,
                          `Consultado el ${formatDate(source.accessedAt)}`,
                        ].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <a className="small" href={source.url} target="_blank" rel="noopener noreferrer">
                      Abrir fuente <span className="sr-only">: {source.title} (se abre en otra pestaña)</span>
                      <Icon name="external" className="ext-icon" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>
      ))}
    </>
  );
}
