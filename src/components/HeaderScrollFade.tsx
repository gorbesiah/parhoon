"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * هدر لندینگ: تا شروع اسکرول محو است و با اولین اسکرول نمایان می‌شود.
 * روی سایر مسیرها هدر بدون تغییر رندر می‌شود.
 */
export default function HeaderScrollFade({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!isHome) return;

    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  const hidden = isHome && !scrolled;

  return (
    <header
      className={[
        "site-noise border-b border-line sticky top-0 z-50 bg-paper transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
        hidden
          ? "opacity-0 -translate-y-2 pointer-events-none motion-reduce:translate-y-0"
          : "opacity-100 translate-y-0",
      ].join(" ")}
    >
      {children}
    </header>
  );
}
