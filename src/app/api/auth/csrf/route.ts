import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  CSRF_COOKIE_NAME,
  CSRF_MAX_AGE_SECONDS,
  generateCSRFToken,
} from "@/lib/csrf";

/**
 * صدور توکن CSRF برای double-submit cookie.
 *
 * صفحات فراموشی/بازنشانی رمز، نشست‌کننده و فرم‌های ورود/ثبت‌نام هنگام mount
 * این روت را صدا می‌زنند، توکن را در هدر `x-csrf-token` می‌فرستند و کوکی هم
 * خودکار همراه درخواست می‌رود.
 *
 * نکته: توکنِ موجود در کوکی **چرخانده نمی‌شود** و فقط عمر کوکی تمدید می‌گردد.
 * دلیل: چند کامپوننت (نشست‌کننده، فرم پروفایل، آپلود لوگو) توکن را در حافظه
 * نگه می‌دارند؛ اگر هر درخواست جدید توکن تازه صادر کند، توکنِ نگه‌داشته‌شده
 * بی‌صدا بی‌اعتبار می‌شود و درخواست‌های سالم با خطای ۴۰۳ رد می‌شوند.
 * اعتبار توکن از عمر کوکی (یک ساعت) و از غیرقابل‌جعل‌بودنِ آن ناشی می‌شود.
 */
export async function GET() {
  const cookieStore = await cookies();
  const existing = cookieStore.get(CSRF_COOKIE_NAME)?.value;
  const token =
    existing && existing.length >= 32 ? existing : generateCSRFToken();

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
