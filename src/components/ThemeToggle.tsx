"use client";

import { useEffect, useSyncExternalStore } from "react";

const THEME_KEY = "chineh-theme";

function readTheme(): "dark" | "light" {
  const root = document.documentElement;
  return root.getAttribute("data-theme") === "dark" || root.classList.contains("dark")
    ? "dark"
    : "light";
}

function applyTheme(theme: "dark" | "light") {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.classList.toggle("dark", theme === "dark");
}

function subscribe(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "class"],
  });
  return () => observer.disconnect();
}

// SSR snapshot: the client syncs from the DOM (set by the inline head script) after hydration.
function getServerSnapshot(): "dark" | "light" {
  return "light";
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, getServerSnapshot);

  useEffect(() => {
    // If the page never set a theme (inline head script did not run), persist the current value.
    const root = document.documentElement;
    if (!root.getAttribute("data-theme")) {
      applyTheme(readTheme());
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // storage unavailable (private mode); theme still applies for this page
    }
  }

  return (
    <button
      className="theme-toggle"
      aria-label="تغییر حالت رنگی"
      aria-pressed={theme === "dark"}
      onClick={toggleTheme}
    >
      {theme === "dark" ? "☼" : "◐"}
    </button>
  );
}
