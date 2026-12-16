import Link from "next/link";
import { claimAnchor, statusMeta } from "@/components/results/status";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";
import { analysisCases } from "@/content/cases";

const patterns: Array<{ title: string; text: string; slug: string; link: string }> = [
  {
    title: "Lo común se convierte en diagnóstico",
    text: "Una experiencia que casi cualquiera reconoce se presenta como prueba de que tienes un trastorno.",
    slug: "ansiedad-cotidiana",
    link: "Ver el caso sobre ansiedad",
  },
  {
    title: "Aparecen curas y soluciones al instante",
    text: "Un remedio o una técnica se anuncia como definitivo, con más certeza de la que la evidencia permite.",
    slug: "manzanilla",
    link: "Ver el caso de la manzanilla",
  },
  {
    title: "Todo se explica con una sola causa",
    text: "Un problema complejo se reduce a una frase corta, fácil de recordar y de compartir.",
    slug: "una-sola-causa",
    link: "Ver el caso sobre depresión",
  },
];

const steps: Array<{ icon: IconName; title: string; text: string }> = [
  { icon: "introduce", title: "Introduce", text: "Se parte de un contenido y se separa cada afirmación que se pueda comprobar." },
  { icon: "contrast", title: "Contrasta", text: "Cada frase se compara con criterios redactados a partir de fuentes de salud." },
  { icon: "understand", title: "Comprende", text: "Ves la conclusión, por qué, la fuente y lo que no se puede concluir." },
];

/** The flagship case, previewed with its own statements so the homepage cannot drift from it. */
function CasePreview() {
  const featured = analysisCases[0];
  let number = 0;
  return (
    <figure className="post">
      <figcaption>
        <Icon name={featured.icon} />
        {featured.format} · texto ficticio
      </figcaption>
      <p className="post-text">
        {featured.segments.map((segment) => {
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
              <Link className={`frag st-${statusMeta[segment.status].cls}`} href={`/casos/${featured.slug}#${claimAnchor(index)}`}>
                {segment.text}
                <sup>
                  <span className="sr-only"> (afirmación </span>
                  {index + 1}
                  <span className="sr-only">: {statusMeta[segment.status].label})</span>
                </sup>
              </Link>{" "}
            </span>
          );
        })}
      </p>
    </figure>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="wrap grid">
          <div className="hero-copy">
            <span className="label">Proyecto académico del INTEC · Salud mental en redes</span>
            <h1 className="display">
              Que lo veas en <span className="hero-underline">redes</span> no significa que sea <em>verdad</em>.
            </h1>
            <p className="lead">
              VerificaMente enseña a contrastar afirmaciones sobre ansiedad y depresión con fuentes científicas, frase
              por frase.
            </p>
            <div className="cta-row">
              <Link className="btn" href="/casos">
                Explorar casos de análisis <Icon name="arrow-right" className="icon icon-go" />
              </Link>
              <Link className="btn secondary" href="/fuentes">
                <Icon name="source" />
                Ver fuentes científicas
              </Link>
            </div>
            <p className="hero-status">
              Prototipo educativo. Los casos están preparados de antemano; la verificación automática sigue en desarrollo.
            </p>
          </div>
          <figure className="hero-art">
            <Illustration name="hero" />
            <figcaption className="figcap">
              <b>fig. 1</b> Del ruido a la claridad: de publicaciones sueltas a afirmaciones con fuente.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="problem section" aria-labelledby="p-title">
        <div className="wrap grid">
          <div className="problem-head">
            <span className="label">El problema</span>
            <h2 id="p-title">
              En salud mental, sonar seguro <em>no es tener razón</em>.
            </h2>
            <p>
              Videos y mensajes reenviados pueden mezclar datos correctos, exageraciones y experiencias personales.
              Separarlos cuesta, sobre todo cuando lo que dicen se parece a lo que uno siente.
            </p>
          </div>
          <ol className="patterns">
            {patterns.map((pattern) => (
              <li key={pattern.slug}>
                <h3>{pattern.title}</h3>
                <p>{pattern.text}</p>
                <Link href={`/casos/${pattern.slug}`}>{pattern.link}</Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="journey section" aria-labelledby="j-title">
        <div className="wrap grid">
          <div className="journey-head">
            <span className="label">Cómo contrastamos</span>
            <h2 id="j-title" className="mt-3">
              Tres pasos para pasar del <em>ruido</em> a la claridad.
            </h2>
          </div>
          <div className="journey-line">
            <svg className="path" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true">
              <path
                d="M10 44C40 4 70 70 40 54S60 10 90 30s30 40 60 10 40-20 70 4 50 12 80-4c60-22 120 20 180 0s120-10 180 0h530"
                fill="none"
                stroke="#93070A"
                strokeWidth="2.5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <ol className="steps">
              {steps.map((step, index) => (
                <li className="step" key={step.title}>
                  <span className="num" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <h3>
                    <Icon name={step.icon} />
                    {step.title}
                  </h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="preview section" aria-labelledby="v-title">
        <div className="wrap grid">
          <div className="preview-copy">
            <span className="label">Un ejemplo</span>
            <h2 id="v-title">
              Una publicación rara vez es <em>del todo</em> cierta o falsa.
            </h2>
            <p>
              Aquí cada frase subrayada recibe su propia conclusión: puede tener respaldo, exagerar, contradecir la
              evidencia o quedar sin respuesta.
            </p>
            <Link className="btn secondary" href={`/casos/${analysisCases[0].slug}`}>
              Ver el análisis completo <Icon name="arrow-right" className="icon icon-go" />
            </Link>
          </div>
          <CasePreview />
        </div>
      </section>

      <section className="scope section" aria-labelledby="s-title">
        <div className="wrap grid">
          <div className="scope-intro">
            <span className="label">Propósito y límites</span>
            <h2 id="s-title" className="my-head">
              Evalúa la información, <em>no a las personas</em>.
            </h2>
            <p className="muted">Es un proyecto educativo para pensar con más calma lo que circula en redes.</p>
            <Link href="/verificar">Ver el estado de la verificación automática</Link>
          </div>
          <div className="scope-list">
            <div className="yes">
              <h3>Hoy puedes</h3>
              <ul>
                {[
                  "Recorrer casos preparados, afirmación por afirmación.",
                  "Abrir las fuentes detrás de cada conclusión.",
                  "Ver cuándo la evidencia no alcanza para evaluar.",
                  "Aprender a revisar una publicación antes de compartirla.",
                ].map((text) => (
                  <li key={text}>
                    <Icon name="arrow-right" className="" />
                    {text}
                  </li>
                ))}
              </ul>
            </div>
            <div className="no">
              <h3>Límites actuales</h3>
              <ul>
                {[
                  "La verificación automática de contenido nuevo todavía no está lista para el público.",
                  "Los criterios son borradores sin revisión profesional.",
                  "Solo cubre ansiedad y depresión, con un catálogo pequeño.",
                  "No diagnostica ni reemplaza la orientación de un profesional.",
                ].map((text) => (
                  <li key={text}>
                    <Icon name="info" className="" />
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
              <span className="label">Aprende</span>
              <h2 className="mt-3">Tres lecturas breves y una guía práctica</h2>
              <ol>
                <li>Ansiedad</li>
                <li>Depresión</li>
                <li>Los límites del autodiagnóstico</li>
              </ol>
              <p className="more mt-5">
                Ir a Aprende <Icon name="arrow-right" />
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
