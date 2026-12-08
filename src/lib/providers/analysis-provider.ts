import "server-only";
import type { z } from "zod";

export type StructuredAnalysisInput<Schema extends z.ZodObject> = {
  instructions: string;
  content: string;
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
