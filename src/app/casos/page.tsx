import type { Metadata } from "next";
import Link from "next/link";
import { Tally } from "@/components/cases/status";
import { statusMeta, statusOrder } from "@/components/results/status";
import { Icon } from "@/components/ui/Icon";
import { Illustration } from "@/components/ui/Illustration";
import { analysisCases } from "@/content/cases";
import { resolveCase } from "@/lib/cases";
import { topicLabel } from "@/lib/evidence/public-sources";
import type { ClaimStatus } from "@/types/analysis";

export const metadata: Metadata = { title: "Casos de análisis" };

const meaning: Record<ClaimStatus, string> = {
  SUPPORTED: "Los criterios consultados sostienen la frase tal como está dicha.",
  PARTIAL: "Hay una parte respaldada, pero faltan matices o la frase va más lejos.",
  UNSUPPORTED: "La evidencia consultada la contradice o no permite sostenerla.",
  INSUFFICIENT_EVIDENCE: "El catálogo no alcanza para evaluarla. No significa que sea falsa.",
};

export default function CasesPage() {
  const topics = ["anxiety", "depression"] as const;
  return (
    <>
      <header className="page-intro">
        <div className="wrap grid">
          <div className="copy">
            <span className="label">Casos de análisis</span>
            <h1>
              Una publicación, <em>varias afirmaciones</em>.
            </h1>
            <p className="lead lead-52">
              {analysisCases.length} ejemplos ficticios, analizados frase por frase con las fuentes a la vista.
            </p>
            <p className="notice notice-wide">
              <Icon name="example" />
              <span>
                <strong>Demostraciones educativas preparadas.</strong> No son resultados generados en vivo y no tienen
                revisión profesional.
              </span>
            </p>
          </div>
          <div className="art">
            <Illustration name="verification" />
          </div>
        </div>
      </header>

      <section className="legend" aria-labelledby="legend-title">
        <div className="wrap">
          <h2 id="legend-title">Cómo leer las conclusiones</h2>
          <dl>
            {statusOrder.map((status) => {
              const meta = statusMeta[status];
              return (
                <div key={status}>
                  <dt className={`st-${meta.cls}`}>
                    <Icon name={meta.icon} />
                    {meta.label}
                  </dt>
                  <dd>{meaning[status]}</dd>
                </div>
              );
            })}
          </dl>
          <p className="small muted">
            Las opiniones, las experiencias personales y las invitaciones a compartir no se evalúan.
          </p>
        </div>
      </section>

      {topics.map((topic) => (
        <section className="case-group" aria-labelledby={`casos-${topic}`} key={topic}>
          <div className="wrap">
            <h2 id={`casos-${topic}`}>{topicLabel[topic]}</h2>
            <ol className="case-list">
              {analysisCases.map((entry, index) => {
                if (entry.topic !== topic) return null;
                const { summary } = resolveCase(entry);
                return (
                  <li key={entry.slug}>
                    <span className="case-num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="case-entry">
                      <span className="label plain">{entry.skill}</span>
                      <h3>
                        <Link href={`/casos/${entry.slug}`}>{entry.title}</Link>
                      </h3>
                      <p>{entry.summary}</p>
                    </div>
                    <div className="case-facts">
                      <span className="format">
                        <Icon name={entry.icon} />
                        {entry.format} · ficticio
                      </span>
                      <Tally summary={summary} />
                    </div>
                    <Icon name="arrow-right" className="icon case-go" />
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      ))}

      <section className="next-steps" aria-label="Seguir explorando">
        <div className="wrap">
          <p>¿De dónde salen estas conclusiones?</p>
          <Link className="btn secondary" href="/fuentes">
            Ver fuentes científicas <Icon name="arrow-right" className="icon icon-go" />
          </Link>
        </div>
      </section>
    </>
  );
}
