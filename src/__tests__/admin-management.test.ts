import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  // session
  getSession: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
  revalidatePath: vi.fn(),
  calculateCompanyRatings: vi.fn(),
  // user
  userFindUnique: vi.fn(),
  // company
  companyFindUnique: vi.fn(),
  companyUpdate: vi.fn(),
  companyCreate: vi.fn(),
  companyDelete: vi.fn(),
  companyCount: vi.fn(),
  // companyRating
  companyRatingCount: vi.fn(),
  // review
  reviewFindUnique: vi.fn(),
  reviewUpdate: vi.fn(),
  reviewDelete: vi.fn(),
  reviewCount: vi.fn(),
  // like / rating / log
  reviewLikeCount: vi.fn(),
  reviewRatingCount: vi.fn(),
  moderationLogCreate: vi.fn(),
  moderationLogCount: vi.fn(),
  // adminActionLog (used by admin-management actions)
  adminActionLogCreate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => {
  const prismaMock = {
    user: { findUnique: mocks.userFindUnique },
    company: {
      findUnique: mocks.companyFindUnique,
      update: mocks.companyUpdate,
      create: mocks.companyCreate,
      delete: mocks.companyDelete,
      count: mocks.companyCount,
    },
    companyRating: { count: mocks.companyRatingCount },
    review: {
      findUnique: mocks.reviewFindUnique,
      update: mocks.reviewUpdate,
      delete: mocks.reviewDelete,
      count: mocks.reviewCount,
    },
    reviewLike: { count: mocks.reviewLikeCount },
    reviewRating: { count: mocks.reviewRatingCount },
    moderationLog: { create: mocks.moderationLogCreate, count: mocks.moderationLogCount },
    adminActionLog: { create: mocks.adminActionLogCreate },
  };
  // تراکنش‌ها در تست با اجرای callback روی همان mock شبیه‌سازی می‌شوند
  (prismaMock as Record<string, unknown>).$transaction = vi.fn(
    async (fn: (tx: typeof prismaMock) => Promise<unknown>) => fn(prismaMock),
  );
  return { prisma: prismaMock };
});
vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/company-rating", () => ({
  calculateCompanyRatings: mocks.calculateCompanyRatings,
}));

import {
  addCompany,
  updateCompany,
  toggleCompanyActive,
  deleteCompany,
  updateReview,
  deleteReview,
} from "@/actions/admin-management";
import { CSRF_FORM_FIELD, createCsrfToken } from "@/lib/csrf";

const ACTOR_ID = "actor-1";

function asRole(role: string) {
  mocks.getSession.mockResolvedValue(ACTOR_ID);
  mocks.userFindUnique.mockResolvedValue({ id: ACTOR_ID, role });
}

const COMP_ID = "cx123456789012345678901234";
const COMP_ID_2 = "cx123456789012345678901236";
const REV_ID = "cx123456789012345678901235";

/** توکن CSRF معتبر برای کاربرِ کنش‌گر (الزام لایهٔ دوم ضد CSRF) */
function csrfToken(): string {
  return createCsrfToken(ACTOR_ID);
}

function companyForm(overrides: Record<string, string> = {}): FormData {
  const data = new FormData();
  data.set("companyId", COMP_ID);
  data.set("name", "شرکت تستی");
  data.set(CSRF_FORM_FIELD, csrfToken());
  Object.entries(overrides).forEach(([k, v]) => data.set(k, v));
  return data;
}

function reviewForm(overrides: Record<string, string> = {}): FormData {
  const data = new FormData();
  data.set("reviewId", REV_ID);
  data.set("content", "متن جدید نظر برای ویرایش مدیر");
  data.set("tag", "work");
  data.set("overallRating", "4");
  data.set("status", "approved");
  data.set("companyId", COMP_ID);
  data.set(CSRF_FORM_FIELD, csrfToken());
  Object.entries(overrides).forEach(([k, v]) => data.set(k, v));
  return data;
}

function existingReview(overrides: Record<string, unknown> = {}) {
  return {
    id: REV_ID,
    content: "متن فعلی نظر در دیتابیس است",
    tag: "work",
    overallRating: 3,
    status: "pending",
    companyId: COMP_ID,
    rejectionReason: null,
    isAnonymous: false,
    ...overrides,
  };
}

