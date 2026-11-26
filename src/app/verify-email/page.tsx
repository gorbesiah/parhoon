"use client";

import { Button } from "@/components/ui/button";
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
    <main className="min-h-screen bg-paper flex items-center justify-center font-vazirmatn">
      <div className="page-container-content flex justify-center">
        <div className="w-full max-w-md bg-white border border-line rounded-[2px] p-8 shadow-sm text-center">
          {displayStatus === "loading" && (
            <>
              <div className="w-16 h-16 border-4 border-ink border-t-transparent rounded-full animate-spin mx-auto mb-6" />
              <p className="text-muted text-lg">در حال تایید ایمیل...</p>
            </>
          )}
          {displayStatus === "success" && (
            <>
              <div className="w-16 h-16 bg-olive/15 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-olive-deep" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-ink mb-3">ایمیل تایید شد</h1>
              <p className="text-muted mb-6">{message}</p>
              <Button asChild className="px-6 py-2.5 hover:bg-accent">
                <Link href="/login">ورود به حساب</Link>
              </Button>
            </>
          )}
          {displayStatus === "error" && (
            <>
              <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8 text-accent-deep" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-ink mb-3">خطا در تایید</h1>
              <p className="text-muted mb-6">{displayMessage}</p>
              <div className="space-y-3">
                <Button asChild className="px-6 py-2.5 hover:bg-accent">
                  <Link href="/login">ورود</Link>
                </Button>
                <Button asChild variant="outline" className="px-6 py-2.5">
                  <Link href="/forgot-password">درخواست کد تایید جدید</Link>
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
