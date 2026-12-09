"use client";

import { useEffect, useRef, useState } from "react";

interface LandingLoaderProps {
  onEnter: () => void;
}

/**
 * لودینگ تمام‌صفحه (HANDOFF §۴ «لودینگ»):
 * کلمهٔ غول‌پیکر قرمز «چینه» که با clip-path در ۲٫۲ ثانیه آشکار می‌شود،
 * شمارندهٔ فارسی «۰٪ تا ۱۰۰٪» با فونت دست‌خط، و دکمهٔ «ورود».
 * با کلیک، لودینگ به بالا می‌رود (translateY(-101%) در ۰٫۹ ثانیه).
 */
export default function LandingLoader({ onEnter }: LandingLoaderProps) {
  const [pct, setPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [out, setOut] = useState(false);
  const [reveal, setReveal] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      // با کاهش حرکت: بدون انیمیشن، اما با یک فریم تأخیر تا hydration mismatch نداشته باشیم
      const t = setTimeout(() => {
        setPct(100);
        setReady(true);
        setReveal(true);
      }, 0);
      return () => clearTimeout(t);
    }

    // آشکارسازی کلمه پس از یک ضربه
    const revealTimer = setTimeout(() => setReveal(true), 120);

    // شمارندهٔ فارسی ۰٪ تا ۱۰۰٪
    let value = 0;
    timerRef.current = setInterval(() => {
      // پرش‌های نامنظم تا حس «بارگذاری واقعی» بدهد
      const step = value < 60 ? 6 + Math.random() * 10 : 2 + Math.random() * 5;
      value = Math.min(100, value + step);
      setPct(Math.round(value));
      if (value >= 100) {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
        setReady(true);
      }
    }, 110);

    return () => {
      clearTimeout(revealTimer);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function handleEnter() {
    if (!ready) return;
    setOut(true);
    // فریم بعد از پایان انیمیشن خروج ظاهر می‌شود
    window.setTimeout(onEnter, 880);
  }

  return (
    <div
      className={`lnd-loader${out ? " lnd-out" : ""}${reveal ? " lnd-reveal" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="در حال بارگذاری"
    >
      <div className="lnd-word" aria-hidden="true">
        چینه
      </div>
      <div className="lnd-row">
        <span className="lnd-pct" aria-live="polite">
          {pct.toLocaleString("fa-IR")}٪
        </span>
        <button
          type="button"
          className={`lnd-enter${ready ? " lnd-ready" : ""}`}
          onClick={handleEnter}
          disabled={!ready}
          tabIndex={ready ? 0 : -1}
        >
          ورود
        </button>
      </div>
    </div>
  );
}