describe("RBAC دروازهٔ مشترک (از طریق actionها)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("بدون session به لاگین redirect می‌کند و هیچ چیزی نمی‌نویسد", async () => {
    mocks.getSession.mockResolvedValue(null);
    await expect(updateCompany(companyForm())).rejects.toThrow(/REDIRECT:\/login/);
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });

  it("نقش user روی همهٔ actionها رد می‌شود", async () => {
    asRole("user");
    mocks.companyFindUnique.mockResolvedValue({ id: COMP_ID, isActive: true });
    mocks.reviewFindUnique.mockResolvedValue(existingReview());

    await expect(updateCompany(companyForm())).rejects.toThrow(/REDIRECT:\/$/);
    await expect(toggleCompanyActive(companyForm())).rejects.toThrow(/REDIRECT:\/$/);
    await expect(deleteCompany(companyForm())).rejects.toThrow(/REDIRECT:\/$/);
    await expect(updateReview(reviewForm())).rejects.toThrow(/REDIRECT:\/$/);
    await expect(deleteReview(reviewForm())).rejects.toThrow(/REDIRECT:\/$/);
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
    expect(mocks.reviewUpdate).not.toHaveBeenCalled();
  });

  it("نقش employer رد می‌شود", async () => {
    asRole("employer");
    await expect(updateCompany(companyForm())).rejects.toThrow(/REDIRECT:\/$/);
  });
});

describe("لایهٔ دوم CSRF (توکن نشست‌محور)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("بدون توکن CSRF درخواست رد می‌شود و هیچ تغییری رخ نمی‌دهد", async () => {
    asRole("admin");
    mocks.companyFindUnique.mockResolvedValue({ id: COMP_ID, isActive: true });

    const data = companyForm();
    data.delete(CSRF_FORM_FIELD);

    await expect(toggleCompanyActive(data)).rejects.toThrow(/REDIRECT:.*csrf/);
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });

  it("توکن متعلق به کاربر دیگر پذیرفته نمی‌شود", async () => {
    asRole("admin");
    mocks.companyFindUnique.mockResolvedValue({ id: COMP_ID, isActive: true });

    const data = companyForm();
    data.set(CSRF_FORM_FIELD, createCsrfToken("another-user"));

    await expect(toggleCompanyActive(data)).rejects.toThrow(/REDIRECT:.*csrf/);
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });

  it("با توکن معتبر، عملیات انجام می‌شود", async () => {
    asRole("admin");
    mocks.companyFindUnique.mockResolvedValue({ id: COMP_ID, isActive: true });

    await expect(toggleCompanyActive(companyForm())).rejects.toThrow(
      /REDIRECT:\/admin\/companies\/[^?]+\?company-toggled=1/,
    );
    expect(mocks.companyUpdate).toHaveBeenCalled();
  });
});

describe("addCompany", () => {
  beforeEach(() => vi.clearAllMocks());

  it("با نقش admin شرکت می‌سازد و به فهرست برمی‌گردد", async () => {
    asRole("admin");
    mocks.companyFindUnique.mockResolvedValue(null); // اسلاگ آزاد
    mocks.companyCreate.mockResolvedValue({ id: "c-new" });

    const data = new FormData();
    data.set("name", "شرکت نوین");
    data.set("nameEn", "Novin Co");
    data.set(CSRF_FORM_FIELD, csrfToken());

    await expect(addCompany(data)).rejects.toThrow(
      /REDIRECT:\/admin\/companies\?company-added=1/,
    );
    expect(mocks.companyCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ name: "شرکت نوین", nameEn: "Novin Co", slug: "company" }),
      }),
    );
  });

  it("نام کوتاه → invalid بدون ثبت", async () => {
    asRole("admin");
    const data = new FormData();
    data.set("name", "آ");
    data.set(CSRF_FORM_FIELD, csrfToken());
    await expect(addCompany(data)).rejects.toThrow(/error=invalid/);
    expect(mocks.companyCreate).not.toHaveBeenCalled();
  });

  it("moderator اجازهٔ ساخت شرکت ندارد", async () => {
    asRole("moderator");
    const data = new FormData();
    data.set("name", "شرکت تست");
    await expect(addCompany(data)).rejects.toThrow(/REDIRECT:\/$/);
    expect(mocks.companyCreate).not.toHaveBeenCalled();
  });
});

