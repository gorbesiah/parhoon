import { describe, it, expect } from "vitest";
import {
  MIN_RATED_REVIEWS_FOR_AGGREGATE,
  scoreFromAverages,
  scoreFromReviews,
} from "@/lib/company-score";

describe("scoreFromReviews", () => {
  it("weights work 3 and interview 1", () => {
    const score = scoreFromReviews([
      { tag: "work", overallRating: 5 },
      { tag: "work", overallRating: 5 },
      { tag: "interview", overallRating: 3 },
    ]);

    // (5×3 + 3×1) / 4 = 4.5
    expect(score.workAvg).toBe(5);
    expect(score.interviewAvg).toBe(3);
    expect(score.overallScore).toBe(4.5);
    expect(score.ratedCount).toBe(3);
    expect(score.isSupported).toBe(true);
  });

  it("ignores ratings of rumor/other categories", () => {
    const score = scoreFromReviews([
      { tag: "work", overallRating: 4 },
      { tag: "rumor", overallRating: 1 },
      { tag: "other", overallRating: 1 },
    ]);

    expect(score.ratedCount).toBe(1);
    expect(score.overallScore).toBe(4);
    // کمتر از آستانه ⇒ امتیاز تجمیعی نمایش داده نمی‌شود
    expect(score.isSupported).toBe(false);
  });

  it("does not support an aggregate score below the minimum sample size", () => {
    const score = scoreFromReviews([
      { tag: "work", overallRating: 5 },
      { tag: "work", overallRating: 5 },
    ]);

    expect(score.ratedCount).toBe(2);
    expect(score.ratedCount).toBeLessThan(MIN_RATED_REVIEWS_FOR_AGGREGATE);
    expect(score.isSupported).toBe(false);
  });

  it("drops the weight of a category with no data instead of pulling the average to zero", () => {
    const score = scoreFromReviews([
      { tag: "work", overallRating: 5 },
      { tag: "work", overallRating: 4 },
      { tag: "work", overallRating: 5 },
    ]);

    expect(score.interviewAvg).toBeNull();
    expect(score.overallScore).toBe(4.7);
    expect(score.isSupported).toBe(true);
  });

  it("returns no score when there is no rated review", () => {
    const score = scoreFromReviews([
      { tag: "work", overallRating: null },
      { tag: "interview", overallRating: null },
    ]);

    expect(score.overallScore).toBeNull();
    expect(score.ratedCount).toBe(0);
    expect(score.isSupported).toBe(false);
  });

  it("rounds to one decimal place", () => {
    const score = scoreFromReviews([
      { tag: "work", overallRating: 4 },
      { tag: "work", overallRating: 4 },
      { tag: "interview", overallRating: 2 },
    ]);

    // (4×3 + 2×1) / 4 = 3.5
    expect(score.overallScore).toBe(3.5);
  });
});

describe("scoreFromAverages", () => {
  it("requires the minimum number of rated reviews", () => {
    const score = scoreFromAverages(
      { average: 5, count: 2 },
      { average: 5, count: 0 },
    );

    expect(score.overallScore).toBe(5);
    expect(score.isSupported).toBe(false);
  });

  it("supports the aggregate once the sample size is reached", () => {
    const score = scoreFromAverages(
      { average: 4, count: 2 },
      { average: 4, count: 1 },
    );

    expect(score.isSupported).toBe(true);
    expect(score.overallScore).toBe(4);
  });
});
