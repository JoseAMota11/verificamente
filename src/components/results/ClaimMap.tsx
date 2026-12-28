import { Icon } from "@/components/ui/Icon";
import type { PublicAnalysisResult, ClaimStatus } from "@/types/analysis";
import { claimAnchor, formatPercent, statusMeta, statusOrder } from "./status";

const TILTS = [-24, 18, -10, 30, -16, 22, -30, 12];
const LANE_HEIGHT = 64;

function countFor(summary: PublicAnalysisResult["summary"], status: ClaimStatus): number {
  switch (status) {
    case "SUPPORTED":
      return summary.supported;
    case "PARTIAL":
      return summary.partial;
    case "UNSUPPORTED":
      return summary.unsupported;
    case "INSUFFICIENT_EVIDENCE":
      return summary.insufficientEvidence;
  }
}

/** Source-order column: each claim is a tilted fragment linked by a curve to its status lane. Decorative; lanes and table carry the information. */
function OrderColumn({ claims }: { claims: PublicAnalysisResult["claims"] }) {
  const rowHeight = claims.length <= 5 ? 50 : Math.max(28, 250 / claims.length);
  const height = Math.max(claims.length * rowHeight + 6, statusOrder.length * LANE_HEIGHT);
  return (
    <svg className="map-order" viewBox={`0 0 270 ${height}`} width="270" height={height} aria-hidden="true" focusable="false">
      {claims.map((claim, index) => {
        const y = 28 + index * rowHeight;
        const laneY = LANE_HEIGHT / 2 + statusOrder.indexOf(claim.status) * LANE_HEIGHT;
        const tilt = TILTS[index % TILTS.length];
        const meta = statusMeta[claim.status];
        const insufficient = claim.status === "INSUFFICIENT_EVIDENCE";
        return (
          <g key={claim.id}>
            <text x="6" y={y + 4} fontSize="13" fontWeight="600" fill="#565A5F" style={{ fontFamily: "var(--vm-font-sans)" }}>
              {index + 1}
            </text>
            <path
              d={`M84 ${y}C170 ${y} 180 ${laneY} 266 ${laneY}`}
              fill="none"
              stroke="#7D8085"
              strokeWidth="1.25"
              strokeDasharray={insufficient ? "3 4" : undefined}
            />
            {insufficient ? (
              <rect
                x="31"
                y={y - 4.5}
                width="44"
                height="9"
                rx="4.5"
                fill="none"
                stroke={meta.color}
                strokeWidth="1.6"
                strokeDasharray="3 2.5"
                transform={`rotate(${tilt} 53 ${y})`}
              />
            ) : (
              <rect x="30" y={y - 5.5} width="46" height="11" rx="5.5" fill={meta.color} transform={`rotate(${tilt} 53 ${y})`} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function ClaimMap({ result }: { result: PublicAnalysisResult }) {
  const { summary, claims } = result;
  const withOrder = summary.evaluatedClaims > 0;
  const numbered = claims.map((claim, index) => ({ claim, index }));

  return (
    <section className="claim-map" aria-labelledby="map-title">
      <h2 id="map-title">Mapa de afirmaciones</h2>
      <p className="small muted mt-2">
        Cada fragmento es una afirmación, numerada en el orden en que aparece, y ordenada según lo que dice la evidencia.
      </p>
      <div className={`map ${withOrder ? "with-order" : "lanes-only"}`}>
        {withOrder && <OrderColumn claims={claims} />}
        <ul className="lanes" aria-label="Afirmaciones por estado">
          {statusOrder.map((status) => {
            const meta = statusMeta[status];
            const items = numbered.filter(({ claim }) => claim.status === status);
            return (
              <li className="lane" key={status}>
                <span className={`lane-label st-${meta.cls}`}>
                  <Icon name={meta.icon} />
                  {meta.label}
                  <span className="count">
                    <span className="sr-only">: </span>
                    {countFor(summary, status)}
                  </span>
                </span>
                {items.length === 0 ? (
                  <span className="lane-frags small muted">Ninguna</span>
                ) : (
                  <span className="lane-frags">
                    {items.map(({ claim, index }) => (
                      <a key={claim.id} className={`frag-link st-${meta.cls}`} href={`#${claimAnchor(index)}`}>
                        <Icon name={meta.icon} className="bar" />
                        Afirmación {index + 1}
                      </a>
                    ))}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <details className="map-table">
        <summary>Ver el resumen como tabla</summary>
        <table className="data">
          <caption className="sr-only">Afirmaciones por estado</caption>
          <thead>
            <tr>
              <th scope="col">Estado</th>
              <th scope="col">Cantidad</th>
              <th scope="col">Afirmaciones</th>
            </tr>
          </thead>
          <tbody>
            {statusOrder.map((status) => (
              <tr key={status}>
                <td>{statusMeta[status].label}</td>
                <td>{countFor(summary, status)}</td>
                <td>
                  {numbered
                    .filter(({ claim }) => claim.status === status)
                    .map(({ index }) => index + 1)
                    .join(", ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td>{summary.totalClaims}</td>
              <td>
                Evaluadas: {summary.evaluatedClaims} · Sin respaldo: {formatPercent(summary.unsupportedPercentage)} ·
                Cobertura: {formatPercent(summary.coveragePercentage)}
              </td>
            </tr>
          </tfoot>
        </table>
      </details>
    </section>
  );
}
