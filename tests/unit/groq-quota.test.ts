import { expect, it, vi } from "vitest";
import { createGroqQuota } from "@/lib/providers/groq-quota";

vi.mock("server-only", () => ({}));

const minute = 60_000;
const day = 1_440 * minute;

function clock() {
  let time = 0;
  const quota = createGroqQuota(() => time);
  return { quota, advance: (ms: number) => { time += ms; } };
}

it("checks an instantaneous minimum without spending quota or bypassing final admission", () => {
  const { quota, advance } = clock();
  expect(quota.canReserve(3_584)).toBe(true);
  expect(quota.canReserve(3_584)).toBe(true);
  expect(quota.reserve(7_600)).toBeDefined();
  expect(quota.canReserve(3_584)).toBe(false);
  advance(minute);
  expect(quota.canReserve(3_584)).toBe(true);
  expect(quota.reserve(8_000)).toBeDefined();
});

it("reserves synchronously up to the inclusive rolling TPM ceiling without depending on response outcomes", () => {
  const { quota, advance } = clock();
  expect(quota.reserve(4_097)).toBeDefined();
  expect(quota.reserve(3_903)).toBeDefined();
  expect(quota.reserve(1)).toBeUndefined();
  advance(minute - 1);
  expect(quota.reserve(1)).toBeUndefined();
  advance(1);
  expect(quota.reserve(8_000)).toBeDefined();
});

it("enforces local rolling RPM and RPD independently", () => {
  const { quota, advance } = clock();
  for (let count = 0; count < 1_000; count++) {
    if (count > 0 && count % 30 === 0) {
      expect(quota.reserve(1)).toBeUndefined();
      advance(minute);
    }
    expect(quota.reserve(1)).toBeDefined();
  }
  advance(minute);
  expect(quota.reserve(1)).toBeUndefined();
  advance(day);
  expect(quota.reserve(1)).toBeDefined();
});

it("enforces the daily token reservation even after the minute window clears", () => {
  const { quota, advance } = clock();
  for (let count = 0; count < 25; count++) {
    expect(quota.reserve(8_000)).toBeDefined();
    advance(minute);
  }
  expect(quota.reserve(1)).toBeUndefined();
  advance(day);
  expect(quota.reserve(8_000)).toBeDefined();
});

it("uses tokens as TPM and requests as RPD, and charges later reservations against each hint", () => {
  const { quota, advance } = clock();
  quota.observe(quota.reserve(300)!, new Response(null, { headers: {
    "x-ratelimit-limit-tokens": "8000", "x-ratelimit-remaining-tokens": "125",
    "x-ratelimit-reset-tokens": "7.66s",
    "x-ratelimit-limit-requests": "1000", "x-ratelimit-remaining-requests": "1",
    "x-ratelimit-reset-requests": "2m59.56s",
  } }));
  expect(quota.reserve(126)).toBeUndefined();
  expect(quota.reserve(125)).toBeDefined();
  advance(minute);
  expect(quota.reserve(1)).toBeUndefined();
  advance(2 * minute);
  expect(quota.reserve(8_000)).toBeDefined();
});

it("ignores malformed or contradictory hints and does not refresh them from an out-of-order or expired response", () => {
  const { quota, advance } = clock();
  const first = quota.reserve(1)!;
  const second = quota.reserve(1)!;
  const zeroTokens = new Response(null, { headers: {
    "x-ratelimit-limit-tokens": "8000", "x-ratelimit-remaining-tokens": "0", "x-ratelimit-reset-tokens": "2s",
  } });
  quota.observe(second, new Response(null, { headers: {
    "x-ratelimit-limit-tokens": "8000", "x-ratelimit-remaining-tokens": "9999",
    "x-ratelimit-limit-requests": "garbage", "x-ratelimit-remaining-requests": "0",
  } }));
  quota.observe(first, zeroTokens);
  const third = quota.reserve(1)!;
  expect(third).toBeDefined();
  advance(minute);
  quota.observe(third, zeroTokens);
  expect(quota.reserve(1)).toBeDefined();
});

