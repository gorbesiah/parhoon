"use client";

import { useState } from "react";

interface CompanyLogoProps {
  src: string;
  name: string;
}

/**
 * لوگوی شرکت. هندلر `onError` فقط در Client Component مجاز است
 * (در Server Component خطا می‌داد) و اگر تصویر بارگذاری نشود، پنهان می‌شود.
 */
export default function CompanyLogo({ src, name }: CompanyLogoProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    <img
      src={src}
      alt={`${name} logo`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-16 w-auto object-contain rounded-lg bg-gray-50 p-2 border border-gray-200"
    />
  );
}
