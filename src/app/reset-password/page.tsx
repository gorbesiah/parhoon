"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  // دریافت توکن CSRF هنگام mount (double-submit cookie)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/csrf", { credentials: "same-origin" });
        const data = await res.json();
        if (active && typeof data.token === "string") setCsrfToken(data.token);
      } catch {
        // در صورت خطا، توکن هنگام ارسال دوباره گرفته می‌شود
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function ensureCsrfToken(): Promise<string | null> {
    if (csrfToken) return csrfToken;
    try {
      const res = await fetch("/api/auth/csrf", { credentials: "same-origin" });
      const data = await res.json();
      if (typeof data.token === "string") {
        setCsrfToken(data.token);
        return data.token;
      }
    } catch {
      // خطا در ادامه مدیریت می‌شود
    }
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setStatus("error");
      setMessage("تایید رمز عبور با رمز عبور مطابقت ندارد");
      return;
    }
    if (password.length < 6) {
      setStatus("error");
      setMessage("رمز عبور باید حداقل ۶ کاراکتر باشد");
      return;
    }
    if (!token) return;

    setStatus("loading");
    setMessage("");

    const csrf = await ensureCsrfToken();
    if (!csrf) {
      setStatus("error");
      setMessage("دریافت توکن امنیتی ناموفق بود. لطفاً صفحه را تازه‌سازی کنید");
      return;
    }

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": csrf,
        },
        credentials: "same-origin",
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (data.success) {
        setStatus("success");
        setMessage(data.message || "رمز عبور با موفقیت بازنشانی شد");
      } else {
        setStatus("error");
        setMessage(data.error || "خطا در بازنشانی رمز عبور");
      }
    } catch {
      setStatus("error");
      setMessage("خطا در ارتباط با سرور");
    }
  }

  // A missing token is known at render time, so the invalid-link UI is derived directly.
  if (!token) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 font-vazirmatn">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">لینک نامعتبر</h1>
          <p className="text-gray-600 mb-6">توکن بازنشانی نامعتبر است</p>
          <Link href="/forgot-password" className={cn(buttonVariants(), "inline-block px-6 py-2.5 hover:bg-accent")}>
            درخواست لینک جدید
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 font-vazirmatn">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900">تنظیم رمز عبور جدید</h1>
          <p className="text-gray-600 mt-2">رمز عبور جدید خود را وارد کنید</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-1.5">
              رمز عبور جدید *
            </Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={status === "loading" || status === "success"}
              minLength={6}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
              placeholder="حداقل ۶ کاراکتر"
            />
          </div>

          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-1.5">
              تایید رمز عبور جدید *
            </Label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={status === "loading" || status === "success"}
              minLength={6}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
              placeholder="تکرار رمز عبور"
            />
          </div>

          {status === "success" && (
            <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
              {message}
            </div>
          )}

          {status === "error" && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={status === "loading" || status === "success"}
            className={cn(buttonVariants(), "w-full py-2.5 hover:bg-accent disabled:opacity-60 disabled:cursor-not-allowed")}
          >
            {status === "loading" ? "در حال بازنشانی..." : status === "success" ? "بازنشانی شد" : "بازنشانی رمز عبور"}
          </button>
        </form>

        {status === "success" && (
          <div className="mt-6 text-center">
            <Link href="/login" className={cn(buttonVariants(), "inline-block px-6 py-2.5 hover:bg-accent")}>
              ورود با رمز جدید
            </Link>
          </div>
        )}

        <div className="mt-6 text-center">
          <Link href="/login" className="text-[#c03f28] hover:underline font-vazirmatn">
            ← بازگشت به ورود
          </Link>
        </div>
      </div>
    </main>
  );
}