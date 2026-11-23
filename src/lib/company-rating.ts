import { prisma } from "./prisma";

export async function calculateCompanyRatings(companyId: string) {
  // Get all approved reviews for this company
  const reviews = await prisma.review.findMany({
    where: {
      companyId,
      status: "approved",
    },
    include: {
      ratings: { include: { criterion: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Separate work and interview reviews
  const workReviews = reviews.filter((r) => r.tag === "work");
  const interviewReviews = reviews.filter((r) => r.tag === "interview");

  // Collect all rating values for work criteria
  const workValues: number[] = [];

  for (const review of workReviews) {
    if (!review.ratings) continue;
    for (const rr of review.ratings) {
      // فقط امتیازهای واقعی؛ null یعنی «قابل ارزیابی نبود»
      if (rr.value !== null) workValues.push(rr.value);
    }
  }

  // Collect all rating values for interview criteria
  const interviewValues: number[] = [];
  for (const review of interviewReviews) {
    if (!review.ratings) continue;
    for (const rr of review.ratings) {
      if (rr.value !== null) interviewValues.push(rr.value);
    }
  }

  const workAvg =
    workValues.length > 0
      ? workValues.reduce((a, b) => a + b, 0) / workValues.length
      : null;
  const interviewAvg =
    interviewValues.length > 0
      ? interviewValues.reduce((a, b) => a + b, 0) / interviewValues.length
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