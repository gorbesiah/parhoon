import { cn } from "@/lib/cn";

const SUCCESS_MESSAGES: Record<string, string> = {
  "company-added": "شرکت جدید ثبت شد.",
  "company-updated": "تغییرات شرکت ذخیره شد.",
  "company-toggled": "وضعیت فعال‌بودن شرکت تغییر کرد.",
  "company-deleted": "شرکت حذف شد.",
  "review-updated": "تغییرات نظر ذخیره شد.",
  "review-deleted": "نظر حذف شد.",
};

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "ورودی معتبر نیست — مقدارها را بررسی کنید.",
  notfound: "آیتم موردنظر یافت نشد.",
  "has-deps": "این شرکت نظر یا رکورد امتیاز دارد و قابل حذف کامل نیست — از غیرفعال‌سازی استفاده کنید.",
  forbidden: "با نقش شما فقط moderate کردن مجاز است؛ ویرایش محتوایی فقط برای مدیر.",
  "hard-has-deps": "این نظر وابستگی (پاسخ/لایک/لاگ/امتیاز) دارد — حذف کامل انجام نشد.",
  "already-deleted": "این نظر قبلاً حذف شده است.",
  "reason-required": "برای رد یا درخواست اصلاح، وارد کردن دلیل الزامی است.",
  csrf: "درخواست نامعتبر یا منقضی شده است — صفحه را تازه کنید و دوباره تلاش کنید.",
};

interface ResultBannerProps {
  /** searchParams صفحه (پس از await) */
  params: Record<string, string | string[] | undefined>;
}

/** بنر پیام نتیجهٔ actionها روی صفحات پنل */
export function ResultBanner({ params }: ResultBannerProps) {
  const successKey = Object.keys(SUCCESS_MESSAGES).find((k) => params[k] === "1");
  const errorParam = typeof params.error === "string" ? params.error : undefined;
  const errorKey =
    Object.keys(ERROR_MESSAGES).find((k) => params[k] === "1") ??
    (errorParam && errorParam in ERROR_MESSAGES ? errorParam : undefined);
  if (!successKey && !errorKey) return null;

  return (
    <p
      role={errorKey ? "alert" : "status"}
      className={cn(
        "mb-6 rounded-[2px] border px-4 py-3 text-sm font-vazirmatn",
        errorKey
          ? "border-accent/30 bg-accent/10 text-accent-deep"
          : "border-g-400/30 bg-g-400/15 text-g-800",
      )}
    >
      {errorKey ? ERROR_MESSAGES[errorKey] : SUCCESS_MESSAGES[successKey!]}
    </p>
  );
}
