import { randomBytes, timingSafeEqual } from "crypto";

/**
 * محافظت CSRF با الگوی double-submit cookie:
 * ۱) روت GET توکن را صادر و در کوکی `csrf_token` (خوانا توسط JS) می‌گذارد.
 * ۲) صفحه هنگام mount توکن را می‌گیرد و در هدر `x-csrf-token` می‌فرستد.
 * ۳) سرور هدر را با کوکیِ همان درخواست با مقایسه constant-time بسنجد.
 * هیچ حالتی سمت سرور نگهداری نمی‌شود؛ بنابراین بین چند instance هم سازگار است.
 */
export const CSRF_COOKIE_NAME = "csrf_token";
export const CSRF_HEADER_NAME = "x-csrf-token";
/** عمر کوکی CSRF: ۱ ساعت */
export const CSRF_MAX_AGE_SECONDS = 60 * 60;

/** توکن تصادفی جدید (بدون ذخیره‌سازی سمت سرور) */
export function generateCSRFToken(): string {
  return randomBytes(32).toString("hex");
}

/** خواندن مقدار یک کوکی از هدر `cookie` درخواست */
export function getCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return null;
}

/** فقط هدر `x-csrf-token` را می‌خواند (سازگاری با فراخوانی‌های قبلی) */
export function getCSRFTokenFromRequest(request: Request): string | null {
  return request.headers.get(CSRF_HEADER_NAME);
}

/**
 * مقایسه constant-time هدر و کوکی.
 * بدون کوکی یا بدون هدر ⇒ نامعتبر (fail-closed).
 */
export function validateCSRFToken(
  headerToken?: string | null,
  cookieToken?: string | null,
): boolean {
  if (!headerToken || !cookieToken) return false;
  const headerBytes = Buffer.from(headerToken, "utf8");
  const cookieBytes = Buffer.from(cookieToken, "utf8");
  if (headerBytes.length !== cookieBytes.length) return false;
  return timingSafeEqual(headerBytes, cookieBytes);
}

/** بررسی کامل یک درخواست: هدر `x-csrf-token` باید با کوکی `csrf_token` برابر باشد */
export function validateCSRFRequest(request: Request): boolean {
  const headerToken = getCSRFTokenFromRequest(request);
  const cookieToken = getCookieValue(request.headers.get("cookie"), CSRF_COOKIE_NAME);
  return validateCSRFToken(headerToken, cookieToken);
}