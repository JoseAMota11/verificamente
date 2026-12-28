import "server-only";
import type { FailureReason } from "../../types/analysis";

/** Sanitized acquisition outcomes. They never carry provider text, URLs or file paths. */
export type MediaFailure =
  "denied" | "unavailable" | "too_large" | "too_long" | "unsupported_format" | "missing_audio" | "invalid_media" | "timeout" | "failed";

/** Closed-vocabulary diagnostics from the acquisition tool. Never contains URLs, paths or tool text. */
export const DENIAL_TRIGGERS = ["path", "title", "form"] as const;
export const DENIAL_STEPS = ["home", "ruling", "publication"] as const;
export type MediaDetail = {
  status?: string; denialKind?: string; httpStatus?: number; exitCode?: number | null;
  denialTrigger?: (typeof DENIAL_TRIGGERS)[number]; denialStep?: (typeof DENIAL_STEPS)[number];
};

export class MediaAcquisitionError extends Error {
  readonly kind: MediaFailure;
  readonly detail?: MediaDetail;

  constructor(kind: MediaFailure, detail?: MediaDetail) {
    super(kind);
    this.kind = kind;
    this.detail = detail;
    this.name = "MediaAcquisitionError";
  }
}

type LiveMediaCode =
  "CONTENT_UNAVAILABLE" | "INPUT_TOO_LONG" | "RATE_LIMITED" | "PROVIDER_ERROR" | "SERVICE_UNAVAILABLE" | "ANALYSIS_TIMEOUT";

/** Maps directly to an existing `AnalyzeError` code. */
export class LiveMediaError extends Error {
  readonly code: LiveMediaCode;
  readonly category?: string;
  /** Public cause, when it is confirmed. */
  readonly reason?: FailureReason;
  /** Set only when the wait is known. */
  readonly retryAfterMs?: number;

  constructor(code: LiveMediaCode, category?: string, reason?: FailureReason, retryAfterMs?: number) {
    super(code);
    this.code = code;
    this.category = category;
    this.reason = reason;
    this.retryAfterMs = retryAfterMs;
    this.name = "LiveMediaError";
  }
}
