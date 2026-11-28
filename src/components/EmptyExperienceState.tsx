import Link from "next/link";
import { Button } from "@/components/ui/button";

interface EmptyExperienceStateProps {
  /** نام شرکت (اختیاری) */
  companyName?: string;
  /** کاربر لاگین کرده است؟ */
  isAuthenticated: boolean;
  /** مسیر ورود برای کاربران مهمان */
  loginHref: string;
  /** لینک داخلی برای کاربران لاگین‌شده (مثلاً بخش ثبت تجربه) */
  registerHref?: string;
  title?: string;
  description?: string;
  ctaLabel?: string;
  /** اگر داده شود، به‌جای دکمهٔ لینکی رندر می‌شود (مثلاً دیالوگ ثبت تجربه) */
  action?: React.ReactNode;
}

/**
 * حالت خالیِ بخش تجربه‌ها — لحن ویرایشی و سادهٔ برند.
 * برای کاربر لاگین‌شده به فرم ثبت تجربه و برای مهمان به صفحهٔ ورود هدایت می‌کند.
 */
export default function EmptyExperienceState({
  companyName,
  isAuthenticated,
  loginHref,
  registerHref,
  title = "هنوز تجربه‌ای ثبت نشده — اولین تجربه را شما ثبت کنید",
  description,
  ctaLabel = "ثبت تجربه",
  action,
}: EmptyExperienceStateProps) {
  const resolvedDescription =
    description ??
    (companyName
      ? `تجربهٔ واقعی‌ات از ${companyName} می‌تواند به آدم‌های بعدی کمک کند انتخاب دقیق‌تری داشته باشند.`
      : "تجربهٔ واقعی آدم‌ها می‌تواند به دیگران کمک کند انتخاب دقیق‌تری داشته باشند.");

  return (
    <div className="rounded-[2px] border border-dashed border-line bg-paper px-6 py-12 text-center">
      <span aria-hidden="true" className="mx-auto mb-5 block h-[3px] w-14 rounded-[2px] bg-accent" />

      <h3 className="text-xl font-extrabold tracking-tight text-ink">{title}</h3>
      <p className="mx-auto mt-3 max-w-md text-[15px] leading-8 text-muted">
        {resolvedDescription}
      </p>

      <div className="mt-6 flex justify-center">
        {action ? (
          action
        ) : isAuthenticated && registerHref ? (
          <Button asChild className="hover:bg-accent hover:border-accent">
            <Link href={registerHref}>{ctaLabel}</Link>
          </Button>
        ) : (
          <Button asChild className="hover:bg-accent hover:border-accent">
            <Link href={loginHref}>{ctaLabel}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
