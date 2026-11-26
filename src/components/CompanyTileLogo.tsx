"use client";

import { useState } from "react";

interface CompanyTileLogoProps {
  src?: string | null;
  name: string;
  nameEn?: string | null;
}

/**
 * لوگوی کاشی شرکت در صفحهٔ اصلی.
 * لوگو به‌صورت مونو (سیاه‌وسفید) نمایش داده می‌شود و اگر تصویری نبود
 * یا بارگذاری نشد، نشان خنثی جای لوگو نمایش داده می‌شود.
 */
export default function CompanyTileLogo({ src, name }: CompanyTileLogoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- local placeholder keeps the tile fallback independent of image optimizer configuration
      <img
        src="/uploads/companies/placeholder.png"
        alt={`نشان جای لوگوی ${name}`}
        loading="lazy"
        className="logo mono-logo h-16 w-16 object-contain"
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
      className="logo mono-logo h-16 w-16 object-contain"
    />
  );
}
