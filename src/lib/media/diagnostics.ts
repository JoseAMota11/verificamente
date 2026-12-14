import "server-only";
import { REPEATED_OCCURRENCE_CATEGORY, SPAN_FAILURES } from "../analysis/claim-text";
import { ProviderError } from "../providers/analysis-provider";
import { DENIAL_STEPS, DENIAL_TRIGGERS, LiveMediaError, MediaAcquisitionError } from "./errors";

export type DiagnosticStage = "provider_selection" | "acquisition" | "codec_check" | "transcription" | "remote_media" | "normalization" | "verification";

const TOKEN = /^[A-Za-z0-9_]{1,40}$/;
const SAFE_NAMES = new Set(["TypeError", "SyntaxError", "RangeError", "Error", "AbortError", "TimeoutError", "DOMException", "ZodError"]);

/** Closed set of aggregate counters. Only non-negative integers under these names are ever logged. */
export type DiagnosticCounts = Partial<Record<
  "originalSegments" | "normalizedChars" | "sourceSegments" | "proposedClaims" | "validatedClaims" | "evaluatedClaims" | "insufficientClaims",
  number
>>;
const COUNT_KEYS = ["originalSegments", "normalizedChars", "sourceSegments", "proposedClaims", "validatedClaims", "evaluatedClaims", "insufficientClaims"] as const;

const token = (value: unknown) => (typeof value === "string" && TOKEN.test(value) ? value : undefined);
const integer = (value: unknown) => (typeof value === "number" && Number.isInteger(value) ? value : undefined);

const member = (allowed: readonly string[], value: unknown) =>
  (typeof value === "string" && allowed.includes(value) ? value : undefined);

const numbers = (counts: DiagnosticCounts) => Object.fromEntries(
  COUNT_KEYS.flatMap((key) => Number.isInteger(counts[key]) && counts[key]! >= 0 ? [[key, counts[key]]] : []),
);

function describe(stage: DiagnosticStage, error: unknown): Record<string, unknown> {
  if (error instanceof MediaAcquisitionError) {
    const { status, denialKind, denialTrigger, denialStep, httpStatus, exitCode } = error.detail ?? {};
    return { error: "acquisition", category: error.kind, toolStatus: token(status), denialKind: token(denialKind),
      denialTrigger: member(DENIAL_TRIGGERS, denialTrigger), denialStep: member(DENIAL_STEPS, denialStep),
      httpStatus: integer(httpStatus), exitCode: integer(exitCode) };
  }
  if (error instanceof LiveMediaError) return { error: "live_media", code: error.code, category: token(error.category) };
  if (error instanceof ProviderError) {
    const { category, httpStatus, finishReason, errorName, errorCode, spanFailure, quoteExistsElsewhere } = error.detail ?? {};
    const validSpanFailure = stage === "verification" && error.code === "PROVIDER_ERROR" && error.reason === "invalid_output"
      && category === "span_unresolved" && spanFailure !== undefined && SPAN_FAILURES.includes(spanFailure);
    return {
      error: "provider", code: error.code, reason: error.reason,
      category: category === REPEATED_OCCURRENCE_CATEGORY ? category : token(category),
      httpStatus: integer(httpStatus), finishReason: token(finishReason), errorName: token(errorName), errorCode: token(errorCode),
      spanFailure: validSpanFailure ? spanFailure : undefined,
      quoteExistsElsewhere: validSpanFailure && spanFailure === "no_literal_match" && typeof quoteExistsElsewhere === "boolean"
        ? quoteExistsElsewhere : undefined,
    };
  }
  return { error: "unexpected", errorName: error instanceof Error && SAFE_NAMES.has(error.name) ? error.name : "other" };
}

/**
 * One sanitized line per live stage for the local server console. Every value comes from a closed
 * vocabulary or is a validated token or a non-negative integer count. No keys, URLs, media, transcripts, claim text or
 * provider messages are ever read.
 */
export function diagnose(stage: DiagnosticStage, startedAt: number, error?: unknown, counts: DiagnosticCounts = {}) {
  const entry = {
    event: "live_media", stage, outcome: error === undefined ? "ok" : "failed",
    ms: Math.round(performance.now() - startedAt), ...numbers(counts), ...(error === undefined ? {} : describe(stage, error)),
  };
  const clean = Object.fromEntries(Object.entries(entry).filter(([, value]) => value !== undefined));
  console.warn(`[live-media] ${JSON.stringify(clean)}`);
}
