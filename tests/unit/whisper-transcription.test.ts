import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createWhisperTranscriber, whisperCommand, whisperInstalled, type WhisperCommandFactory } from "@/lib/media/whisper-transcription";
import { selectTranscriptionProvider } from "@/lib/media/transcription-provider";
import { MAX_MEDIA_BYTES } from "@/lib/media/limits";

vi.mock("server-only", () => ({}));

const script = resolve("tests/fixtures/media/fake-whisper.mjs");
const bytes = Buffer.concat([Buffer.from([0, 0, 0, 12]), Buffer.from("ftypisom"), Buffer.alloc(2048)]);
const input = (signal?: AbortSignal) => ({ path: clip, durationSeconds: 41.470708, signal });
const scratches: string[] = [];
let pidFile: string;
let directory: string;
let clip: string;

function factory(mode: string): WhisperCommandFactory {
  return (media, duration, scratch) => {
    scratches.push(scratch);
    return {
      executable: process.execPath, args: [script, mode, scratch, pidFile, media, String(duration)],
      env: whisperCommand(media, duration, scratch).env,
    };
  };
}
const transcribe = (mode: string, deadline = 10_000) => createWhisperTranscriber(factory(mode), deadline);

beforeEach(() => {
  pidFile = join(tmpdir(), `verificamente-test-pid-${process.pid}-${Math.random().toString(36).slice(2)}`);
  directory = mkdtempSync(join(tmpdir(), "verificamente-test-whisper-"));
  clip = join(directory, "clip.mp4");
  writeFileSync(clip, bytes, { mode: 0o600 });
  vi.stubEnv("GEMINI_API_KEY", "synthetic-secret");
  vi.stubEnv("ANALYSIS_MODE", "ai");
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(pidFile, { force: true });
  rmSync(directory, { recursive: true, force: true });
  scratches.length = 0;
});

it("returns the timestamped segments from one subprocess pass", async () => {
  await expect(transcribe("ok")(input())).resolves.toEqual({ status: "transcribed", segments: [
    { start: 0, end: 1.5, text: "Primera frase." }, { start: 1.5, end: 3, text: "Segunda frase." }] });
});

it("runs on a private scratch clip with a scrubbed offline environment and no Gemini credentials", async () => {
  await expect(transcribe("inspect")(input())).resolves.toMatchObject({ status: "transcribed" });
  const { executable, args, env } = whisperCommand("/m/clip.mp4", 41.4, "/s");
  expect(executable).toMatch(/tools\/transcription\/venv\/bin\/python$/);
  expect(args.slice(0, 2)).toEqual(["-IB", expect.stringMatching(/whisper_transcribe\.py$/)]);
  expect(args).toEqual(expect.arrayContaining(["--model-dir", expect.stringMatching(/models\/faster-whisper-small$/)]));
  expect(Object.keys(env)).not.toContain("GEMINI_API_KEY");
  expect(env.HF_HUB_OFFLINE).toBe("1");
  expect(env.ORT_DISABLE_TELEMETRY).toBe("1");
});

it("reports silence as no intelligible speech", async () => {
  await expect(transcribe("silence")(input())).resolves.toEqual({ status: "no_intelligible_speech", segments: [] });
});

it.each([
  ["a missing dependency", "missing_dependency", "SERVICE_UNAVAILABLE", "whisper_missing_dependency"],
  ["a missing model", "missing_model", "SERVICE_UNAVAILABLE", "whisper_missing_model"],
])("maps %s to a sanitized provider error", async (_name, mode, code, category) => {
  await expect(transcribe(mode)(input())).rejects.toMatchObject({ code, detail: { category } });
});

it("distinguishes audio decoding failure from an unknown transcription failure", async () => {
  await expect(transcribe("invalid_media")(input())).rejects.toMatchObject({ kind: "invalid_media", detail: { status: "decode_failed" } });
});

it.each([
  ["unparsable output", "garbage"], ["a transcribed result with no segments", "empty"],
  ["overlapping segments", "overlap"], ["segments beyond the media duration", "beyond"],
])("rejects %s as invalid output", async (_name, mode) => {
  await expect(transcribe(mode)(input())).rejects.toMatchObject({ code: "PROVIDER_ERROR" });
});

