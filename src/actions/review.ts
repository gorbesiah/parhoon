"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { createReviewSchema } from "@/lib/validations";

export async function createReview(formData: FormData) {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/company/" + formData.get("companyId"));
  }

  const companyId = formData.get("companyId") as string;
  const content = formData.get("content") as string;
  const rating = Number(formData.get("rating"));
  const tag = formData.get("tag") as string;
  const experienceDate = formData.get("experienceDate") as string;
  const isAnonymous = formData.get("isAnonymous") === "true";

  // Parse criteria ratings from form data
  const criteriaRatings: Record<string, number | null> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("criteria_")) {
      const criterionKey = key.replace("criteria_", "");
      const numValue = value === "" || value === "null" ? null : Number(value);
      if (numValue !== null && !isNaN(numValue)) {
        criteriaRatings[criterionKey] = numValue;
      }
    }
  }

  const raw = {
    companyId,
    content,
    rating,
    tag,
    experienceDate: experienceDate || null,
    isAnonymous,
    criteriaRatings,
  };

  const parsed = createReviewSchema.safeParse(raw);
  if (!parsed.success) {
    return;
  }

  const { criteriaRatings: validatedCriteria, ...reviewData } = parsed.data;

  // Get criterion IDs for the provided keys
  let criterionIdMap: Record<string, string> = {};
  if (validatedCriteria && Object.keys(validatedCriteria).length > 0) {
    const criteria = await prisma.ratingCriterion.findMany({
      where: {
        key: { in: Object.keys(validatedCriteria) },
      },
      select: { id: true, key: true },
    });
    criterionIdMap = Object.fromEntries(criteria.map((c) => [c.key, c.id]));
  }

  const review = await prisma.review.create({
    data: {
      content: reviewData.content.trim(),
      rating: reviewData.rating,
      tag: reviewData.tag,
      experienceDate: reviewData.experienceDate ? new Date(reviewData.experienceDate) : null,
      isAnonymous: reviewData.isAnonymous,
      status: "pending",
      userId,
      companyId,
      ratings: validatedCriteria && Object.keys(validatedCriteria).length > 0
        ? {
            create: Object.entries(validatedCriteria).map(([criterionKey, value]) => ({
              criterionId: criterionIdMap[criterionKey],
              value: value!,
            })),
          }
        : undefined,
    },
  });

  revalidatePath(`/company/${companyId}`);
  revalidatePath("/admin");

  return { success: true, reviewId: review.id };
}