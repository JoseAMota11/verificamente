import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { diagnose } from "@/lib/media/diagnostics";
import { LiveMediaError, MediaAcquisitionError } from "@/lib/media/errors";
import { ProviderError, type ProviderDetail } from "@/lib/providers/analysis-provider";

vi.mock("server-only", () => ({}));

const warn = vi.spyOn(console, "warn");
const secret = "synthetic-key https://www.instagram.com/reels/Dfv1Bkcs0Ls /tmp/verificamente-media-x Los trastornos";

beforeEach(() => { warn.mockImplementation(() => {}); });
afterEach(() => { vi.resetAllMocks(); });

const line = () => JSON.parse(String(warn.mock.calls.at(-1)?.[0]).replace("[live-media] ", ""));

it("never reads error messages or free-form fields", () => {
  const hostile = Object.assign(new Error(secret), { status: 500, cause: { code: secret }, name: secret });
  diagnose("transcription", performance.now(), hostile);
  diagnose("verification", performance.now(), new ProviderError("PROVIDER_ERROR", "failed", {
    category: secret, finishReason: secret, errorName: secret, errorCode: secret, httpStatus: 1.5,
  }));
  diagnose("acquisition", performance.now(), new MediaAcquisitionError("failed", { status: secret, denialKind: secret, exitCode: 1 }));
  diagnose("normalization", performance.now(), new LiveMediaError("CONTENT_UNAVAILABLE", secret));
  const output = warn.mock.calls.map(String).join("\n");
  expect(output).not.toMatch(/synthetic-key|instagram|Dfv1|\/tmp|Los trastornos/);
  expect(output).toContain('"errorName":"other"');
});

it.each(["path", "title", "form"] as const)("logs a %s denial trigger with its step", (denialTrigger) => {
  for (const denialStep of ["home", "ruling", "publication"] as const) {
    diagnose("acquisition", performance.now(), new MediaAcquisitionError("denied", { denialTrigger, denialStep }));
    expect(line()).toMatchObject({ denialTrigger, denialStep });
  }
});

it("drops denial diagnostics outside the closed vocabulary", () => {
  diagnose("acquisition", performance.now(), new MediaAcquisitionError("denied",
    { denialTrigger: "redirect" as "path", denialStep: secret as "home" }));
  expect(line()).not.toHaveProperty("denialTrigger");
  expect(line()).not.toHaveProperty("denialStep");
});

it("reports success with only the stage and duration", () => {
  diagnose("acquisition", performance.now());
  expect(line()).toEqual({ event: "live_media", stage: "acquisition", outcome: "ok", ms: expect.any(Number) });
});

it("preserves the legacy span log without optional fields", () => {
  diagnose("verification", performance.now(), new ProviderError("PROVIDER_ERROR", "invalid_output", { category: "span_unresolved" }));
  expect(line()).toEqual({
    event: "live_media", stage: "verification", outcome: "failed", ms: expect.any(Number),
    error: "provider", code: "PROVIDER_ERROR", reason: "invalid_output", category: "span_unresolved",
  });
});

it.each([
  ["verification", { spanFailure: "unexpected_token", quoteExistsElsewhere: true }, undefined],
  ["verification", { spanFailure: secret, quoteExistsElsewhere: true }, undefined],
  ["verification", { spanFailure: "no_literal_match", quoteExistsElsewhere: "true" }, "no_literal_match"],
  ["verification", { spanFailure: "blank_quote", quoteExistsElsewhere: true }, "blank_quote"],
  ["verification", { spanFailure: "source_slice_mismatch" }, "source_slice_mismatch"],
  ["verification", { quoteExistsElsewhere: true }, undefined],
  ["transcription", { spanFailure: "no_literal_match", quoteExistsElsewhere: false }, undefined],
] as const)("filters untrusted span metadata for %s", (stage, fields, expectedFailure) => {
  const detail = { category: "span_unresolved", ...fields, rawResponse: secret } as unknown as ProviderDetail;
  diagnose(stage, performance.now(), new ProviderError("PROVIDER_ERROR", "invalid_output", detail));
  expect(line()).toEqual({
    event: "live_media", stage, outcome: "failed", ms: expect.any(Number),
    error: "provider", code: "PROVIDER_ERROR", reason: "invalid_output", category: "span_unresolved",
    ...(expectedFailure === undefined ? {} : { spanFailure: expectedFailure }),
  });
});

it("discards span metadata on other provider failures and still rejects arbitrary overlong categories", () => {
  diagnose("verification", performance.now(), new ProviderError("PROVIDER_ERROR", "invalid_output", {
    category: "arbitrary_category_" + "x".repeat(40), spanFailure: "no_literal_match", quoteExistsElsewhere: true,
  }));
  expect(line()).toEqual({
    event: "live_media", stage: "verification", outcome: "failed", ms: expect.any(Number),
    error: "provider", code: "PROVIDER_ERROR", reason: "invalid_output",
  });
});
