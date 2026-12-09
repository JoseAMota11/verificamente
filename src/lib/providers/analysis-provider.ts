import "server-only";
import type { z } from "zod";
import type { EvidenceCriterion } from "../evidence/catalog";

export type StructuredAnalysisInput<Schema extends z.ZodObject> = {
  instructions: string;
  data: {
    sourceSegments: readonly { id: string; text: string }[];
    eligibleCriteria: readonly Pick<EvidenceCriterion, "id" | "topic" | "statement" | "explanation" | "limitations">[];
  };
  schema: Schema;
  signal?: AbortSignal;
};

type ProviderErrorCode = "SERVICE_UNAVAILABLE" | "ANALYSIS_TIMEOUT" | "ANALYSIS_CANCELLED" | "PROVIDER_ERROR";
type ProviderFailure = "failed" | "refused" | "invalid_output";

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly reason?: ProviderFailure;

  constructor(code: ProviderErrorCode, reason?: ProviderFailure) {
    super(code);
    this.code = code;
    this.reason = reason;
    this.name = "ProviderError";
  }
}
