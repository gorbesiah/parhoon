import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createAccessToken,
  createRefreshToken,
  verifyToken,
} from "@/lib/auth";
import { setSessionCookies } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { validateCSRFToken, getCSRFTokenFromRequest } from "@/lib/csrf";

export async function POST(request: Request) {
  // CSRF validation
  const csrfToken = getCSRFTokenFromRequest(request);
  if (!csrfToken || !validateCSRFToken(csrfToken)) {
    return NextResponse.json({ error: "اعتبار CSRF نامعتبر است" }, { status: 403 });
  }

  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("refresh_token")?.value;

  if (!refreshToken) {
    return NextResponse.json({ error: "توکن بازمی یافت نشد" }, { status: 401 });
  }

  // Check if refresh token is blacklisted
  const blacklisted = await prisma.refreshTokenBlacklist.findUnique({
    where: { token: refreshToken },
  });
  if (blacklisted) {
    return NextResponse.json({ error: "جلسه منقضی شده است" }, { status: 401 });
  }

  const userId = await verifyToken(refreshToken, "refresh");
  if (!userId) {
    return NextResponse.json({ error: "جلسه منقضی شده است" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return NextResponse.json({ error: "کاربر یافت نشد" }, { status: 404 });
  }

  const [accessToken, newRefresh] = await Promise.all([
    createAccessToken(user.id),
    createRefreshToken(user.id),
  ]);

  // Add old refresh token to blacklist (rotation)
  await prisma.refreshTokenBlacklist.create({
    data: {
      userId,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 60 * 60 * 24 * 1000), // 24 hours
    },
  });

  // Set new cookies
  await setSessionCookies(accessToken, newRefresh);

  return NextResponse.json({ success: true });
}