it("retains a valid restrictive hint through missing headers and honors 429 independently of header order", () => {
  const { quota, advance } = clock();
  const first = quota.reserve(1)!;
  const second = quota.reserve(1)!;
  const third = quota.reserve(1)!;
  quota.observe(second, new Response(null, { headers: {
    "x-ratelimit-limit-tokens": "8000", "x-ratelimit-remaining-tokens": "0",
  } }));
  quota.observe(third, new Response(null));
  expect(quota.reserve(1)).toBeUndefined();
  quota.observe(first, new Response(null, { status: 429, headers: { "retry-after": "61" } }));
  advance(minute);
  expect(quota.reserve(1)).toBeUndefined();
  advance(1_000);
  expect(quota.reserve(8_000)).toBeDefined();
});

it("uses a minute of local backoff after an upstream 429 with malformed retry-after", () => {
  const { quota, advance } = clock();
  quota.observe(quota.reserve(1)!, new Response(null, { status: 429, headers: { "retry-after": "invalid" } }));
  advance(minute - 1);
  expect(quota.reserve(1)).toBeUndefined();
  advance(1);
  expect(quota.reserve(1)).toBeDefined();
});

it("honors a valid retry-after even if it exceeds the local daily window", () => {
  const { quota, advance } = clock();
  quota.observe(quota.reserve(1)!, new Response(null, { status: 429, headers: { "retry-after": "86401" } }));
  advance(day);
  expect(quota.reserve(1)).toBeUndefined();
  advance(1_000);
  expect(quota.reserve(1)).toBeDefined();
});

it("reports the exact wait of the minute window, and that wait is enough", () => {
  const { quota, advance } = clock();
  expect(quota.refusal(8_000)).toBeUndefined();
  quota.reserve(3_000);
  advance(20_000);
  quota.reserve(4_800);
  // 3,000 tokens fit once the first reservation leaves. The full window needs the second one to leave too.
  expect(quota.refusal(200)).toBeUndefined();
  expect(quota.refusal(3_000)).toEqual({ retryAfterMs: 40_000 });
  expect(quota.refusal(7_800)).toEqual({ retryAfterMs: minute });
  advance(minute - 1);
  expect(quota.refusal(7_800)).toEqual({ retryAfterMs: 1 });
  expect(quota.reserve(7_800)).toBeUndefined();
  advance(1);
  expect(quota.refusal(7_800)).toBeUndefined();
  expect(quota.reserve(7_800)).toBeDefined();
});

it("never reports a wait shorter than any limit that applies", () => {
  const { quota, advance } = clock();
  quota.observe(quota.reserve(100)!, new Response(null, { headers: {
    "x-ratelimit-limit-tokens": "8000", "x-ratelimit-remaining-tokens": "50", "x-ratelimit-reset-tokens": "7.66s",
  } }));
  expect(quota.refusal(60)).toEqual({ retryAfterMs: 7_660 });
  quota.observe(quota.reserve(10)!, new Response(null, { status: 429, headers: { "retry-after": "90" } }));
  expect(quota.refusal(7_950)).toEqual({ retryAfterMs: 90_000 });
  advance(90_000);
  expect(quota.reserve(7_950)).toBeDefined();
});

it("separates a daily limit from a short wait and gives it no time", () => {
  const tokens = clock();
  for (let count = 0; count < 25; count++) {
    expect(tokens.quota.reserve(8_000)).toBeDefined();
    tokens.advance(minute);
  }
  expect(tokens.quota.refusal(1)).toEqual({ dailyLimit: true });

  const requests = clock();
  requests.quota.observe(requests.quota.reserve(1)!, new Response(null, { headers: {
    "x-ratelimit-limit-requests": "1000", "x-ratelimit-remaining-requests": "0", "x-ratelimit-reset-requests": "3h",
  } }));
  expect(requests.quota.refusal(1)).toEqual({ dailyLimit: true });

  const held = clock();
  held.quota.observe(held.quota.reserve(1)!, new Response(null, { status: 429, headers: { "retry-after": "7200" } }));
  expect(held.quota.refusal(1)).toEqual({ dailyLimit: true });
});

it("reports no time when the provider gave none, or when the request can never fit", () => {
  const { quota } = clock();
  expect(quota.refusal(8_001)).toEqual({});
  quota.observe(quota.reserve(1)!, new Response(null, { status: 429 }));
  expect(quota.refusal(1)).toEqual({});
  // A later usable time that ends after the assumed minute replaces it.
  quota.observe({ at: 0, sequence: 1, tokens: 1, total: 1 }, new Response(null, { status: 429, headers: { "retry-after": "75" } }));
  expect(quota.refusal(1)).toEqual({ retryAfterMs: 75_000 });
});
