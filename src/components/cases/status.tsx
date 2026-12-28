import { statusMeta, statusOrder } from "@/components/results/status";
import { Icon } from "@/components/ui/Icon";
import type { AnalysisSummary, ClaimStatus } from "@/types/analysis";

export function StatusChip({ status }: { status: ClaimStatus }) {
  const meta = statusMeta[status];
  return (
    <span className={`status-chip ${meta.cls}`}>
      <Icon name={meta.icon} />
      {meta.label}
    </span>
  );
}

const countOf: Record<ClaimStatus, keyof AnalysisSummary> = {
  SUPPORTED: "supported",
  PARTIAL: "partial",
  UNSUPPORTED: "unsupported",
  INSUFFICIENT_EVIDENCE: "insufficientEvidence",
};

/** Spanish wording after a count, as [one, several]. */
const counted: Record<ClaimStatus, readonly [string, string]> = {
  SUPPORTED: ["respaldada", "respaldadas"],
  PARTIAL: ["parcialmente respaldada", "parcialmente respaldadas"],
  UNSUPPORTED: ["sin respaldo", "sin respaldo"],
  INSUFFICIENT_EVIDENCE: ["con evidencia insuficiente", "con evidencia insuficiente"],
};

/** Counts per conclusion. Deliberately no percentage: a case is not true or false as a whole. */
export function Tally({ summary }: { summary: AnalysisSummary }) {
  return (
    <ul className="tally" aria-label="Conclusiones por afirmación">
      {statusOrder.map((status) => {
        const count = summary[countOf[status]] as number;
        if (count === 0) return null;
        const meta = statusMeta[status];
        return (
          <li key={status} className={`st-${meta.cls}`}>
            <Icon name={meta.icon} />
            <span>
              <b>{count}</b> {counted[status][count === 1 ? 0 : 1]}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
