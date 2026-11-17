import type { Metadata } from "next";
import { Geist, Geist_Mono, Vazirmatn } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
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
  title: "پرهون - نظرات شرکت‌ها",
  description: "نظرات و تجربیات ناشناس درباره شرکت‌ها",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body className={`${geistSans.variable} ${geistMono.variable} ${vazirmatn.variable} antialiased`}>
        <Suspense fallback={<header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-50" />}>
          <Header />
        </Suspense>
        <Suspense fallback={<div className="h-16" />}>
          {children}
        </Suspense>
      </body>
    </html>
  );
}