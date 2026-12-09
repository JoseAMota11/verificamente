import type { Metadata } from "next";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";

export const metadata: Metadata = { title: "Orientación" };

const reasons: Array<[IconName, string, string]> = [
  ["guide", "Te escucha a ti", "Considera tu historia y tu contexto, algo que ninguna publicación puede hacer."],
  ["contrast", "Ayuda a distinguir", "Puede ayudarte a entender cuándo una emoción cotidiana merece más atención."],
  ["source", "Ofrece opciones con respaldo", "Existen tratamientos psicológicos eficaces para la depresión y la ansiedad, según la OMS."],
];

export default function GuidancePage() {
  return (
    <>
      <section className="orient-hero">
        <div className="wrap grid">
          <div className="copy">
            <span className="label">Orientación</span>
            <h1>
              Hablarlo <em>puede ayudar</em>.
            </h1>
            <p className="lead lead-44">
              Si algo de lo que viste o sientes te preocupa, un profesional de la salud mental puede escucharte y
              orientarte.
            </p>
            <ul className="notdo" aria-label="Esta página no">
              {["No agenda citas", "No hace diagnósticos", "No recomienda tratamientos"].map((text) => (
                <li key={text}>
                  <Icon name="close" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <div className="art">
            <Illustration name="guidance" />
          </div>
        </div>
      </section>

      <section className="why section" aria-labelledby="why">
        <div className="wrap grid">
          <div className="why-intro">
            <span className="label">Por qué importa</span>
            <h2 id="why" className="mt-3">
              Lo que un profesional puede hacer y un video no.
            </h2>
            <p className="small muted mt-3">Información educativa general, sin revisión profesional.</p>
          </div>
          <div className="why-list">
            {reasons.map(([icon, title, text]) => (
              <div key={title}>
                <Icon name={icon} />
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="resources section" aria-labelledby="res">
        <div className="wrap">
          <span className="label">Recursos institucionales</span>
          <h2 id="res" className="mt-3">
            Canales de orientación
          </h2>
          {/* B04: publication verified by the technical lead on 2026-12-09; operational availability NOT confirmed.
              Never add phone numbers, hours, prices or response times that are not published by the institution. */}
          <h3 className="refs-heading">En el INTEC</h3>
          <ul className="refs" aria-label="Recurso institucional del INTEC">
            <li className="ref">
              <Icon name="guide" />
              <span>
                <span className="t">OASIS — Descubrimiento Emocional</span>
                <br />
                <span className="m">
                  INTEC · Salud y bienestar. Según la página institucional, ofrece consulta psicológica para situaciones
                  emocionales personales y académicas, manejo del estrés y estrategias de adaptación, y un mecanismo para
                  solicitar el servicio. Para saber cómo solicitarlo y su disponibilidad, consulta la página oficial.
                </span>
              </span>
              <a
                className="small"
                href="https://oasis.intec.edu.do/salud-y-bienestar/descubrimiento-emocional"
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir OASIS <span className="sr-only">— Descubrimiento Emocional, INTEC (se abre en otra pestaña)</span>
                <Icon name="external" className="ext-icon" />
              </a>
            </li>
          </ul>
          <h3 className="refs-heading">A nivel nacional</h3>
          <ul className="refs" aria-label="Recurso nacional">
            <li className="ref">
              <Icon name="source" />
              <span>
                <span className="t">Línea 811 de salud mental (República Dominicana)</span>
                <br />
                <span className="m">
                  El Gobierno dominicano anunció el 9 de febrero de 2026 la transición a este servicio. No confirmamos su disponibilidad
                  actual ni su horario: verifica la información vigente en la fuente oficial. Puede que aún circulen
                  referencias al número anterior.
                </span>
              </span>
              <a
                className="small"
                href="https://presidencia.gob.do/noticias/presidente-abinader-encabeza-presentacion-de-avances-en-salud-mental-nivel-nacional-y-se"
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver anuncio oficial <span className="sr-only">de la línea 811 (se abre en otra pestaña)</span>
                <Icon name="external" className="ext-icon" />
              </a>
            </li>
          </ul>
          <p className="small muted mt-3">
            Información institucional verificada el 9 de diciembre de 2026. La publicación oficial de estos recursos está
            verificada; su funcionamiento actual no ha sido confirmado de forma independiente. VerificaMente es un
            prototipo académico: no es un servicio de salud ni de atención.
          </p>
          <div className="urgent" role="note">
            <Icon name="alert" />
            <div>
              <h3>Si es urgente</h3>
              <p className="mb-0">
                Si tú o alguien más está en peligro inmediato, contacta a los servicios de emergencia de tu localidad o
                acude al centro de salud más cercano.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
