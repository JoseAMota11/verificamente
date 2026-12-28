// The moment a limit expires: a reservation is refused, and by the next clock read the refusal is already over.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import type { GroqQuota } from "@/lib/providers/groq-quota";

vi.mock("server-only", () => ({}));

const input = { instructions: "Synthetic.", schema: z.object({}), data: { eligibleCriteria: [], sourceSegments: [] } };
const reservation = { at: 0, sequence: 1, tokens: 1, total: 1 };
const fetchMock = vi.fn<typeof fetch>();
const reply = () => Response.json({ model: "openai/gpt-oss-120b", choices: [{
  finish_reason: "stop", message: { role: "assistant", content: "{}" },
}] });

/** A fresh provider module on top of the given quota, or of the real one. */
async function load(quota?: GroqQuota) {
  vi.resetModules();
  vi.doMock("../../src/lib/providers/groq-quota.ts", async (original) => ({
    ...await original<typeof import("@/lib/providers/groq-quota")>(), ...(quota ? { createGroqQuota: () => quota } : {}),
  }));
  return import("@/lib/providers/groq-analysis");
}

beforeEach(() => {
  vi.stubEnv("ANALYSIS_MODE", "ai");
  vi.stubEnv("GROQ_API_KEY", "synthetic-groq-secret");
  vi.stubEnv("VERCEL", undefined);
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => reply());
});

afterEach(() => {
  vi.doUnmock("../../src/lib/providers/groq-quota.ts");
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it.each([["without a wait", undefined], ["with a wait allowed", { until: Infinity }]])(
  "reserves again when the refusal is already over, and dispatches once (%s)", async (_name, hold) => {
    const reserve = vi.fn<GroqQuota["reserve"]>().mockReturnValueOnce(undefined).mockReturnValue(reservation);
    const observe = vi.fn();
    const { requestGroqAnalysis } = await load({ reserve, observe, canReserve: () => true, refusal: () => undefined });
    await expect(requestGroqAnalysis(input, 64, hold)).resolves.toEqual({ untrustedOutput: {} });
    expect(reserve).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(observe).toHaveBeenCalledOnce();
  });

it("uses the new refusal when another request took the freed capacity", async () => {
  const reserve = vi.fn<GroqQuota["reserve"]>().mockReturnValue(undefined);
  const refusal = vi.fn().mockReturnValueOnce(undefined).mockReturnValue({ retryAfterMs: 42_000 });
  const { requestGroqAnalysis } = await load({ reserve, observe: vi.fn(), canReserve: () => true, refusal });
  await expect(requestGroqAnalysis(input, 64)).rejects.toMatchObject({
    code: "SERVICE_UNAVAILABLE", detail: { category: "local_quota", retryAfterMs: 42_000 },
  });
  expect(reserve).toHaveBeenCalledTimes(2);
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([
  ["stays inconsistent", { refusal: () => undefined }, 2],
  // The shared store refuses without a time. That is a refusal, not an expired limit.
  ["never explains a refusal", {}, 1],
])("fails closed after a bounded number of attempts when the quota %s", async (_name, extra, attempts) => {
  const reserve = vi.fn<GroqQuota["reserve"]>().mockReturnValue(undefined);
  const canReserve = vi.fn<GroqQuota["canReserve"]>().mockReturnValue(false);
  const { checkGroqQuota, requestGroqAnalysis } = await load({ reserve, observe: vi.fn(), canReserve, ...extra });
  const refused = { code: "SERVICE_UNAVAILABLE", detail: { category: "local_quota" } };
  await expect(requestGroqAnalysis(input, 64, { until: Infinity })).rejects.toMatchObject(refused);
  await expect(checkGroqQuota(64, Infinity)).rejects.toMatchObject(refused);
  expect(reserve).toHaveBeenCalledTimes(attempts);
  expect(canReserve).toHaveBeenCalledTimes(attempts);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("never loses capacity or the waiting time wherever the real window expires between clock reads", async () => {
  let time = 0;
  let step = 0;
  vi.spyOn(performance, "now").mockImplementation(() => (time += step));
  const { checkGroqQuota, requestGroqAnalysis } = await load();
  const outcomes = new Set<string>();
  for (let readsBefore = 0; readsBefore <= 12; readsBefore++) {
    for (const check of [false, true]) {
      step = 0;
      time += 86_400_000; // A new day, so only the minute window applies.
      fetchMock.mockClear();
      const start = time;
      await requestGroqAnalysis(input, 7_000);
      // From here every clock read is 1 ms later, and the window expires after `readsBefore` of them.
      time = start + 60_000 - readsBefore;
      step = 1;
      const run: Promise<unknown> = check ? checkGroqQuota(7_000) : requestGroqAnalysis(input, 7_000);
      const error = await run.then(() => undefined, (reason: unknown) => reason);
      if (error) expect(error).toMatchObject({ detail: { category: "local_quota", retryAfterMs: expect.any(Number) } });
      expect(fetchMock).toHaveBeenCalledTimes(check || error ? 1 : 2);
      outcomes.add(error ? "refused with a time" : "admitted");
    }
  }
  expect([...outcomes].sort()).toEqual(["admitted", "refused with a time"]);
});
