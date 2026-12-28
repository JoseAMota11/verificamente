// The academic presentation deployment: Next.js only, and demo-only on the server whatever the environment says.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ACADEMIC_PRESENTATION } from "@/lib/analysis/academic-presentation";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const reel = "https://www.instagram.com/reel/Demo01/";
/** A complete hosted live configuration with fake secrets, contradicting the lock in every way it can. */
const liveEnv = {
  VERIFICAMENTE_DEMO_ONLY: "0",
  VERCEL: "1",
  ANALYSIS_MODE: "ai",
  HOSTED_LIVE_ANALYSIS: "enabled",
  HOSTED_LIVE_WHATSAPP_TEXT: "enabled",
  HOSTED_LIVE_INSTAGRAM_REELS: reel,
  LIVE_VERIFICATION_PROVIDER: "groq",
  LIVE_TRANSCRIPTION_PROVIDER: "whisper",
  GROQ_API_KEY: "fake-groq-key",
  GEMINI_API_KEY: "fake-gemini-key",
  UPSTASH_REDIS_REST_URL: "https://store.example.test",
  UPSTASH_REDIS_REST_TOKEN: "fake-store-token",
  TRANSCRIPTION_SERVICE_URL: "https://transcription.example.test",
  TRANSCRIPTION_SERVICE_TOKEN: "fake-service-token-0123456789abcdef012345",
};
const outbound = vi.fn<typeof fetch>(async () => { throw new Error("Unexpected outbound request"); });

beforeEach(() => {
  vi.resetModules();
  for (const [name, value] of Object.entries(liveEnv)) vi.stubEnv(name, value);
  vi.stubGlobal("fetch", outbound);
});
afterEach(() => {
  vi.doUnmock("@/lib/analysis/academic-presentation");
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  outbound.mockClear();
});

const post = async (payload: unknown) => {
  const { POST } = await import("@/app/api/analyze/route");
  return POST(new Request("https://preview.example.test/api/analyze", {
    method: "POST", body: JSON.stringify(payload), headers: { "Content-Type": "application/json" },
  }));
};
const text = { platform: "whatsapp", inputType: "text", content: "La ansiedad siempre es un trastorno." };

it("declares a Next.js-only deployment with automatic Git deployments disabled", () => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8"));
  expect(config).toEqual({
    $schema: "https://openapi.vercel.sh/vercel.json",
    git: { deploymentEnabled: false },
    framework: "nextjs",
  });
  const ignored = readFileSync(".vercelignore", "utf8").split("\n");
  for (const path of ["tools/Dockerfile", "tools/transcription", "tools/media-acquisition"]) expect(ignored).toContain(path);
  // The application build imports this one.
  expect(ignored).not.toContain("tools");
});

it("limits the locked analysis route to ten seconds", async () => {
  const { maxDuration } = await import("@/app/api/analyze/route");
  expect(maxDuration).toBe(10);
});

it("is locked, and bakes the demo-only restriction into the build over a contradictory environment", async () => {
  expect(ACADEMIC_PRESENTATION).toBe(true);
  const { default: config } = await import("../../next.config");
  expect(config.env).toEqual({ VERIFICAMENTE_DEMO_ONLY: "1" });
  expect(config.outputFileTracingExcludes?.["/*"]).toContain("./tools/transcription/**/*");
});

it.each([
  ["pasted text", text, 503],
  ["an enrolled Reel", { platform: "instagram", inputType: "url", content: reel }, 422],
  ["another link", { platform: "tiktok", inputType: "url", content: "https://www.tiktok.com/@demo/video/1" }, 422],
])("answers %s as unavailable without any outbound request", async (_name, payload, status) => {
  const response = await post(payload);
  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ status: "error" });
  expect(outbound).not.toHaveBeenCalled();
});

// Control: the same environment does reach the shared store without the lock, so the test above can fail.
it("would reach outbound services with this environment if the lock were off", async () => {
  vi.stubEnv("VERIFICAMENTE_DEMO_ONLY", "");
  vi.doMock("@/lib/analysis/academic-presentation", () => ({ ACADEMIC_PRESENTATION: false }));
  await post(text);
  expect(outbound).toHaveBeenCalled();
  expect(String(outbound.mock.calls[0][0])).toBe(liveEnv.UPSTASH_REDIS_REST_URL);
});

it("renders the verification form with submission disabled despite live settings", async () => {
  const { default: VerifyPage } = await import("@/app/verificar/page");
  const markup = renderToStaticMarkup(await VerifyPage());
  expect(markup).toContain("La verificación automática no está disponible");
  expect(markup).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
  expect(markup).toContain("Verificación no disponible");
  expect(markup).toContain('href="/casos"');
  expect(outbound).not.toHaveBeenCalled();
});

it("ignores a local authorization for any public Reel while the lock is on", async () => {
  const directory = mkdtempSync(join(tmpdir(), "verificamente-lock-"));
  try {
    mkdirSync(join(directory, "local"));
    writeFileSync(join(directory, "local/live-media.json"), JSON.stringify({
      version: 1, ownerAuthorizedLocalDemonstration: true, allowAnyPublicInstagramReel: true, allowWhatsAppText: true, enrolled: [],
    }), { mode: 0o600 });
    vi.spyOn(process, "cwd").mockReturnValue(directory);
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("VERIFICAMENTE_DEMO_ONLY", "");
    const response = await post({ platform: "instagram", inputType: "url", content: reel });
    expect(response.status).toBe(422);
    expect(outbound).not.toHaveBeenCalled();
    const { default: VerifyPage } = await import("@/app/verificar/page");
    expect(renderToStaticMarkup(await VerifyPage())).toContain("Verificación no disponible");
  } finally {
    vi.restoreAllMocks();
    rmSync(directory, { recursive: true, force: true });
  }
});

it("bakes the demo-only restriction into the Amplify build even if the lock were off, and keeps the local command on loopback", async () => {
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
  expect(scripts["build:amplify"]).toBe("VERIFICAMENTE_DEMO_ONLY=1 adapter-nextjs");
  expect(readFileSync("amplify.jsonc", "utf8")).toContain("npm run build:amplify");
  expect(scripts["dev:local"]).toBe("next dev --hostname 127.0.0.1");
  vi.doMock("../../src/lib/analysis/academic-presentation", () => ({ ACADEMIC_PRESENTATION: false }));
  vi.stubEnv("VERIFICAMENTE_DEMO_ONLY", "1");
  const { default: config } = await import("../../next.config");
  expect(config.env).toEqual({ VERIFICAMENTE_DEMO_ONLY: "1" });
});
