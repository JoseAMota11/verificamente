// Runs the store's Lua scripts against a real Redis. Skipped unless TEST_REDIS_PORT names a disposable local server:
//   docker run --rm -d -p 127.0.0.1:6399:6379 redis:8-alpine && TEST_REDIS_PORT=6399 npx vitest run shared-quota
// It flushes that server.
import { connect } from "node:net";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { evalScript, sharedStore, type SharedStore } from "@/lib/quota/redis-store";
import { createSharedGroqQuota, QUOTA_KEYS } from "@/lib/quota/shared-groq-quota";
import { acquireSharedLease } from "@/lib/quota/shared-lease";

vi.mock("server-only", () => ({}));

const port = Number(process.env.TEST_REDIS_PORT);

/** One command per connection, in the Redis wire protocol. */
function command(args: readonly (string | number)[]): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const socket = connect(port, "127.0.0.1");
    let buffer = Buffer.alloc(0);
    const parse = (at: number): [unknown, number] | undefined => {
      const end = buffer.indexOf("\r\n", at);
      if (end < 0) return;
      const head = buffer.toString("utf8", at + 1, end);
      const type = String.fromCharCode(buffer[at]);
      if (type === "+") return [head, end + 2];
      if (type === "-") return [new Error(head), end + 2];
      if (type === ":") return [Number(head), end + 2];
      if (type === "$") {
        const size = Number(head);
        if (size < 0) return [null, end + 2];
        return buffer.length < end + 4 + size ? undefined : [buffer.toString("utf8", end + 2, end + 2 + size), end + 4 + size];
      }
      const items: unknown[] = [];
      let next = end + 2;
      for (let i = 0; i < Number(head); i++) {
        const item = parse(next);
        if (!item) return;
        items.push(item[0]);
        next = item[1];
      }
      return [items, next];
    };
    socket.on("error", reject);
    socket.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, Buffer.from(chunk)]);
      const reply = parse(0);
      if (!reply) return;
      socket.end();
      if (reply[0] instanceof Error) reject(reply[0]); else resolve(reply[0]);
    });
    const parts = args.map((arg) => `$${Buffer.byteLength(String(arg))}\r\n${arg}\r\n`);
    socket.write(`*${args.length}\r\n${parts.join("")}`);
  });
}

const store: SharedStore = { command };
const [log] = QUOTA_KEYS;
const instance = () => createSharedGroqQuota(store);
const reply = (status: number, headers: Record<string, string> = {}) => new Response(null, { status, headers });
const budget = (kind: "tokens" | "requests", remaining: number) => ({
  [`x-ratelimit-limit-${kind}`]: kind === "tokens" ? "8000" : "1000", [`x-ratelimit-remaining-${kind}`]: String(remaining),
});
const serverNow = async () => Number((await command(["TIME"]) as string[])[0]) * 1_000;
/** Ages every recorded reservation, standing in for elapsed time. */
const age = (ms: number) => evalScript(store, `
for _, member in ipairs(redis.call('ZRANGE', KEYS[1], 0, -1)) do redis.call('ZINCRBY', KEYS[1], -ARGV[1], member) end
return 1`, [log], [ms]);
const seed = async (entries: number, tokens: number, ageMs: number) => {
  const at = await serverNow() - ageMs;
  await command(["ZADD", log, ...Array.from({ length: entries }, (_, n) => [at, `seed${n}:${at}:${tokens}`]).flat()]);
};

