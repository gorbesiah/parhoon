"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function safeNextPath(value: string | null): string | null {
  if (!value) return null;
  // فقط مسیر داخلی مجاز است؛ "//evil.com" و آدرس مطلق رد می‌شوند.
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

function SessionRefresh() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const csrfRes = await fetch("/api/auth/csrf", { credentials: "same-origin" });
        const csrf = (await csrfRes.json()) as { token?: string };
        if (!csrf.token) throw new Error("csrf");

        const refreshRes = await fetch("/api/auth/refresh", {
          method: "POST",
          headers: { "x-csrf-token": csrf.token },
          credentials: "same-origin",
        });
        if (!refreshRes.ok) throw new Error("refresh");

        if (!active) return;
        router.replace(next ?? "/");
        router.refresh();
      } catch {
        if (!active) return;
        setFailed(true);
        const callbackUrl = encodeURIComponent(next ?? "/");
        router.replace(`/login?callbackUrl=${callbackUrl}`);
      }
    })();

    return () => {
      active = false;
    };
  }, [next, router]);

  return (
    <div className="text-center text-muted font-vazirmatn" aria-live="polite">
      {failed ? "نشست منقضی شده است؛ در حال انتقال به صفحهٔ ورود..." : "در حال تازه‌سازی نشست..."}
    </div>
  );
}

export default function SessionRefreshPage() {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content mt-24">
        <Suspense fallback={<div className="text-center text-muted">...</div>}>
          <SessionRefresh />
        </Suspense>
      </div>
    </main>
  );
}
