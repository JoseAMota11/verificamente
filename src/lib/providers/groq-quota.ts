import "server-only";

export const MINUTE = 60_000;
export const DAY = 24 * 60 * MINUTE;
export const GROQ_FREE_TPM = 8_000;
export const GROQ_FREE_RPM = 30;
export const GROQ_FREE_RPD = 1_000;
export const GROQ_FREE_TPD = 200_000;

type Reservation = { at: number; sequence: number; tokens: number; total: number };
type Awaitable<Value> = Value | Promise<Value>;
/** Why and for how long a reservation is refused. An empty object means the wait is not known. */
export type QuotaRefusal = { retryAfterMs?: number; dailyLimit?: true };
/** The documented limits are per minute or per day, so a longer provider hold is reported as a daily one. */
const LONGEST_SHORT_WAIT = 10 * MINUTE;
/** Process-local locally, shared across instances when hosted (`../quota/shared-groq-quota`). */
export type GroqQuota = {
  canReserve: (tokens: number) => Awaitable<boolean>;
  reserve: (tokens: number) => Awaitable<Reservation | undefined>;
  observe: (reservation: Reservation, response: Response) => Awaitable<void>;
  /** Local quota only. The shared store does not report waiting times. */
  refusal?: (tokens: number) => QuotaRefusal | undefined;
};
type UpstreamBudget = { expires: number; balance: number; sequence: number; total: number };
type RateKind = "tokens" | "requests";

function headerCount(headers: Headers, name: string): number | undefined {
  const value = headers.get(name);
  if (!value || !/^\d{1,15}$/u.test(value)) return;
  return Number(value);
}

const durationUnits = { d: DAY, h: DAY / 24, m: MINUTE, s: 1_000, ms: 1 } as const;
function headerDuration(value: string): number | undefined {
  const match = /^(?:(\d{1,6})d)?(?:(\d{1,6})h)?(?:(\d{1,6})m)?(?:(\d{1,6}(?:\.\d{1,3})?)s)?(?:(\d{1,6})ms)?$/u.exec(value);
  if (!match || !value) return;
  return Object.values(durationUnits).reduce((sum, unit, index) => sum + Number(match[index + 1] ?? 0) * unit, 0);
}

/** The provider's own `Retry-After`, when it is usable. */
function retryAfterMs(headers: Headers): number | undefined {
  const seconds = headerCount(headers, "retry-after");
  return seconds !== undefined && seconds > 0 ? seconds * 1_000 : undefined;
}

/** A 429 hold from the provider's `Retry-After`, or one minute when it gives none. */
export function groqBackoffMs(response: Response): number | undefined {
  if (response.status !== 429) return;
  return retryAfterMs(response.headers) ?? MINUTE;
}

/** The provider's remaining tokens (per minute) or requests (per day), when its headers are usable. */
export function groqRateHint(headers: Headers, kind: RateKind): { remaining: number; reset: number } | undefined {
  const window = kind === "tokens" ? MINUTE : DAY;
  const limit = headerCount(headers, `x-ratelimit-limit-${kind}`);
  const remaining = headerCount(headers, `x-ratelimit-remaining-${kind}`);
  if (!limit || remaining === undefined || remaining > limit) return;
  const rawReset = headers.get(`x-ratelimit-reset-${kind}`);
  const reset = rawReset === null ? window : headerDuration(rawReset);
  if (reset === undefined || reset <= 0 || reset > window) return;
  return { remaining, reset };
}

function readBudget(headers: Headers, kind: RateKind, reservation: Reservation, now: number): UpstreamBudget | undefined {
  const hint = groqRateHint(headers, kind);
  if (!hint || now - reservation.at >= (kind === "tokens" ? MINUTE : DAY)) return;
  // Use receipt time for new hints so network latency cannot release the bound before the reported reset.
  return { expires: now + hint.reset, balance: hint.remaining, sequence: reservation.sequence, total: reservation.total };
}