describe.skipIf(!port)("shared quota and capacity on Redis", () => {
  beforeEach(async () => { await command(["FLUSHALL"]); });
  afterAll(async () => { await command(["FLUSHALL"]); });

  it("shares the rolling token minute between instances", async () => {
    const [a, b] = [instance(), instance()];
    expect(await a.reserve(4_097)).toMatchObject({ sequence: 1, total: 4_097 });
    expect(await b.reserve(3_903)).toMatchObject({ sequence: 2, total: 8_000 });
    expect(await a.canReserve(1)).toBe(false);
    expect(await b.reserve(1)).toBeUndefined();
    await age(61_000);
    expect(await b.reserve(8_000)).toBeDefined();
  });

  it("checks capacity without spending it", async () => {
    const quota = instance();
    expect(await quota.canReserve(8_000)).toBe(true);
    expect(await quota.canReserve(8_000)).toBe(true);
    expect(await command(["ZCARD", log])).toBe(0);
  });

  it("admits exactly what fits when instances race", async () => {
    const outcomes = await Promise.all(Array.from({ length: 40 }, () => instance().reserve(1_000)));
    expect(outcomes.filter(Boolean)).toHaveLength(8);
  });

  it("enforces requests per minute", async () => {
    for (let n = 0; n < 30; n++) expect(await instance().reserve(1)).toBeDefined();
    expect(await instance().reserve(1)).toBeUndefined();
  });

  it("enforces requests and tokens per day and forgets older reservations", async () => {
    await seed(999, 1, 120_000);
    expect(await instance().reserve(1)).toBeDefined();
    expect(await instance().reserve(1)).toBeUndefined();
    await command(["FLUSHALL"]);
    await seed(1, 199_999, 120_000);
    expect(await instance().reserve(2)).toBeUndefined();
    expect(await instance().reserve(1)).toBeDefined();
    await age(86_400_000);
    expect(await instance().reserve(8_000)).toBeDefined();
  });

  it("keeps the charge of a dispatch that reported nothing", async () => {
    await instance().reserve(8_000);
    expect(await instance().reserve(1)).toBeUndefined();
  });

  it("retains the full S2 reservation after a response that reports lower actual usage", async () => {
    const quota = instance();
    const reserved = 7_590;
    const reservation = (await quota.reserve(reserved))!;
    await quota.observe(reservation, Response.json({ usage: { total_tokens: 5_120 } }));
    expect(await instance().reserve(reserved)).toBeUndefined();
    expect(await quota.canReserve(411)).toBe(false);
    expect(await command(["ZCARD", log])).toBe(1);
    await age(60_000);
    expect(await instance().reserve(reserved)).toMatchObject({ sequence: 2, total: 2 * reserved });
  });

  it("propagates an upstream 429 and its Retry-After to every instance", async () => {
    const a = instance();
    const reservation = (await a.reserve(1_000))!;
    await a.observe(reservation, reply(429, { "retry-after": "600" }));
    await age(61_000);
    expect(await instance().reserve(1)).toBeUndefined();
    const meta = "verificamente:{groq}:meta";
    expect(Number(await command(["HGET", meta, "denied"])) - await serverNow()).toBeGreaterThan(598_000);
    await command(["HSET", meta, "denied", 0]);
    expect(await instance().reserve(1)).toBeDefined();
  });

  it("applies the provider's remaining token and request budgets to later reservations", async () => {
    const a = instance();
    await a.observe((await a.reserve(1_000))!, reply(200, budget("tokens", 100)));
    expect(await instance().reserve(101)).toBeUndefined();
    expect(await instance().reserve(100)).toBeDefined();
    expect(await instance().reserve(1)).toBeUndefined();
    await command(["FLUSHALL"]);
    await a.observe((await a.reserve(1_000))!, reply(200, budget("requests", 1)));
    expect(await instance().reserve(1)).toBeDefined();
    expect(await instance().reserve(1)).toBeUndefined();
  });

  it("ignores the hint of an older dispatch that answers late", async () => {
    const quota = instance();
    const first = (await quota.reserve(100))!;
    const second = (await quota.reserve(100))!;
    await quota.observe(second, reply(200, budget("tokens", 50)));
    await quota.observe(first, reply(200, budget("tokens", 8_000)));
    expect(await quota.reserve(51)).toBeUndefined();
  });

  it("holds one media and two text slots, released only by their owner", async () => {
    const first = await acquireSharedLease(store, "media");
    await expect(acquireSharedLease(store, "media")).rejects.toMatchObject({ code: "RATE_LIMITED" });
    await first();
    const second = await acquireSharedLease(store, "media");
    await first();
    await expect(acquireSharedLease(store, "media")).rejects.toMatchObject({ code: "RATE_LIMITED" });
    await second();
    await acquireSharedLease(store, "text");
    await acquireSharedLease(store, "text");
    await expect(acquireSharedLease(store, "text")).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("frees the slot of a holder that died once its lease expires", async () => {
    await acquireSharedLease(store, "media");
    const [member] = await command(["ZRANGE", "verificamente:lease:media", 0, -1]) as string[];
    await command(["ZADD", "verificamente:lease:media", "XX", await serverNow() - 1_000, member]);
    await expect(acquireSharedLease(store, "media")).resolves.toBeTypeOf("function");
  });
});

it("talks to the store only over HTTPS with both settings", () => {
  const token = "synthetic";
  expect(sharedStore({ UPSTASH_REDIS_REST_URL: "https://store.example.test", UPSTASH_REDIS_REST_TOKEN: token })).toBeDefined();
  for (const url of [undefined, "", "http://store.example.test", "store.example.test"]) {
    expect(sharedStore({ UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token })).toBeUndefined();
  }
  expect(sharedStore({ UPSTASH_REDIS_REST_URL: "https://store.example.test" })).toBeUndefined();
});
