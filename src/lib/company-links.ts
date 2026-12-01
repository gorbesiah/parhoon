/**
 * کمک‌تابع‌های نرمال‌سازی لینک‌های شرکت (وبسایت/اینستاگرام/لینکدین/لوگو).
 *
 * منبع واحد: هم schemaهای ورودی (`src/lib/validations.ts`) و هم رندر صفحات
 * عمومی از همین توابع استفاده می‌کنند تا مقدار ذخیره‌شده و لینک نمایش‌داده‌شده
 * همیشه هم‌خوان باشند.
 *
 * قواعد امنیتی:
 * - فقط `http:`/`https:` مجاز است؛ `javascript:`، `data:`، `vbscript:` و
 *   هر اسکیم دیگری رد می‌شود (چون مقدار مستقیماً به `href` تبدیل می‌شود).
 * - برای لوگو، مسیر داخلی `/uploads/companies/<file>` هم پذیرفته می‌شود
 *   چون آپلودر همین مسیر را تولید می‌کند.
 */

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

/** آیا رشته یک URL ایمن (فقط http/https) است؟ */
export function isSafeHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return false;
  return parsed.hostname.length > 0;
}

function parseHttpUrl(value: string): URL | null {
  const trimmed = value.trim();
  if (!isSafeHttpUrl(trimmed)) return null;
  try {
    return new URL(trimmed);
  } catch {
    return null;
  }
}

/** نرمال‌سازی وبسایت — فقط URL کامل با اسکیم http/https. */
export function normalizeCompanyWebsite(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return isSafeHttpUrl(trimmed) ? trimmed : null;
}

const INSTAGRAM_HANDLE = /^[A-Za-z0-9._-]{1,64}$/;

/**
 * نرمال‌سازی اینستاگرام — `@handle`، `handle`، `instagram.com/handle` یا
 * URL کامل اینستاگرام را به `https://instagram.com/<handle>` تبدیل می‌کند.
 */
export function normalizeCompanyInstagram(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;

  let raw = value.trim();
  if (!raw) return null;
  if (raw.startsWith("@")) raw = raw.slice(1);
  if (!raw) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
  const looksLikeHost = /(?:^|\/\/)(?:www\.)?instagram\.com\//i.test(raw);

  if (hasScheme || looksLikeHost) {
    const candidate = hasScheme ? raw : `https://${raw.replace(/^\/\//, "")}`;
    const url = parseHttpUrl(candidate);
    if (!url) return null;

    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host !== "instagram.com") return null;

    const path = url.pathname.replace(/^\/+/, "").replace(/\/+$/, "");
    if (!path) return null;
    return `https://instagram.com/${path}${url.search}`;
  }

  if (!INSTAGRAM_HANDLE.test(raw)) return null;
  return `https://instagram.com/${raw}`;
}

const LINKEDIN_SLUG = /^[A-Za-z0-9._-]{1,120}$/;

/**
 * نرمال‌سازی لینکدین — اسلاگ (`kavir-demo`)، مسیر (`company/aria-tech`)،
 * `linkedin.com/company/...` یا URL کامل را به
 * `https://linkedin.com/company/<slug>` تبدیل می‌کند.
 */
export function normalizeCompanyLinkedin(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;

  let raw = value.trim();
  if (!raw) return null;
  if (raw.startsWith("@")) raw = raw.slice(1);
  if (!raw) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw);
  const looksLikeHost = /(?:^|\/\/)(?:www\.)?linkedin\.com\//i.test(raw);

  if (hasScheme || looksLikeHost) {
    const candidate = hasScheme ? raw : `https://${raw.replace(/^\/\//, "")}`;
    const url = parseHttpUrl(candidate);
    if (!url) return null;

    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host !== "linkedin.com") return null;

    const path = url.pathname.replace(/^\/+/, "").replace(/\/+$/, "");
    if (!path) return null;
    return `https://linkedin.com/${path}${url.search}`;
  }

  if (raw.toLowerCase().startsWith("company/")) {
    const slug = raw.slice("company/".length).replace(/^\/+|\/+$/g, "");
    if (!LINKEDIN_SLUG.test(slug)) return null;
    return `https://linkedin.com/company/${slug}`;
  }

  if (!LINKEDIN_SLUG.test(raw)) return null;
  return `https://linkedin.com/company/${raw}`;
}

/** برچسب نمایشی اینستاگرام (handle با @) */
export function instagramDisplayLabel(value: string | null | undefined): string | null {
  const url = normalizeCompanyInstagram(value);
  if (!url) return null;
  const path = new URL(url).pathname.replace(/^\/+|\/+$/g, "");
  const handle = path.split("/")[0] ?? "";
  return handle ? `@${handle}` : null;
}

/** برچسب نمایشی لینکدین (اسلاگ صفحه) */
export function linkedinDisplayLabel(value: string | null | undefined): string | null {
  const url = normalizeCompanyLinkedin(value);
  if (!url) return null;
  const path = new URL(url).pathname.replace(/^\/+|\/+$/g, "");
  const parts = path.split("/").filter(Boolean);
  const slug = parts.length >= 2 && parts[0] === "company" ? parts[1] : parts[0];
  return slug ?? null;
}

/** مسیر داخلی مجاز برای لوگو (خروجی آپلودر) */
export const INTERNAL_LOGO_PATH = /^\/uploads\/companies\/[A-Za-z0-9._-]{1,160}$/;

/** نرمال‌سازی لوگو — URL ایمن یا مسیر داخلی `/uploads/companies/...`. */
export function normalizeCompanyLogo(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) {
    return INTERNAL_LOGO_PATH.test(trimmed) ? trimmed : null;
  }
  return isSafeHttpUrl(trimmed) ? trimmed : null;
}
