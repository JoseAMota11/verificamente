import "server-only";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
export const GROQ_FREE_TPM = 8_000;
const RPM = 30;
const RPD = 1_000;
const TPD = 200_000;

type Reservation = { at: number; sequence: number; tokens: number; total: number };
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

function readBudget(
  headers: Headers, kind: RateKind, reservation: Reservation, now: number, window: number,
): UpstreamBudget | undefined {
  const limit = headerCount(headers, `x-ratelimit-limit-${kind}`);
  const remaining = headerCount(headers, `x-ratelimit-remaining-${kind}`);
  if (!limit || remaining === undefined || remaining > limit) return;
  const rawReset = headers.get(`x-ratelimit-reset-${kind}`);
  const reset = rawReset === null ? window : headerDuration(rawReset);
  if (reset === undefined || reset <= 0 || reset > window) return;
  if (now - reservation.at >= window) return;
  // Use receipt time for new hints so network latency cannot release the bound before the reported reset.
  const expires = now + reset;
  return { expires, balance: remaining, sequence: reservation.sequence, total: reservation.total };
}

/** Process-local admission only. Charges persist through every response or ambiguous failed dispatch. */
export function createGroqQuota(now = () => performance.now()) {
  let reservations: Reservation[] = [];
  let sequence = 0;
  let total = 0;
  let deniedUntil = 0;
  let latestResponse = 0;
  let upstreamTokens: UpstreamBudget | undefined;
  let upstreamRequests: UpstreamBudget | undefined;

  const activeAt = (at: number) => reservations.filter((reservation) => at - reservation.at < DAY);
  const tokenSum = (entries: Reservation[]) => entries.reduce((sum, reservation) => sum + reservation.tokens, 0);

  function canReserveAt(tokens: number, at: number, active: Reservation[]) {
    if (!Number.isSafeInteger(tokens) || tokens <= 0 || tokens > GROQ_FREE_TPM || at < deniedUntil) return false;
    const recent = active.filter((reservation) => at - reservation.at < MINUTE);
    if (recent.length >= RPM || tokenSum(recent) + tokens > GROQ_FREE_TPM
      || active.length >= RPD || tokenSum(active) + tokens > TPD) return false;
    if (upstreamTokens && at < upstreamTokens.expires
      && tokens + total - upstreamTokens.total > upstreamTokens.balance) return false;
    if (upstreamRequests && at < upstreamRequests.expires
      && 1 + sequence - upstreamRequests.sequence > upstreamRequests.balance) return false;
    return true;
  }

  return {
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
      if (response.status === 429) {
        const retrySeconds = headerCount(response.headers, "retry-after");
        const backoff = retrySeconds !== undefined && retrySeconds > 0 ? retrySeconds * 1_000 : MINUTE;
        deniedUntil = Math.max(deniedUntil, at + backoff);
      }
      if (reservation.sequence <= latestResponse) return;
      latestResponse = reservation.sequence;
      upstreamTokens = readBudget(response.headers, "tokens", reservation, at, MINUTE) ?? upstreamTokens;
      upstreamRequests = readBudget(response.headers, "requests", reservation, at, DAY) ?? upstreamRequests;
    },
  };
}
