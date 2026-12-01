/**
 * ثابت‌های مشترک لایهٔ CSRF.
 *
 * این فایل عمداً هیچ import سمت‌سروری ندارد تا کامپوننت‌های «use client»
 * بتوانند نام فیلد را بدون کشیدن `next/headers` به باندل کلاینت وارد کنند.
 */

/** نام فیلد مخفی توکن CSRF در فرم‌های HTML */
export const CSRF_FORM_FIELD = "csrfToken";
