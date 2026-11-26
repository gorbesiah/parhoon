"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
    <main className="min-h-screen bg-paper flex items-center justify-center font-vazirmatn">
      <div className="page-container-content flex justify-center">
        <div className="w-full max-w-md bg-white border border-line rounded-[2px] p-8 shadow-sm">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-ink">بازنشانی رمز عبور</h1>
            <p className="text-muted mt-2">ایمیل خود را وارد کنید تا لینک بازنشانی ارسال شود</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="forgot-email" className="text-ink mb-1.5">
                ایمیل *
              </Label>
              <Input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={status === "loading"}
                placeholder="email@example.com"
              />
            </div>

            <div aria-live="polite">
              {status === "success" && (
                <div className="text-sm text-olive-deep bg-olive/15 border border-olive/30 rounded-[2px] p-3">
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
              disabled={status === "loading"}
              className="w-full py-2.5 hover:bg-accent"
            >
              {status === "loading" ? "در حال ارسال..." : "ارسال لینک بازنشانی"}
            </Button>
          </form>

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
