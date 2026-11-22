import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail, buildResetPasswordUrl, buildResetPasswordHtml } from "@/lib/email";
import { forgotPasswordSchema } from "@/lib/validations";
import { validateCSRFRequest } from "@/lib/csrf";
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
  const rate = rateLimit(authRateLimitKey("forgot-password", getClientIp(request.headers)));
  if (!rate.ok) return tooManyRequests(rate.retryAfterSeconds);

  // CSRF (double-submit cookie): هدر باید با کوکی برابر باشد
  if (!validateCSRFRequest(request)) {
    return NextResponse.json({ error: "اعتبار CSRF نامعتبر است" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ورودی نامعتبر است" },
      { status: 400 },
    );
  }

  // نرمال‌سازی مثل ثبت‌نام: trim + lowercase تا با ایمیل ذخیره‌شده یکی باشد
  const email = parsed.data.email.trim().toLowerCase();

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Don't reveal whether the email exists
    return NextResponse.json({ success: true, message: "اگر ایمیل موجود است، لینک بازنشانی ارسال شد" });
  }

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.passwordResetToken.create({
    data: { userId: user.id, token, expiresAt },
  });

  const url = buildResetPasswordUrl(token);
  await sendEmail({
    to: user.email,
    subject: "بازنشانی رمز عبور - پرهون",
    text: `سلام${user.displayName ? ` ${user.displayName}` : ""}، برای بازنشانی رمز عبور این لینک را باز کنید: ${url}`,
    html: buildResetPasswordHtml(url, user.displayName || undefined),
  });

  return NextResponse.json({ success: true, message: "اگر ایمیل موجود است، لینک بازنشانی ارسال شد" });
}