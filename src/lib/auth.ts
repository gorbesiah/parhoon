import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

/**
 * کلیدهای امضا از env خوانده می‌شوند.
 * در production نبودِ کلید خطای صریح می‌دهد تا هرگز با کلید پیش‌فرض بالا نیاید.
 * در development/test مقدار محلی استفاده می‌شود تا راه‌اندازی ساده بماند.
 */
function secretFromEnv(name: string, devFallback: string): Uint8Array {
  const value = process.env[name];
  if (value && value.trim().length > 0) {
    return new TextEncoder().encode(value);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(`${name} must be set in production`);
  }
  return new TextEncoder().encode(devFallback);
}

const ACCESS_SECRET = secretFromEnv(
  "JWT_ACCESS_SECRET",
  "parhoon-access-secret-change-this-in-production",
);
const REFRESH_SECRET = secretFromEnv(
  "JWT_REFRESH_SECRET",
  "parhoon-refresh-secret-change-this-in-production",
);

export const ACCESS_TTL = 60 * 15; // 15 minutes
export const REFRESH_TTL = 60 * 60 * 24; // 24 hours

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

type TokenPayload = { userId: string };

export async function createAccessToken(userId: string) {
  return new SignJWT({ userId } as TokenPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL}s`)
    .sign(ACCESS_SECRET);
}

export async function createRefreshToken(userId: string) {
  return new SignJWT({ userId } as TokenPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TTL}s`)
    .sign(REFRESH_SECRET);
}

export async function verifyToken(token: string, kind: "access" | "refresh") {
  const secret = kind === "access" ? ACCESS_SECRET : REFRESH_SECRET;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.userId as string;
  } catch {
    return null;
  }
}

export function getSessionFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/access_token=([^;]+)/);
  if (!match) return null;
  return match[1];
}

export function getRefreshSessionFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/refresh_token=([^;]+)/);
  if (!match) return null;
  return match[1];
}
