"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-paper flex items-center justify-center px-4 font-vazirmatn">
      <div className="text-center bg-white border border-line rounded-2xl p-8 shadow-sm max-w-md">
        <div className="w-16 h-16 bg-surface-2 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-ink mb-3">خطای سرور</h1>
        <p className="text-muted mb-6">
          متأسفیم، خطایی رخ داده است. لطفاً دوباره تلاش کنید یا با پشتیبانی تماس بگیرید.
        </p>
        <div className="space-y-3">
          <button
            onClick={reset}
            className="w-full bg-accent text-on-dark py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            تلاش مجدد
          </button>
          <Link
            href="/"
            className="inline-block w-full bg-surface-2 text-ink py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            بازگشت به خانه
          </Link>
        </div>
      </div>
    </main>
  );
}
