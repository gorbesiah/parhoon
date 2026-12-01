"use client";

import { issueCsrfToken } from "@/actions/csrf";

/**
 * دریافت توکن CSRF نشست‌محور برای اکشن‌های سمت کاربر.
 *
 * اکشن‌های عمومی (ثبت نظر، پاسخ، لایک) از کامپوننت‌های «use client» صدا زده
 * می‌شوند و به فیلد مخفیِ رندرشده در سرور دسترسی ندارند؛ بنابراین توکن را
 * درست پیش از ارسال می‌گیرند.
 *
 * توکن به شناسهٔ کاربر گره خورده است، پس:
 *  - مهاجم بین‌سایتی نمی‌تواند آن را جعل کند (کلید فقط روی سرور است)،
 *  - توکن یک کاربر برای کاربر دیگر معتبر نیست،
 *  - توکن به‌صورت ساعتی می‌چرخد (یک بازهٔ Grace دارد).
 */

/** طول عمر کش توکن در مرورگر (۱۰ دقیقه — کوتاه‌تر از چرخش ساعتی توکن) */
const TOKEN_TTL_MS = 10 * 60 * 1000;

let cached: { token: string; expiresAt: number } | null = null;

/**
 * توکن CSRF معتبر برای نشست فعلی؛ در صورت نبود نشست `null` برمی‌گرداند.
 */
export async function getCsrfToken(): Promise<string | null> {
  if (cached && cached.expiresAt > Date.now()) {
    return cached.token;
  }
  const token = await issueCsrfToken();
  if (!token) {
    cached = null;
    return null;
  }
  cached = { token, expiresAt: Date.now() + TOKEN_TTL_MS };
  return token;
}

/** پاک‌کردن کش توکن (مثلاً بعد از خطای CSRF تا توکن تازه گرفته شود) */
export function clearCsrfTokenCache(): void {
  cached = null;
}

/**
 * توکن double-submit (کوکی‌محور) برای فرم‌های ورود/ثبت‌نام.
 *
 * روت `/api/auth/csrf` توکن تصادفی می‌سازد و همان را در کوکی
 * `csrf_token` می‌گذارد؛ سپس سرور مقدار فیلد فرم را با کوکی مقایسه می‌کند.
 */
export async function getCsrfCookieToken(): Promise<string | null> {
  // یک تلاش مجدد: خطای گذرای شبکه نباید ورود/ثبت‌نام کاربر را از کار بیندازد.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch("/api/auth/csrf", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) continue;
      const data = (await res.json()) as { token?: string };
      if (typeof data.token === "string") return data.token;
    } catch {
      // تلاش بعدی انجام می‌شود
    }
  }
  return null;
}
