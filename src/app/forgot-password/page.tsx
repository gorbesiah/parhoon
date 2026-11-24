"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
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
    setStatus("loading");
    setMessage("");

    const token = await ensureCsrfToken();
    if (!token) {
      setStatus("error");
      setMessage("دریافت توکن امنیتی ناموفق بود. لطفاً صفحه را تازه‌سازی کنید");
      return;
    }

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": token,
        },
        credentials: "same-origin",
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (data.success) {
        setStatus("success");
        setMessage(data.message || "اگر ایمیل موجود باشد، لینک بازنشانی ارسال شده است");
      } else {
        setStatus("error");
        setMessage(data.error || "خطا در ارسال لینک");
      }
    } catch {
      setStatus("error");
      setMessage("خطا در ارتباط با سرور");
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 font-vazirmatn">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900">بازنشانی رمز عبور</h1>
          <p className="text-gray-600 mt-2">ایمیل خود را وارد کنید تا لینک بازنشانی ارسال شود</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <Label className="block text-sm font-medium text-gray-700 mb-1.5">
              ایمیل *
            </Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={status === "loading"}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
              placeholder="email@example.com"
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
            disabled={status === "loading"}
            className={cn(buttonVariants(), "w-full py-2.5 hover:bg-accent disabled:opacity-60 disabled:cursor-not-allowed")}
          >
            {status === "loading" ? "در حال ارسال..." : "ارسال لینک بازنشانی"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/login" className="text-[#c03f28] hover:underline font-vazirmatn">
            ← بازگشت به ورود
          </Link>
        </div>
      </div>
    </main>
  );
}