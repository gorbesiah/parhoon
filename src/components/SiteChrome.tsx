import Header from "@/components/Header";
import NavRail, { type NavLink } from "@/components/NavRail";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

/**
 * پوستهٔ ناوبری سایت: در دسکتاپ ریل عمودی سمت راست و در موبایل نوار بالای صفحه.
 * چون به نشست کاربر نیاز دارد، داخل Suspense رندر می‌شود تا رندر صفحه‌های
 * استاتیک مسدود نشود.
 */
export default async function SiteChrome() {
  const userId = await getSession();
  const user = userId
    ? await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      })
    : null;

  const links: NavLink[] = [
    { href: "/", label: "خانه" },
    { href: "/ranking", label: "شرکت‌ها" },
    { href: "/reviews", label: "تجربه‌ها" },
    { href: "/about", label: "دربارهٔ ما" },
    ...(user
      ? [
          { href: "/profile", label: "پروفایل" },
          ...(user.role === "admin" ? [{ href: "/admin", label: "ادمین" }] : []),
        ]
      : [{ href: "/login", label: "ورود" }]),
  ];

  return (
    <>
      <NavRail links={links} />
      <Header links={links} signedIn={Boolean(user)} />
    </>
  );
}
