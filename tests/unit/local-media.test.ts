import { mkdir, mkdtemp, rm, truncate, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { MAX_MEDIA_BYTES, validateLocalMedia } from "@/lib/analysis/local-media";

let directory: string;
const mockHeader = Buffer.from("RIFF0000WAVE-test-only");

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "verification-transcription-"));
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

it("accepts a local file with a matching header and case-insensitive extension", async () => {
  const input = join(directory, "example.WAV");
  await writeFile(input, mockHeader);
  await expect(validateLocalMedia(input)).resolves.toBeUndefined();
});

it.each([
  ["missing.wav", null, "MEDIA_UNREADABLE"],
  ["unsupported.txt", mockHeader, "INVALID_MEDIA"],
  ["empty.wav", Buffer.alloc(0), "INVALID_MEDIA"],
  ["wrong-type.wav", Buffer.from("this is irrelevant text"), "INVALID_MEDIA"],
])("rejects %s", async (name, bytes, code) => {
  const input = join(directory, name);
  if (bytes) await writeFile(input, bytes);
  await expect(validateLocalMedia(input)).rejects.toMatchObject({ code });
});

it("rejects remote input and directories", async () => {
  const input = join(directory, "directory.wav");
  await mkdir(input);
  for (const path of [input, "https://media.example/file.wav"]) {
    await expect(validateLocalMedia(path)).rejects.toMatchObject({ code: "INVALID_MEDIA" });
  }
});

it("accepts the exact size limit and rejects one byte more", async () => {
  const input = join(directory, "size.wav");
  await writeFile(input, mockHeader);
  await truncate(input, MAX_MEDIA_BYTES);
  await expect(validateLocalMedia(input)).resolves.toBeUndefined();
  await truncate(input, MAX_MEDIA_BYTES + 1);
  await expect(validateLocalMedia(input)).rejects.toMatchObject({ code: "MEDIA_TOO_LARGE" });
});
