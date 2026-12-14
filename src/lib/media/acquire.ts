import "server-only";
import { spawn } from "node:child_process";
import { join, resolve } from "node:path";
import { z } from "zod";
import type { TranscriptionProviderName } from "../../types/analysis";
import { DENIAL_STEPS, DENIAL_TRIGGERS, MediaAcquisitionError } from "./errors";
import { ACQUISITION_DEADLINE_MS, GEMINI_MAX_MEDIA_BYTES, MAX_MEDIA_BYTES } from "./limits";
import { openMediaFile, validateMediaDuration } from "./media-file";

export { ACQUISITION_DEADLINE_MS, MAX_MEDIA_BYTES };
const MAX_REPORT_BYTES = 16 * 1024;

export type MediaTrack = { type: string; codec: string };
export type AcquiredMedia = { path: string; durationSeconds: number; tracks: readonly MediaTrack[] };
export type AcquisitionCommand = { executable: string; args: readonly string[]; env: Record<string, string> };
export type CommandFactory = (canonicalUrl: string, scratch: string, provider: TranscriptionProviderName) => AcquisitionCommand;
export type MediaAcquirer = (
  canonicalUrl: string, signal: AbortSignal, scratch: string, provider: TranscriptionProviderName,
) => Promise<AcquiredMedia>;

const reportSchema = z.object({
  status: z.string(),
  verified_duration_seconds: z.number().finite().nullable().optional(),
  denial_kind: z.enum(["http_denial", "login_required", "challenge", "access_interstitial", "other_restriction"]).optional(),
  http_status: z.number().int().min(100).max(599).optional(),
  // Diagnostics only: an unexpected value is dropped, so it can never change how the outcome is classified.
  denial_trigger: z.enum(DENIAL_TRIGGERS).optional().catch(undefined),
  denial_step: z.enum(DENIAL_STEPS).optional().catch(undefined),
  verified_tracks: z.array(z.object({ type: z.string().nullable(), codec: z.string().nullable() })).optional(),
});

/** Fixed executables, argument array, no shell and no inherited environment. */
export const pythonCommand: CommandFactory = (canonicalUrl, scratch, provider) => ({
  executable: "/usr/bin/python3",
  args: ["-IB", resolve(process.cwd(), "tools/media-acquisition/acquire.py"),
    "instagram", canonicalUrl, "--scratch-dir", scratch, "--probe", ...(provider === "gemini" ? ["--gemini"] : [])],
  env: { PATH: "/usr/bin:/bin", HOME: scratch, LC_ALL: "C" },
});

const failures = {
  access_denied: "denied", too_large: "too_large", too_long: "too_long", no_combined_mp4: "unsupported_format",
  no_media: "unavailable", invalid_mp4: "invalid_media", invalid_media: "invalid_media",
  timeout: "timeout", acquisition_failed: "failed", egress_blocked: "failed",
} as const;

export type Outcome = { code: number | null; stdout: Buffer; overflow: boolean; aborted: boolean; expired: boolean };

export function runChild(
  command: AcquisitionCommand, scratch: string, signal: AbortSignal, deadlineMs: number, maxStdoutBytes = MAX_REPORT_BYTES,
): Promise<Outcome> {
  return new Promise((done) => {
    if (signal.aborted) {
      done({ code: null, stdout: Buffer.alloc(0), overflow: false, aborted: true, expired: false });
      return;
    }
    const state = { aborted: false, expired: false, overflow: false };
    const chunks: Buffer[] = [];
    let size = 0;
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(command.executable, [...command.args], {
        cwd: scratch, env: command.env as NodeJS.ProcessEnv, shell: false, detached: true, stdio: ["ignore", "pipe", "ignore"],
      });
    } catch {
      done({ code: null, stdout: Buffer.alloc(0), overflow: false, aborted: false, expired: false });
      return;
    }
    const kill = () => {
      try {
        if (child.pid) process.kill(-child.pid, "SIGKILL");
      } catch { /* already gone */ }
    };
    const onAbort = () => { state.aborted = true; kill(); };
    const timer = setTimeout(() => { state.expired = true; kill(); }, deadlineMs);
    signal.addEventListener("abort", onAbort, { once: true });

    child.stdout?.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxStdoutBytes) { state.overflow = true; kill(); return; }
      chunks.push(chunk);
    });
    const finish = (code: number | null) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      kill(); // reap any leftover group member such as ffprobe
      done({ code, stdout: Buffer.concat(chunks), ...state });
    };
    // Node emits close after error as well. Wait for stdio to close before removing scratch.
    child.once("close", finish);
    child.once("error", () => {});
  });
}

