
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logout } from "@/actions/auth";

export default async function UserNav() {
  const userId = await getSession();
  let user = null;

  if (userId) {
    user = await prisma.user.findUnique({
      where: { id: userId },
      select: { displayName: true, email: true, role: true },
    });
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="text-blue-600 hover:text-blue-700 font-medium text-sm"
      >
        ورود / ثبت‌نام
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-5 text-sm">
      <Link href="/profile" className="text-gray-600 hover:text-gray-900">
        {user.displayName || "پروفایل"}
      </Link>
      {user.role === "admin" && (
        <Link href="/admin" className="text-gray-600 hover:text-gray-900">
          ادمین
        </Link>
      )}
      <form action={logout}>
        <button type="submit" className="text-red-600 hover:text-red-700">
          خروج
        </button>
      </form>
    </div>
  );
}