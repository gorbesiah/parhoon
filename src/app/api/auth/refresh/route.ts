import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createAccessToken,
  createRefreshToken,
  verifyToken,
} from "@/lib/auth";
import { setSessionCookies } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { validateCSRFRequest } from "@/lib/csrf";
import { isRefreshTokenRevoked } from "@/lib/session-revocation";
import {
  authRateLimitKey,
  getClientIp,
  rateLimit,
  RATE_LIMIT_MESSAGE,
} from "@/lib/rate-limit";

function tooManyRequests(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: RATE_LIMIT_MESSAGE },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}

export async function POST(request: Request) {
  // محدودیت نرخ: ۱۰ درخواست در دقیقه برای هر IP روی همین مسیر
  const rate = rateLimit(authRateLimitKey("refresh", getClientIp(request.headers)));
  if (!rate.ok) return tooManyRequests(rate.retryAfterSeconds);

  // CSRF (double-submit cookie): هدر باید با کوکی برابر باشد
  if (!validateCSRFRequest(request)) {
    return NextResponse.json({ error: "اعتبار CSRF نامعتبر است" }, { status: 403 });
  }

  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("refresh_token")?.value;

  if (!refreshToken) {
    return NextResponse.json({ error: "توکن بازمانده یافت نشد" }, { status: 401 });
  }

  // Check if refresh token is blacklisted (rotation)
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

  // ابطال نشست: توکن‌های صادرشده پیش از مهر ابطال (تغییر رمز و...) رد می‌شوند
  if (await isRefreshTokenRevoked(refreshToken, userId)) {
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

  // Rotation: توکن قدیمی به لیست مسدودسازی می‌رود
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