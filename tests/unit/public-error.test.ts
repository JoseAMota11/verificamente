// The browser-visible error contract: a neutral category and Spanish guidance, never the internal cause.
import { expect, it, vi } from "vitest";
import { createAnalyzeHandler } from "@/lib/analysis/analyze-handler";
import { LiveMediaError } from "@/lib/media/errors";
import { analyzeErrorSchema } from "@/types/analysis";
import { failureReasonSchema } from "@/types/analysis-internal";

vi.mock("server-only", () => ({}));

const reel = { platform: "instagram", inputType: "url", content: "https://www.instagram.com/reels/Synthetic1" };
const post = (handler: ReturnType<typeof createAnalyzeHandler>, body: unknown) =>
  handler(new Request("http://localhost/api/analyze", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));

it.each(failureReasonSchema.options)("never serializes the internal cause %s", async (reason) => {
  const handler = createAnalyzeHandler({
    resolveLiveMedia: () => { throw new LiveMediaError("PROVIDER_ERROR", "private-category", reason); },
  });
  const response = await post(handler, reel);
  const body = await response.text();
  expect(response.status).toBe(502);
  expect(body).not.toContain(reason);
  expect(body).not.toMatch(/PROVIDER_ERROR|private-category|"reason"/);
  const error = analyzeErrorSchema.parse(JSON.parse(body));
  expect(error.code).toBe("ANALYSIS_FAILED");
  expect(error.category).toBeDefined();
  expect(error.next).toBeTruthy();
});

it.each([
  ["a malformed body", "{", 400],
  ["an unsupported link", { ...reel, content: "https://example.org/x" }, 400],
  ["oversized text", { platform: "whatsapp", inputType: "text", content: "a".repeat(5001) }, 413],
] as const)("marks %s as a problem with the field", async (_name, body, status) => {
  const handler = createAnalyzeHandler();
  const response = typeof body === "string"
    ? await handler(new Request("http://localhost/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body }))
    : await post(handler, body);
  expect(response.status).toBe(status);
  expect(analyzeErrorSchema.parse(await response.json()).category).toBe("invalid_input");
});