/** Process-local admission only. Charges persist through every response or ambiguous failed dispatch. */
export function createGroqQuota(now = () => performance.now()) {
  let reservations: Reservation[] = [];
  let sequence = 0;
  let total = 0;
  let deniedUntil = 0;
  /** The current hold is this module's default minute, not a time the provider gave. */
  let deniedByDefault = false;
  let latestResponse = 0;
  let upstreamTokens: UpstreamBudget | undefined;
  let upstreamRequests: UpstreamBudget | undefined;

  const activeAt = (at: number) => reservations.filter((reservation) => at - reservation.at < DAY);
  const tokenSum = (entries: Reservation[]) => entries.reduce((sum, reservation) => sum + reservation.tokens, 0);

  function canReserveAt(tokens: number, at: number, active: Reservation[]) {
    if (!Number.isSafeInteger(tokens) || tokens <= 0 || tokens > GROQ_FREE_TPM || at < deniedUntil) return false;
    const recent = active.filter((reservation) => at - reservation.at < MINUTE);
    if (recent.length >= GROQ_FREE_RPM || tokenSum(recent) + tokens > GROQ_FREE_TPM
      || active.length >= GROQ_FREE_RPD || tokenSum(active) + tokens > GROQ_FREE_TPD) return false;
    if (upstreamTokens && at < upstreamTokens.expires
      && tokens + total - upstreamTokens.total > upstreamTokens.balance) return false;
    if (upstreamRequests && at < upstreamRequests.expires
      && 1 + sequence - upstreamRequests.sequence > upstreamRequests.balance) return false;
    return true;
  }

  /** When enough of the oldest reservations leave the window for `tokens` to fit. */
  function windowFreeAt(entries: Reservation[], window: number, maxCount: number, maxTokens: number, tokens: number, at: number) {
    let [count, sum, freeAt] = [entries.length, tokenSum(entries), at];
    for (const entry of entries) {
      if (count < maxCount && sum + tokens <= maxTokens) break;
      freeAt = entry.at + window;
      count--;
      sum -= entry.tokens;
    }
    return freeAt;
  }

  return {
    /** Same rules as `canReserve`, answered as a time. Undefined when the reservation fits now. */
    refusal(tokens: number): QuotaRefusal | undefined {
      const at = now();
      const active = activeAt(at);
      if (canReserveAt(tokens, at, active)) return;
      if (!Number.isSafeInteger(tokens) || tokens <= 0 || tokens > GROQ_FREE_TPM) return {};
      const requestsBlocked = upstreamRequests && at < upstreamRequests.expires
        && 1 + sequence - upstreamRequests.sequence > upstreamRequests.balance;
      if (requestsBlocked || windowFreeAt(active, DAY, GROQ_FREE_RPD, GROQ_FREE_TPD, tokens, at) > at) return { dailyLimit: true };
      if (deniedByDefault && at < deniedUntil) return {};
      const tokensBlocked = upstreamTokens && at < upstreamTokens.expires
        && tokens + total - upstreamTokens.total > upstreamTokens.balance;
      const recent = active.filter((reservation) => at - reservation.at < MINUTE);
      const wait = Math.ceil(Math.max(
        deniedUntil, windowFreeAt(recent, MINUTE, GROQ_FREE_RPM, GROQ_FREE_TPM, tokens, at), tokensBlocked ? upstreamTokens!.expires : at,
      ) - at);
      return wait > LONGEST_SHORT_WAIT ? { dailyLimit: true } : { retryAfterMs: wait };
    },

    /** Snapshot only. It never reserves capacity for a future request. */
    canReserve(tokens: number): boolean {
      const at = now();
      return canReserveAt(tokens, at, activeAt(at));
    },

    reserve(tokens: number): Reservation | undefined {
      const at = now();
      reservations = activeAt(at);
      if (!canReserveAt(tokens, at, reservations)) return;

      total += tokens;
      const reservation = { at, tokens, total, sequence: ++sequence };
      reservations.push(reservation);
      return reservation;
    },

    observe(reservation: Reservation, response: Response) {
      const at = now();
      const backoff = groqBackoffMs(response);
      if (backoff !== undefined && at + backoff > deniedUntil) {
        deniedUntil = at + backoff;
        deniedByDefault = retryAfterMs(response.headers) === undefined;
      }
      if (reservation.sequence <= latestResponse) return;
      latestResponse = reservation.sequence;
      upstreamTokens = readBudget(response.headers, "tokens", reservation, at) ?? upstreamTokens;
      upstreamRequests = readBudget(response.headers, "requests", reservation, at) ?? upstreamRequests;
    },
  };
}
