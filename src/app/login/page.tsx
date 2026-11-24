"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { login, register } from "@/actions/auth";

function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setError("");
    setLoading(true);

    const result =
      mode === "login" ? await login(formData) : await register(formData);

    if (!result.success) {
      setError(result.error);
      setLoading(false);
    } else {
      router.push(callbackUrl);
      router.refresh();
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 font-vazirmatn">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm">
        <div className="flex justify-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            {mode === "login" ? "ورود به حساب" : "ثبت‌نام"}
          </h1>
        </div>

        <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors ${
              mode === "login"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            ورود
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors ${
              mode === "register"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            ثبت‌نام
          </button>
        </div>

        <form action={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <Label htmlFor="login-displayName" className="block text-sm font-medium text-gray-700 mb-1.5">
                نام نمایشی
              </Label>
              <Input
                id="login-displayName"
                type="text"
                name="displayName"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
                placeholder="نامی که در نظرات نمایش داده می‌شود"
              />
            </div>
          )}

          <div>
            <Label htmlFor="login-email" className="block text-sm font-medium text-gray-700 mb-1.5">
              ایمیل *
            </Label>
            <Input
              id="login-email"
              type="email"
              name="email"
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
              placeholder="email@example.com"
            />
          </div>

          {mode === "register" && (
            <div>
              <Label htmlFor="login-phone" className="block text-sm font-medium text-gray-700 mb-1.5">
                شماره موبایل (اختیاری)
              </Label>
              <Input
                id="login-phone"
                type="tel"
                name="phone"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
                placeholder="0912xxxxxxx"
              />
            </div>
          )}

          <div>
            <Label htmlFor="login-password" className="block text-sm font-medium text-gray-700 mb-1.5">
              رمز عبور *
            </Label>
            <Input
              id="login-password"
              type="password"
              name="password"
              required
              minLength={6}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
              placeholder="حداقل ۶ کاراکتر"
            />
          </div>

          <div aria-live="polite">
            {error && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                {error}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className={cn(buttonVariants(), "w-full py-2.5 hover:bg-accent disabled:opacity-60 disabled:cursor-not-allowed")}
          >
            {loading ? "لطفا صبر کنید..." : mode === "login" ? "ورود" : "ثبت‌نام"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center px-4"><div className="text-gray-500">در حال بارگذاری...</div></div>}>
      <LoginForm />
    </Suspense>
  );
}