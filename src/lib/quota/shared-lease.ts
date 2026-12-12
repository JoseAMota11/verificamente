import "server-only";
import { LiveMediaError } from "../media/errors.ts";
import { evalScript, type SharedStore } from "./redis-store.ts";

/** Concurrent live analyses, per instance and across the deployment. */
export const LIVE_CAPACITY = { media: 1, text: 2 } as const;
export type CapacityKind = keyof typeof LIVE_CAPACITY;
/** Longer than any request can run (300 s function limit for media, 60 s budget for text), so a live holder keeps its slot. */
export const LEASE_TTL_MS = { media: 310_000, text: 90_000 } as const;

export type ReleaseLease = () => Promise<void>;

export const ACQUIRE_LEASE_SCRIPT = `
local time = redis.call('TIME')
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now)
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[2]) then return 0 end
redis.call('ZADD', KEYS[1], now + tonumber(ARGV[3]), ARGV[1])
redis.call('PEXPIRE', KEYS[1], tonumber(ARGV[3]))
return 1
`;

/**
 * One deployment-wide slot. The member is a random identifier owned by this request, so release removes only its own
 * slot. A holder that dies without releasing loses the slot when the lease expires. Fails closed.
 */
export async function acquireSharedLease(store: SharedStore, kind: CapacityKind): Promise<ReleaseLease> {
  const key = `verificamente:lease:${kind}`;
  const id = crypto.randomUUID();
  // A failed release is safe: the slot expires on its own.
  const release: ReleaseLease = async () => { await store.command(["ZREM", key, id]).catch(() => {}); };
  let outcome: unknown;
  try {
    outcome = await evalScript(store, ACQUIRE_LEASE_SCRIPT, [key], [id, LIVE_CAPACITY[kind], LEASE_TTL_MS[kind]]);
  } catch {
    // The script may have run before the reply was lost.
    await release();
    throw new LiveMediaError("SERVICE_UNAVAILABLE", "shared_quota_unreachable");
  }
  if (outcome === 0) throw new LiveMediaError("RATE_LIMITED", "shared_capacity", "analysis_in_progress");
  if (outcome !== 1) {
    await release();
    throw new LiveMediaError("SERVICE_UNAVAILABLE", "shared_quota_unreachable");
  }
  return release;
}
