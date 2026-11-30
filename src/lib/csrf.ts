import { randomBytes, timingSafeEqual } from "crypto";
import { headers } from "next/headers";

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

/**
 * محافظت same-origin برای Server Actions.
 *
 * Next.js خودش هدر Origin را با Host مقایسه می‌کند و درخواست cross-origin را رد می‌کند،
 * اما این لایهٔ دوم صریح است و در صورت تغییر رفتار فریم‌ورک هم fail-closed می‌ماند.
 * اگر هدر Origin غایب باشد (درخواست غیرمرورگری/کلی‌ای) چیزی برای مقایسه نیست و رد نمی‌شود.
 */
export async function assertSameOrigin(): Promise<void> {
  let origin: string | null = null;
  let host: string | null = null;
  try {
    const requestHeaders = await headers();
    origin = requestHeaders.get("origin");
    host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  } catch {
    // خارج از بافت درخواست (مثلاً تست واحد) — چیزی برای مقایسه وجود ندارد
    return;
  }
  if (!origin || !host) return;

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new Error("ORIGIN_MISMATCH");
  }

  const allowedHosts = new Set(
    host
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean),
  );

  if (!allowedHosts.has(originHost.toLowerCase())) {
    throw new Error("ORIGIN_MISMATCH");
  }
}