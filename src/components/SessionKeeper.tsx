"use client";

import { useEffect } from "react";

const REFRESH_INTERVAL_MS = 10 * 60 * 1000; // کمتر از عمر ۱۵دقیقه‌ای access token
const MIN_REFRESH_GAP_MS = 60 * 1000; // جلوگیری از refresh تکراری هم‌زمان در چند تب
const LAST_REFRESH_KEY = "parhoon:lastRefreshAt";

/**
 * access token فقط ۱۵ دقیقه اعتبار دارد؛ بدون این نگهبان، کاربر بعد از
 * ۱۵ دقیقه در عمل خارج می‌شد چون هیچ‌جا refresh صدا زده نمی‌شد.
 * هر ۱۰ دقیقه و هنگام برگشت به تب، نشست را با CSRF معتبر تمدید می‌کند.
 */
async function refreshSession() {
  try {
    // تب دیگری در همین فاصله کوتاه تازه‌سازی کرده است؛ توکن چرخیده و تکرار آن
    // باعث رد شدن توکن قدیمی (لیست سیاه) می‌شود.
    const lastRefresh = Number(window.localStorage.getItem(LAST_REFRESH_KEY) ?? "0");
    if (Date.now() - lastRefresh < MIN_REFRESH_GAP_MS) return;

    const csrfResponse = await fetch("/api/auth/csrf", { credentials: "same-origin" });
    if (!csrfResponse.ok) return;
    const data = (await csrfResponse.json()) as { token?: string };
    if (!data.token) return;

    const refreshResponse = await fetch("/api/auth/refresh", {
      method: "POST",
      headers: { "x-csrf-token": data.token },
      credentials: "same-origin",
    });

    if (refreshResponse.ok) {
      window.localStorage.setItem(LAST_REFRESH_KEY, String(Date.now()));
    }
  } catch {
    // شبکه قطع است؛ تلاش بعدی انجام می‌شود.
  }
}

export default function SessionKeeper() {
  useEffect(() => {
    const timer = window.setInterval(refreshSession, REFRESH_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") void refreshSession();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return null;
}
