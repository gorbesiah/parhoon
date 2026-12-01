"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
      <main className="min-h-screen bg-paper flex items-center justify-center font-vazirmatn">
        <div className="page-container-content flex justify-center">
          <div className="w-full max-w-md bg-surface border border-line rounded-[2px] p-8 shadow-sm text-center">
            <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-accent-deep" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-ink mb-3">لینک نامعتبر</h1>
            <p className="text-muted mb-6">توکن بازنشانی نامعتبر است</p>
            <Button asChild className="px-6 py-2.5 hover:bg-accent">
              <Link href="/forgot-password">درخواست لینک جدید</Link>
            </Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-paper flex items-center justify-center font-vazirmatn">
      <div className="page-container-content flex justify-center">
        <div className="w-full max-w-md bg-surface border border-line rounded-[2px] p-8 shadow-sm">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-ink">تنظیم رمز عبور جدید</h1>
            <p className="text-muted mt-2">رمز عبور جدید خود را وارد کنید</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="reset-password" className="text-ink mb-1.5">
                رمز عبور جدید *
              </Label>
              <Input
                id="reset-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={status === "loading" || status === "success"}
                minLength={6}
                placeholder="حداقل ۶ کاراکتر"
              />
            </div>

            <div>
              <Label htmlFor="reset-confirm" className="text-ink mb-1.5">
                تایید رمز عبور جدید *
              </Label>
              <Input
                id="reset-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={status === "loading" || status === "success"}
                minLength={6}
                placeholder="تکرار رمز عبور"
              />
            </div>

            <div aria-live="polite">
              {status === "success" && (
                <div className="text-sm text-g-800 bg-g-400/15 border border-g-400/30 rounded-[2px] p-3">
                  {message}
                </div>
              )}

              {status === "error" && (
                <div className="text-sm text-accent-deep bg-accent/10 border border-accent/30 rounded-[2px] p-3">
                  {message}
                </div>
              )}
            </div>

            <Button
              type="submit"
              disabled={status === "loading" || status === "success"}
              className="w-full py-2.5 hover:bg-accent"
            >
              {status === "loading" ? "در حال بازنشانی..." : status === "success" ? "بازنشانی شد" : "بازنشانی رمز عبور"}
            </Button>
          </form>

          {status === "success" && (
            <div className="mt-6 text-center">
              <Button asChild variant="outline" className="px-6 py-2.5 hover:bg-accent-solid hover:text-white">
                <Link href="/login">ورود با رمز جدید</Link>
              </Button>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link href="/login" className="text-accent-deep hover:underline font-vazirmatn">
              ← بازگشت به ورود
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
