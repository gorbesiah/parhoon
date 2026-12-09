"use client";

import { useEffect, useRef } from "react";

interface LandingStatsProps {
  /** تعداد کل تجربه‌های دفتر فعال */
  views: number;
  /** امتیاز کلی از ۵ یا null (وقتی پشتیبانی نمی‌شود) */
  score: number | null;
  /** برچسب کوچک زیر آمار */
  note?: string;
}

/**
 * ستون آمار (HANDOFF §۴ «آمار و شمارنده»):
 * «دیدگاه» بالای خط نشانگر و «امتیاز کلی (از ۵)» پایین آن (فاصلهٔ ۲۲px)،
 * هر دو وسط‌چین. پایین ستون: «دادهٔ نمونه».
 */
export default function LandingStats({ views, score, note = "دادهٔ نمونه" }: LandingStatsProps) {
  return (
    <div className="lnd-stats" aria-live="polite">
      <div className="lnd-stat-a">
        <b>{views.toLocaleString("fa-IR")}</b>
        <span>دیدگاه</span>
      </div>
      <div className="lnd-stat-c">
        <b>
          {score === null
            ? "—"
            : score.toLocaleString("fa-IR", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}
        </b>
        <span>امتیاز کلی از ۵</span>
      </div>
      <div className="lnd-stat-note">{note}</div>
    </div>
  );
}

/** شمارندهٔ پایین ستون فهرست — «۳ / ۱۲» */
export function LandingCounter({ current, total }: { current: number; total: number }) {
  return (
    <div className="lnd-cnt" aria-live="polite">
      <span className="lnd-cnt-nums" dir="ltr">
        {current.toLocaleString("fa-IR")} / {total.toLocaleString("fa-IR")}
      </span>
    </div>
  );
}

/**
 * دکمهٔ تم: فقط یک کلمه، با برچسب غلتان و گذار دایره‌ای.
 *
 * برای پرهیز از خطای hydration و از lint (`setState` داخل effect)،
 * برچسب و جهت غلتان مستقیماً روی DOM به‌روز می‌شوند (الگوی ThemeToggle).
 */
export function LandingThemeButton() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const label = root.getAttribute("data-theme") === "dark" ? "روشن" : "تیره";
    if (spanRef.current) spanRef.current.textContent = label;
  }, []);

  function setLabel(next: "تیره" | "روشن", dir: "up" | "down") {
    const btn = btnRef.current;
    const span = spanRef.current;
    if (!btn || !span) return;
    btn.setAttribute("data-dir", dir);
    if (dir === "up") span.textContent = next;
  }

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    const nextLabel = next === "dark" ? "روشن" : "تیره";

    const apply = () => {
      root.setAttribute("data-theme", next);
      root.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("chineh-theme", next);
      } catch {
        // بی‌اهمیت
      }
      // برچسب غلتان
      setLabel(nextLabel, "down");
      window.setTimeout(() => setLabel(nextLabel, "up"), 220);
    };

    // گذار دایره‌ای از محل دکمه با View Transitions API
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (typeof doc.startViewTransition === "function" && !reduce) {
      const rect = btnRef.current?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 40;
      const y = rect ? rect.top + rect.height / 2 : window.innerHeight - 40;
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );
      document.documentElement.style.setProperty("--lnd-vt-x", `${x}px`);
      document.documentElement.style.setProperty("--lnd-vt-y", `${y}px`);
      document.documentElement.style.setProperty("--lnd-vt-r", `${radius}px`);
      document.documentElement.classList.add("lnd-vt");
      const t = doc.startViewTransition(apply);
      t.finished.finally(() => {
        document.documentElement.classList.remove("lnd-vt");
      });
    } else {
      apply();
    }
  }

  return (
    <button
      ref={btnRef}
      type="button"
      className="lnd-theme"
      data-dir="up"
      onClick={toggleTheme}
      aria-label="تغییر حالت رنگی"
    >
      <span ref={spanRef}>تیره</span>
    </button>
  );
}
