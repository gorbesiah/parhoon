import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Environment variable ${name} must be set`);
  return value;
}

const ACCESS_SECRET = new TextEncoder().encode(requireEnv("JWT_ACCESS_SECRET"));
const REFRESH_SECRET = new TextEncoder().encode(requireEnv("JWT_REFRESH_SECRET"));

const ACCESS_TTL = 60 * 15; // 15 minutes
const REFRESH_TTL = 60 * 60 * 24; // 24 hours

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

const isProduction = process.env.NODE_ENV === "production";

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

// Edge-compatible: read cookies from request headers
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

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  return verifyToken(token, "access");
}

export async function getRefreshSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("refresh_token")?.value;
  if (!token) return null;
  return verifyToken(token, "refresh");
}

export async function setSessionCookies(
  accessToken: string,
  refreshToken: string,
) {
  const cookieStore = await cookies();
  cookieStore.set("access_token", accessToken, cookieOptions(ACCESS_TTL));
  cookieStore.set("refresh_token", refreshToken, cookieOptions(REFRESH_TTL));
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.set("access_token", "", { ...cookieOptions(0), maxAge: 0 });
  cookieStore.set("refresh_token", "", { ...cookieOptions(0), maxAge: 0 });
}
