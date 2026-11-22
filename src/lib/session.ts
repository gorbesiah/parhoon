"use server";

import { cookies } from "next/headers";
import {
  verifyToken,
  ACCESS_TTL,
  REFRESH_TTL,
} from "./auth";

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

export async function getSession(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  return verifyToken(token, "access");
}

export async function getRefreshSession(): Promise<string | null> {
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
