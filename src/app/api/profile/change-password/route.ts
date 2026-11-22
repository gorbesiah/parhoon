import { NextResponse } from "next/server";
import { changePassword } from "@/actions/auth";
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
  // محدودیت نرخ: ۱۰ درخواست در دقیقه برای هر IP
  const rate = rateLimit(authRateLimitKey("profile-change-password", getClientIp(request.headers)));
  if (!rate.ok) return tooManyRequests(rate.retryAfterSeconds);

  // CSRF (double-submit cookie): هدر باید با کوکی برابر باشد
  if (!validateCSRFRequest(request)) {
    return NextResponse.json({ error: "اعتبار CSRF نامعتبر است" }, { status: 403 });
  }

  const formData = await request.formData();
  const result = await changePassword(formData);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ success: true, message: result.message });
}