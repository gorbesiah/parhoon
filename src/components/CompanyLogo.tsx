"use client";

import { useState } from "react";

interface CompanyLogoProps {
  /** Optional logo URL; falls back to a generic emblem when omitted */
  src?: string;
  name: string;
  /** When true, renders a monochrome/grayscale version */
  mono?: boolean;
}

/**
 * لوگوی شرکت. اگر `src` ارائه نشده یا بارگذاری نشود، emblem پیش‌فرض نمایش داده می‌شود.
 * prop `mono` تصویر را سیاه‌وسفید (مونوکروم) نمایش می‌دهد.
 */
export default function CompanyLogo({
  src,
  name,
  mono,
}: CompanyLogoProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  const baseClassName = "h-16 w-16 object-contain rounded-[2px] bg-paper p-2 border border-line";
  const classes = mono
    ? `${baseClassName} grayscale opacity-90`
    : baseClassName;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- src is a user-supplied remote URL (any host, sometimes SVG), which next/image cannot safely optimize without config changes
    <img
      src={src ?? "/uploads/companies/placeholder.svg"}
      alt={`${name} logo`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={classes}
    />
  );
}
