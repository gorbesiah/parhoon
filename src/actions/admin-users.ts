"use server";

import { assertCsrfTokenOr, assertSameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin-access";
import { changeUserRoleSchema, toggleUserActiveSchema } from "@/lib/validations";

const PER_PAGE = 10;

type ActionResult =
  | { ok: "role-changed" }
  | { ok: "active-toggled" }
  | { ok: "error"; code: string };

function backUrl(backTo: string, result: ActionResult): string {
  const query = result.ok === "error" ? `error=${result.code}` : `${result.ok}=1`;
  return `${backTo}?${query}`;
}

/** ایمیل کاربر ناشناس به‌صورت پوشیده نمایش داده می‌شود (هویت افشا نشود) */
function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const head = local.slice(0, 1);
  return `${head}***@${domain}`;
}

function maskPhone(phone: string): string {
  if (phone.length <= 4) return "***";
  return `***${phone.slice(-4)}`;
}

// ---------- تغییر نقش ----------

/**
 * تغییر نقش کاربر — فقط admin و فقط بین user و moderator.
 * محافظت‌ها: هدفِ خودِ مدیر قابل تغییر نیست، نقش admin/employer قابل تغییر نیست.
 */
export async function changeRole(formData: FormData) {
  await assertSameOrigin();
  const staff = await requireStaff("admin");
  const targetHint = String(formData.get("userId") ?? "");
  assertCsrfTokenOr(formData, staff.id, () =>
    redirect(backUrl(`/admin/users/${targetHint}`, { ok: "error", code: "csrf" })),
  );

  const parsed = changeUserRoleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    redirect(backUrl("/admin/users", { ok: "error", code: "invalid" }));
  }

  const { userId, role } = parsed.data;
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, isActive: true },
  });
  if (!target) {
    redirect(backUrl("/admin/users", { ok: "error", code: "notfound" }));
  }

  if (target.id === staff.id) {
    redirect(backUrl(`/admin/users/${userId}`, { ok: "error", code: "self-target" }));
  }

  // فقط user ↔ moderator؛ نقش admin و employer از این مسیر قابل تغییر نیست
  if (target.role !== "user" && target.role !== "moderator") {
    redirect(backUrl(`/admin/users/${userId}`, { ok: "error", code: "invalid-role" }));
  }

  if (target.role === role) {
    redirect(backUrl(`/admin/users/${userId}`, { ok: "error", code: "same-role" }));
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { role },
    });

    await tx.adminActionLog.create({
      data: {
        actorId: staff.id,
        targetType: "user",
        targetId: userId,
        action: "change-role",
        meta: JSON.stringify({ from: target.role, to: role }),
      },
    });
  });

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin");
  redirect(backUrl(`/admin/users/${userId}`, { ok: "role-changed" }));
}

// ---------- فعال/غیرفعال کردن ----------

/**
 * فعال/غیرفعال‌سازی نرم کاربر — فقط admin.
 * محافظت‌ها: خودِ مدیر قابل غیرفعال‌سازی نیست و آخرین مدیر فعال را نمی‌توان غیرفعال کرد.
 */
export async function toggleActive(formData: FormData) {
  await assertSameOrigin();
  const staff = await requireStaff("admin");
  const targetHint = String(formData.get("userId") ?? "");
  assertCsrfTokenOr(formData, staff.id, () =>
    redirect(backUrl(`/admin/users/${targetHint}`, { ok: "error", code: "csrf" })),
  );

  const parsed = toggleUserActiveSchema.safeParse({
    userId: formData.get("userId"),
  });
  if (!parsed.success) {
    redirect(backUrl("/admin/users", { ok: "error", code: "invalid" }));
  }

  const userId = parsed.data.userId;
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, isActive: true },
  });
  if (!target) {
    redirect(backUrl("/admin/users", { ok: "error", code: "notfound" }));
  }

  if (target.id === staff.id) {
    redirect(backUrl(`/admin/users/${userId}`, { ok: "error", code: "self-target" }));
  }

  // غیرفعال‌کردن آخرین مدیر فعال مجاز نیست
  if (target.isActive && target.role === "admin") {
    const activeAdmins = await prisma.user.count({
      where: { role: "admin", isActive: true },
    });
    if (activeAdmins <= 1) {
      redirect(backUrl(`/admin/users/${userId}`, { ok: "error", code: "last-admin" }));
    }
  }

  const nextActive = !target.isActive;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { isActive: nextActive },
    });

    await tx.adminActionLog.create({
      data: {
        actorId: staff.id,
        targetType: "user",
        targetId: userId,
        action: "toggle-active",
        meta: JSON.stringify({ from: target.isActive, to: nextActive }),
      },
    });
  });

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin");
  redirect(backUrl(`/admin/users/${userId}`, { ok: "active-toggled" }));
}

