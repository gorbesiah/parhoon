import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import { CSRF_FORM_FIELD } from "./csrf-constants";

export { CSRF_FORM_FIELD };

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
 * محافظت CSRF فرم‌های پنل مدیریت (الگوی synchronizer token وابسته به نشست).
 *
 * برای فرم‌های HTML نمی‌توان از هدر استفاده کرد، بنابراین توکن در فیلد مخفی
 * `csrfToken` رندر می‌شود. توکن با HMAC از شناسهٔ کاربر و یک بازهٔ زمانی ساخته
 * می‌شود؛ یعنی:
 *  ۱) مهاجم بین‌سایتی نمی‌تواند آن را بسازد (کلید فقط روی سرور است)،
 *  ۲) توکن یک کاربر برای کاربر دیگر معتبر نیست،
 *  ۳) توکن به‌صورت ساعتی می‌چرخد و یک بازهٔ Grace دارد تا فرمِ بازِ کاربر
 *     با تأخیر ارسال شود و بی‌دلیل رد نشود.
 */
const CSRF_TOKEN_VERSION = "v1";
/** طول هر بازهٔ چرخش توکن: یک ساعت */
const CSRF_TOKEN_BUCKET_SECONDS = 60 * 60;
/** تعداد بازه‌های قبلی که هنوز پذیرفته می‌شوند (تحمل تأخیر رندر → ارسال) */
const CSRF_TOKEN_GRACE_BUCKETS = 1;

/** کلید امضای توکن: از env خوانده می‌شود و در production اجباری است. */
function csrfSecret(): string {
  const explicit = process.env.CSRF_SECRET?.trim();
  if (explicit) return explicit;
  const jwtSecret = process.env.JWT_ACCESS_SECRET?.trim();
  if (jwtSecret) return jwtSecret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("CSRF_SECRET or JWT_ACCESS_SECRET must be set in production");
  }
  return "parhoon-csrf-secret-change-this-in-production";
}

function tokenBucket(now: number): number {
  return Math.floor(now / (CSRF_TOKEN_BUCKET_SECONDS * 1000));
}

function signToken(userId: string, bucket: number): string {
  return createHmac("sha256", csrfSecret())
    .update(`${CSRF_TOKEN_VERSION}:${userId}:${bucket}`)
    .digest("hex");
}

/** ساخت توکن CSRF وابسته به نشست کاربر */
export function createCsrfToken(userId: string, now: number = Date.now()): string {
  return signToken(userId, tokenBucket(now));
}

function safeEqual(a: string, b: string): boolean {
  const aBytes = Buffer.from(a, "utf8");
  const bBytes = Buffer.from(b, "utf8");
  if (aBytes.length !== bBytes.length) return false;
  return timingSafeEqual(aBytes, bBytes);
}

/** اعتبارسنجی توکن (بازهٔ جاری + یک بازهٔ Grace) */
export function validateCsrfToken(
  token: string | null | undefined,
  userId: string,
  now: number = Date.now(),
): boolean {
  if (!token) return false;
  const bucket = tokenBucket(now);
  for (let i = 0; i <= CSRF_TOKEN_GRACE_BUCKETS; i += 1) {
    if (safeEqual(token, signToken(userId, bucket - i))) return true;
  }
  return false;
}

/**
 * بررسی توکن CSRF موجود در FormData.
 * در صورت نبودن/نامعتبر بودن ⇒ throw (fail-closed) تا هیچ تغییری در دیتابیس رخ ندهد.
 */
export function assertCsrfToken(
  formData: FormData,
  userId: string,
  now: number = Date.now(),
): void {
  const raw = formData.get(CSRF_FORM_FIELD);
  const token = typeof raw === "string" ? raw : null;
  if (!validateCsrfToken(token, userId, now)) {
    throw new Error("CSRF_TOKEN_INVALID");
  }
}

/**
 * نسخهٔ «مهربان» بررسی توکن: به‌جای خطای ۵۰۰، کاربر به صفحهٔ مبدأ با کد خطای
 * `csrf` هدایت می‌شود. `onInvalid` معمولاً یک redirect است.
 * در هر حال fail-closed است: اگر `onInvalid` به هر دلیل برنگردد، خطا throw می‌شود.
 */
export function assertCsrfTokenOr(
  formData: FormData,
  userId: string,
  onInvalid: () => void,
): void {
  let valid = false;
  try {
    assertCsrfToken(formData, userId);
    valid = true;
  } catch {
    // توکن نامعتبر ⇒ مسیر هدایت به کاربر
  }
  if (!valid) {
    onInvalid();
    throw new Error("CSRF_TOKEN_INVALID");
  }
}

/**
 * بررسی double-submit برای فرم‌هایی که توکن را در فیلد فرم می‌فرستند.
 *
 * مرجع مقایسه، کوکی `csrf_token` است (که توسط روت `/api/auth/csrf` صادر می‌شود).
 * مهاجم بین‌سایتی نه می‌تواند کوکی کاربر را بخواند و نه آن را جایگزین کند،
 * بنابراین نمی‌تواند جفت «کوکی + فیلد» را بسازد.
 */
export async function validateCsrfFormToken(formData: FormData): Promise<boolean> {
  try {
    const raw = formData.get(CSRF_FORM_FIELD);
    const token = typeof raw === "string" ? raw : null;
    if (!token) return false;
    const cookieStore = await cookies();
    const cookieToken = cookieStore.get(CSRF_COOKIE_NAME)?.value ?? null;
    return validateCSRFToken(token, cookieToken);
  } catch {
    // خارج از بافت درخواست ⇒ توکن در دسترس نیست ⇒ نامعتبر
    return false;
  }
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