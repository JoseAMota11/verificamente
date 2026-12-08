import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="wrap grid">
          <div className="hero-copy">
            <span className="label">Ansiedad y depresión en redes sociales</span>
            <h1 className="display">
              Que lo veas en <span className="hero-underline">redes</span> no significa que sea <em>verdad</em>.
            </h1>
            <p className="lead">
              VerificaMente identifica afirmaciones sobre ansiedad y depresión en videos y mensajes, y las contrasta con
              criterios basados en fuentes científicas.
            </p>
            <div className="cta-row">
              <Link className="btn" href="/verificar">
                Verificar un contenido <Icon name="arrow-right" className="icon icon-go" />
              </Link>
              <Link href="/aprender">Primero, aprender lo básico</Link>
            </div>
            <div className="sources-row">
              <span>Pensado para contenido de</span>
              <span className="chip-platform">
                <Icon name="video-vertical" />
                TikTok
              </span>
              <span className="chip-platform">
                <Icon name="video-square" />
                Instagram
              </span>
              <span className="chip-platform">
                <Icon name="message" />
                WhatsApp
              </span>
            </div>
          </div>
          <figure className="hero-art">
            <Illustration name="hero" />
            <figcaption className="figcap">
              <b>fig. 1</b> Del ruido a la claridad: de publicaciones sueltas a afirmaciones con fuente.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="journey section" aria-labelledby="j-title">
        <div className="wrap grid">
          <div className="journey-head">
            <span className="label">Cómo funciona</span>
            <h2 id="j-title" className="mt-3">
              Tres pasos para pasar del <em>ruido</em> a la claridad.
            </h2>
          </div>
          <div className="journey-line">
            <svg className="path" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true">
              <path
                d="M10 44C40 4 70 70 40 54S60 10 90 30s30 40 60 10 40-20 70 4 50 12 80-4c60-22 120 20 180 0s120-10 180 0h530"
                fill="none"
                stroke="#123B38"
                strokeWidth="2.5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <ol className="steps">
              <li className="step">
                <span className="num" aria-hidden="true">01</span>
                <h3>
                  <Icon name="introduce" />
                  Introduce
                </h3>
                <p>
                  Pega el enlace de un video de TikTok o Instagram, o el texto de un mensaje de WhatsApp. También puedes
                  elegir un ejemplo preparado.
                </p>
              </li>
              <li className="step">
                <span className="num" aria-hidden="true">02</span>
                <h3>
                  <Icon name="contrast" />
                  Contrasta
                </h3>
                <p>
                  Separamos las afirmaciones verificables y las comparamos con un catálogo de criterios basados en
                  fuentes científicas.
                </p>
              </li>
              <li className="step">
                <span className="num" aria-hidden="true">03</span>
                <h3>
                  <Icon name="understand" />
                  Comprende
                </h3>
                <p>Ves qué tiene respaldo, qué no y qué no se puede evaluar, con una explicación y sus fuentes.</p>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className="scope section" aria-labelledby="s-title">
        <div className="wrap grid">
          <div className="scope-intro">
            <span className="label">Lo que hace y lo que no</span>
            <h2 id="s-title" className="my-head">
              Evalúa la información, <em>no a las personas</em>.
            </h2>
            <p className="muted">Es una herramienta educativa para pensar con más calma lo que circula en redes.</p>
          </div>
          <div className="scope-list">
            <div className="yes">
              <h3>Sí hace</h3>
              <ul>
                {[
                  "Identifica afirmaciones verificables sobre ansiedad y depresión.",
                  "Las compara con criterios basados en fuentes científicas.",
                  "Explica cada resultado y muestra sus fuentes.",
                  "Avisa cuando la evidencia no alcanza para evaluar.",
                ].map((text) => (
                  <li key={text}>
                    <Icon name="st-supported" className="" />
                    {text}
                  </li>
                ))}
              </ul>
            </div>
            <div className="no">
              <h3>No hace</h3>
              <ul>
                {[
                  "No diagnostica ni evalúa tu salud.",
                  "No reemplaza la orientación de un profesional.",
                  "No guarda lo que escribes.",
                  "No inventa resultados para enlaces que no conoce.",
                ].map((text) => (
                  <li key={text}>
                    <Icon name="close" className="" />
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="doors" aria-label="Seguir explorando">
        <div className="wrap grid">
          <Link className="door learn" href="/aprender">
            <div>
              <span className="label">Aprender</span>
              <h2 className="mt-3">Tres lecturas breves y una guía práctica</h2>
              <ol>
                <li>Ansiedad</li>
                <li>Depresión</li>
                <li>Los límites del autodiagnóstico</li>
              </ol>
              <p className="more mt-5">
                Ir a Aprender <Icon name="arrow-right" />
              </p>
            </div>
            <Illustration name="anxiety" />
          </Link>
          <Link className="door guide" href="/orientacion">
            <Illustration name="guidance" className="door-art-guide" />
            <div>
              <span className="label">Orientación</span>
              <h2 className="door-h2">Si un tema te afecta, hablarlo ayuda.</h2>
              <p>Por qué y cómo buscar orientación profesional.</p>
              <p className="more">
                Ver orientación <Icon name="arrow-right" />
              </p>
            </div>
          </Link>
        </div>
      </section>
    </>
  );
}