/** The only reading of an acquisition outcome, whether the tool ran here or in the hosted service. */
export function interpretAcquisition(outcome: Outcome): Omit<AcquiredMedia, "path"> {
  const exitCode = outcome.code;
  if (outcome.aborted) throw new MediaAcquisitionError("timeout", { status: "cancelled", exitCode });
  if (outcome.expired) throw new MediaAcquisitionError("timeout", { status: "deadline", exitCode });
  if (outcome.overflow) throw new MediaAcquisitionError("failed", { status: "report_overflow", exitCode });

  let report: z.infer<typeof reportSchema>;
  try {
    report = reportSchema.parse(JSON.parse(outcome.stdout.toString("utf8")));
  } catch {
    throw new MediaAcquisitionError("failed", { status: exitCode === null ? "process_error" : "unparsable_report", exitCode });
  }
  const knownFailure = Object.hasOwn(failures, report.status);
  const toolStatus = knownFailure || report.status === "downloaded" ? report.status : "other";
  const base = {
    status: toolStatus, denialKind: report.denial_kind, httpStatus: report.http_status, exitCode,
    denialTrigger: report.denial_trigger, denialStep: report.denial_step,
  };
  const duration = report.verified_duration_seconds;
  const reportedTracks = report.verified_tracks ?? [];
  const tracks = reportedTracks.flatMap(({ type, codec }) => type && codec ? [{ type, codec }] : []);
  // Only a probe that listed tracks, none of them audio, confirms that the audio is missing.
  const silent = reportedTracks.length > 0 && !reportedTracks.some(({ type }) => type === "audio");
  if (report.status !== "downloaded") {
    const kind = report.status === "invalid_media" && silent
      ? "missing_audio" : knownFailure ? failures[report.status as keyof typeof failures] : "failed";
    throw new MediaAcquisitionError(kind, base);
  }
  if (outcome.code !== 0) throw new MediaAcquisitionError("invalid_media", { ...base, status: "nonzero_exit" });
  if (!duration) throw new MediaAcquisitionError("invalid_media", { ...base, status: "no_duration" });
  validateMediaDuration(duration);
  if (!tracks.some(({ type }) => type === "video") || !tracks.some(({ type }) => type === "audio")) {
    throw new MediaAcquisitionError(silent ? "missing_audio" : "invalid_media", { ...base, status: "missing_tracks" });
  }

  return { durationSeconds: duration, tracks };
}

/**
 * Acquire one canonical Instagram Reel into private scratch owned by the live pipeline, which
 * removes it when acquisition or transcription settles.
 */
export function createMediaAcquirer(
  command: CommandFactory = pythonCommand, deadlineMs = ACQUISITION_DEADLINE_MS,
): MediaAcquirer {
  return async (canonicalUrl, signal, scratch, provider) => {
    const outcome = await runChild(command(canonicalUrl, scratch, provider), scratch, signal, deadlineMs);
    const { durationSeconds, tracks } = interpretAcquisition(outcome);

    const path = join(scratch, "clip.mp4");
    const file = await openMediaFile(path, provider === "gemini" ? GEMINI_MAX_MEDIA_BYTES : MAX_MEDIA_BYTES);
    await file.close();
    return { path, durationSeconds, tracks };
  };
}
