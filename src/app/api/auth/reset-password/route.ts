import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { resetPasswordSchema } from "@/lib/validations";
import { validateCSRFRequest } from "@/lib/csrf";
import { revokeUserSessions } from "@/lib/session-revocation";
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
  const rate = rateLimit(authRateLimitKey("reset-password", getClientIp(request.headers)));
  if (!rate.ok) return tooManyRequests(rate.retryAfterSeconds);

  // CSRF (double-submit cookie): هدر باید با کوکی برابر باشد
  if (!validateCSRFRequest(request)) {
    return NextResponse.json({ error: "اعتبار CSRF نامعتبر است" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ورودی نامعتبر است" },
      { status: 400 },
    );
  }

  const { token, password } = parsed.data;

  const record = await prisma.passwordResetToken.findUnique({
    where: { token },
  });

  if (!record) {
    return NextResponse.json({ error: "توکن بازنشانی یافت نشد" }, { status: 404 });
  }

  if (record.expiresAt < new Date()) {
    return NextResponse.json({ error: "توکن بازنشانی منقضی شده است" }, { status: 410 });
  }

  const passwordHash = await hashPassword(password);

  await prisma.user.update({
    where: { id: record.userId },
    data: { passwordHash },
  });

  // ابطال واقعی نشست‌ها: مهر ابطال ثبت می‌شود و همه توکن‌های قدیمی‌تر
  // هنگام refresh رد خواهند شد (توکن‌ها stateless هستند).
  await revokeUserSessions(record.userId);

  await prisma.passwordResetToken.delete({
    where: { id: record.id },
  });

  // خروج فوری مرورگر فعلی؛ نشست‌های دیگر با مهر ابطال از refresh محروم می‌شوند.
  const response = NextResponse.json({ success: true, message: "رمز عبور با موفقیت بازنشانی شد" });
  response.cookies.delete("access_token");
  response.cookies.delete("refresh_token");
  return response;
}