import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export type StaffUser = { id: string; role: string };

/**
 * دروازهٔ مشترک session+role برای همهٔ actionها و صفحات پنل مدیریت.
 * minRole="moderator" → admin یا moderator؛ minRole="admin" → فقط admin.
 * در صورت رد شدن redirect می‌کند (همان الگوی پنل فعلی).
 */
export async function requireStaff(minRole: "admin" | "moderator" = "moderator"): Promise<StaffUser> {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/admin");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!user) {
    redirect("/login");
  }

  const allowed =
    minRole === "admin"
      ? user.role === "admin"
      : user.role === "admin" || user.role === "moderator";

  if (!allowed) {
    redirect("/");
  }

  return user;
}
