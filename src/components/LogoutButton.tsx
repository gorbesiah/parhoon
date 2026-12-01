"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { clearCsrfTokenCache } from "@/lib/csrf-client";

/**
 * دکمهٔ خروج برای هدر موبایل.
 *
 * پس از خروج، کش توکن CSRF نشست‌محور پاک می‌شود تا اگر کاربرِ دیگری در همان
 * تب وارد شود، توکنِ نشست قبلی دوباره استفاده نشود.
 */
export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    try {
      await logoutAction();
      clearCsrfTokenCache();
      router.push("/login");
      router.refresh();
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="top-action"
    >
      {loading ? "در حال خروج..." : "خروج"}
    </button>
  );
}
