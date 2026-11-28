"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

/**
 * لودینگ اسکرین لندینگ — ~1.5 ثانیه با progress نارنجی.
 * prefers-reduced-motion: بدون لودینگ (instant).
 */
export default function LoadingScreen() {
  const reduced = useReducedMotion();
  const [fading, setFading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (reduced) {
      // reduced motion: بدون انیمیشن، باید همان لحظه مخفی شود
      // eslint-disable-next-line react-hooks/set-state-in-effect -- پنهان‌کردن هم‌زمان در شاخهٔ reduced-motion (بدون تایمر)
      setDone(true);
      return;
    }
    const t1 = window.setTimeout(() => setFading(true), 1350);
    const t2 = window.setTimeout(() => setDone(true), 1900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reduced]);

  if (done) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-[18px] bg-paper transition-opacity duration-500 ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      <span className="brandmark scale-[1.6]" />
      <div className="font-vazirmatn text-[22px] font-black tracking-tight text-ink">
        چینه
      </div>
      <div className="h-[3px] w-[160px] overflow-hidden rounded-full bg-line">
        <div className="loading-bar h-full w-full origin-right rounded-full bg-accent" />
      </div>
    </div>
  );
}
