"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LandingThemeButton } from "./LandingStats";
import "./landing.css";

interface LandingMenuProps {
  /** مسیر فعال برای aria-current */
  pathname: string;
  /** آیا نسخهٔ موبایل است */
  mobile?: boolean;
}

const MENU_ITEMS = [
  { label: "خانه", href: "/" },
  { label: "دفترها", href: "/ranking" },
  { label: "تجربه‌ها", href: "/reviews" },
  { label: "دربارهٔ ما", href: "/about" },
];

/**
 * منوی عمودی دسکتاپ داخل ستون راست ۱۷٪ (HANDOFF §۴ «منو و تم»):
 * متن «چینه» بالا (بدون لوگو/آیکن)، آیتم فعال قرمز و بولد بدون خط زیرین،
 * پایین ستون: دکمهٔ تم + «ایمیل / تلگرام». دکمهٔ «منو» در دسکتاپ نیست.
 */
export default function LandingMenu({ pathname, mobile = false }: LandingMenuProps) {
  const [open, setOpen] = useState(false);

  // بستن منوی موبایل با Esc
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  if (mobile) {
    return (
      <>
        <div className="lnd-top">
          <span className="lnd-logo">چینه</span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-haspopup="dialog"
          >
            منو
            <i aria-hidden="true" />
          </button>
        </div>
        {open && (
          <nav className="lnd-mm lnd-open" role="dialog" aria-modal="true" aria-label="منوی کامل">
            {MENU_ITEMS.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </Link>
            ))}
            <Link
              href="/submit"
              className="lnd-cta"
              onClick={() => setOpen(false)}
            >
              ارسال تجربه
            </Link>
            <Link href="/login" onClick={() => setOpen(false)}>
              ورود
            </Link>
            <LandingThemeButton />
            <button type="button" onClick={() => setOpen(false)}>
              بستن
            </button>
          </nav>
        )}
      </>
    );
  }

  return (
    <nav className="lnd-nav" aria-label="ناوبری اصلی">
      <Link href="/" className="lnd-logo">
        چینه
      </Link>
      <ul>
        {MENU_ITEMS.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>
              {item.label}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/submit" className="lnd-cta">
            ارسال تجربه
          </Link>
        </li>
      </ul>
      <div className="lnd-nav-bot">
        <LandingThemeButton />
        <Link href="/login">ورود</Link>
        <span className="lnd-pending" title="هنوز فعال نشده">
          ایمیل
        </span>
        <span className="lnd-pending" title="هنوز فعال نشده">
          تلگرام
        </span>
      </div>
    </nav>
  );
}
