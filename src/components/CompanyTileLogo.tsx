"use client";

import { useState } from "react";

interface CompanyTileLogoProps {
  src?: string | null;
  name: string;
  nameEn?: string | null;
}

/**
 * لوگوی مربعی کاشی شرکت. لوگوها همیشه با نسبت اصلی و داخل قاب مربعی
 * نمایش داده می‌شوند؛ در نبود لوگو یا خطای بارگذاری، نشان معماری جایگزین می‌شود.
 */
export default function CompanyTileLogo({ src, name }: CompanyTileLogoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- local SVG placeholder keeps the tile fallback independent of image optimizer configuration
      <img
        src="/uploads/companies/placeholder.svg"
        alt={`نشان جای لوگوی ${name}`}
        loading="lazy"
        className="company-tile-logo logo h-full w-full object-contain"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- src is a user-supplied remote URL (any host, sometimes SVG), which next/image cannot safely optimize without config changes
    <img
      src={src}
      alt={`لوگوی ${name}`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="company-tile-logo logo h-full w-full object-contain"
    />
  );
}