// ---------- خواندن داده‌ها ----------

export interface AdminUserListItem {
  id: string;
  email: string;
  phone: string | null;
  displayName: string | null;
  anonymousName: string | null;
  publicId: string | null;
  role: string;
  isActive: boolean;
  isAnonymous: boolean;
  emailVerified: boolean;
  createdAt: Date;
  _count: { reviews: number };
}

/** فهرست کاربران با جست‌وجو و فیلتر نقش — passwordHash هرگز select نمی‌شود */
export async function listUsers(opts: {
  page?: number;
  q?: string;
  role?: string;
}) {
  await requireStaff("moderator");

  const page = Math.max(1, opts.page ?? 1);
  const q = opts.q?.trim();
  const role = opts.role?.trim();

  const where: Record<string, unknown> = {};
  if (q) {
    where.OR = [
      { displayName: { contains: q } },
      { email: { contains: q } },
      { phone: { contains: q } },
      { anonymousName: { contains: q } },
      { publicId: { contains: q } },
    ];
  }
  if (role && role !== "all") {
    where.role = role;
  }

  const [rawItems, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        phone: true,
        displayName: true,
        anonymousName: true,
        publicId: true,
        role: true,
        isActive: true,
        isAnonymous: true,
        emailVerified: true,
        createdAt: true,
        _count: { select: { reviews: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.user.count({ where }),
  ]);

  // هویت کاربران ناشناس پوشیده می‌شود
  const items: AdminUserListItem[] = rawItems.map((u) => ({
    ...u,
    email: u.isAnonymous ? maskEmail(u.email) : u.email,
    phone: u.phone && u.isAnonymous ? maskPhone(u.phone) : u.phone,
    displayName: u.isAnonymous ? null : u.displayName,
  }));

  return {
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PER_PAGE)),
  };
}

export interface AdminUserDetail {
  id: string;
  email: string;
  phone: string | null;
  displayName: string | null;
  anonymousName: string | null;
  publicId: string | null;
  role: string;
  isActive: boolean;
  isAnonymous: boolean;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count: { reviews: number; reviewLikes: number; sentMessages: number };
  recentReviews: Array<{
    id: string;
    content: string;
    status: string;
    tag: string;
    overallRating: number | null;
    createdAt: Date;
    company: { id: string; name: string };
  }>;
  actionLogs: Array<{
    id: string;
    action: string;
    targetType: string;
    targetId: string;
    meta: string | null;
    createdAt: Date;
    actor: { id: string; displayName: string | null; email: string };
  }>;
}

/** جزئیات کاربر: آمار، آخرین نظرات و تاریخچهٔ اقدامات مدیریتی */
export async function getUserDetail(id: string) {
  await requireStaff("moderator");

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      phone: true,
      displayName: true,
      anonymousName: true,
      publicId: true,
      role: true,
      isActive: true,
      isAnonymous: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { reviews: true, reviewLikes: true, sentMessages: true } },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          content: true,
          status: true,
          tag: true,
          overallRating: true,
          createdAt: true,
          company: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!user) return null;

  // تاریخچهٔ اقدامات مدیریتی روی این کاربر (نه اقدامات خودِ کاربر به‌عنوان actor)
  const actionLogs = await prisma.adminActionLog.findMany({
    where: { targetType: "user", targetId: id },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      action: true,
      targetType: true,
      targetId: true,
      meta: true,
      createdAt: true,
      actor: { select: { id: true, displayName: true, email: true } },
    },
  });

  return {
    id: user.id,
    email: user.isAnonymous ? maskEmail(user.email) : user.email,
    phone: user.phone && user.isAnonymous ? maskPhone(user.phone) : user.phone,
    displayName: user.isAnonymous ? null : user.displayName,
    anonymousName: user.anonymousName,
    publicId: user.publicId,
    role: user.role,
    isActive: user.isActive,
    isAnonymous: user.isAnonymous,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    _count: user._count,
    recentReviews: user.reviews,
    actionLogs,
  } satisfies AdminUserDetail;
}
