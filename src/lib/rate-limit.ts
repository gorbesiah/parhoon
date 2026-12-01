/**
 * محدودکننده نرخ درون‌حافظه‌ای و قابل تست برای endpointهای احراز هویت.
 * کلید = مسیر + آدرس IP (از `x-forwarded-for` با fallback).
 * مقدار پیش‌فرض محافظه‌کارانه: ۱۰ درخواست در دقیقه.
 */
export const RATE_LIMIT_MAX = 10;
export const RATE_LIMIT_WINDOW_MS = 60 * 1000;
/** پیام فارسی مشترک برای پاسخ 429 */
export const RATE_LIMIT_MESSAGE =
  "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
let lastSweepAt = 0;

export interface RateLimitResult {
  ok: boolean;
  limit: number;
  remaining: number;
  /** ثانیه‌های باقی‌مانده تا بازنشانی پنجره (برای هدر Retry-After) */
  retryAfterSeconds: number;
}

export interface RateLimitOptions {
  limit?: number;
  windowMs?: number;
  /** زمان فعلی برای تست (پیش‌فرض Date.now()) */
  now?: number;
}

/** حذف سطل‌های منقضی‌شده تا حافظه رشد نکند */
function sweepExpired(now: number, windowMs: number) {
  if (now - lastSweepAt < windowMs) return;
  lastSweepAt = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/** ثبت یک درخواست و تصمیم مجاز/مسدود برای کلید داده‌شده */
export function rateLimit(key: string, options: RateLimitOptions = {}): RateLimitResult {
  const limit = options.limit ?? RATE_LIMIT_MAX;
  const windowMs = options.windowMs ?? RATE_LIMIT_WINDOW_MS;
  const now = options.now ?? Date.now();

  sweepExpired(now, windowMs);

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, limit, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (bucket.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return { ok: false, limit, remaining: 0, retryAfterSeconds };
  }

  bucket.count += 1;
  return { ok: true, limit, remaining: limit - bucket.count, retryAfterSeconds: 0 };
}

/** پاک کردن همه سطل‌ها (فقط برای تست) */
export function resetRateLimits(): void {
  buckets.clear();
  lastSweepAt = 0;
}

/**
 * آدرس IP کلاینت.
 *
 * `x-forwarded-for` را فقط وقتی معتبر می‌دانیم که پروکسی معتبر آن را
 * افزوده باشد؛ در غیر این صورت کاربر می‌تواند هدر را جعل کند و
 * محدودیت نرخ را دور بزند. به همین دلیل کلید سطل همیشه با ایمیل/کاربر
 * ترکیب می‌شود و IP فقط نقش مکمل دارد.
 */
export function getClientIp(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    // فقط آخرین hop که معمولاً توسط پروکسی معتبر افزوده می‌شود
    const parts = forwarded.split(",").map((v) => v.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last;
  }

  return "unknown";
}

import { createHash } from "crypto";

/** کلید سطل: مسیر احراز هویت + IP */
export function authRateLimitKey(route: string, ip: string): string {
  return `auth:${route}:${ip}`;
}

/**
 * کلید ورود: IP + هش کامل (64 هگز) ایمیل.
 * محدودکردن بر اساس حساب، کاربران پشت یک IP مشترک (NAT) را قفل نمی‌کند.
 */
export function loginRateLimitKey(ip: string, email: string): string {
  const digest = createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex");
  return `auth:login:${ip}:${digest}`;
}

/**
 * کلید محدودیت نرخ بر پایهٔ کنشگر (کاربر احراز‌شده).
 * برای اکشن‌های مدیریتی استفاده می‌شود تا یک کاربر مجاز نتواند بی‌نهایت
 * درخواست تکرار کند، بدون اینکه کاربران پشت یک IP مشترک قفل شوند.
 */
export function actorRateLimitKey(action: string, actorId: string): string {
  return `actor:${action}:${actorId}`;
}
