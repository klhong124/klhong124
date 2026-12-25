const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

type Options = {
  perMinute: number;
  perDay: number;
  /** Visitors remembered at once, so a flood of addresses can't fill the memory. */
  maxVisitors?: number;
  now?: () => number;
};

export type RateLimitResult =
  | { ok: true }
  /** `retryAfter` is in seconds. */
  | { ok: false; period: "minute" | "day"; retryAfter: number };

/**
 * Counts messages per visitor over a sliding minute and a sliding day.
 *
 * Temporary compromise (2026-12-25): the counts live in this process. Each
 * server instance has its own and a cold start resets them, so a patient abuser
 * gets more than the limits say. The site has no store to share them in yet;
 * `docs/maria-chatbox.md` lists what holds the bill down meanwhile.
 */
export function createRateLimiter({ perMinute, perDay, maxVisitors = 5_000, now = Date.now }: Options) {
  /** When each visitor's messages of the last day arrived. The quietest visitor comes first. */
  const visitors = new Map<string, number[]>();

  return {
    check(visitor: string): RateLimitResult {
      const time = now();
      const today = (visitors.get(visitor) ?? []).filter((sent) => time - sent < DAY);
      const lastMinute = today.filter((sent) => time - sent < MINUTE);

      const wait = (sent: number, period: number) => Math.ceil((sent + period - time) / 1000);
      if (today.length >= perDay) return { ok: false, period: "day", retryAfter: wait(today[0], DAY) };
      if (lastMinute.length >= perMinute) {
        return { ok: false, period: "minute", retryAfter: wait(lastMinute[0], MINUTE) };
      }

      // Deleting first moves the visitor to the end of the map's order.
      visitors.delete(visitor);
      visitors.set(visitor, [...today, time]);
      if (visitors.size > maxVisitors) {
        const quietest = visitors.keys().next().value;
        if (quietest !== undefined) visitors.delete(quietest);
      }
      return { ok: true };
    },
  };
}
