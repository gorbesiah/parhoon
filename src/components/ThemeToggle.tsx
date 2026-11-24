"use client";

import { useEffect, useState } from "react";

const THEME_KEY = "chineh-theme";

function applyTheme(theme: "dark" | "light") {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.classList.toggle("dark", theme === "dark");
}

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const current =
      root.getAttribute("data-theme") === "dark" || root.classList.contains("dark");
    setDark(current);
    if (!root.getAttribute("data-theme")) {
      applyTheme(current ? "dark" : "light");
    }
  }, []);

  function toggleTheme() {
    const next = !dark;
    applyTheme(next ? "dark" : "light");
    setDark(next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      // storage unavailable (private mode); theme still applies for this page
    }
  }

  return (
    <button
      className="theme-toggle"
      aria-label="تغییر حالت رنگی"
      aria-pressed={dark}
      onClick={toggleTheme}
    >
      {dark ? "☼" : "◐"}
    </button>
  );
}
