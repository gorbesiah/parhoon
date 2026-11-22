"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("chineh-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const shouldDark = saved === "dark" || (!saved && prefersDark);
    if (shouldDark) {
      document.body.classList.add("dark");
      setDark(true);
    }
  }, []);

  function toggleTheme() {
    const next = !dark;
    document.body.classList.toggle("dark", next);
    setDark(next);
    localStorage.setItem("chineh-theme", next ? "dark" : "light");
  }

  return (
    <button
      className="theme-toggle"
      aria-label="تغییر حالت رنگی"
      onClick={toggleTheme}
    >
      {dark ? "☼" : "◐"}
    </button>
  );
}
