"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";

export interface NavLink {
  href: string;
  label: string;
}

interface NavRailProps {
  links: NavLink[];
}

/**
 * ناوبری اصلی:
 *  - روی لندینگ («/») ناوبری افقی مینیمال مطابق تصویر مرجع:
 *    وردمارک در راست، منو در وسط، «MENU» + مربع سیاه در چپ.
 *  - در بقیهٔ صفحه‌ها ریل عمودی سمت راست (lg و بالاتر) حفظ می‌شود.
 * زیر lg، هدر موبایل (Header) مسئول ناوبری است.
 */
export default function NavRail({ links }: NavRailProps) {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const [menuOpen, setMenuOpen] = useState(false);

  const menuLinks = links.some((link) => link.href === "/legal")
    ? links
    : [...links, { href: "/legal", label: "قوانین" }];

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  if (isLanding) {
    return (
      <>
        <header
          className="site-nav fixed inset-x-0 top-0 z-40 hidden h-[64px] items-center justify-between px-6 lg:flex"
          aria-label="ناوبری اصلی"
        >
          <Link href="/" className="site-nav-brand" aria-label="چینه — صفحهٔ اصلی">
            <span className="site-nav-mark" aria-hidden="true" />
            <span>چینه</span>
          </Link>

          <nav className="site-nav-links" aria-label="فهرست اصلی">
            {menuLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="site-nav-link"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <button
            type="button"
            className="site-nav-menu"
            onClick={() => setMenuOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
          >
            <span className="site-nav-menu-label">MENU</span>
            <span className="site-nav-mark" aria-hidden="true" />
          </button>
        </header>

        {menuOpen && (
          <div
            className="site-menu fixed inset-0 z-[110] flex flex-col bg-paper"
            role="dialog"
            aria-modal="true"
            aria-label="منوی کامل"
          >
            <div className="flex h-[64px] items-center justify-between px-6">
              <Link href="/" className="site-nav-brand" onClick={() => setMenuOpen(false)}>
                <span className="site-nav-mark" aria-hidden="true" />
                <span>چینه</span>
              </Link>
              <button
                type="button"
                className="site-nav-menu"
                onClick={() => setMenuOpen(false)}
                aria-label="بستن منو"
              >
                <span className="site-nav-menu-label">CLOSE</span>
                <span className="site-nav-mark" aria-hidden="true" />
              </button>
            </div>

            <nav className="site-menu-panel" aria-label="فهرست کامل">
              {menuLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="site-menu-link"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-6 flex items-center gap-3">
                <span className="text-[12px] text-muted">تم صفحه</span>
                <ThemeToggle />
              </div>
            </nav>
          </div>
        )}
      </>
    );
  }

  return (
    <aside
      aria-label="ناوبری اصلی"
      className="nav-rail fixed inset-y-0 right-0 z-40 hidden w-[96px] flex-col items-stretch gap-2 px-3 py-5 lg:flex"
    >
      <Link
        href="/"
        className="mb-4 flex flex-col items-center gap-1 text-ink"
        aria-label="چینه — صفحهٔ اصلی"
      >
        <span className="font-vazirmatn text-[15px] font-black tracking-tight">چینه</span>
        <span className="text-[9px] tracking-[0.18em] text-muted" aria-hidden="true">
          CHINEH
        </span>
      </Link>

      <nav className="flex flex-col" aria-label="ناوبری اصلی">
        {links.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="nav-rail-link justify-center text-center"
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center justify-center">
        <ThemeToggle />
      </div>
    </aside>
  );
}
