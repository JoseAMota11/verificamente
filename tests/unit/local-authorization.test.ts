import { chmodSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadLocalLiveMedia } from "@/lib/media/local-authorization";

vi.mock("server-only", () => ({}));

let directory: string;
const valid = {
  version: 1, ownerAuthorizedLocalDemonstration: true,
  enrolled: [{ platform: "instagram", url: "https://www.instagram.com/reel/Dfv1Bkcs0Ls/?igsh=x" }],
};

function write(value: unknown, mode = 0o600) {
  const file = join(directory, "live-media.json");
  writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value), { mode });
  chmodSync(file, mode);
  return file;
}

beforeEach(() => { directory = mkdtempSync(join(tmpdir(), "verificamente-auth-")); });
afterEach(() => { vi.restoreAllMocks(); rmSync(directory, { recursive: true, force: true }); vi.unstubAllEnvs(); });

it("is disabled by default when no enrollment file exists", () => {
  vi.spyOn(process, "cwd").mockReturnValue(directory);
  expect(loadLocalLiveMedia()).toBeUndefined();
  expect(loadLocalLiveMedia(join(directory, "missing.json"))).toBeUndefined();
});

it("returns the canonical enrolled publications from a valid owner-created file", () => {
  expect(loadLocalLiveMedia(write(valid))).toEqual({ enrolled: ["https://www.instagram.com/reels/Dfv1Bkcs0Ls"] });
});

it("ignores environment variables as an authorization source", () => {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("GEMINI_API_KEY", "synthetic-key");
  vi.stubEnv("LIVE_MEDIA_ENROLLED", "https://www.instagram.com/reels/Dfv1Bkcs0Ls");
  expect(loadLocalLiveMedia(join(directory, "missing.json"))).toBeUndefined();
});

it.each([
  ["invalid JSON", "{"],
  ["missing acknowledgement", { ...valid, ownerAuthorizedLocalDemonstration: false }],
  ["unknown field", { ...valid, extra: true }],
  ["wrong version", { ...valid, version: 2 }],
  ["no publications", { ...valid, enrolled: [] }],
  ["tiktok publication", { ...valid, enrolled: [{ platform: "tiktok", url: "https://www.tiktok.com/@a/video/1" }] }],
  ["non-reel URL", { ...valid, enrolled: [{ platform: "instagram", url: "https://www.instagram.com/p/Dfv1Bkcs0Ls" }] }],
  ["one bad entry", { ...valid, enrolled: [...valid.enrolled, { platform: "instagram", url: "https://evil.test/reel/A" }] }],
])("fails closed for %s", (_name, value) => {
  expect(loadLocalLiveMedia(write(value))).toBeUndefined();
});

it("fails closed for a world-writable file, a symlink and an oversized file", () => {
  expect(loadLocalLiveMedia(write(valid, 0o666))).toBeUndefined();
  const target = write(valid);
  const link = join(directory, "link.json");
  symlinkSync(target, link);
  expect(loadLocalLiveMedia(link)).toBeUndefined();
  expect(loadLocalLiveMedia(write(JSON.stringify({ ...valid, pad: "x".repeat(70_000) })))).toBeUndefined();
});

it("stays disabled on Vercel even if a file exists", () => {
  vi.stubEnv("VERCEL", "1");
  expect(loadLocalLiveMedia(write(valid))).toBeUndefined();
});

const reelUrl = (n: number, form: "reel" | "reels" = "reels") => ({ platform: "instagram", url: `https://www.instagram.com/${form}/Abc${n}defGhij${n}` });
const warnings = () => (console.warn as unknown as ReturnType<typeof vi.fn>).mock.calls.map(([line]) => String(line));

it("counts /reel/ and /reels/ forms of one publication once", () => {
  const six = [1, 2, 3].flatMap((n) => [reelUrl(n, "reel"), reelUrl(n, "reels")]);
  expect(loadLocalLiveMedia(write({ ...valid, enrolled: six }))?.enrolled).toHaveLength(3);
});

it("authorizes every listed publication, with no numerical cap, and nothing that is not listed", () => {
  const listed = Array.from({ length: 40 }, (_, n) => reelUrl(n));
  const enrolled = loadLocalLiveMedia(write({ ...valid, enrolled: listed }))?.enrolled;
  expect(enrolled).toEqual(listed.map(({ url }) => url));
  expect(enrolled).not.toContain(reelUrl(40).url);
});

it("logs a closed-vocabulary reason for each refusal, nothing for an absent file, and never the URL or path", () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  loadLocalLiveMedia(join(directory, "missing.json"));
  expect(warnings()).toEqual([]);
  loadLocalLiveMedia(write("{"));
  loadLocalLiveMedia(write({ ...valid, version: 2 }));
  loadLocalLiveMedia(write({ ...valid, enrolled: [{ platform: "instagram", url: "https://www.instagram.com/p/Dfv1Bkcs0Ls" }] }));
  loadLocalLiveMedia(write(valid, 0o666));
  loadLocalLiveMedia(write(JSON.stringify({ ...valid, pad: "x".repeat(70_000) })));
  const reasons = warnings().map((line) => JSON.parse(line.replace("[live-media] ", "")).reason);
  expect(reasons).toEqual(["invalid_json", "invalid_schema", "invalid_url", "unsafe_permissions", "too_large"]);
  expect(warnings().join("\n")).not.toMatch(/instagram|Dfv1Bkcs0Ls|verificamente-auth/);
});

it("accepts explicit WhatsApp opt-in with no enrolled media and rejects a non-boolean", () => {
  expect(loadLocalLiveMedia(write({ ...valid, allowWhatsAppText: true, enrolled: [] })))
    .toEqual({ enrolled: [], allowWhatsAppText: true });
  expect(loadLocalLiveMedia(write({ ...valid, allowWhatsAppText: "true" }))).toBeUndefined();
  expect(loadLocalLiveMedia(write({ ...valid, allowWhatsAppText: true, enrolled: [] }, 0o666))).toBeUndefined();
});

it("accepts any public Reel only through an explicit true, with or without listed publications", () => {
  expect(loadLocalLiveMedia(write(valid))).not.toHaveProperty("allowAnyPublicInstagramReel");
  expect(loadLocalLiveMedia(write({ ...valid, allowAnyPublicInstagramReel: false }))).not.toHaveProperty("allowAnyPublicInstagramReel");
  expect(loadLocalLiveMedia(write({ ...valid, enrolled: [], allowAnyPublicInstagramReel: true })))
    .toEqual({ enrolled: [], allowAnyPublicInstagramReel: true });
  expect(loadLocalLiveMedia(write({ ...valid, enrolled: [], allowAnyPublicInstagramReel: false }))).toBeUndefined();
  for (const value of ["true", 1, null]) {
    expect(loadLocalLiveMedia(write({ ...valid, allowAnyPublicInstagramReel: value }))).toBeUndefined();
  }
});

it("keeps every other safeguard of the file when any public Reel is accepted", () => {
  const open = { ...valid, allowAnyPublicInstagramReel: true };
  expect(loadLocalLiveMedia(write({ ...open, ownerAuthorizedLocalDemonstration: false }))).toBeUndefined();
  expect(loadLocalLiveMedia(write(open, 0o666))).toBeUndefined();
  vi.stubEnv("VERIFICAMENTE_DEMO_ONLY", "1");
  expect(loadLocalLiveMedia(write(open))).toBeUndefined();
  vi.stubEnv("VERIFICAMENTE_DEMO_ONLY", "");
  vi.stubEnv("VERCEL", "1");
  expect(loadLocalLiveMedia(write(open))).toBeUndefined();
});
