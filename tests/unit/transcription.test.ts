import { mkdir, mkdtemp, rm, truncate, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MAX_MEDIA_BYTES, transcribeLocalMedia } from "@/lib/analysis/transcription";

let directory: string;
const mockHeader = Buffer.from("RIFF0000WAVE-test-only");

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "verification-transcription-"));
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

it("validates synthetic local bytes and sends a bounded File with no original name", async () => {
  const input = join(directory, "original.WAV");
  await writeFile(input, mockHeader);
  const signal = new AbortController().signal;
  const provider = vi.fn(async (file: File, providerSignal?: AbortSignal) => {
    expect(file).toMatchObject({ name: "example.wav", type: "audio/wav", size: mockHeader.length });
    expect(Buffer.from(await file.arrayBuffer())).toEqual(mockHeader);
    expect(providerSignal).toBe(signal);
    return "Synthetic transcript.";
  });
  await expect(transcribeLocalMedia(input, provider, signal)).resolves.toBe("Synthetic transcript.");
  expect(provider).toHaveBeenCalledOnce();
});

it.each([
  ["missing.wav", null, "MEDIA_UNREADABLE"],
  ["unsupported.txt", mockHeader, "INVALID_MEDIA"],
  ["empty.wav", Buffer.alloc(0), "INVALID_MEDIA"],
  ["wrong-type.wav", Buffer.from("this is irrelevant text"), "INVALID_MEDIA"],
])("does not call the provider for %s", async (name, bytes, code) => {
  const input = join(directory, name);
  if (bytes) await writeFile(input, bytes);
  const provider = vi.fn();
  await expect(transcribeLocalMedia(input, provider)).rejects.toMatchObject({ code });
  expect(provider).not.toHaveBeenCalled();
});

it("rejects remote input and directories before provider use", async () => {
  const input = join(directory, "directory.wav");
  await mkdir(input);
  const provider = vi.fn();
  for (const path of [input, "https://media.example/file.wav"]) {
    await expect(transcribeLocalMedia(path, provider)).rejects.toMatchObject({ code: "INVALID_MEDIA" });
  }
  expect(provider).not.toHaveBeenCalled();
});

it("accepts the exact size limit and rejects one byte more before provider use", async () => {
  const input = join(directory, "size.wav");
  await writeFile(input, mockHeader);
  await truncate(input, MAX_MEDIA_BYTES);
  const provider = vi.fn(async (file: File) => String(file.size));
  await expect(transcribeLocalMedia(input, provider)).resolves.toBe(String(MAX_MEDIA_BYTES));
  await truncate(input, MAX_MEDIA_BYTES + 1);
  await expect(transcribeLocalMedia(input, provider)).rejects.toMatchObject({ code: "MEDIA_TOO_LARGE" });
  expect(provider).toHaveBeenCalledOnce();
});