describe("updateCompany", () => {
  beforeEach(() => vi.clearAllMocks());

  it("با نقش moderator رد می‌شود (ویرایش شرکت فقط admin)", async () => {
    asRole("moderator");
    mocks.companyFindUnique.mockResolvedValue({ id: COMP_ID });

    await expect(
      updateCompany(companyForm({ name: "شرکت جدید" })),
    ).rejects.toThrow(/REDIRECT:\/$/);

    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });

  it("با نقش admin همهٔ فیلدها ذخیره می‌شود و audit ثبت می‌گردد", async () => {
    asRole("admin");
    mocks.companyFindUnique.mockResolvedValue({ id: COMP_ID });

    await expect(
      updateCompany(companyForm({ name: "شرکت جدید", latitude: "35.7", longitude: "" })),
    ).rejects.toThrow(/company-updated=1/);

    expect(mocks.companyUpdate).toHaveBeenCalledWith({
      where: { id: COMP_ID },
      data: expect.objectContaining({
        name: "شرکت جدید",
        latitude: 35.7,
        longitude: null,
      }),
    });
    expect(mocks.adminActionLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: "actor-1",
          targetType: "company",
          targetId: COMP_ID,
          action: "update",
        }),
      }),
    );
  });

  it("ورودی نامعتبر (نام ۱ کاراکتری) → invalid بدون ذخیره", async () => {
    asRole("admin");
    await expect(updateCompany(companyForm({ name: "خ" }))).rejects.toThrow(/error=invalid/);
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });

  it("شرکت وجود ندارد → notfound", async () => {
    asRole("admin");
    mocks.companyFindUnique.mockResolvedValue(null);
    await expect(updateCompany(companyForm())).rejects.toThrow(/error=notfound/);
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });

  it("مختصات خارج از محدوده → invalid", async () => {
    asRole("admin");
    await expect(updateCompany(companyForm({ latitude: "95" }))).rejects.toThrow(
      /error=invalid/,
    );
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });
});

describe("toggleCompanyActive (فقط admin)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("moderator رد می‌شود", async () => {
    asRole("moderator");
    await expect(toggleCompanyActive(companyForm())).rejects.toThrow(/REDIRECT:\/$/);
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });

  it("admin وضعیت را وارونه می‌کند", async () => {
    asRole("admin");
    mocks.companyFindUnique.mockResolvedValue({ id: COMP_ID, isActive: true });

    await expect(toggleCompanyActive(companyForm())).rejects.toThrow(/company-toggled=1/);
    expect(mocks.companyUpdate).toHaveBeenCalledWith({
      where: { id: COMP_ID },
      data: { isActive: false },
    });
  });
});

describe("deleteCompany (فقط admin — حذف نرم، بدون حذف فیزیکی)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("moderator رد می‌شود", async () => {
    asRole("moderator");
    await expect(deleteCompany(companyForm())).rejects.toThrow(/REDIRECT:\/$/);
    expect(mocks.companyDelete).not.toHaveBeenCalled();
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });

  it("شرکت ناموجود → notfound", async () => {
    asRole("admin");
    mocks.companyFindUnique.mockResolvedValue(null);
    await expect(deleteCompany(companyForm())).rejects.toThrow(/error=notfound/);
    expect(mocks.companyUpdate).not.toHaveBeenCalled();
  });

  it("با وجود وابستگی هم فقط غیرفعال می‌شود (بدون حذف فیزیکی)", async () => {
    asRole("admin");
    mocks.companyFindUnique.mockResolvedValue({ id: COMP_ID, isActive: true });
    mocks.companyCount.mockResolvedValue(2);
    mocks.companyRatingCount.mockResolvedValue(1);

    await expect(deleteCompany(companyForm())).rejects.toThrow(/company-deleted=1/);

    expect(mocks.companyUpdate).toHaveBeenCalledWith({
      where: { id: COMP_ID },
      data: { isActive: false },
    });
    expect(mocks.companyDelete).not.toHaveBeenCalled();
    expect(mocks.adminActionLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "soft-delete", targetId: COMP_ID }),
      }),
    );
  });
});

