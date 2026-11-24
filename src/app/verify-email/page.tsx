"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  // A missing token is known at render time, so derive the error UI instead of syncing state in an effect.
  const displayStatus = !token ? "error" : status;
  const displayMessage = !token ? "توکن تایید نامعتبر است" : message;

  useEffect(() => {
    if (!token) return;

    fetch(`/api/auth/verify-email?token=${token}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setStatus("success");
          setMessage(data.message || "ایمیل با موفقیت تایید شد");
        } else {
          setStatus("error");
          setMessage(data.error || "خطا در تایید ایمیل");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("خطا در ارتباط با سرور");
      });
  }, [token]);

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 font-vazirmatn">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl p-8 shadow-sm text-center">
        {displayStatus === "loading" && (
          <>
            <div className="w-16 h-16 border-4 border-[#25231f] border-t-transparent rounded-full animate-spin mx-auto mb-6" />
            <p className="text-gray-600 text-lg">در حال تایید ایمیل...</p>
          </>
        )}
        {displayStatus === "success" && (
          <>
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-3">ایمیل تایید شد</h1>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link href="/login" className="inline-block bg-[#25231f] text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-[#d64b32] transition-colors">
              ورود به حساب
            </Link>
          </>
        )}
        {displayStatus === "error" && (
          <>
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-3">خطا در تایید</h1>
            <p className="text-gray-600 mb-6">{displayMessage}</p>
            <div className="space-y-3">
              <Link href="/login" className="inline-block bg-[#25231f] text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-[#d64b32] transition-colors">
                ورود
              </Link>
              <Link href="/forgot-password" className="inline-block bg-gray-100 text-gray-700 px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                درخواست کد تایید جدید
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}