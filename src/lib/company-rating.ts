import { prisma } from "./prisma";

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

  // Separate work and interview reviews
  const workReviews = reviews.filter((r) => r.tag === "work" && r.overallRating != null);
  const interviewReviews = reviews.filter((r) => r.tag === "interview" && r.overallRating != null);

  // Calculate average overallRating for work reviews
  const workAvg =
    workReviews.length > 0
      ? workReviews.reduce((acc, r) => acc + (r.overallRating ?? 0), 0) / workReviews.length
      : null;

  // Calculate average overallRating for interview reviews
  const interviewAvg =
    interviewReviews.length > 0
      ? interviewReviews.reduce((acc, r) => acc + (r.overallRating ?? 0), 0) / interviewReviews.length
      : null;

  // میانگین وزنی (کار ۳، مصاحبه ۱). اگر یکی از دو دسته داده نداشته باشد،
  // وزنش حذف می‌شود تا میانگین به سمت صفر کشیده نشود.
  let weightedAverage = 0;
  if (workAvg !== null && interviewAvg !== null) {
    weightedAverage = (workAvg * 3 + interviewAvg * 1) / 4;
  } else if (workAvg !== null) {
    weightedAverage = workAvg;
  } else if (interviewAvg !== null) {
    weightedAverage = interviewAvg;
  }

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