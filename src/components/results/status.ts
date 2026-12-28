import type { IconName } from "@/components/ui/Icon";
import type { ClaimStatus, UnsupportedReason } from "@/types/analysis";

/** Lane order of the claim map and the summary table. */
export const statusOrder: ClaimStatus[] = ["SUPPORTED", "PARTIAL", "UNSUPPORTED", "INSUFFICIENT_EVIDENCE"];

export const statusMeta: Record<ClaimStatus, { label: string; icon: IconName; cls: string; color: string }> = {
  SUPPORTED: { label: "Respaldada", icon: "st-supported", cls: "supported", color: "#1D6B4F" },
  PARTIAL: { label: "Parcialmente respaldada", icon: "st-partial", cls: "partial", color: "#7D5200" },
  UNSUPPORTED: { label: "Sin respaldo", icon: "st-unsupported", cls: "unsupported", color: "#5B3A94" },
  INSUFFICIENT_EVIDENCE: { label: "Evidencia insuficiente", icon: "st-insufficient", cls: "insufficient", color: "#465A6B" },
};

export const unsupportedReasonLabel: Record<UnsupportedReason, string> = {
  contradicted: "Contradicha por la evidencia consultada",
  not_supported_by_consulted_evidence: "No respaldada por la evidencia consultada",
};

const percentFormat = new Intl.NumberFormat("es", { maximumFractionDigits: 1 });

/** One decimal, integer when whole (EVIDENCE_METHODOLOGY.md §5). Null displays as N/D. */
export function formatPercent(value: number | null): string {
  return value === null ? "N/D" : `${percentFormat.format(value)} %`;
}

export function formatPercentNumber(value: number): string {
  return percentFormat.format(value);
}

export const claimAnchor = (index: number) => `afirmacion-${index + 1}`;
