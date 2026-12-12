import { z } from "zod";
import { conditions, interventions, links, type Capability } from "../evidence/capabilities.ts";
import { ProviderError } from "../providers/analysis-provider.ts";
import { explanations, partialComponents, providerOutputSchema } from "./verify-content.ts";

const baseClaim = providerOutputSchema.shape.claims.element;
const partSchema = z.strictObject({
  condition: z.enum([...conditions, "other"]),
  reach: z.enum(["limited", "unmarked", "universal", "exclusion"]),
  link: z.enum([...links, "cause", "mechanism", "belief_content"]),
  intervention: z.enum(["none", ...interventions, "other"]),
  figure: z.boolean(),
  guarantee: z.boolean(),
  criterionIds: baseClaim.shape.criterionIds,
});
export const s2OutputSchema = providerOutputSchema.extend({
  claims: z.array(z.strictObject({
    ...baseClaim.pick({ originalText: true, segmentIds: true, topic: true }).shape,
    parts: z.array(partSchema).min(1).max(4),
    status: baseClaim.shape.status,
    explanation: baseClaim.shape.explanation,
  })),
});

export type S2Claim = z.output<typeof s2OutputSchema>["claims"][number];
type Part = S2Claim["parts"][number];
type Criterion = { topic: string };
type Reason = "population_scope" | "manifestation_reach" | "causal_strength" | "mechanism"
  | "categorical_exclusion" | "intervention_scope" | "figure" | "guarantee" | "unlicensed_relationship" | "belief_endorsement" | "missing_criterion";
type Fit = { level: "full" | "narrow" | "none"; reasons: Reason[]; applicable: boolean };

const scope: Partial<Record<Part["condition"], readonly Part["condition"][]>> = {
  anxiety: ["anxiety_disorders", "gad"],
  anxiety_disorders: ["gad"],
};

function compare(part: Part, capability: Capability): Fit {
  const exactCondition = capability.conditions.some((condition) => condition === part.condition);
  const narrowerCondition = capability.conditions.some((condition) => scope[part.condition]?.includes(condition));
  const exactLink = capability.links.some((link) => link === part.link);
  const weakerLink = part.link === "cause" && capability.links.includes("contributes");
  const exactIntervention = part.intervention === "none"
    || capability.interventions.some((intervention) => intervention === part.intervention);
  const narrowerIntervention = part.intervention === "psychological_therapy" && capability.interventions.includes("cbt");
  const population = !exactCondition;
  const reach = part.reach === "universal" || (part.reach === "unmarked" && capability.certainty === "possible");
  const exclusion = part.reach === "exclusion";
  const unlicensedFigure = part.figure && !capability.figure;
  const unlicensedLink = !exactLink && !weakerLink;
  const unrelatedIntervention = !exactIntervention && !narrowerIntervention;
  const reasons: Reason[] = [];
  if (population) reasons.push("population_scope");
  if (reach) reasons.push("manifestation_reach");
  if (exclusion) reasons.push("categorical_exclusion");
  if (!exactIntervention) reasons.push("intervention_scope");
  if (unlicensedFigure) reasons.push("figure");
  if (part.guarantee) reasons.push("guarantee");
  if (!exactLink) reasons.push(part.link === "cause" ? "causal_strength" : part.link === "mechanism" ? "mechanism"
    : part.link === "belief_content" ? "belief_endorsement" : "unlicensed_relationship");

  const samePopulation = exactCondition || narrowerCondition;
  const none = !samePopulation || unlicensedLink || unrelatedIntervention || unlicensedFigure || part.guarantee || exclusion;
  // Related evidence can document a narrower scope or a missing qualification even when it cannot support the part.
  const applicable = samePopulation && !unlicensedLink && !unrelatedIntervention;
  return { level: none ? "none" : reasons.length ? "narrow" : "full", reasons, applicable };
}

const strength = { none: 0, narrow: 1, full: 2 };
function bestFit(fits: readonly Fit[]): Fit {
  return fits.reduce<Fit | undefined>((best, current) => !best || strength[current.level] > strength[best.level]
    || (current.level === best.level && current.reasons.length < best.reasons.length) ? current : best, undefined)
    ?? { level: "none", reasons: ["missing_criterion"], applicable: false };
}

