"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useState, Suspense, useRef, type KeyboardEvent } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { login, register } from "@/actions/auth";
import { getCsrfCookieToken, clearCsrfTokenCache } from "@/lib/csrf-client";
import { CSRF_FORM_FIELD } from "@/lib/csrf-constants";

function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const loginTabRef = useRef<HTMLButtonElement>(null);
  const registerTabRef = useRef<HTMLButtonElement>(null);

  function selectTab(next: "login" | "register") {
    setMode(next);
    setError("");
  }

  // RTL: ArrowLeft moves to the next tab, ArrowRight to the previous one.
  // Focus and selection move together (focus follows selection).
  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      registerTabRef.current?.focus();
      selectTab("register");
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      loginTabRef.current?.focus();
      selectTab("login");
    }
  }

  async function handleSubmit(formData: FormData) {
    setError("");
    setLoading(true);

    // لایهٔ دوم ضد CSRF (double-submit cookie): توکن با کوکی هم‌نشان مقایسه می‌شود
    const csrfToken = await getCsrfCookieToken();
    if (!csrfToken) {
      setError("دریافت توکن امنیتی ناموفق بود. لطفاً صفحه را تازه‌سازی کنید.");
      setLoading(false);
      return;
    }
    formData.set(CSRF_FORM_FIELD, csrfToken);

    try {
      const result =
        mode === "login" ? await login(formData) : await register(formData);

      if (!result.success) {
        setError(result.error);
        setLoading(false);
      } else {
        // نشست تازه ساخته شد؛ توکن CSRF نشست‌محورِ قبلی بی‌اعتبار است
        clearCsrfTokenCache();
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      // نمونه: ناهماهنگی Origin/Host یا خطای غیرمنتظرهٔ سرور
      setError("درخواست ناموفق بود. لطفاً صفحه را تازه‌سازی و دوباره تلاش کنید.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper flex items-center justify-center font-vazirmatn">
      <div className="page-container-content flex justify-center">
        <div className="w-full max-w-md bg-surface border border-line rounded-[2px] p-8 shadow-sm">
          <div className="flex justify-center mb-6">
            <h1 className="text-2xl font-bold text-ink">
              {mode === "login" ? "ورود به حساب" : "ثبت‌نام"}
            </h1>
          </div>

          <div
            className="flex mb-6 bg-surface-2 rounded-[2px] p-1"
            role="tablist"
            aria-label="ورود یا ثبت‌نام"
            onKeyDown={handleTabKeyDown}
          >
            <button
              type="button"
              role="tab"
              ref={loginTabRef}
              aria-selected={mode === "login"}
              tabIndex={mode === "login" ? 0 : -1}
              onClick={() => selectTab("login")}
              className={`flex-1 py-2.5 text-sm font-medium rounded-[2px] transition-colors ${
                mode === "login"
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              ورود
            </button>
            <button
              type="button"
              role="tab"
              ref={registerTabRef}
              aria-selected={mode === "register"}
              tabIndex={mode === "register" ? 0 : -1}
              onClick={() => selectTab("register")}
              className={`flex-1 py-2.5 text-sm font-medium rounded-[2px] transition-colors ${
                mode === "register"
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              ثبت‌نام
            </button>
          </div>

          <form action={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <Label htmlFor="login-displayName" className="text-ink mb-1.5">
                  نام نمایشی
                </Label>
                <Input
                  id="login-displayName"
                  type="text"
                  name="displayName"
                  placeholder="نامی که در نظرات نمایش داده می‌شود"
                />
              </div>
            )}

            <div>
              <Label htmlFor="login-email" className="text-ink mb-1.5">
                ایمیل *
              </Label>
              <Input
                id="login-email"
                type="email"
                name="email"
                required
                placeholder="email@example.com"
              />
            </div>

            {mode === "register" && (
              <div>
                <Label htmlFor="login-phone" className="text-ink mb-1.5">
                  شماره موبایل (اختیاری)
                </Label>
                <Input
                  id="login-phone"
                  type="tel"
                  name="phone"
                  placeholder="0912xxxxxxx"
                />
              </div>
            )}

            <div>
              <Label htmlFor="login-password" className="text-ink mb-1.5">
                رمز عبور *
              </Label>
              <Input
                id="login-password"
                type="password"
                name="password"
                required
                minLength={6}
                placeholder="حداقل ۶ کاراکتر"
              />
            </div>

            <div aria-live="polite">
              {error && (
                <div className="text-sm text-accent-deep bg-accent/10 border border-accent/30 rounded-[2px] p-3">
                  {error}
                </div>
              )}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 hover:bg-accent"
            >
              {loading ? "لطفا صبر کنید..." : mode === "login" ? "ورود" : "ثبت‌نام"}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper flex items-center justify-center px-4"><div className="text-muted">در حال بارگذاری...</div></div>}>
      <LoginForm />
    </Suspense>
  );
}
