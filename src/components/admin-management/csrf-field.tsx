import { CSRF_FORM_FIELD, createCsrfToken } from "@/lib/csrf";
import { getSession } from "@/lib/session";

/**
 * فیلد مخفی توکن CSRF برای فرم‌های پنل مدیریت.
 *
 * توکن به نشست کاربر گره خورده است (HMAC روی شناسهٔ کاربر)، بنابراین:
 *  - مهاجم بین‌سایتی نمی‌تواند آن را جعل کند،
 *  - توکن یک کاربر روی نشست کاربر دیگر معتبر نیست.
 *
 * اگر نشستی وجود نداشته باشد چیزی رندر نمی‌شود و اکشن سرور به‌خاطر
 * نبود session دسترسی را رد می‌کند.
 */
export default async function CsrfField() {
  const userId = await getSession();
  if (!userId) return null;
  return <input type="hidden" name={CSRF_FORM_FIELD} value={createCsrfToken(userId)} />;
}
