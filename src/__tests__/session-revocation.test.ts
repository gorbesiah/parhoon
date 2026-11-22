import { describe, it, expect } from "vitest";
import { createRefreshToken, REFRESH_TTL } from "@/lib/auth";
import { getTokenIssuedAt, isSessionRevoked } from "@/lib/session-revocation";

describe("session revocation decision", () => {
  it("does not revoke when there is no revocation record", () => {
    expect(isSessionRevoked(1_699_999_000, null)).toBe(false);
    expect(isSessionRevoked(1_699_999_000, undefined)).toBe(false);
  });

  it("revokes tokens issued before the revocation time", () => {
    // مهر ابطال: ۱۷۰۰۰۰۰۵۰۰ ثانیه (نیم‌ثانیه بعد از ۱۷۰۰۰۰۰۰۰۰)
    const revokedAt = new Date(1_700_000_000_500);
    expect(isSessionRevoked(1_699_999_999, revokedAt)).toBe(true);
    expect(isSessionRevoked(1_700_000_000, revokedAt)).toBe(true);
  });

  it("keeps tokens issued at or after the revocation time", () => {
    const revokedAt = new Date(1_700_000_000_500);
    expect(isSessionRevoked(1_700_000_001, revokedAt)).toBe(false);
    expect(isSessionRevoked(1_700_000_100, revokedAt)).toBe(false);
  });

  it("fails closed when the issue time cannot be determined", () => {
    expect(isSessionRevoked(null, new Date())).toBe(true);
  });
});

describe("token issue time", () => {
  it("derives the issue time from a real refresh token", async () => {
    const token = await createRefreshToken("user-1");
    const issuedAt = getTokenIssuedAt(token);

    expect(issuedAt).not.toBeNull();
    const nowSeconds = Math.floor(Date.now() / 1000);
    expect(Math.abs(nowSeconds - issuedAt!)).toBeLessThan(5);
    // REFRESH_TTL همان چیزی است که exp بر اساس آن ساخته می‌شود
    expect(REFRESH_TTL).toBe(60 * 60 * 24);
  });

  it("returns null for a malformed token", () => {
    expect(getTokenIssuedAt("not-a-jwt")).toBeNull();
    expect(getTokenIssuedAt("")).toBeNull();
  });

  it("rejects a refresh token issued before revocation", async () => {
    const token = await createRefreshToken("user-2");
    const issuedAt = getTokenIssuedAt(token);
    expect(issuedAt).not.toBeNull();

    // ابطال ۱۰ ثانیه بعد از صدور ⇒ توکن قدیمی و رد می‌شود
    const revokedLater = new Date((issuedAt! + 10) * 1000);
    expect(isSessionRevoked(issuedAt, revokedLater)).toBe(true);

    // ابطال ۱۰ ثانیه قبل از صدور ⇒ توکن جدید و پذیرفته می‌شود
    const revokedEarlier = new Date((issuedAt! - 10) * 1000);
    expect(isSessionRevoked(issuedAt, revokedEarlier)).toBe(false);
  });
});