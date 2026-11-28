"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavRailItem {
  href: string;
  label: string;
  icon: "home" | "building" | "chat" | "info" | "user" | "shield" | "login";
}

interface NavRailProps {
  links: NavRailItem[];
  /** محتوای پایین ریل (تغییر تم، خروج و…) */
  footer?: ReactNode;
}

function NavIcon({ name }: { name: NavRailItem["icon"] }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-[19px] w-[19px]",
    "aria-hidden": true,
  };
  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
        </svg>
      );
    case "building":
      return (
        <svg {...common}>
          <rect x="4" y="3" width="12" height="18" rx="1" />
          <path d="M16 9h4v12h-4" />
          <path d="M8 7h2M8 11h2M8 15h2M12 7h1M12 11h1M12 15h1" />
        </svg>
      );
    case "chat":
      return (
        <svg {...common}>
          <path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12Z" />
          <path d="M8.5 11h7M8.5 14.5h4.5" />
        </svg>
      );
    case "info":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 10.5V17M12 7.2v.1" />
        </svg>
      );
    case "user":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3 5 6v5c0 4.5 3 8.2 7 10 4-1.8 7-5.5 7-10V6l-7-3Z" />
        </svg>
      );
    case "login":
      return (
        <svg {...common}>
          <path d="M14 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <path d="M3 12h11M10 8l4 4-4 4" />
        </svg>
      );
  }
}

/**
 * ریل ناوبری عمودی دسکتاپ — سمت راست (lg و بالاتر).
 * آیتم فعال با نوار نئونی accent روی لبهٔ درونی نشان داده می‌شود.
 */
export default function NavRail({ links, footer }: NavRailProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="ناوبری اصلی (عمودی)"
      className="site-noise fixed top-0 right-0 z-40 hidden h-screen w-[72px] flex-col items-center gap-1 border-l border-line bg-paper py-[18px] lg:flex"
    >
      <Link
        href="/"
        className="mb-[14px] flex flex-col items-center gap-[6px] text-ink"
        aria-label="چینه — صفحهٔ اصلی"
      >
        <span className="brandmark" aria-hidden="true" />
        <span className="font-vazirmatn text-[13px] font-black tracking-tight">
          چینه
        </span>
      </Link>

      <nav className="flex flex-col items-center gap-[6px]" aria-label="منو">
        {links.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex h-[52px] w-[52px] flex-col items-center justify-center gap-[3px] rounded-[2px] transition-colors duration-200 ${
                active
                  ? "bg-white text-ink shadow-[0_1px_0_0_var(--line)]"
                  : "text-muted hover:bg-surface-2 hover:text-ink"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute -left-[18px] top-1/2 h-[26px] w-[3px] -translate-y-1/2 rounded-full bg-accent"
                />
              )}
              <NavIcon name={item.icon} />
              <span className="text-[9px] font-bold leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {footer && <div className="mt-auto flex flex-col items-center gap-2">{footer}</div>}
    </aside>
  );
}
