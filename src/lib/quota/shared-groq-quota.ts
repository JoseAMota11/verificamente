import "server-only";
import { ProviderError } from "../providers/analysis-provider.ts";
import {
  GROQ_FREE_RPD, GROQ_FREE_RPM, GROQ_FREE_TPD, GROQ_FREE_TPM, groqBackoffMs, groqRateHint, MINUTE, DAY,
  type GroqQuota,
} from "../providers/groq-quota.ts";
import { evalScript, type SharedStore } from "./redis-store.ts";

/**
 * The cross-instance form of `createGroqQuota`, with the same admission rules. It stores only timestamps, token
 * counts and sequence numbers. The keys are shared by every deployment that uses the same database, because the
 * provider limits belong to the account and not to a deployment.
 */
export const QUOTA_KEYS = ["verificamente:{groq}:log", "verificamente:{groq}:meta"] as const;

export const RESERVE_SCRIPT = `
local time = redis.call('TIME')
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
local tokens = tonumber(ARGV[1])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - ${DAY})
local entries = redis.call('ZRANGE', KEYS[1], 0, -1, 'WITHSCORES')
local dayCount, dayTokens, minuteCount, minuteTokens = 0, 0, 0, 0
for i = 1, #entries, 2 do
  local size = tonumber(string.match(entries[i], ':(%d+)$'))
  dayCount = dayCount + 1
  dayTokens = dayTokens + size
  if now - tonumber(entries[i + 1]) < ${MINUTE} then
    minuteCount = minuteCount + 1
    minuteTokens = minuteTokens + size
  end
end
if minuteCount >= ${GROQ_FREE_RPM} or minuteTokens + tokens > ${GROQ_FREE_TPM}
  or dayCount >= ${GROQ_FREE_RPD} or dayTokens + tokens > ${GROQ_FREE_TPD} then return 0 end
local meta = redis.call('HMGET', KEYS[2], 'seq', 'total', 'denied', 'tokExpires', 'tokBalance', 'tokTotal', 'reqExpires', 'reqBalance', 'reqSeq')
local function value(i) return tonumber(meta[i]) or 0 end
if now < value(3) then return 0 end
if now < value(4) and tokens + value(2) - value(6) > value(5) then return 0 end
if now < value(7) and 1 + value(1) - value(9) > value(8) then return 0 end
if ARGV[2] ~= '1' then return 1 end
local seq = redis.call('HINCRBY', KEYS[2], 'seq', 1)
local total = redis.call('HINCRBY', KEYS[2], 'total', tokens)
redis.call('ZADD', KEYS[1], now, seq .. ':' .. now .. ':' .. tokens)
redis.call('PEXPIRE', KEYS[1], ${2 * DAY})
redis.call('PEXPIRE', KEYS[2], ${2 * DAY})
return {seq, total, now}
`;

export const OBSERVE_SCRIPT = `
local time = redis.call('TIME')
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
local seq, total, at, backoff = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3]), tonumber(ARGV[4])
local denied = tonumber(redis.call('HGET', KEYS[1], 'denied')) or 0
if backoff > 0 and now + backoff > denied then
  denied = now + backoff
  redis.call('HSET', KEYS[1], 'denied', denied)
end
if seq > (tonumber(redis.call('HGET', KEYS[1], 'latest')) or 0) then
  redis.call('HSET', KEYS[1], 'latest', seq)
  if tonumber(ARGV[5]) >= 0 and now - at < ${MINUTE} then
    redis.call('HSET', KEYS[1], 'tokExpires', now + tonumber(ARGV[6]), 'tokBalance', ARGV[5], 'tokTotal', total)
  end
  if tonumber(ARGV[7]) >= 0 and now - at < ${DAY} then
    redis.call('HSET', KEYS[1], 'reqExpires', now + tonumber(ARGV[8]), 'reqBalance', ARGV[7], 'reqSeq', seq)
  end
end
redis.call('PEXPIRE', KEYS[1], math.max(${2 * DAY}, denied - now))
return 1
`;

/** Keeps an upstream 429 on this instance when the store could not record it. */
let unrecordedHold = 0;

const unreachable = () => new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "shared_quota_unreachable" });
const validTokens = (tokens: number) => Number.isSafeInteger(tokens) && tokens > 0 && tokens <= GROQ_FREE_TPM;

export function createSharedGroqQuota(store: SharedStore | undefined, now = () => performance.now()): GroqQuota {
  async function admit(tokens: number, commit: boolean): Promise<unknown> {
    if (!store) throw new ProviderError("SERVICE_UNAVAILABLE", "failed", { category: "verification_not_configured" });
    if (!validTokens(tokens) || now() < unrecordedHold) return 0;
    try {
      return await evalScript(store, RESERVE_SCRIPT, QUOTA_KEYS, [tokens, commit ? 1 : 0]);
    } catch {
      throw unreachable();
    }
  }

  return {
    async canReserve(tokens) {
      const outcome = await admit(tokens, false);
      if (outcome !== 0 && outcome !== 1) throw unreachable();
      return outcome === 1;
    },

    async reserve(tokens) {
      const outcome = await admit(tokens, true);
      if (outcome === 0) return;
      if (!Array.isArray(outcome) || outcome.length !== 3 || !outcome.every((item) => Number.isSafeInteger(item))) throw unreachable();
      const [sequence, total, at] = outcome as number[];
      return { at, sequence, tokens, total };
    },

    /** Never fails the analysis: the reservation already charged for this dispatch. */
    async observe(reservation, response) {
      const backoff = groqBackoffMs(response) ?? 0;
      const tokens = groqRateHint(response.headers, "tokens");
      const requests = groqRateHint(response.headers, "requests");
      try {
        const outcome = await evalScript(store!, OBSERVE_SCRIPT, [QUOTA_KEYS[1]], [
          reservation.sequence, reservation.total, reservation.at, backoff,
          tokens?.remaining ?? -1, tokens?.reset ?? 0, requests?.remaining ?? -1, requests?.reset ?? 0,
        ]);
        if (outcome === 1) return;
      } catch {
        // A write can succeed even if its reply is lost.
      }
      if (backoff) unrecordedHold = Math.max(unrecordedHold, now() + backoff);
    },
  };
}
