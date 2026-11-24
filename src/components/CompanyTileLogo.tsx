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
 * یا بارگذاری نشد، حروف اول نام جای آن نمایش داده می‌شود.
 */
export default function CompanyTileLogo({ src, name, nameEn }: CompanyTileLogoProps) {
  const [failed, setFailed] = useState(false);
  const fallback = (nameEn ? nameEn.split(" ")[0] : name).slice(0, 8);

  if (!src || failed) {
    return (
      <span className="logo text-[clamp(17px,2vw,27px)] mono-logo font-black">
        {fallback}
      </span>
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
      className="logo mono-logo h-12 w-12 object-contain"
    />
  );
}
