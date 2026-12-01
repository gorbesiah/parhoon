"use server";

import { getSession } from "@/lib/session";
import { createCsrfToken } from "@/lib/csrf";

/**
 * صدور توکن CSRF نشست‌محور برای اکشن‌های سمت کاربر.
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
export async function issueCsrfToken(): Promise<string | null> {
  const userId = await getSession();
  if (!userId) return null;
  return createCsrfToken(userId);
}
