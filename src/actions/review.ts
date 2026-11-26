"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { createReviewSchema } from "@/lib/validations";

export async function createReview(formData: FormData) {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/company/" + formData.get("companyId"));
  }

  const companyId = formData.get("companyId") as string;
  const content = formData.get("content") as string;
  const tag = formData.get("tag") as string;
  const anonymousValue = formData.get("isAnonymous");
  const isAnonymous = anonymousValue === "true" || anonymousValue === "on";

  // کاربر فقط یک امتیاز کلی ۱ تا ۵ ثبت می‌کند (امتیاز ریز/معیارها حذف شده)
  let overallRating: number | null = null;
  const rawOverall = formData.get("overallRating");
  if (rawOverall !== null && rawOverall !== "") {
    const numValue = Number(rawOverall);
    if (!Number.isNaN(numValue) && numValue >= 1 && numValue <= 5) {
      overallRating = numValue;
    }
  }

  const raw = {
    companyId,
    content,
    tag,
    isAnonymous,
    overallRating,
  };

  const parsed = createReviewSchema.safeParse(raw);
  if (!parsed.success) {
    // Return errors for client-side display
    return { success: false, errors: parsed.error.flatten().fieldErrors };
  }

  const { overallRating: validatedOverallRating, ...reviewData } = parsed.data;

  // overallRating الزامی است برای work و interview، برای rumor/other می‌تواند null باشد
  if (
    (reviewData.tag === "work" || reviewData.tag === "interview") &&
    (validatedOverallRating == null || validatedOverallRating < 1 || validatedOverallRating > 5)
  ) {
    return {
      success: false,
      errors: { overallRating: ["برای تجربه همکاری و مصاحبه، امتیاز از ۱ تا ۵ الزامی است"] },
    };
  }

  const review = await prisma.review.create({
    data: {
      content: reviewData.content.trim(),
      tag: reviewData.tag,
      isAnonymous: reviewData.isAnonymous,
      status: "pending",
      userId,
      companyId,
      overallRating: validatedOverallRating,
    },
  });

  revalidatePath("/");
  revalidatePath(`/company/${companyId}`);
  revalidatePath("/reviews");
  revalidatePath("/admin");

  return { success: true, reviewId: review.id };
}

type ToggleLikeResult =
  | { success: true; liked: boolean; count: number }
  | { success: false; error: string };

export async function toggleLike(reviewId: string): Promise<ToggleLikeResult> {
  const userId = await getSession();
  if (!userId) {
    redirect("/login");
  }

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { companyId: true },
  });
  if (!review) {
    return { success: false, error: "نظر یافت نشد" };
  }

  const existing = await prisma.reviewLike.findUnique({
    where: { userId_reviewId: { userId, reviewId } },
  });

  let liked: boolean;
  if (existing) {
    await prisma.reviewLike.delete({ where: { id: existing.id } });
    liked = false;
  } else {
    await prisma.reviewLike.create({ data: { userId, reviewId } });
    liked = true;
  }

  const count = await prisma.reviewLike.count({ where: { reviewId } });

  revalidatePath("/");
  revalidatePath("/reviews");
  revalidatePath(`/company/${review.companyId}`);

  return { success: true, liked, count };
}
