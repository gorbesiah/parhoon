"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

/**
 * دکمهٔ «بازگشت» صفحات داخلی — معادل .back در shell-template.html:
 * قرص ثابت در گوشهٔ بالا-چپ داخل حاشیهٔ شیشه‌ای (m = 36px از لبه).
 * اگر تاریخچهٔ مرورگر عمقی نداشته باشد، به صفحهٔ اصلی برمی‌گردد.
 * ظاهر از .ch-back (frame.css) می‌آید؛ فقط موقعیت ثابت اینجا اضافه می‌شود.
 */
export default function PageBack({ label = "بازگشت" }: { label?: string }) {
  const router = useRouter();

  const go = useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.replace("/");
  }, [router]);

  return (
    <button
      type="button"
      onClick={go}
      className="ch-back"
      style={{
        position: "fixed",
        top: "calc(var(--ch-inset, 24px) + 14px)",
        left: "calc(var(--ch-inset, 24px) + 22px)",
        zIndex: 30,
      }}
    >
      {label}
    </button>
  );
}