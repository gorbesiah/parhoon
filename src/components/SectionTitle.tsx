import { cn } from "@/lib/cn";

interface SectionTitleProps {
  /** برچسب کوچک بالای تیتر (مهر/کیکر برند) */
  kicker?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** سطح تیتر — h1 برای صفحه، h2 برای سکشن */
  level?: 1 | 2;
  id?: string;
  className?: string;
}

/**
 * تیتر گرافیکی سکشن‌ها: کیکر کوچک با مُهر accent، تیتر درشت وزیرمتن و
 * یک خط برند کنار آن. رنگ‌ها فقط از توکن‌های موجود در globals.css استفاده می‌کنند.
 */
export default function SectionTitle({
  kicker,
  title,
  description,
  level = 2,
  id,
  className,
}: SectionTitleProps) {
  const Heading = level === 1 ? "h1" : "h2";

  return (
    <div className={cn("mb-8", className)}>
      {kicker ? (
        <div className="mb-3 flex items-center gap-2">
          <span aria-hidden="true" className="h-2.5 w-2.5 rotate-45 bg-accent" />
          <span className="font-vazirmatn text-[12px] font-bold tracking-[1.5px] text-accent-deep">
            {kicker}
          </span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Heading
          id={id}
          className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl"
        >
          {title}
        </Heading>
        <span aria-hidden="true" className="h-[3px] w-12 rounded-[2px] bg-accent sm:w-16" />
      </div>

      {description ? (
        <p className="mt-3 max-w-2xl text-[15px] leading-8 text-muted">{description}</p>
      ) : null}
    </div>
  );
}
