import type { Metadata } from "next";
import { Geist, Geist_Mono, Vazirmatn } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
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

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic"],
});

export const metadata: Metadata = {
  title: "چینه — لایه‌های تجربه",
  description: "روایت‌های واقعی از محیط کار، مصاحبه‌ها و فرهنگ سازمانی شرکت‌ها",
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
        className={`${geistSans.variable} ${geistMono.variable} ${vazirmatn.variable} antialiased`}
        suppressHydrationWarning
      >
        <MotionProvider>
          <Suspense fallback={<header className="h-16 bg-paper border-b border-line sticky top-0 z-50" />}>
            <Header />
          </Suspense>
          <Suspense fallback={<div className="h-16" />}>
            {children}
          </Suspense>
          <Toaster />
        </MotionProvider>
        <SessionKeeper />
      </body>
    </html>
  );
}