describe("updateReview — ویرایش و moderate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // شرکت مقصد باید وجود داشته باشد
    mocks.companyFindUnique.mockResolvedValue({ id: COMP_ID, isActive: true });
  });

  it("admin: تغییر امتیاز + شرکت، لاگ نمی‌زند اما آمار باز محاسبه می‌شود", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());

    await expect(
      updateReview(reviewForm({ status: "approved", overallRating: "5", companyId: COMP_ID_2 })),
    ).rejects.toThrow(/review-updated=1/);

    expect(mocks.reviewUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ overallRating: 5, companyId: COMP_ID_2, status: "approved" }),
      }),
    );
    // وضعیت از pending به approved تغییر کرد → لاگ approve
    expect(mocks.moderationLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ reviewId: REV_ID, action: "approve" }),
      }),
    );
    // هر دو شرکت (قدیمی و جدید) باز محاسبه می‌شوند
    expect(mocks.calculateCompanyRatings).toHaveBeenCalledWith(COMP_ID);
    expect(mocks.calculateCompanyRatings).toHaveBeenCalledWith(COMP_ID_2);
  });

  it("admin: بدون تغییر وضعیت ولی با تغییر محتوا → لاگ update ثبت می‌شود", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview({ status: "approved" }));

    await expect(
      updateReview(reviewForm({ status: "approved", overallRating: "3", content: "متن ویرایش‌شده بدون تغییر وضعیت" })),
    ).rejects.toThrow(/review-updated=1/);

    expect(mocks.moderationLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ reviewId: REV_ID, action: "update" }),
      }),
    );
    expect(mocks.calculateCompanyRatings).not.toHaveBeenCalled();
  });

  it("admin: وضعیت → deleted → لاگ delete", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());

    await expect(updateReview(reviewForm({ status: "deleted" }))).rejects.toThrow(
      /review-updated=1/,
    );
    expect(mocks.moderationLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "delete" }),
      }),
    );
  });

  it("admin: بازیابی از deleted → لاگ restore", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview({ status: "deleted" }));

    await expect(updateReview(reviewForm({ status: "pending" }))).rejects.toThrow(
      /review-updated=1/,
    );
    expect(mocks.moderationLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "restore" }),
      }),
    );
  });

  it("moderator: تغییر محتوایی (متن) ممنوع → forbidden", async () => {
    asRole("moderator");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());

    // متن فرم با متن دیتابیس فرق دارد
    await expect(
      updateReview(reviewForm({ content: "متن کاملاً متفاوت برای تغییر توسط ناظر" })),
    ).rejects.toThrow(/error=forbidden/);
    expect(mocks.reviewUpdate).not.toHaveBeenCalled();
  });

  it("moderator: تغییر امتیاز ممنوع → forbidden", async () => {
    asRole("moderator");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());

    await expect(updateReview(reviewForm({ overallRating: "5" }))).rejects.toThrow(
      /error=forbidden/,
    );
    expect(mocks.reviewUpdate).not.toHaveBeenCalled();
  });

  it("moderator: فقط moderate (تأیید) مجاز است", async () => {
    asRole("moderator");
    mocks.reviewFindUnique.mockResolvedValue(existingReview({ overallRating: 4 }));

    // متن/دسته/شرکت با دیتابیس یکسان، وضعیت → approved
    await expect(
      updateReview(
        reviewForm({
          content: "متن فعلی نظر در دیتابیس است",
          overallRating: "4",
          status: "approved",
        }),
      ),
    ).rejects.toThrow(/review-updated=1/);

    expect(mocks.reviewUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "approved", moderatedById: "actor-1" }),
      }),
    );
    expect(mocks.moderationLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "approve", actorId: "actor-1" }),
      }),
    );
  });

  it("moderator: وضعیت → deleted ممنوع → forbidden", async () => {
    asRole("moderator");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());

    await expect(
      updateReview(reviewForm({ content: "متن فعلی نظر در دیتابیس است", status: "deleted" })),
    ).rejects.toThrow(/error=forbidden/);
    expect(mocks.reviewUpdate).not.toHaveBeenCalled();
  });

  it("نظر وجود ندارد → notfound", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(null);
    await expect(updateReview(reviewForm())).rejects.toThrow(/error=notfound/);
  });

  it("امتیاز نامعتبر → invalid", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());
    await expect(updateReview(reviewForm({ overallRating: "9" }))).rejects.toThrow(
      /error=invalid/,
    );
    expect(mocks.reviewUpdate).not.toHaveBeenCalled();
  });

  it("رد شدن بدون دلیل → reason-required", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());
    await expect(
      updateReview(reviewForm({ status: "rejected", rejectionReason: "" })),
    ).rejects.toThrow(/error=reason-required/);
    expect(mocks.reviewUpdate).not.toHaveBeenCalled();
  });
});

