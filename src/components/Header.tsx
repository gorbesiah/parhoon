import Link from "next/link";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { logoutAction } from "@/actions/auth";
import ThemeToggle from "./ThemeToggle";
import MobileNav from "./MobileNav";
import HeaderScrollFade from "./HeaderScrollFade";
import NavRail from "./NavRail";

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

  const railLinks = [
    { href: "/", label: "خانه", icon: "home" as const },
    { href: "/ranking", label: "شرکت‌ها", icon: "building" as const },
    { href: "/reviews", label: "تجربه‌ها", icon: "chat" as const },
    { href: "/about", label: "درباره", icon: "info" as const },
    ...(user
      ? [
          { href: "/profile", label: "پروفایل", icon: "user" as const },
          ...(user.role === "admin"
            ? [{ href: "/admin", label: "ادمین", icon: "shield" as const }]
            : []),
        ]
      : [{ href: "/login", label: "ورود", icon: "login" as const }]),
  ];

  const navLinks = railLinks.map(({ href, label }) => ({ href, label }));

  return (
    <>
      {/* منوی عمودی دسکتاپ — سمت راست */}
      <NavRail
        links={railLinks}
        footer={
          <>
            <ThemeToggle />
            {user && (
              <form action={logoutAction} className="flex">
                <button className="top-action text-[11px]">خروج</button>
              </form>
            )}
          </>
        }
      />

      {/* نوار بالای موبایل/تبلت */}
      <HeaderScrollFade>
        <div className="page-container h-20 flex items-center justify-between lg:hidden">
          <div className="flex items-center gap-2">
            <span className="brandmark" aria-hidden="true" />
            <Link
              href="/"
              className="text-ink font-black text-[27px] tracking-[-2px] font-vazirmatn"
            >
              چینه
            </Link>
          </div>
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
    </>
  );
}
