import { prisma } from "./prisma";
import { scoreFromReviews } from "./company-score";

export async function calculateCompanyRatings(companyId: string) {
  // Get all approved reviews for this company
  const reviews = await prisma.review.findMany({
    where: {
      companyId,
      status: "approved",
      parentId: null,
    },
    orderBy: { createdAt: "desc" },
  });

  // محاسبهٔ امتیاز در src/lib/company-score.ts متمرکز است (وزن: همکاری ۳،
  // مصاحبه ۱) تا ذخیره‌سازی داخلی و نمایش عمومی یک محاسبه داشته باشند.
  const score = scoreFromReviews(
    reviews.map((r) => ({ tag: r.tag, overallRating: r.overallRating })),
  );

  const workAvg = score.workAvg;
  const interviewAvg = score.interviewAvg;
  const weightedAverage = score.overallScore ?? 0;

  // Get the reviewType for work to use as reference
  const workReviewType = await prisma.reviewType.findUnique({
    where: { key: "work" },
  });

  // Update or create CompanyRating (using companyId + reviewTypeId as unique key)
  if (workReviewType) {
    await prisma.companyRating.upsert({
      where: {
        companyId_reviewTypeId: {
          companyId,
          reviewTypeId: workReviewType.id,
        },
      },
      update: {
        averageValue: weightedAverage,
        reviewCount: reviews.length,
        updatedAt: new Date(),
      },
      create: {
        companyId,
        reviewTypeId: workReviewType.id,
        averageValue: weightedAverage,
        reviewCount: reviews.length,
      },
    });
  }

  return { weightedAverage, workAvg, interviewAvg, reviewCount: reviews.length };
}