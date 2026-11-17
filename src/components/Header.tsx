import Link from "next/link";
import { Suspense } from "react";
import UserNav from "./UserNav";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-bold text-gray-900 font-vazirmatn"
        >
          پرهون
        </Link>

        <nav className="flex items-center gap-5 text-sm font-vazirmatn">
          <Link href="/" className="text-gray-600 hover:text-gray-900 transition-colors">
            خانه
          </Link>
          <Link href="/ranking" className="text-gray-600 hover:text-gray-900 transition-colors">
            رتبه‌بندی
          </Link>
          <UserNav user={user} />
        </nav>
      </div>
    </header>
  );
}