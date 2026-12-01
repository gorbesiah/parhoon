import { describe, it, expect, beforeEach } from "vitest";
import {
  rateLimit,
  resetRateLimits,
  getClientIp,
  authRateLimitKey,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MESSAGE,
} from "@/lib/rate-limit";

beforeEach(() => resetRateLimits());

describe("rate limit window", () => {
  it("allows requests up to the limit", () => {
    const now = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      const result = rateLimit("route-a:1.1.1.1", { now });
      expect(result.ok).toBe(true);
      expect(result.remaining).toBe(RATE_LIMIT_MAX - i - 1);
    }
  });

  it("blocks the request over the limit and reports retry time", () => {
    const now = 2_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) rateLimit("route-b:2.2.2.2", { now });

    const blocked = rateLimit("route-b:2.2.2.2", { now });
    expect(blocked.ok).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  it("keeps keys independent (path + ip)", () => {
    const now = 3_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) rateLimit("route-c:3.3.3.3", { now });

    expect(rateLimit("route-c:3.3.3.3", { now }).ok).toBe(false);
    expect(rateLimit("route-c:4.4.4.4", { now }).ok).toBe(true);
    expect(rateLimit("route-d:3.3.3.3", { now }).ok).toBe(true);
  });

  it("resets after the window passes", () => {
    const now = 4_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) rateLimit("route-e:5.5.5.5", { now });
    expect(rateLimit("route-e:5.5.5.5", { now }).ok).toBe(false);

    const later = now + RATE_LIMIT_WINDOW_MS + 1;
    expect(rateLimit("route-e:5.5.5.5", { now: later }).ok).toBe(true);
  });

  it("uses a conservative default of 10 per minute", () => {
    expect(RATE_LIMIT_MAX).toBe(10);
    expect(RATE_LIMIT_WINDOW_MS).toBe(60_000);
  });

  it("exposes a Persian error message", () => {
    expect(RATE_LIMIT_MESSAGE).toContain("حد مجاز");
  });
});

describe("client ip extraction", () => {
  it("takes the last (proxy-appended) value of x-forwarded-for to avoid spoofing", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(getClientIp(headers)).toBe("10.0.0.1");
  });

  it("falls back to x-real-ip and then unknown", () => {
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(getClientIp(new Headers())).toBe("unknown");
  });

  it("builds a key that includes the route and the ip", () => {
    const key = authRateLimitKey("login", "203.0.113.7");
    expect(key).toContain("login");
    expect(key).toContain("203.0.113.7");
  });
});