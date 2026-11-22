import { NextResponse } from "next/server";
import {
  CSRF_COOKIE_NAME,
  CSRF_MAX_AGE_SECONDS,
  generateCSRFToken,
} from "@/lib/csrf";

/**
 * صدور توکن CSRF برای double-submit cookie.
 * صفحات فراموشی/بازنشانی رمز هنگام mount این روت را صدا می‌زنند،
 * توکن را در هدر `x-csrf-token` می‌فرستند و کوکی هم خودکار همراه درخواست می‌رود.
 */
export async function GET() {
  const token = generateCSRFToken();
  const response = NextResponse.json({ token });
  response.cookies.set(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // صفحه باید مقدار را بخواند و در هدر بفرستد
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CSRF_MAX_AGE_SECONDS,
  });
  return response;
}