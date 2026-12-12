import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  createMediaAcquirer, pythonCommand, type CommandFactory,
} from "@/lib/media/acquire";
import { GEMINI_MAX_MEDIA_BYTES, MAX_MEDIA_BYTES } from "@/lib/media/limits";
import type { TranscriptionProviderName } from "@/types/analysis";

vi.mock("server-only", () => ({}));

const script = resolve("tests/fixtures/media/fake-acquire.mjs");
const url = "https://www.instagram.com/reels/Dfv1Bkcs0Ls";
let pidFile: string;
let scratch: string;

function factory(mode: string): CommandFactory {
  return (_url, scratch, provider) => {
    return {
      executable: process.execPath,
      args: [script, mode, scratch, pidFile, String(provider === "gemini" ? GEMINI_MAX_MEDIA_BYTES : MAX_MEDIA_BYTES)],
      env: { PATH: "/usr/bin:/bin", HOME: scratch, LC_ALL: "C" },
    };
  };
}

const acquire = (mode: string, deadline = 10_000) =>
  (url: string, signal: AbortSignal, provider: TranscriptionProviderName = "whisper") =>
    createMediaAcquirer(factory(mode), deadline)(url, signal, scratch, provider);
const never = new AbortController().signal;

beforeEach(() => {
  pidFile = join(tmpdir(), `verificamente-test-pid-${process.pid}-${Math.random().toString(36).slice(2)}`);
  scratch = mkdtempSync(join(tmpdir(), "verificamente-test-media-"));
});

afterEach(() => {
  rmSync(scratch, { recursive: true, force: true });
  rmSync(pidFile, { force: true });
  rmSync(`${pidFile}.child`, { force: true });
});

it("returns the validated scratch file and the independently probed duration", async () => {
  const media = await acquire("ok")(url, never);
  expect(media.durationSeconds).toBe(41.470708);
  expect(media.path).toBe(join(scratch, "clip.mp4"));
  expect(readFileSync(media.path)).toHaveLength(2048);
});

it("reports H.265 acquisition honestly and requires both a video and an audio track", async () => {
  await expect(acquire("hevc")(url, never)).resolves.toMatchObject({
    tracks: [{ type: "video", codec: "hevc" }, { type: "audio", codec: "aac" }],
  });
  await expect(acquire("no-audio")(url, never)).rejects.toMatchObject({ kind: "missing_audio" });
});

it("runs with a scrubbed environment and the scratch directory as working directory", async () => {
  vi.stubEnv("GEMINI_API_KEY", "synthetic-secret");
  vi.stubEnv("ANALYSIS_MODE", "ai");
  await expect(acquire("env")(url, never)).resolves.toMatchObject({ durationSeconds: 41.470708 });
  vi.unstubAllEnvs();
});

it.each([
  ["denied", "denied"],
  ["unavailable", "unsupported_format"],
  ["no-media", "unavailable"],
  ["too-large", "too_large"],
  ["too-long", "too_long"],
  ["invalid-mp4", "invalid_media"],
  ["silent-media", "missing_audio"],
  ["unknown-audio-codec", "invalid_media"],
  ["invalid-media", "invalid_media"],
  ["timeout-report", "timeout"],
  ["failed", "failed"],
  ["garbage", "failed"],
  ["no-duration", "invalid_media"],
  ["bad-exit", "invalid_media"],
  ["no-file", "invalid_media"],
  ["not-mp4", "invalid_media"],
  ["oversized", "too_large"],
  ["flood", "failed"],
])("maps %s to the sanitized outcome %s", async (mode, kind) => {
  await expect(acquire(mode)(url, never)).rejects.toMatchObject({ name: "MediaAcquisitionError", kind });
});

it("reports an unrecognized tool status without copying its contents", async () => {
  await expect(acquire("unknown-status")(url, never)).rejects.toMatchObject({ kind: "failed", detail: { status: "other" } });
});

it.each([["whisper", MAX_MEDIA_BYTES], ["gemini", GEMINI_MAX_MEDIA_BYTES]] as const)(
  "accepts files below and exactly at %s's cap and rejects one byte over", async (provider, limit) => {
    expect(statSync((await acquire("size-below")(url, never, provider)).path).size).toBe(limit - 1);
    expect(statSync((await acquire("size-at")(url, never, provider)).path).size).toBe(limit);
    await expect(acquire("oversized")(url, never, provider)).rejects.toMatchObject({ kind: "too_large" });
  },
);

it("enforces the independent duration, with an inclusive 180-second cap", async () => {
  await expect(acquire("duration-below")(url, never)).resolves.toMatchObject({ durationSeconds: 179.999 });
  await expect(acquire("duration-at")(url, never)).resolves.toMatchObject({ durationSeconds: 180 });
  await expect(acquire("duration-above")(url, never)).rejects.toMatchObject({ kind: "too_long" });
});

it("maps a missing executable to a sanitized failure", async () => {
  const missing: CommandFactory = () => ({ executable: "/nonexistent/verificamente-python", args: [], env: { PATH: "/usr/bin:/bin" } });
  await expect(createMediaAcquirer(missing)(url, never, scratch, "whisper")).rejects.toMatchObject({ kind: "failed" });
});

it("kills a hung child at the deadline", async () => {
  await expect(acquire("hang", 300)(url, never)).rejects.toMatchObject({ kind: "timeout" });
  expect(() => process.kill(Number(readFileSync(pidFile, "utf8")), 0)).toThrow();
});

it("kills the child when the request is cancelled", async () => {
  const controller = new AbortController();
  const pending = acquire("hang")(url, controller.signal);
  await vi.waitFor(() => expect(existsSync(pidFile)).toBe(true));
  controller.abort();
  await expect(pending).rejects.toMatchObject({ kind: "timeout" });
  expect(() => process.kill(Number(readFileSync(pidFile, "utf8")), 0)).toThrow();
});

it("terminates descendants in the same process group", async () => {
  const controller = new AbortController();
  const pending = acquire("hang-group")(url, controller.signal);
  const settled = expect(pending).rejects.toMatchObject({ kind: "timeout" });
  await vi.waitFor(() => expect(existsSync(`${pidFile}.child`)).toBe(true));
  const pid = Number(readFileSync(`${pidFile}.child`, "utf8"));
  controller.abort();
  await settled;
  await vi.waitFor(() => {
    const stat = `/proc/${pid}/stat`;
    if (existsSync(stat)) expect(readFileSync(stat, "utf8").split(") ")[1][0]).toBe("Z");
  });
});

it("never starts a child for an already cancelled request", async () => {
  const controller = new AbortController();
  controller.abort();
  await expect(acquire("ok")(url, controller.signal)).rejects.toMatchObject({ kind: "timeout" });
  expect(existsSync(pidFile)).toBe(false);
});

it("builds the fixed argument-array command without a shell or inherited credentials", () => {
  vi.stubEnv("GEMINI_API_KEY", "synthetic-secret");
  const command = pythonCommand(url, "/tmp/verificamente-media-abc", "whisper");
  expect(command.executable).toBe("/usr/bin/python3");
  expect(command.args).toEqual([
    "-IB", resolve("tools/media-acquisition/acquire.py"), "instagram", url,
    "--scratch-dir", "/tmp/verificamente-media-abc", "--probe",
  ]);
  expect(command.env).toEqual({ PATH: "/usr/bin:/bin", HOME: "/tmp/verificamente-media-abc", LC_ALL: "C" });
  expect(pythonCommand(url, "/tmp/verificamente-media-abc", "gemini").args).toEqual([...command.args, "--gemini"]);
  vi.unstubAllEnvs();
});
