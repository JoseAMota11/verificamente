import "server-only";
import type { z } from "zod";
import type { SpanFailure } from "../analysis/claim-text.ts";
import type { EvidenceCriterion } from "../evidence/catalog";
import type { AnalyzeProgress, FailureReason } from "../../types/analysis";

export type StructuredAnalysisInput<Schema extends z.ZodObject> = {
  instructions: string;
  data: {
    sourceSegments: readonly { id: string; text: string }[];
    eligibleCriteria: readonly Pick<EvidenceCriterion, "id" | "topic" | "statement" | "explanation" | "limitations">[];
  };
  schema: Schema;
  signal?: AbortSignal;
};

type ProviderErrorCode = "SERVICE_UNAVAILABLE" | "ANALYSIS_TIMEOUT" | "ANALYSIS_CANCELLED" | "PROVIDER_ERROR" | "INPUT_TOO_LONG";
type ProviderFailure = "failed" | "refused" | "invalid_output";

/** Closed-vocabulary diagnostics. Never carries provider text, content, URLs or credentials. */
export type ProviderDetail = {
  category: string;
  spanFailure?: SpanFailure;
  quoteExistsElsewhere?: boolean;
  httpStatus?: number;
  finishReason?: string;
  errorName?: string;
  errorCode?: string;
  /** How long until the same request fits the limits. Absent when no reliable time is known. */
  retryAfterMs?: number;
  /** The limit that refused the request is a daily one. */
  dailyLimit?: true;
};

/** Lets one request wait for quota before its only dispatch. Times use `performance.now()`. */
export type QuotaHold = {
  /** Latest moment at which the provider request may start. */
  until: number;
  onProgress?: (progress: AnalyzeProgress) => void;
};

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly reason?: ProviderFailure;
  readonly detail?: ProviderDetail;

  constructor(code: ProviderErrorCode, reason?: ProviderFailure, detail?: ProviderDetail) {
    super(code);
    this.code = code;
    this.reason = reason;
    if (detail) Object.defineProperty(this, "detail", { value: detail, enumerable: false });
    this.name = "ProviderError";
  }
}

/** Explicit causes shared by the text and audiovisual paths. */
export function verificationProviderReason(error: ProviderError): FailureReason | undefined {
  if (error.detail?.category === "verification_input_too_large") return "verification_input_too_large";
  if (error.detail?.category === "verification_not_configured") return "live_not_configured";
  if (error.detail?.dailyLimit) return "provider_daily_limit";
  if (error.detail?.category === "local_quota" || error.detail?.httpStatus === 429) return "provider_rate_limited";
  if (error.detail?.httpStatus === 503) return "provider_unavailable";
}

const SAFE_NAMES = new Set(["ApiError", "TypeError", "AbortError", "TimeoutError", "Error", "SyntaxError", "RangeError", "DOMException"]);

/** Classify a failed provider call without reading any message text. */
export function transportDetail(error: unknown, guardTripped = false): ProviderDetail {
  const status = (error as { status?: unknown } | null)?.status;
  const httpStatus = typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599 ? status : undefined;
  const name = error instanceof Error && SAFE_NAMES.has(error.name) ? error.name : undefined;
  const cause = (error as { cause?: { code?: unknown } } | null)?.cause;
  const code = typeof cause?.code === "string" && /^[A-Z0-9_]{1,40}$/.test(cause.code) ? cause.code : undefined;
  return {
    category: guardTripped ? "transport_guard" : httpStatus ? "upstream_http" : "transport",
    ...(httpStatus ? { httpStatus } : {}),
    ...(name ? { errorName: name } : {}),
    ...(code ? { errorCode: code } : {}),
  };
}

/**
 * Build the provider error for a failed transport call. Upstream 429 and 503 mean the provider is temporarily
 * unavailable, which the user sees as the existing SERVICE_UNAVAILABLE contract. All other failures stay
 * PROVIDER_ERROR. No retry or fallback follows either.
 */
export function providerFailure(error: unknown, guardTripped = false): ProviderError {
  const detail = transportDetail(error, guardTripped);
  const unavailable = detail.httpStatus === 429 || detail.httpStatus === 503;
  return new ProviderError(unavailable ? "SERVICE_UNAVAILABLE" : "PROVIDER_ERROR", "failed", detail);
}
