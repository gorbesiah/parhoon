"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { toPersianDigits } from "@/lib/utils";

const SEGMENTS = [1, 2, 3, 4, 5];

interface RatingBarDisplayProps {
  value: number | null;
  /** Decimals shown in the "X از ۵" label (averages use 1). */
  decimalPlaces?: number;
  className?: string;
}

/**
 * نمایش امتیاز: یک خط پیوسته با پرشدگی نسبتی، سرتیغ رادیکال و
 * برچسب «X از ۵». اگر value خالی باشد هیچ چیزی نمایش داده نمی‌شود.
 */
export function RatingBarDisplay({
  value,
  decimalPlaces = 0,
  className,
}: RatingBarDisplayProps) {
  if (value === null || Number.isNaN(value)) {
    return null;
  }
  const label = toPersianDigits(value.toFixed(decimalPlaces));
  const percentage = Math.max(0, Math.min(100, (value / 5) * 100));

  return (
    <span
      className={cn("inline-flex items-center gap-2", className)}
      role="img"
      aria-label={`${label} از ۵`}
    >
      <span
        data-rating-track
        aria-hidden="true"
        className="relative block h-[6px] w-[72px] rounded-[2px] bg-line"
      >
        <span
          data-rating-fill
          className="block h-full rounded-[2px] bg-accent"
          style={{ width: `${percentage}%` }}
        />
        <span className="absolute -end-[5px] -top-[5px] text-[7px] leading-none text-accent-deep">
          ◆
        </span>
      </span>
      <span className="whitespace-nowrap text-xs font-medium text-ink">
        {label} از ۵
      </span>
    </span>
  );
}

interface RatingBarInputProps {
  value: number | null;
  onChange: (value: number) => void;
  /** Label for the radiogroup, e.g. «امتیاز تجربه همکاری از ۱ تا ۵» */
  label?: string;
}

/**
 * ثبت امتیاز ۱ تا ۵: پنج گام قابل کلیک روی یک track پیوسته.
 * با کلیدهای جهت‌دار/Home/End انتخاب می‌شود.
 */
export function RatingBarInput({
  value,
  onChange,
  label = "امتیاز از ۱ تا ۵",
}: RatingBarInputProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function select(step: number) {
    onChange(step);
    refs.current[step - 1]?.focus();
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    const next =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? Math.min(5, (value ?? 0) + 1)
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? Math.max(1, (value ?? 5) - 1)
          : event.key === "Home"
            ? 1
            : event.key === "End"
              ? 5
              : null;
    if (next !== null) {
      event.preventDefault();
      select(next);
    }
  }

  return (
    <div className="flex items-center gap-2 py-2">
      <div
        role="radiogroup"
        aria-label={label}
        className="flex h-3 w-[150px] overflow-hidden rounded-[2px] bg-line"
      >
        {SEGMENTS.map((step) => {
          const checked = value === step;
          return (
            <button
              key={step}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={toPersianDigits(step)}
              ref={(el) => {
                refs.current[step - 1] = el;
              }}
              tabIndex={checked || (value === null && step === 1) ? 0 : -1}
              onClick={() => select(step)}
              onKeyDown={(event) => handleKey(event)}
              className={cn(
                "h-full min-w-0 flex-1 border-l border-white/45 outline-none first:border-l-0",
                "focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white",
                step <= (value ?? 0) ? "bg-accent" : "bg-line hover:bg-accent/40",
              )}
            />
          );
        })}
      </div>
      <span aria-hidden="true" className="-ms-1 text-[7px] leading-none text-accent-deep">
        ◆
      </span>
    </div>
  );
}
