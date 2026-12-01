import { describe, it, expect } from "vitest";
import { getRoleLabel } from "@/lib/utils";
import { moderateReviewSchema } from "@/lib/validations";

/**
 * Role-policy tests — validates role-labels, moderation constraints,
 * and the schema-level gates that back RBAC decisions.
 *
 * Full DB-level role gate tests (getSession + prisma.user.findUnique)
 * require Prisma integration; those are documented as gaps.
 */

describe("role labels", () => {
  it("maps all four roles", () => {
    expect(getRoleLabel("admin")).toBe("مدیر");
    expect(getRoleLabel("moderator")).toBe("ناظر");
    expect(getRoleLabel("user")).toBe("کاربر");
    expect(getRoleLabel("employer")).toBe("کارفرما");
  });

  it("returns original string for unknown role", () => {
    expect(getRoleLabel("superadmin")).toBe("superadmin");
  });
});

describe("moderation schema enforces role-equivalent policy gates", () => {
  describe("approve — no reason required", () => {
    it("accepts approve without reason", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "approve",
      });
      expect(r.success).toBe(true);
    });

    it("accepts approve with reason", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "approve",
        reason: "تایید شد",
      });
      expect(r.success).toBe(true);
    });
  });

  describe("reject — reason mandatory", () => {
    it("rejects when reason is empty string", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "reject",
        reason: "   ",
      });
      expect(r.success).toBe(false);
    });

    it("rejects when reason is missing", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "reject",
      });
      expect(r.success).toBe(false);
    });

    it("accepts reject with meaningful reason", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "reject",
        reason: "نامرتبط",
      });
      expect(r.success).toBe(true);
    });
  });

  describe("revision_requested — reason mandatory", () => {
    it("rejects without reason", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "revision_requested",
      });
      expect(r.success).toBe(false);
    });

    it("accepts with reason", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "revision_requested",
        reason: "اطلاعات بیشتر لازم است",
      });
      expect(r.success).toBe(true);
    });
  });

  describe("action enum is strict", () => {
    it("rejects 'delete' as an action", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "delete",
      });
      expect(r.success).toBe(false);
    });

    it("rejects 'restore' as an action", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "restore",
      });
      expect(r.success).toBe(false);
    });

    it("rejects empty string action", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "clx123abc",
        action: "",
      });
      expect(r.success).toBe(false);
    });
  });

  describe("reviewId validation", () => {
    it("requires a cuid format", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "not-a-cuid",
        action: "approve",
      });
      expect(r.success).toBe(false);
    });

    it("requires reviewId to be present", () => {
      const r = moderateReviewSchema.safeParse({
        action: "approve",
      });
      expect(r.success).toBe(false);
    });

    it("accepts seed_demo review ids used by demo data", () => {
      const r = moderateReviewSchema.safeParse({
        reviewId: "seed_demo_review_1_2",
        action: "approve",
      });
      expect(r.success).toBe(true);
    });
  });
});

describe("moderation log completeness (schema-level)", () => {
  it("all three actions produce a valid parseable object with reason", () => {
    const actions: Array<{ reviewId: string; action: string; reason: string }> = [
      { reviewId: "clx123abc", action: "approve", reason: "تایید" },
      { reviewId: "clx123abc", action: "reject", reason: "نامرتبط" },
      { reviewId: "clx123abc", action: "revision_requested", reason: "اصلاح لازم" },
    ];

    for (const a of actions) {
      const r = moderateReviewSchema.safeParse(a);
      expect(r.success, `action=${a.action} should pass schema`).toBe(true);
    }
  });
});
