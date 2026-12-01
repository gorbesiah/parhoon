import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
  reviewLikeFindUnique: vi.fn(),
  reviewLikeCreate: vi.fn(),
  reviewLikeDelete: vi.fn(),
  reviewLikeCount: vi.fn(),
  getSession: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    review: { findUnique: mocks.findUnique, create: mocks.create },
    reviewLike: {
      findUnique: mocks.reviewLikeFindUnique,
      create: mocks.reviewLikeCreate,
      delete: mocks.reviewLikeDelete,
      count: mocks.reviewLikeCount,
    },
  },
}));
vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { createReview, toggleLike } from "@/actions/review";
import { CSRF_FORM_FIELD, createCsrfToken } from "@/lib/csrf";

const USER_ID = "user-1";
const COMPANY_ID = "cm12345678901234567890123";

function reviewForm(csrfToken: string | null = createCsrfToken(USER_ID)): FormData {
  const data = new FormData();
  data.set("companyId", COMPANY_ID);
  data.set("content", "این یک متن نظر معتبر و کامل است.");
  data.set("tag", "other");
  if (csrfToken !== null) data.set(CSRF_FORM_FIELD, csrfToken);
  return data;
}

describe("createReview — لایهٔ CSRF نشست‌محور", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue(USER_ID);
  });

  it("با توکن معتبر نظر را ثبت می‌کند", async () => {
    mocks.create.mockResolvedValue({ id: "review-1" });

    const result = await createReview(reviewForm());

    expect(result).toEqual({ success: true, reviewId: "review-1" });
    expect(mocks.create).toHaveBeenCalledTimes(1);
  });

  it("بدون توکن، هیچ نظری ثبت نمی‌شود", async () => {
    const result = await createReview(reviewForm(null));

    expect(result?.success).toBe(false);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("توکنِ کاربر دیگر پذیرفته نمی‌شود", async () => {
    const result = await createReview(reviewForm(createCsrfToken("another-user")));

    expect(result?.success).toBe(false);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});

describe("toggleLike — لایهٔ CSRF نشست‌محور", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSession.mockResolvedValue(USER_ID);
    mocks.findUnique.mockResolvedValue({ companyId: COMPANY_ID });
    mocks.reviewLikeFindUnique.mockResolvedValue(null);
    mocks.reviewLikeCount.mockResolvedValue(1);
  });

  it("با توکن معتبر لایک ثبت می‌کند", async () => {
    const result = await toggleLike("review-1", createCsrfToken(USER_ID));

    expect(result).toEqual({ success: true, liked: true, count: 1 });
    expect(mocks.reviewLikeCreate).toHaveBeenCalledTimes(1);
  });

  it("بدون توکن، لایک ثبت نمی‌شود", async () => {
    const result = await toggleLike("review-1", null);

    expect(result?.success).toBe(false);
    expect(mocks.reviewLikeCreate).not.toHaveBeenCalled();
    expect(mocks.reviewLikeDelete).not.toHaveBeenCalled();
  });

  it("توکنِ کاربر دیگر پذیرفته نمی‌شود", async () => {
    const result = await toggleLike("review-1", createCsrfToken("another-user"));

    expect(result?.success).toBe(false);
    expect(mocks.reviewLikeCreate).not.toHaveBeenCalled();
  });
});