type FinalClaim = Omit<S2Claim, "parts" | "explanation"> & {
  explanation: S2Claim["explanation"] | "partial_components";
  criterionIds: string[];
};

export type ClaimDecision = {
  proposedStatus: S2Claim["status"];
  finalStatus: S2Claim["status"];
  downgraded: boolean;
  reasons: Reason[];
  criterionIds: string[];
};

const outputError = (category: string) => new ProviderError("PROVIDER_ERROR", "invalid_output", { category });
export function safeguardClaim(
  { parts, ...claim }: S2Claim, sent: ReadonlyMap<string, Criterion>, capabilities: ReadonlyMap<string, Capability>,
): { claim: FinalClaim; decision: ClaimDecision; publicExplanation?: string } {
  const criterionIds = [...new Set(parts.flatMap((part) => part.criterionIds))];
  if (parts.some((part) => new Set(part.criterionIds).size !== part.criterionIds.length)) {
    throw outputError("criterion_duplicate");
  }
  if (explanations[claim.explanation].status !== claim.status
    || (claim.explanation === "no_applicable_evidence" ? criterionIds.length > 0
      : claim.explanation !== "insufficient_context" && criterionIds.length === 0)) {
    throw outputError("status_explanation");
  }
  for (const id of criterionIds) {
    const criterion = sent.get(id);
    if (!criterion) throw outputError("criterion_unknown");
    if (criterion.topic !== claim.topic) throw outputError("criterion_topic");
    if (!capabilities.has(id)) throw new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "catalog_capability_integrity" });
  }
  const applicable = new Set<string>();
  const fits = parts.map((part) => bestFit(part.criterionIds.map((id) => {
    const fit = compare(part, capabilities.get(id)!);
    if (fit.applicable) applicable.add(id);
    return fit;
  })));
  const reasons = [...new Set(fits.flatMap((fit) => fit.reasons))];
  const references = criterionIds.filter((id) => applicable.has(id));

  const final = (
    status: FinalClaim["status"], explanation: FinalClaim["explanation"], publicExplanation?: string,
  ) => ({
    claim: { ...claim, status, explanation, criterionIds: references },
    decision: {
      proposedStatus: claim.status, finalStatus: status, downgraded: status !== claim.status,
      reasons: status === claim.status ? [] : reasons, criterionIds: references,
    },
    publicExplanation,
  });
  const noApplicableEvidence = () => final("INSUFFICIENT_EVIDENCE", "no_applicable_evidence",
    "La demostración no pudo citar un criterio aplicable para evaluar esta afirmación.");

  if (claim.status === "INSUFFICIENT_EVIDENCE") {
    if (claim.explanation === "insufficient_evidence" && references.length === 0) return noApplicableEvidence();
    return final(claim.status, claim.explanation);
  }
  if (references.length === 0) return noApplicableEvidence();
  if (claim.status === "UNSUPPORTED") return final(claim.status, claim.explanation);

  const unmatched = fits.some(({ level }) => level === "none");
  const fullySupportedComponent = fits.some(({ level }) => level === "full");
  const unestablishedMainRelation = parts.some(({ link }, index) => fits[index].level === "none"
    && (link === "cause" || link === "mechanism" || link === "belief_content"));
  if (unestablishedMainRelation || (unmatched && !fullySupportedComponent)) {
    return final("INSUFFICIENT_EVIDENCE", "insufficient_evidence",
      "Los criterios citados no aportan evidencia suficiente para evaluar la afirmación tal como se presenta.");
  }
  if (claim.status === "PARTIAL" || fits.every(({ level }) => level === "full")) return final(claim.status, claim.explanation);
  if (unmatched) return final("PARTIAL", "partial_components", partialComponents.text);
  if (reasons.includes("causal_strength")) {
    return final("PARTIAL", "missing_qualification",
      "Los criterios respaldan una relación de riesgo o contribución, sin establecer la causa afirmada.");
  }
  if (reasons.includes("intervention_scope")) {
    return final("PARTIAL", "overgeneralized_scope",
      "Los criterios respaldan una intervención más específica que la descrita en la afirmación.");
  }
  return final("PARTIAL", "overgeneralized_scope",
    "Los criterios respaldan la afirmación con un alcance más limitado que el presentado.");
}
