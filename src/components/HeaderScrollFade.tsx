"use client";

import { type ReactNode } from "react";

/**
 * هدر سایت: همیشه دیده می‌شود (پس از بازطراحی جلدِ لندینگ، محوشدنِ هدر
 * در نمای اول معنا نداشت). پس‌زمینهٔ کاغذی و چسبندگی حفظ شده است.
 */
export default function HeaderScrollFade({ children }: { children: ReactNode }) {
  return (
    <header className="site-noise border-b border-line sticky top-0 z-50 bg-paper">
      {children}
    </header>
  );
}