describe("deleteReview — حذف نرم/سخت (فقط admin)", () => {
  beforeEach(() => vi.clearAllMocks());

  function deleteForm(hard: boolean, reason = "متن اسپم و تکراری") {
    const data = reviewForm();
    data.set("reason", reason);
    data.set("hard", String(hard));
    return data;
  }

  it("moderator رد می‌شود", async () => {
    asRole("moderator");
    await expect(deleteReview(deleteForm(false))).rejects.toThrow(/REDIRECT:\/$/);
  });

  it("دلیل کوتاه → invalid", async () => {
    asRole("admin");
    await expect(deleteReview(deleteForm(false, "اا"))).rejects.toThrow(/error=invalid/);
    expect(mocks.reviewUpdate).not.toHaveBeenCalled();
    expect(mocks.reviewDelete).not.toHaveBeenCalled();
  });

  it("حذف نرم: status → deleted + دلیل + لاگ", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());

    await expect(deleteReview(deleteForm(false, "ناوارد و توهین‌آمیز"))).rejects.toThrow(
      /review-deleted=1/,
    );

    expect(mocks.reviewUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "deleted",
          rejectionReason: "ناوارد و توهین‌آمیز",
          moderatedById: "actor-1",
        }),
      }),
    );
    expect(mocks.moderationLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "delete", reason: "ناوارد و توهین‌آمیز" }),
      }),
    );
    expect(mocks.reviewDelete).not.toHaveBeenCalled();
    // audit مستقل از review ثبت می‌شود و آمار شرکت بازمحاسبه می‌شود
    expect(mocks.adminActionLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ targetType: "review", targetId: REV_ID, action: "delete" }),
      }),
    );
    expect(mocks.calculateCompanyRatings).toHaveBeenCalledWith(COMP_ID);
  });

  it("حذف نرم روی نظر قبلاً حذف‌شده → already-deleted", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview({ status: "deleted" }));

    await expect(deleteReview(deleteForm(false))).rejects.toThrow(/error=already-deleted/);
    expect(mocks.reviewUpdate).not.toHaveBeenCalled();
  });

  it("حذف سخت با وابستگی (لایک) → hard-has-deps", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());
    mocks.reviewCount.mockResolvedValue(0);
    mocks.reviewLikeCount.mockResolvedValue(1);
    mocks.moderationLogCount.mockResolvedValue(0);
    mocks.reviewRatingCount.mockResolvedValue(0);

    await expect(deleteReview(deleteForm(true))).rejects.toThrow(/error=hard-has-deps/);
    expect(mocks.reviewDelete).not.toHaveBeenCalled();
  });

  it("حذف سخت با وابستگی (پاسخ) → hard-has-deps", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());
    mocks.reviewCount.mockResolvedValue(2);
    mocks.reviewLikeCount.mockResolvedValue(0);
    mocks.moderationLogCount.mockResolvedValue(0);
    mocks.reviewRatingCount.mockResolvedValue(0);

    await expect(deleteReview(deleteForm(true))).rejects.toThrow(/error=hard-has-deps/);
    expect(mocks.reviewDelete).not.toHaveBeenCalled();
  });

  it("حذف سخت بدون وابستگی → delete", async () => {
    asRole("admin");
    mocks.reviewFindUnique.mockResolvedValue(existingReview());
    mocks.reviewCount.mockResolvedValue(0);
    mocks.reviewLikeCount.mockResolvedValue(0);
    mocks.moderationLogCount.mockResolvedValue(0);
    mocks.reviewRatingCount.mockResolvedValue(0);

    await expect(deleteReview(deleteForm(true))).rejects.toThrow(/review-deleted=1/);
    expect(mocks.reviewDelete).toHaveBeenCalledWith({ where: { id: REV_ID } });
  });
});