it("kills a process that exceeds the output bound", async () => {
  await expect(transcribe("overflow")(input())).rejects.toMatchObject({ code: "PROVIDER_ERROR", detail: { category: "whisper_output_overflow" } });
});

it("times out and terminates the process group", async () => {
  await expect(transcribe("hang", 300)(input())).rejects.toMatchObject({ code: "ANALYSIS_TIMEOUT" });
  const pid = Number(readFileSync(pidFile, "utf8"));
  await vi.waitFor(() => expect(() => process.kill(pid, 0)).toThrow());
});

it("cancels on abort and terminates the process", async () => {
  const controller = new AbortController();
  const pending = transcribe("hang")(input(controller.signal));
  await vi.waitFor(() => expect(existsSync(pidFile)).toBe(true));
  controller.abort();
  await expect(pending).rejects.toMatchObject({ code: "ANALYSIS_CANCELLED" });
  const pid = Number(readFileSync(pidFile, "utf8"));
  await vi.waitFor(() => expect(() => process.kill(pid, 0)).toThrow());
});

it("does not start a process when already cancelled", async () => {
  await expect(transcribe("ok")(input(AbortSignal.abort()))).rejects.toMatchObject({ code: "ANALYSIS_CANCELLED" });
  expect(existsSync(pidFile)).toBe(false);
});

it("validates the file and duration independently before starting Whisper", async () => {
  await expect(transcribe("ok")({ ...input(), durationSeconds: 0 })).rejects.toMatchObject({ kind: "invalid_media" });
  await expect(transcribe("ok")({ ...input(), durationSeconds: 180.001 })).rejects.toMatchObject({ kind: "too_long" });
  truncateSync(clip, 4);
  await expect(transcribe("ok")(input())).rejects.toMatchObject({ kind: "invalid_media" });
  writeFileSync(clip, bytes);
  truncateSync(clip, MAX_MEDIA_BYTES + 1);
  await expect(transcribe("ok")(input())).rejects.toMatchObject({ kind: "too_large" });
  expect(scratches).toEqual([]);
});

it("accepts the exact 20 MiB and 180-second boundaries", async () => {
  truncateSync(clip, MAX_MEDIA_BYTES);
  await expect(transcribe("ok")({ ...input(), durationSeconds: 180 })).resolves.toMatchObject({ status: "transcribed" });
});

it("selects the provider only from the server environment: Whisper by default, Gemini explicitly, nothing else", () => {
  expect(selectTranscriptionProvider({})).toBe("whisper");
  expect(selectTranscriptionProvider({ LIVE_TRANSCRIPTION_PROVIDER: "" })).toBe("whisper");
  expect(selectTranscriptionProvider({ LIVE_TRANSCRIPTION_PROVIDER: "whisper" })).toBe("whisper");
  expect(selectTranscriptionProvider({ LIVE_TRANSCRIPTION_PROVIDER: "gemini" })).toBe("gemini");
  expect(selectTranscriptionProvider({ LIVE_TRANSCRIPTION_PROVIDER: "auto" })).toBeUndefined();
  expect(selectTranscriptionProvider({ LIVE_TRANSCRIPTION_PROVIDER: "gemini,whisper" })).toBeUndefined();
});

it("detects an absent installation without attempting a download", () => {
  const empty = mkdtempSync(join(tmpdir(), "verificamente-cwd-"));
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(empty);
  try { expect(whisperInstalled()).toBe(false); } finally { cwd.mockRestore(); rmSync(empty, { recursive: true, force: true }); }
});

// Real offline inference on synthetic media. Runs only when the owner's local environment is installed.
it.skipIf(!whisperInstalled() || !existsSync("/usr/bin/ffmpeg"))("transcribes synthetic media offline with the real runner", async () => {
  const dir = mkdtempSync(join(tmpdir(), "verificamente-synthetic-"));
  try {
    const clip = join(dir, "synthetic.mp4");
    execFileSync("/usr/bin/ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=frequency=440:duration=3",
      "-f", "lavfi", "-i", "color=c=black:s=64x64:d=3", "-shortest", "-c:v", "libx264", "-c:a", "aac", clip]);
    const real = createWhisperTranscriber();
    await expect(real({ path: clip, durationSeconds: 3 })).resolves.toEqual({ status: "no_intelligible_speech", segments: [] });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 90_000);
