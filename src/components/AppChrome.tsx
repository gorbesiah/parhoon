"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * دروازهٔ نوار ناوبری قدیمی (NavRail/Header):
 * روی مسیرهای طرح جدید — لندینگ، صفحات داخلی پوستهٔ چینه و صفحهٔ دفتر — رندر
 * نمی‌شود، چون این مسیرها فریم و منوی خودشان را دارند (لندینگ: ستون منوی ۱۷٪،
 * صفحات داخلی: فقط دکمهٔ «بازگشت» مطابق shell-template.html).
 * مسیرهای قدیمی (ورود، پروفایل، ادمین، صفحات قانونی…) موقتاً chrome فعلی را
 * نگه می‌دارند تا چیزی نشکند.
 *
 * چون مسیر فقط در زمان اجرا معلوم است (usePathname)، کل بدنه داخل یک مرز
 * Suspense است تا prerender صفحات استاتیک مسدود نشود.
 */
// مسیرهایی که پوستهٔ خودشان را دارند: لندینگ (فریم/منو) و صفحات داخلی
// (InnerShell/NotebookFrame با دکمهٔ بازگشت). بقیهٔ مسیرها (ورود، پروفایل،
// ادمین، صفحات قانونی…) نوار/ریل فعلی را نگه می‌دارند.
const NEW_ROUTES = [
  "/",
  "/ranking",
  "/reviews",
  "/about",
  "/submit",
  "/company",
  "/notebook",
];

function usesLegacyChrome(pathname: string) {
  return !NEW_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

function LegacyRailFallback() {
  return (
    <>
      <div className="fixed inset-y-0 right-0 hidden w-[96px] border-l border-line bg-paper lg:block" />
      <div className="h-16 border-b border-line bg-paper lg:hidden" />
    </>
  );
}

function ChromeSwitch({ chrome, children }: { chrome: ReactNode; children: ReactNode }) {
  const pathname = usePathname() || "/";
  const legacy = usesLegacyChrome(pathname);

  return (
    <>
      {legacy && (
        <div data-legacy-chrome="1">
          {/* در دسکتاپ، ریل ناوبری عمودی در سمت راست است (lg) */}
          {chrome}
        </div>
      )}
      <div className={legacy ? "lg:ps-[96px]" : undefined}>{children}</div>
    </>
  );
}

export default function AppChrome({
  chrome,
  children,
}: {
  chrome: ReactNode;
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<LegacyRailFallback />}>
      <ChromeSwitch chrome={chrome}>{children}</ChromeSwitch>
    </Suspense>
  );
}