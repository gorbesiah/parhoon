"use client";

import { useState } from "react";

interface CompanyLogoProps {
  /**
   * Optional logo URL. When omitted, a neutral text placeholder is rendered
   * instead of an emblem — the design brief forbids fabricated/company logos.
   */
  src?: string;
  name: string;
  /** When true, renders a monochrome/grayscale version */
  mono?: boolean;
  /** اندازهٔ نمایش لوگو */
  size?: "sm" | "md" | "lg";
  /** بدون قاب (پس‌زمینه، کادر و padding حذف می‌شود) */
  bare?: boolean;
}

const SIZE_CLASS: Record<NonNullable<CompanyLogoProps["size"]>, string> = {
  sm: "h-12 w-12",
  md: "h-16 w-16",
  lg: "h-28 w-28 sm:h-32 sm:w-32",
};

/**
 * لوگوی شرکت — فقط در پنل مدیریت (بخش غیرعمومی) استفاده می‌شود.
 *
 * اگر `src` ارائه نشود یا بارگذاری نشود، به‌جای یک emblem/لوگوی ساختگی فقط
 * یک کادر خالیِ خنثی نمایش داده می‌شود (Design Brief §3: صفر لوگوی ساختگی).
 * prop `mono` تصویر را سیاه‌وسفید (مونوکروم) نمایش می‌دهد.
 * prop `bare` قاب دور لوگو را حذف می‌کند.
 */
export default function CompanyLogo({
  src,
  name,
  mono,
  size = "md",
  bare = false,
}: CompanyLogoProps) {
  const [failed, setFailed] = useState(false);

  const baseClassName = `object-contain rounded-[2px] ${SIZE_CLASS[size]} ${
    bare ? "" : "bg-paper p-2 border border-line"
  }`;
  const classes = mono ? `${baseClassName} grayscale opacity-90` : baseClassName;

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className={`flex ${SIZE_CLASS[size]} items-center justify-center rounded-[2px] border border-dashed border-line bg-paper text-[10px] text-muted`}
      >
        —
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- src is a user-supplied remote URL (any host, sometimes SVG), which next/image cannot safely optimize without config changes
    <img
      src={src}
      alt={`${name} logo`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={classes}
    />
  );
}
