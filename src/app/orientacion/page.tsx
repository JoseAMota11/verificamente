import type { Metadata } from "next";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";

export const metadata: Metadata = { title: "Orientación" };

const reasons: Array<[IconName, string, string]> = [
  ["guide", "Te escucha a ti", "Considera tu historia y tu contexto, algo que ninguna publicación puede hacer."],
  ["contrast", "Ayuda a distinguir", "Puede ayudarte a entender cuándo una emoción cotidiana merece más atención."],
  ["source", "Se basa en evidencia", "Orienta con información respaldada, no con tendencias."],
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
            <p className="small muted mt-3">Textos provisionales, pendientes de revisión profesional.</p>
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
          {/* No institutional channel is confirmed yet (PROJECT_STATUS.md B04). Never show guessed contacts. */}
          <div className="pending">
            <Illustration name="empty-state" />
            <div>
              <h3>Estamos confirmando los canales disponibles</h3>
              <p className="mt-2">
                Solo publicaremos servicios de orientación cuya información haya sido verificada y autorizada. Mientras
                tanto, no mostramos contactos que podrían estar desactualizados.
              </p>
              <p className="small muted mb-0">Estado: pendiente de confirmación por el equipo académico.</p>
            </div>
          </div>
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
