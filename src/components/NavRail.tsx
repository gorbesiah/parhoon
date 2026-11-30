"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";

export interface NavLink {
  href: string;
  label: string;
}

interface NavRailProps {
  links: NavLink[];
}

/**
 * ریل ناوبری عمودی دسکتاپ — سمت راست (lg و بالاتر).
 * طبق Design Brief §5: ناوبری ساده و عمودی با وردمارک متنی «چینه».
 * بدون لوگو، بدون آیکون تزئینی؛ حالت فعال با نوار رنگی + وزن قلم مشخص می‌شود.
 */
export default function NavRail({ links }: NavRailProps) {
  const pathname = usePathname();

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
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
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
