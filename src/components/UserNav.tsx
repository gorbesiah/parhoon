"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/actions/auth";
import { clearCsrfTokenCache } from "@/lib/csrf-client";

interface UserNavProps {
  user: {
    displayName?: string | null;
    email: string;
    role: string;
  } | null;
}

export default function UserNav({ user }: UserNavProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await logoutAction();
      // توکن CSRF نشست‌محورِ نشست قبلی نباید در نشست بعدی استفاده شود
      clearCsrfTokenCache();
      router.push("/login");
    } catch {
      setLoading(false);
    }
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="text-accent-deep hover:underline font-medium text-sm"
      >
        ورود / ثبت‌نام
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-5 text-sm">
      <Link href="/profile" className="text-muted hover:text-ink transition-colors">
        {user.displayName || "پروفایل"}
      </Link>
      {user.role === "admin" && (
        <Link href="/admin" className="text-muted hover:text-ink transition-colors">
          ادمین
        </Link>
      )}
      <form onSubmit={(e) => { e.preventDefault(); handleLogout(); }}>
        <button
          type="submit"
          disabled={loading}
          className="text-accent-deep hover:text-accent-strong disabled:opacity-50 transition-colors"
        >
          {loading ? "در حال خروج..." : "خروج"}
        </button>
      </form>
    </div>
  );
}