import Link from "next/link";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { logoutAction } from "@/actions/auth";
import ThemeToggle from "./ThemeToggle";
import MobileNav from "./MobileNav";
import HeaderScrollFade from "./HeaderScrollFade";

async function getUserData() {
  const userId = await getSession();
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: { displayName: true, email: true, role: true },
  });
}

export default async function Header() {
  const user = await getUserData();

  const navLinks = [
    { href: "/", label: "خانه" },
    { href: "/ranking", label: "شرکت‌ها" },
    { href: "/reviews", label: "تجربه‌ها" },
    { href: "/about", label: "درباره ما" },
    ...(user
      ? [
          { href: "/profile", label: "پروفایل" },
          ...(user.role === "admin" ? [{ href: "/admin", label: "ادمین" }] : []),
        ]
      : [{ href: "/login", label: "ورود / ثبت‌نام" }]),
  ];

  return (
    <HeaderScrollFade>
      <div className="page-container h-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="brandmark" aria-hidden="true" />
          <Link
            href="/"
            className="text-ink font-black text-[27px] tracking-[-2px] font-vazirmatn"
          >
            چینه
          </Link>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-[13px] font-semibold font-vazirmatn" aria-label="ناوبری اصلی">
          <Link
            href="/"
            className="text-muted opacity-72 hover:opacity-100 transition-colors"
          >
            خانه
          </Link>
          <Link
            href="/ranking"
            className="text-muted opacity-72 hover:opacity-100 transition-colors"
          >
            شرکت‌ها
          </Link>
          <Link
            href="/reviews"
            className="text-muted opacity-72 hover:opacity-100 transition-colors"
          >
            تجربه‌ها
          </Link>
          <Link
            href="/about"
            className="text-muted opacity-72 hover:opacity-100 transition-colors"
          >
            درباره ما
          </Link>
          {user ? (
            <>
              <Link
                href="/profile"
                className="text-muted opacity-72 hover:opacity-100 transition-colors"
              >
                پروفایل
              </Link>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="text-muted opacity-72 hover:opacity-100 transition-colors"
                >
                  ادمین
                </Link>
              )}
            </>
          ) : (
            <Link
              href="/login"
              className="text-muted opacity-72 hover:opacity-100 transition-colors"
            >
              ورود / ثبت‌نام
            </Link>
          )}
        </nav>
        <MobileNav links={navLinks} />
        <div className="header-actions flex items-center gap-3">
          <ThemeToggle />
          {user && (
            <form action={logoutAction} className="flex">
              <button className="top-action">خروج</button>
            </form>
          )}
        </div>
      </div>
    </HeaderScrollFade>
  );
}
