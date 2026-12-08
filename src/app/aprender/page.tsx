import type { Metadata } from "next";
import { Fragment } from "react";
import { Icon } from "@/components/ui/Icon";
import { Illustration, type IllustrationName } from "@/components/ui/Illustration";

export const metadata: Metadata = { title: "Aprender" };

// Titles and texts are provisional design placeholders. Final content is written in E04
// and published only after review by a qualified Psychology professional.
const pieces: Array<{ id: string; kicker: string; title: string; art: IllustrationName; artClass?: string }> = [
  { id: "pieza-ansiedad", kicker: "Pieza 1 · Ansiedad", title: "¿Qué es la ansiedad y qué no lo es?", art: "anxiety" },
  {
    id: "pieza-depresion",
    kicker: "Pieza 2 · Depresión",
    title: "¿Qué sabemos sobre la depresión?",
    art: "depression",
    artClass: "cover-art-linen",
  },
  {
    id: "pieza-autodiagnostico",
    kicker: "Pieza 3 · Autodiagnóstico",
    title: "¿Por qué un video no puede diagnosticarte?",
    art: "self-diagnosis",
    artClass: "cover-art-soft",
  },
];

const guide = [
  ["¿Quién lo dice?", "Fíjate si la persona explica su formación o de dónde obtiene la información."],
  ["¿Cita alguna fuente?", "Busca referencias a instituciones o estudios que puedas consultar."],
  ["¿Generaliza a partir de un caso?", "Una experiencia personal es valiosa, pero no aplica a todas las personas."],
  ["¿Te invita a diagnosticarte?", "Las listas de síntomas en redes no sustituyen una evaluación profesional."],
  ["¿Qué dicen fuentes confiables?", "Contrasta con organizaciones de salud reconocidas o usa VerificaMente."],
] as const;

function ReviewTag() {
  return <span className="review">Pendiente de revisión profesional</span>;
}

export default function LearnPage() {
  const [lead, ...side] = pieces;
  return (
    <>
      <header className="mag-head">
        <div className="wrap grid">
          <div className="copy">
            <span className="label">Aprender</span>
            <h1>
              Lecturas breves para <em>entender antes de compartir</em>.
            </h1>
            <p className="lead lead-52">
              Tres piezas cortas y una guía práctica. Su contenido está en preparación y será revisado por un
              profesional de Psicología antes de publicarse.
            </p>
          </div>
          <p className="issue">
            Edición 01
            <br />
            Títulos y textos provisionales
          </p>
        </div>
      </header>

      <section className="covers" aria-label="Lecturas">
        <div className="wrap grid">
          <a className="cover lead" href={`#${lead.id}`}>
            <div className="art">
              <Illustration name={lead.art} />
            </div>
            <div className="kicker">
              <span className="label plain">{lead.kicker}</span>
              <ReviewTag />
            </div>
            <h2>{lead.title}</h2>
            <p className="placeholder-text">
              Resumen pendiente: una explicación breve y accesible, sin estigmas, que se publicará tras la revisión
              profesional.
            </p>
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
                    <ReviewTag />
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
            <p>Cinco preguntas para revisar cualquier publicación sobre salud mental.</p>
            <span className="review on-dark-review">Borrador pendiente de revisión</span>
          </div>
          <ol className="guide-steps">
            {guide.map(([title, text]) => (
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
                Lectura breve · <ReviewTag />
              </p>
            </header>
            <aside className="takeaway" aria-label="En breve">
              <b>En breve</b>
              <p className="placeholder-text mb-0">
                La idea clave de la pieza, en una o dos frases. Pendiente de redacción y revisión.
              </p>
            </aside>
            <div className="article-body">
              <p className="placeholder-text">
                Texto provisional para mostrar la composición de lectura. El texto definitivo se redactará en una etapa
                posterior y lo revisará un profesional de Psicología.
              </p>
              <p className="placeholder-text">
                Las piezas serán breves, en lenguaje claro y sin listas de síntomas para autodiagnóstico.
              </p>
              <h3 className="refs-heading">Fuentes</h3>
              <ul className="refs">
                <li className="ref">
                  <Icon name="source" />
                  <span>
                    <span className="t">Fuente pendiente de selección</span>
                    <br />
                    <span className="m">Organización · Año · Sección</span>
                  </span>
                  <span />
                </li>
              </ul>
            </div>
          </div>
        </article>
      ))}
    </>
  );
}
