"use server";

import { assertCsrfTokenOr, assertSameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { moderateReviewSchema } from "@/lib/validations";
import { calculateCompanyRatings } from "@/lib/company-rating";

export async function moderateReview(formData: FormData) {
  await assertSameOrigin();
  const userId = await getSession();
  if (!userId) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || (user.role !== "admin" && user.role !== "moderator")) {
    redirect("/");
  }
  assertCsrfTokenOr(formData, userId, () => redirect("/admin?error=csrf"));

  const rawReason = formData.get("reason") as string | null;
  const raw = {
    reviewId: formData.get("reviewId") as string,
    action: formData.get("action") as "approve" | "reject" | "revision_requested",
    reason: rawReason || (user.role === "admin" ? null : "ادمین فقط می‌تواند تأیید/رد انجام دهد"),
  };

  const parsed = moderateReviewSchema.safeParse(raw);
  if (!parsed.success) {
    return; // Form actions must return void
  }

  const { reviewId, action, reason } = parsed.data;

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { id: true, status: true, userId: true, companyId: true },
  });

  if (!review) return;

  const statusMap = {
    approve: "approved",
    reject: "rejected",
    revision_requested: "revision_requested",
  };

  await prisma.review.update({
    where: { id: reviewId },
    data: {
      status: statusMap[action],
      rejectionReason: reason,
    },
  });

  // Create moderation log
  await prisma.moderationLog.create({
    data: {
      reviewId,
      actorId: userId,
      action,
      reason,
    },
  });

  // Recalculate company ratings if review was approved
  if (action === "approve") {
    await calculateCompanyRatings(review.companyId);
  }

  revalidatePath("/admin");
  revalidatePath(`/company/${review.companyId}`);
  revalidatePath("/ranking");
  revalidatePath("/");
}

export async function getPendingReviews() {
  const userId = await getSession();
  if (!userId) return [];

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || (user.role !== "admin" && user.role !== "moderator")) {
    return [];
  }

  const reviews = await prisma.review.findMany({
    where: { status: "pending" },
    include: {
      user: {
        select: { displayName: true, email: true, publicId: true },
      },
      company: {
        select: { name: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // برای نظرات ناشناس، هویت نویسنده برای ادمین/ناظر آشکار نمی‌شود
  return reviews.map((review) =>
    review.isAnonymous
      ? {
          ...review,
          user: { displayName: "کاربر ناشناس", email: null, publicId: null },
        }
      : review,
  );
}

export async function getConversations() {
  const userId = await getSession();
  if (!userId) return [];

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || (user.role !== "admin" && user.role !== "moderator")) {
    return [];
  }

  return prisma.conversation.findMany({
    include: {
      participants: {
        where: { user: { role: "user" } },
        include: {
          user: {
            select: { displayName: true, email: true, publicId: true },
          },
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { content: true, createdAt: true, senderId: true },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getConversationWithMessages(conversationId: string) {
  const userId = await getSession();
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || (user.role !== "admin" && user.role !== "moderator")) {
    return null;
  }

  return prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      participants: {
        include: {
          user: {
            select: { displayName: true, publicId: true, role: true },
          },
        },
      },
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          sender: {
            select: { displayName: true, role: true },
          },
        },
      },
    },
  });
}

export async function replyToConversation(formData: FormData) {
  await assertSameOrigin();
  const userId = await getSession();
  if (!userId) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || (user.role !== "admin" && user.role !== "moderator")) {
    redirect("/");
  }
  const conversationId = formData.get("conversationId") as string;
  const content = formData.get("content") as string;

  assertCsrfTokenOr(formData, userId, () =>
    redirect(`/admin/conversations/${conversationId ?? ""}?error=csrf`),
  );

  if (!conversationId || !content || content.trim().length === 0) return;

  await prisma.message.create({
    data: {
      conversationId,
      senderId: userId,
      content: content.trim(),
    },
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  revalidatePath(`/admin/conversations/${conversationId}`);
  revalidatePath("/admin");
}