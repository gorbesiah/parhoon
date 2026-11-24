"use client";

import { useState } from "react";
import Link from "next/link";

interface MobileNavLink {
  href: string;
  label: string;
}

interface MobileNavProps {
  links: MobileNavLink[];
}

/** ناوبری جمع‌شده برای موبایل (زیر نقطهٔ md) */
export default function MobileNav({ links }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative md:hidden">
      <button
        type="button"
        aria-label={open ? "بستن منو" : "باز کردن منو"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-10 flex-col items-center justify-center gap-[5px] text-ink"
      >
        <span className="block h-[2px] w-5 bg-current" />
        <span className="block h-[2px] w-5 bg-current" />
        <span className="block h-[2px] w-5 bg-current" />
      </button>
      {open && (
        <nav
          className="absolute right-0 top-12 z-50 flex flex-col gap-1 rounded-lg border border-line bg-white p-2 shadow-lg font-vazirmatn"
          aria-label="ناوبری موبایل"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="px-3 py-2 text-[13px] font-semibold text-ink hover:bg-paper"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
