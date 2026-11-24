"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/actions/auth";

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
      router.push("/login");
    } catch {
      setLoading(false);
    }
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="text-blue-600 hover:text-blue-700 font-medium text-sm"
      >
        ورود / ثبت‌نام
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-5 text-sm">
      <Link href="/profile" className="text-gray-600 hover:text-gray-900">
        {user.displayName || "پروفایل"}
      </Link>
      {user.role === "admin" && (
        <Link href="/admin" className="text-gray-600 hover:text-gray-900">
          ادمین
        </Link>
      )}
      <form onSubmit={(e) => { e.preventDefault(); handleLogout(); }}>
        <button
          type="submit"
          disabled={loading}
          className="text-red-600 hover:text-red-700 disabled:opacity-50"
        >
          {loading ? "در حال خروج..." : "خروج"}
        </button>
      </form>
    </div>
  );
}