"use client";

import { useEffect, useRef } from "react";

const THEME_KEY = "chineh-theme";

type Theme = "dark" | "light";

function readTheme(): Theme {
  const root = document.documentElement;
  return root.getAttribute("data-theme") === "dark" || root.classList.contains("dark")
    ? "dark"
    : "light";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.classList.toggle("dark", theme === "dark");
}

/**
 * دکمهٔ تغییر تم.
 *
 * نکتهٔ hydration: مقدار تم روی سرور همیشه «light» است (اسکریپت inline در
 * `<head>` قبل از رندر، تم واقعی را اعمال می‌کند). اگر محتوای وابسته به تم
 * مستقیماً از `document` خوانده شود، رندر کلاینت با HTML سرور فرق می‌کند و
 * React خطای hydration می‌دهد. بنابراین:
 *   - آیکن‌ها با CSS و بر پایهٔ `data-theme` سوییچ می‌شوند (بدون flash، بدون mismatch)
 *   - `aria-pressed` بعد از mount مستقیماً روی DOM به‌روز می‌شود (بدون setState
 *     در effect و بدون mismatch)
 */
export default function ThemeToggle() {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.getAttribute("data-theme")) {
      applyTheme(readTheme());
    }

    const update = () => {
      buttonRef.current?.setAttribute("aria-pressed", String(readTheme() === "dark"));
    };
    update();

    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "class"] });
    return () => observer.disconnect();
  }, []);

  function toggleTheme() {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    applyTheme(next);
    buttonRef.current?.setAttribute("aria-pressed", String(next === "dark"));
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // storage unavailable (private mode); theme still applies for this page
    }
  }

  return (
    <button
      ref={buttonRef}
      className="theme-toggle"
      aria-label="تغییر حالت رنگی"
      aria-pressed="false"
      onClick={toggleTheme}
    >
      <span aria-hidden="true" className="theme-icon theme-icon-light">
        ☼
      </span>
      <span aria-hidden="true" className="theme-icon theme-icon-dark">
        ◐
      </span>
    </button>
  );
}
