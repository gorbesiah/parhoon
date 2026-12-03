import type { Metadata } from "next";
import { Geist, Geist_Mono, Vazirmatn } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import SiteChrome from "@/components/SiteChrome";
import SessionKeeper from "@/components/SessionKeeper";
import MotionProvider from "@/components/motion/MotionProvider";
import { Toaster } from "@/components/ui/sonner";
import { Suspense } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// تیترها به وزیرمتن برمی‌گردند (تصمیم کاربر ۱۴۰۵/۰۹/۰۷)
const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic"],
});

// فونت دستخط (SIL OFL 1.1) — بارگذاری لوکال، بدون CDN
// نسخهٔ متغیر: وزن‌های 100 تا 900 در یک فایل — فقط برای متن بدنه
const dastkhat = localFont({
  src: "../fonts/dastkhat/Dastkhat-Variable.woff2",
  variable: "--font-dastkhat",
  weight: "100 900",
  display: "swap",
});

// سبک Bar (نقطه‌های ادغام‌شده) برای برند، تیترها و هویت بصری
const dastkhatBar = localFont({
  src: "../fonts/dastkhat/DastkhatBar-Variable.woff2",
  variable: "--font-dastkhat-bar",
  weight: "100 900",
  display: "swap",
});

const SITE_NAME = "چینه";
const SITE_DESCRIPTION =
  "تجربه‌های واقعی از محیط کار، مصاحبه‌ها و فرهنگ سازمانی شرکت‌ها — ناشناس، صادقانه و بدون فیلتر.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: `${SITE_NAME} — لایه‌های تجربه`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    languages: { fa: "/" },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — لایه‌های تجربه`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: `${SITE_NAME} — لایه‌های تجربه`,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("chineh-theme");if(!t){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}var r=document.documentElement;r.setAttribute("data-theme",t);r.classList.toggle("dark",t==="dark");}catch(e){}})();`,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${vazirmatn.variable} ${dastkhat.variable} ${dastkhatBar.variable} antialiased`}
        suppressHydrationWarning
      >
        <MotionProvider>
          <Suspense
            fallback={
              <>
                <div className="fixed inset-y-0 right-0 hidden w-[96px] border-l border-line bg-paper lg:block" />
                <div className="h-16 border-b border-line bg-paper lg:hidden" />
              </>
            }
          >
            <SiteChrome />
          </Suspense>
          {/* در دسکتاپ، ریل ناوبری عمودی در سمت راست است (lg) */}
          <div className="lg:ps-[96px]">
            <Suspense fallback={<div className="h-16" />}>
              {children}
            </Suspense>
          </div>
          <Toaster />
        </MotionProvider>
        <SessionKeeper />
      </body>
    </html>
  );
}