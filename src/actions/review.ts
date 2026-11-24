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

  // Parse criteria ratings and overallRating from form data
  const criteriaRatings: Record<string, number | null> = {};
  let overallRating: number | null = null;

  for (const [key, value] of formData.entries()) {
    if (key.startsWith("criteria_")) {
      const criterionKey = key.replace("criteria_", "");
      const numValue = value === "" || value === "null" ? null : Number(value);
      if (numValue !== null && !isNaN(numValue)) {
        criteriaRatings[criterionKey] = numValue;
      }
    }
    // Collect overallRating (new single rating field)
    if (key === "overallRating") {
      const numValue = value === "" || value === "null" ? null : Number(value);
      if (numValue !== null && !isNaN(numValue) && numValue >= 1 && numValue <= 5) {
        overallRating = numValue;
      }
    }
  }

  const raw = {
    companyId,
    content,
    tag,
    isAnonymous,
    criteriaRatings,
    overallRating,
  };

  const parsed = createReviewSchema.safeParse(raw);
  if (!parsed.success) {
    // Return errors for client-side display
    return { success: false, errors: parsed.error.flatten().fieldErrors };
  }

  const { criteriaRatings: validatedCriteria, overallRating: validatedOverallRating, ...reviewData } = parsed.data;

  // فقط معیارهای فعالِ همان نوع تجربه پذیرفته می‌شوند؛
  // کلید ناشناخته باعث ساخت امتیاز با criterionId نامعتبر می‌شد.
  const reviewType = await prisma.reviewType.findUnique({
    where: { key: reviewData.tag },
    select: {
      criteria: {
        where: { isActive: true },
        select: { id: true, key: true },
      },
    },
  });
  const allowedCriteria = new Map(
    (reviewType?.criteria ?? []).map((criterion) => [criterion.key, criterion.id]),
  );

  const filteredRatings = Object.entries(validatedCriteria ?? {}).filter(([criterionKey]) =>
    allowedCriteria.has(criterionKey),
  );

  // overallRating الزامی است برای work و interview، برای rumor/other می‌تواند null باشد
  if (
    (reviewData.tag === "work" || reviewData.tag === "interview") &&
    (validatedOverallRating == null || validatedOverallRating < 1 || validatedOverallRating > 5)
  ) {
    return {
      success: false,
      errors: { overallRating: ["برای تجربه کار و مصاحبه، امتیاز از ۱ تا ۵ الزامی است"] },
    };
  }

  if (
    (reviewData.tag === "work" || reviewData.tag === "interview") &&
    filteredRatings.length === 0
  ) {
    return {
      success: false,
      errors: { criteriaRatings: ["حداقل یک امتیاز تفصیلی لازم است"] },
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
      ratings: filteredRatings.length > 0
        ? {
            create: filteredRatings.map(([criterionKey, value]) => ({
              criterionId: allowedCriteria.get(criterionKey)!,
              value: value!,
            })),
          }
        : undefined,
      overallRating: validatedOverallRating,
    },
  });

  revalidatePath(`/company/${companyId}`);
  revalidatePath("/admin");

  return { success: true, reviewId: review.id };
}