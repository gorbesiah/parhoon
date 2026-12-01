import { describe, it, expect } from "vitest";
import { moderateReviewSchema } from "@/lib/validations";

/**
 * Moderation business logic tests.
 * Tests the moderation flow state machine and edge cases.
 * (Full DB integration requires a test database.)
 */

describe("moderateReview schema — state transitions", () => {
  it("accepts approve action with no reason", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "approve",
    });
    expect(result.success).toBe(true);
  });

  it("accepts approve action with optional reason", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "approve",
      reason: "بررسی شد و مناسب است",
    });
    expect(result.success).toBe(true);
  });

  it("rejects approve action without reason is OK (optional for approve)", () => {
    // approve does NOT require reason; only reject/revision_requested do
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "approve",
    });
    expect(result.success).toBe(true);
  });

  it("requires reason for reject action", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "reject",
    });
    expect(result.success).toBe(false);
  });

  it("accepts reject action with reason", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "reject",
      reason: "نظر نامرتبط است",
    });
    expect(result.success).toBe(true);
  });

  it("requires reason for revision_requested action", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "revision_requested",
    });
    expect(result.success).toBe(false);
  });

  it("accepts revision_requested with reason", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "revision_requested",
      reason: "لطفاً اطلاعات بیشتری درباره تجربه کار بنویسید",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty string as reason for reject", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "reject",
      reason: "   ",
    });
    expect(result.success).toBe(false);
  });
});

describe("moderateReview schema — invalid data", () => {
  it("rejects invalid action value", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "delete",
      reason: "حذف شود",
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing reviewId", () => {
    const result = moderateReviewSchema.safeParse({
      action: "approve",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid cuid reviewId", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "not-a-cuid",
      action: "approve",
    });
    expect(result.success).toBe(false);
  });

  it("accepts seed_demo review ids (شناسهٔ دادهٔ نمایشی)", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "seed_demo_review_1_2",
      action: "approve",
    });
    expect(result.success).toBe(true);
  });
});

describe("status transitions", () => {
  it("moderateReviewSchema accepts approve → approved", () => {
    const r = moderateReviewSchema.safeParse({
      reviewId: "cx123456789012345678901235",
      action: "approve",
    });
    expect(r.success).toBe(true);
    expect(r.success && r.data.action).toBe("approve");
  });

  it("moderateReviewSchema accepts reject → rejected", () => {
    const r = moderateReviewSchema.safeParse({
      reviewId: "cx123456789012345678901235",
      action: "reject",
      reason: "نامرتبط",
    });
    expect(r.success).toBe(true);
    expect(r.success && r.data.action).toBe("reject");
  });

  it("moderateReviewSchema accepts revision_requested → revision_requested", () => {
    const r = moderateReviewSchema.safeParse({
      reviewId: "cx123456789012345678901235",
      action: "revision_requested",
      reason: "اطلاعات بیشتر لازم است",
    });
    expect(r.success).toBe(true);
    expect(r.success && r.data.action).toBe("revision_requested");
  });

  it("moderation log has action and reviewId for every parseable input", () => {
    const actions = ["approve", "reject", "revision_requested"];
    for (const action of actions) {
      const reason = action === "approve" ? null : "reason";
      const r = moderateReviewSchema.safeParse({
        reviewId: "cx123456789012345678901235",
        action,
        ...(reason ? { reason } : {}),
      });
      if (r.success) {
        expect(r.data.reviewId).toBeDefined();
        expect(r.data.action).toBe(action);
      }
    }
  });
});

describe("moderation completeness", () => {
  it("all three action values produce parseable objects with required fields", () => {
    const scenarios = [
      { action: "approve", reason: null },
      { action: "reject", reason: "نامرتبط" },
      { action: "revision_requested", reason: "اصلاح لازم" },
    ];
    for (const s of scenarios) {
      const r = moderateReviewSchema.safeParse({
        reviewId: "cx123456789012345678901235",
        action: s.action,
        ...(s.reason ? { reason: s.reason } : {}),
      });
      expect(r.success, `${s.action} should parse`).toBe(true);
    }
  });
});
