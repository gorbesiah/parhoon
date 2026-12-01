"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/**
 * مرز خطای صفحهٔ پروفایل شرکت.
 * خطاهای پایگاه‌داده یا رندر در این مرز مهار می‌شوند تا کل سایت از کار نیفتد.
 */
export default function CompanyError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Company page error:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-paper flex items-center justify-center font-vazirmatn">
      <div className="page-container-content flex justify-center">
        <div className="text-center bg-surface border border-line rounded-[2px] p-8 w-full max-w-md">
          <div
            aria-hidden="true"
            className="w-16 h-16 bg-surface-2 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <svg
              className="w-8 h-8 text-accent"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-ink mb-3">
            بارگذاری پروفایل شرکت ممکن نشد
          </h1>
          <p className="text-muted mb-6 leading-8">
            خطایی هنگام دریافت اطلاعات این شرکت رخ داد. لطفاً دوباره تلاش کنید.
          </p>
          <div className="space-y-3">
            <Button onClick={reset} className="w-full hover:bg-accent">
              تلاش مجدد
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/ranking">بازگشت به فهرست شرکت‌ها</Link>
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
