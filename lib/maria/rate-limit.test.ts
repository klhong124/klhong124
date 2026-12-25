import { beforeEach, describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

describe("createRateLimiter", () => {
  let now = 0;
  const create = (options = {}) => createRateLimiter({ perMinute: 2, perDay: 4, now: () => now, ...options });

  beforeEach(() => {
    now = 1_000_000;
  });

  it("allows the messages of one minute, then says how long to wait", () => {
    const limiter = create();
    expect(limiter.check("a")).toEqual({ ok: true });
    now += 10_000;
    expect(limiter.check("a")).toEqual({ ok: true });
    now += 10_000;
    expect(limiter.check("a")).toEqual({ ok: false, period: "minute", retryAfter: 40 });
    now += 40_000;
    expect(limiter.check("a")).toEqual({ ok: true });
  });

  it("caps the day too", () => {
    const limiter = create();
    for (let message = 0; message < 4; message++) {
      expect(limiter.check("a").ok).toBe(true);
      now += MINUTE;
    }
    expect(limiter.check("a")).toEqual({ ok: false, period: "day", retryAfter: (DAY - 4 * MINUTE) / 1000 });
    now += DAY;
    expect(limiter.check("a").ok).toBe(true);
  });

  it("doesn't count a message it refused", () => {
    const limiter = create();
    for (let message = 0; message < 10; message++) limiter.check("a");
    now += MINUTE;
    expect(limiter.check("a").ok).toBe(true);
    expect(limiter.check("a").ok).toBe(true);
  });

  it("counts each visitor apart", () => {
    const limiter = create();
    limiter.check("a");
    limiter.check("a");
    expect(limiter.check("a").ok).toBe(false);
    expect(limiter.check("b").ok).toBe(true);
  });

  it("forgets the visitor who has been quiet longest when it is full", () => {
    const limiter = create({ perMinute: 1, maxVisitors: 2 });
    limiter.check("a");
    limiter.check("b");
    limiter.check("c");
    expect(limiter.check("c").ok).toBe(false);
    expect(limiter.check("a").ok).toBe(true);
  });
});
