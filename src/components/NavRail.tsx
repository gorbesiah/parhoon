"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import SubmitExperienceCta from "@/components/frame/SubmitExperienceCta";

export interface NavLink {
  href: string;
  label: string;
  /** آیتم CTA (مثلاً «ارسال تجربه»): به‌جای لینک، مودال باز می‌کند */
  cta?: boolean;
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
  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  if (isLanding) return null;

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
          if (item.cta) {
            return <SubmitExperienceCta key={item.label} triggerClassName="nav-rail-link justify-center text-center ch-cta" />;
          }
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
