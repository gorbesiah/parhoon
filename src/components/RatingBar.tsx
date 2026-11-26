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
 * نمایش امتیاز: پنج سگمنت خطی (radius برند) با fill توکن accent روی track توکن line
 * و کنارش فقط «X از ۵» با ارقام فارسی. اگر value خالی باشد (rumor/other)
 * هیچ چیزی نمایش داده نمی‌شود.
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
  return (
    <span
      className={cn("inline-flex items-center gap-2", className)}
      role="img"
      aria-label={`${label} از ۵`}
    >
      <span className="flex items-center gap-[3px]" aria-hidden="true">
        {SEGMENTS.map((step) => {
          const fill = Math.max(0, Math.min(1, value - (step - 1)));
          return (
            <span
              key={step}
              className="h-[6px] w-[18px] overflow-hidden rounded-[2px] bg-line"
            >
              <span
                className="block h-full rounded-[2px] bg-accent"
                style={{ width: `${fill * 100}%` }}
              />
            </span>
          );
        })}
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
 * ثبت امتیاز ۱ تا ۵: سگمنت‌ها با کلیک و کلیدهای جهت‌دار/Home/End انتخاب می‌شوند
 * (role=radiogroup با focus روی گزینهٔ انتخابی).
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
    <div
      role="radiogroup"
      aria-label={label}
      className="flex items-center gap-[3px] py-2"
    >
      {SEGMENTS.map((step) => {
        const checked = value === step;
        return (
          <button
            key={step}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${toPersianDigits(step)}`}
            ref={(el) => {
              refs.current[step - 1] = el;
            }}
            tabIndex={checked || (value === null && step === 1) ? 0 : -1}
            onClick={() => select(step)}
            onKeyDown={(event) => handleKey(event)}
            className={cn(
              "h-3 w-[30px] rounded-[2px] transition-colors outline-none",
              "focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1",
              step <= (value ?? 0) ? "bg-accent" : "bg-line hover:bg-accent/40",
            )}
          />
        );
      })}
    </div>
  );
}
