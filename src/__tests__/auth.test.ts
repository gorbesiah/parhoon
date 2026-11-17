import { describe, it, expect } from "vitest";
import {
  hashPassword,
  verifyPassword,
  createAccessToken,
  createRefreshToken,
  verifyToken,
} from "@/lib/auth";

describe("password hashing", () => {
  it("hashes and verifies a password correctly", async () => {
    const hash = await hashPassword("Parhoon123!");
    expect(await verifyPassword("Parhoon123!", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });
});

describe("JWT access token", () => {
  it("creates and verifies an access token", async () => {
    const token = await createAccessToken("user-123");
    const userId = await verifyToken(token, "access");
    expect(userId).toBe("user-123");
  });

  it("rejects a token verified with the wrong kind", async () => {
    const token = await createAccessToken("user-123");
    expect(await verifyToken(token, "refresh")).toBeNull();
  });
});

describe("JWT refresh token", () => {
  it("creates and verifies a refresh token", async () => {
    const token = await createRefreshToken("user-123");
    const userId = await verifyToken(token, "refresh");
    expect(userId).toBe("user-123");
  });

  it("rejects an invalid token", async () => {
    expect(await verifyToken("invalid-token", "access")).toBeNull();
    expect(await verifyToken("invalid-token", "refresh")).toBeNull();
  });
});
