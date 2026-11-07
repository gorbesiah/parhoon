"use client";

import { useState } from "react";
import { login, register } from "@/actions/auth";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setError("");
    setLoading(true);

    const result =
      mode === "login" ? await login(formData) : await register(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white border rounded-lg p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-6">
          {mode === "login" ? "ورود به حساب" : "ثبت‌نام"}
        </h1>

        <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`flex-1 py-2 text-sm rounded-md transition ${
              mode === "login"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600"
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
            className={`flex-1 py-2 text-sm rounded-md transition ${
              mode === "register"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600"
            }`}
          >
            ثبت‌نام
          </button>
        </div>

        <form action={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                نام نمایشی
              </label>
              <input
                type="text"
                name="displayName"
                className="w-full border rounded-md px-3 py-2 text-sm text-gray-900 bg-white"
                placeholder="نامی که در نظرات نمایش داده می‌شود"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ایمیل *
            </label>
            <input
              type="email"
              name="email"
              required
              className="w-full border rounded-md px-3 py-2 text-sm text-gray-900 bg-white"
              placeholder="email@example.com"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                شماره موبایل *
              </label>
              <input
                type="tel"
                name="phone"
                required
                className="w-full border rounded-md px-3 py-2 text-sm text-gray-900 bg-white"
                placeholder="0912xxxxxxx"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              رمز عبور *
            </label>
            <input
              type="password"
              name="password"
              required
              minLength={6}
              className="w-full border rounded-md px-3 py-2 text-sm text-gray-900 bg-white"
              placeholder="حداقل ۶ کاراکتر"
            />
          </div>

          {error && (
            <div className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-md p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2.5 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {loading
              ? "لطفا صبر کنید..."
              : mode === "login"
              ? "ورود"
              : "ثبت‌نام"}
          </button>
        </form>
      </div>
    </main>
  );
}