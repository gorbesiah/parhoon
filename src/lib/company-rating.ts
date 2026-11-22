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
      workValues.push(rr.value ?? 0);
    }
  }

  // Collect all rating values for interview criteria
  const interviewValues: number[] = [];
  for (const review of interviewReviews) {
    if (!review.ratings) continue;
    for (const rr of review.ratings) {
      interviewValues.push(rr.value ?? 0);
    }
  }

  const workAvg = workValues.length > 0
    ? workValues.reduce((a, b) => a + b, 0) / workValues.length
    : 0;
  const interviewAvg = interviewValues.length > 0
    ? interviewValues.reduce((a, b) => a + b, 0) / interviewValues.length
    : 0;

  // Weighted average: (work_avg × 3 + interview_avg × 1) / 4
  const weightedAverage = (workAvg * 3 + interviewAvg * 1) / 4;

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