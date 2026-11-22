import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

const ACCESS_SECRET = new TextEncoder().encode(
  process.env.JWT_ACCESS_SECRET || "parhoon-access-secret-change-this-in-production"
);
const REFRESH_SECRET = new TextEncoder().encode(
  process.env.JWT_REFRESH_SECRET || "parhoon-refresh-secret-change-this-in-production"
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
    .setExpirationTime(`${ACCESS_TTL}s`)
    .sign(ACCESS_SECRET);
}

export async function createRefreshToken(userId: string) {
  return new SignJWT({ userId } as TokenPayload)
    .setProtectedHeader({ alg: "HS256" })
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
