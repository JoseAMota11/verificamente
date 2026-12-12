import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { diagnose } from "@/lib/media/diagnostics";
import { LiveMediaError, MediaAcquisitionError } from "@/lib/media/errors";
import { ProviderError } from "@/lib/providers/analysis-provider";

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

it("reports success with only the stage and duration", () => {
  diagnose("acquisition", performance.now());
  expect(line()).toEqual({ event: "live_media", stage: "acquisition", outcome: "ok", ms: expect.any(Number) });
});
