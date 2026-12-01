import Link from "next/link";
import { logoutAction } from "@/actions/auth";
import ThemeToggle from "@/components/ThemeToggle";
import MobileNav from "@/components/MobileNav";
import type { NavLink } from "@/components/NavRail";

interface HeaderProps {
  links: NavLink[];
  /** نام نمایشی کاربر واردشده (برای دکمهٔ خروج) */
  signedIn: boolean;
}

/**
 * هدر موبایل/تبلت (زیر lg). در دسکتاپ، ناوبری عمودی در ریل سمت راست است.
 * برند فقط وردمارک متنی است — بدون لوگو یا نشان (Design Brief §3 و §13).
 */
export default function Header({ links, signedIn }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper lg:hidden">
      <div className="page-container flex h-16 items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center font-vazirmatn text-[20px] font-black tracking-tight text-ink"
        >
          چینه
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {signedIn && (
            <form action={logoutAction} className="flex">
              <button type="submit" className="top-action">
                خروج
              </button>
            </form>
          )}
          <MobileNav links={links} />
        </div>
      </div>
    </header>
  );
}
