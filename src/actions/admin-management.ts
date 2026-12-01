"use server";

import { assertCsrfTokenOr, assertSameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin-access";
import {
  createCompanySchema,
  deleteCompanySchema,
  deleteReviewSchema,
  updateCompanySchema,
  updateReviewSchema,
  REVIEW_STATUSES,
} from "@/lib/validations";
import { calculateCompanyRatings } from "@/lib/company-rating";
import {
  normalizeCompanyInstagram,
  normalizeCompanyLinkedin,
  normalizeCompanyLogo,
  normalizeCompanyWebsite,
} from "@/lib/company-links";
import { actorRateLimitKey, rateLimit } from "@/lib/rate-limit";

const PER_PAGE = 10;

type ActionResult =
  | { ok: "company-added" }
  | { ok: "company-updated" }
  | { ok: "company-toggled" }
  | { ok: "company-deleted" }
  | { ok: "review-updated" }
  | { ok: "review-deleted" }
  | { ok: "error"; code: string };

function backUrl(backTo: string, result: ActionResult): string {
  const query = result.ok === "error" ? `error=${result.code}` : `${result.ok}=1`;
  return `${backTo}?${query}`;
}

/** اسلاگ یکتا (همان منطق actions/company.ts) */
async function generateUniqueSlug(name: string) {
  const base =
    name
      .trim()
      .toLowerCase()
      .replace(/[^\w\s-]/gi, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/-+$/, "") || "company";

  let candidate = base;
  for (let suffix = 2; suffix <= 50; suffix += 1) {
    const exists = await prisma.company.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${Date.now()}`;
}

// ---------- شرکت‌ها ----------

/** افزودن شرکت — فقط admin (ناظر فقط مشاهده و moderate دارد) */
export async function addCompany(formData: FormData) {
  await assertSameOrigin();
  const staff = await requireStaff("admin");
  assertCsrfTokenOr(formData, staff.id, () =>
    redirect(backUrl("/admin/companies", { ok: "error", code: "csrf" })),
  );
  if (!rateLimit(actorRateLimitKey("addCompany", staff.id), { limit: 20 }).ok) {
    redirect(backUrl("/admin/companies", { ok: "error", code: "rate-limited" }));
  }

  const raw = {
    name: formData.get("name") as string,
    nameEn: (formData.get("nameEn") as string | null) || null,
    description: (formData.get("description") as string | null) || null,
    address: (formData.get("address") as string | null) || null,
    phone: (formData.get("phone") as string | null) || null,
    website: (formData.get("website") as string | null) || null,
    instagram: (formData.get("instagram") as string | null) || null,
    linkedin: (formData.get("linkedin") as string | null) || null,
    logoUrl: (formData.get("logoUrl") as string | null) || null,
    // چک‌باکس: اگر تیک نخورده باشد، مقدار null می‌آید و یعنی false
    isSample: formData.get("isSample") === "1",
  };

  const parsed = createCompanySchema.safeParse(raw);
  if (!parsed.success) {
    redirect(backUrl("/admin/companies", { ok: "error", code: "invalid" }));
  }

  const { name, nameEn, description, address, phone, website, instagram, linkedin, logoUrl, isSample } = parsed.data;
  const slug = await generateUniqueSlug(name);

  await prisma.$transaction(async (tx) => {
    const created = await tx.company.create({
      data: {
        name: name.trim(),
        nameEn: nameEn?.trim() || null,
        slug,
        description: description?.trim() || null,
        address: address?.trim() || null,
        phone: phone?.trim() || null,
        website: website?.trim() || null,
        instagram: instagram?.trim() || null,
        linkedin: linkedin?.trim() || null,
        logoUrl: logoUrl?.trim() || null,
        isSample,
      },
    });

    await tx.adminActionLog.create({
      data: {
        actorId: staff.id,
        targetType: "company",
        targetId: created.id,
        action: "create",
      },
    });
  });

  revalidatePath("/admin/companies");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/ranking");
  redirect(backUrl("/admin/companies", { ok: "company-added" }));
}

/** ویرایش همهٔ فیلدهای شرکت — فقط admin (moderator فقط مشاهده دارد) */
export async function updateCompany(formData: FormData) {
  await assertSameOrigin();
  const staff = await requireStaff("admin");
  const companyIdHint = String(formData.get("companyId") ?? "");
  assertCsrfTokenOr(formData, staff.id, () =>
    redirect(backUrl(`/admin/companies/${companyIdHint}`, { ok: "error", code: "csrf" })),
  );
  if (!rateLimit(actorRateLimitKey("updateCompany", staff.id), { limit: 30 }).ok) {
    redirect(backUrl("/admin/companies", { ok: "error", code: "rate-limited" }));
  }

  const parsed = updateCompanySchema.safeParse({
    companyId: formData.get("companyId") as string,
    name: formData.get("name") as string,
    nameEn: (formData.get("nameEn") as string | null) || null,
    description: (formData.get("description") as string | null) || null,
    address: (formData.get("address") as string | null) || null,
    phone: (formData.get("phone") as string | null) || null,
    website: (formData.get("website") as string | null) || null,
    instagram: (formData.get("instagram") as string | null) || null,
    linkedin: (formData.get("linkedin") as string | null) || null,
    logoUrl: (formData.get("logoUrl") as string | null) || null,
    latitude: formData.get("latitude") ?? null,
    longitude: formData.get("longitude") ?? null,
    // چک‌باکس: اگر تیک نخورده باشد، مقدار null می‌آید و یعنی false
    isSample: formData.get("isSample") === "1",
  });

  const companyId = parsed.success ? parsed.data.companyId : (formData.get("companyId") as string);
  if (!parsed.success) {
    redirect(backUrl(`/admin/companies/${companyId}`, { ok: "error", code: "invalid" }));
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: {
      id: true,
      name: true,
      nameEn: true,
      description: true,
      address: true,
      phone: true,
      website: true,
      instagram: true,
      linkedin: true,
      logoUrl: true,
      latitude: true,
      longitude: true,
      isSample: true,
    },
  });
  if (!company) {
    redirect(backUrl(`/admin/companies/${companyId}`, { ok: "error", code: "notfound" }));
  }

  const d = parsed.data;

  /** M2: نام فیلدهای تغییرکرده در لاگ ثبت می‌شود (بدون ذخیرهٔ مقدار PII) */
  const changedFields: string[] = [];
  if (company.name !== d.name.trim()) changedFields.push("name");
  if ((company.nameEn ?? null) !== (d.nameEn?.trim() || null)) changedFields.push("nameEn");
  if ((company.description ?? null) !== (d.description?.trim() || null)) changedFields.push("description");
  if ((company.address ?? null) !== (d.address?.trim() || null)) changedFields.push("address");
  if ((company.phone ?? null) !== (d.phone?.trim() || null)) changedFields.push("phone");
  // لینک‌ها با شکل نرمال‌شده مقایسه می‌شوند تا صرفِ هم‌فرمت شدن
  // (مثلاً "@handle" → URL کامل) به‌عنوان «تغییر» ثبت نشود.
  if (normalizeCompanyWebsite(company.website) !== (d.website ?? null))
    changedFields.push("website");
  if (normalizeCompanyInstagram(company.instagram) !== (d.instagram ?? null))
    changedFields.push("instagram");
  if (normalizeCompanyLinkedin(company.linkedin) !== (d.linkedin ?? null))
    changedFields.push("linkedin");
  if (normalizeCompanyLogo(company.logoUrl) !== (d.logoUrl ?? null))
    changedFields.push("logoUrl");
  if ((company.latitude ?? null) !== (d.latitude ?? null)) changedFields.push("latitude");
  if ((company.longitude ?? null) !== (d.longitude ?? null)) changedFields.push("longitude");
  if (company.isSample !== d.isSample) changedFields.push("isSample");

  await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: companyId },
      data: {
        name: d.name.trim(),
        nameEn: d.nameEn?.trim() || null,
        description: d.description?.trim() || null,
        address: d.address?.trim() || null,
        phone: d.phone?.trim() || null,
        website: d.website?.trim() || null,
        instagram: d.instagram?.trim() || null,
        linkedin: d.linkedin?.trim() || null,
        logoUrl: d.logoUrl?.trim() || null,
        latitude: d.latitude ?? null,
        longitude: d.longitude ?? null,
        isSample: d.isSample,
      },
    });

    await tx.adminActionLog.create({
      data: {
        actorId: staff.id,
        targetType: "company",
        targetId: companyId,
        action: "update",
        meta: JSON.stringify({ fields: changedFields }),
      },
    });
  });

  revalidatePath("/admin/companies");
  revalidatePath(`/admin/companies/${companyId}`);
  revalidatePath(`/company/${companyId}`);
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/ranking");
  redirect(backUrl(`/admin/companies/${companyId}`, { ok: "company-updated" }));
}

/** فعال/غیرفعال کردن شرکت — فقط admin (غیرفعال‌سازی به‌جای حذف سخت) */
export async function toggleCompanyActive(formData: FormData) {
  await assertSameOrigin();
  const staff = await requireStaff("admin");
  assertCsrfTokenOr(formData, staff.id, () =>
    redirect(backUrl("/admin/companies", { ok: "error", code: "csrf" })),
  );
  if (!rateLimit(actorRateLimitKey("toggleCompanyActive", staff.id), { limit: 30 }).ok) {
    redirect(backUrl("/admin/companies", { ok: "error", code: "rate-limited" }));
  }

  const parsed = deleteCompanySchema.safeParse({
    companyId: formData.get("companyId") as string,
  });
  if (!parsed.success) {
    redirect("/admin/companies?error=invalid");
  }

  const company = await prisma.company.findUnique({
    where: { id: parsed.data.companyId },
    select: { id: true, isActive: true },
  });
  if (!company) {
    redirect(`/admin/companies?error=notfound`);
  }

  await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: company.id },
      data: { isActive: !company.isActive },
    });

    await tx.adminActionLog.create({
      data: {
        actorId: staff.id,
        targetType: "company",
        targetId: company.id,
        action: company.isActive ? "soft-delete" : "restore",
      },
    });
  });

  revalidatePath("/admin/companies");
  revalidatePath(`/admin/companies/${company.id}`);
  revalidatePath(`/company/${company.id}`);
  revalidatePath("/");
  revalidatePath("/ranking");
  redirect(backUrl(`/admin/companies/${company.id}`, { ok: "company-toggled" }));
}

/**
 * حذف شرکت — فقط admin و به‌صورت soft-delete (isActive=false).
 * حذف فیزیکی انجام نمی‌شود چون Company وابسته به Review/CompanyRating است
 * و حذف سخت می‌تواند داده را orphan یا FK را بشکند. شرکت با isActive=false
 * قابل بازیابی است.
 */
export async function deleteCompany(formData: FormData) {
  await assertSameOrigin();
  const staff = await requireStaff("admin");
  assertCsrfTokenOr(formData, staff.id, () =>
    redirect(backUrl("/admin/companies", { ok: "error", code: "csrf" })),
  );
  if (!rateLimit(actorRateLimitKey("deleteCompany", staff.id), { limit: 20 }).ok) {
    redirect(backUrl("/admin/companies", { ok: "error", code: "rate-limited" }));
  }

  const parsed = deleteCompanySchema.safeParse({
    companyId: formData.get("companyId") as string,
  });
  if (!parsed.success) {
    redirect("/admin/companies?error=invalid");
  }

  const companyId = parsed.data.companyId;
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { id: true, isActive: true },
  });
  if (!company) {
    redirect("/admin/companies?error=notfound");
  }

  await prisma.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: companyId },
      data: { isActive: false },
    });

    await tx.adminActionLog.create({
      data: {
        actorId: staff.id,
        targetType: "company",
        targetId: companyId,
        action: "soft-delete",
      },
    });
  });

  revalidatePath("/admin/companies");
  revalidatePath(`/admin/companies/${companyId}`);
  revalidatePath(`/company/${companyId}`);
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/ranking");
  redirect(backUrl(`/admin/companies/${companyId}`, { ok: "company-deleted" }));
}

// ---------- نظرات ----------

const MOD_STATUSES = ["approved", "rejected", "revision_requested"];
const REVIEW_TAGS = ["work", "interview", "rumor", "other"] as const;

/**
 * ویرایش نظر.
 * admin: متن/دسته/امتیاز/وضعیت/شرکت — همه (فرم کامل).
 * moderator: فقط reviewId/status/rejectionReason اعتبارسنجی می‌شود و وضعیت
 * فقط در مجموعهٔ moderate (approve/reject/revision_requested)؛ فیلدهای
 * محتوایی از دیتابیس خوانده می‌شوند و دست‌نخورده باقی می‌مانند.
 */
export async function updateReview(formData: FormData) {
  await assertSameOrigin();
  const staff = await requireStaff("moderator");
  const reviewIdHint = String(formData.get("reviewId") ?? "");
  assertCsrfTokenOr(formData, staff.id, () =>
    redirect(backUrl(`/admin/reviews/${reviewIdHint}`, { ok: "error", code: "csrf" })),
  );

  if (!rateLimit(actorRateLimitKey("updateReview", staff.id), { limit: 30 }).ok) {
    redirect(backUrl("/admin/reviews", { ok: "error", code: "rate-limited" }));
  }

  const reviewId = formData.get("reviewId") as string;
  if (!deleteReviewSchema.shape.reviewId.safeParse(reviewId).success) {
    redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "invalid" }));
  }
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) {
    redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "notfound" }));
  }

  let content: string;
  let tag: "work" | "interview" | "rumor" | "other";
  let overallRating: number | null;
  let status: (typeof REVIEW_STATUSES)[number];
  let companyId: string;
  let rejectionReason: string | null;

  if (staff.role === "admin") {
    const rawRating = formData.get("overallRating");
    const ratingValue =
      rawRating === null || rawRating === "" ? null : Number(rawRating);
    if (
      ratingValue !== null &&
      (!Number.isInteger(ratingValue) || ratingValue < 1 || ratingValue > 5)
    ) {
      redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "invalid" }));
    }

    const parsed = updateReviewSchema.safeParse({
      reviewId,
      content: formData.get("content") as string,
      tag: formData.get("tag") as string,
      overallRating: ratingValue,
      status: formData.get("status") as string,
      companyId: formData.get("companyId") as string,
      rejectionReason: (formData.get("rejectionReason") as string | null) || null,
    });
    if (!parsed.success) {
      redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "invalid" }));
    }
    const d = parsed.data;
    if (
      (d.status === "rejected" || d.status === "revision_requested") &&
      !(d.rejectionReason && d.rejectionReason.trim().length > 0)
    ) {
      redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "reason-required" }));
    }
    // شرکت مقصد باید وجود داشته باشد تا خطای FK/500 رخ ندهد
    const targetCompany = await prisma.company.findUnique({
      where: { id: d.companyId },
      select: { id: true },
    });
    if (!targetCompany) {
      redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "notfound" }));
    }
    content = d.content;
    tag = d.tag;
    overallRating = d.overallRating;
    status = d.status;
    companyId = d.companyId;
    rejectionReason = d.rejectionReason ?? null;
  } else {
    // moderator: فقط moderate — وضعیت محدود به سه وضعیت مجاز
    const rawStatus = formData.get("status") as string;
    const rawReason = (formData.get("rejectionReason") as string | null) ?? null;

    // اگر ناظر فیلدهای محتوایی را ارسال کند و با مقدار ذخیره‌شده فرق داشته باشد → رد
    const rawContent = formData.get("content");
    const rawTag = formData.get("tag");
    const rawCompany = formData.get("companyId");
    const rawRatingField = formData.get("overallRating");
    const attemptsContentChange =
      (rawContent !== null && rawContent !== review.content) ||
      (rawTag !== null && rawTag !== review.tag) ||
      (rawCompany !== null && rawCompany !== review.companyId) ||
      (rawRatingField !== null &&
        rawRatingField !== "" &&
        Number(rawRatingField) !== (review.overallRating ?? null));

    if (
      attemptsContentChange ||
      !MOD_STATUSES.includes(rawStatus) ||
      (rawReason ?? "").length > 500 ||
      ((rawStatus === "rejected" || rawStatus === "revision_requested") &&
        !(rawReason && rawReason.trim().length > 0))
    ) {
      redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "forbidden" }));
    }
    content = review.content;
    tag = (REVIEW_TAGS as readonly string[]).includes(review.tag)
      ? (review.tag as (typeof REVIEW_TAGS)[number])
      : "other";
    overallRating = review.overallRating;
    status = rawStatus as (typeof REVIEW_STATUSES)[number];
    companyId = review.companyId;
    rejectionReason = rawReason?.trim() || null;
  }

  const statusChanged = review.status !== status;
  const companyChanged = review.companyId !== companyId;
  const ratingChanged = (review.overallRating ?? null) !== overallRating;

  const contentChanged =
    review.content !== content ||
    review.tag !== tag ||
    (review.overallRating ?? null) !== overallRating ||
    review.companyId !== companyId;

  /**
   * M3: لاگ تغییر محتوای نظر — نام فیلدهای تغییرکرده ثبت می‌شود (نه خودِ محتوا،
   * تا داده‌های کاربر/نویسنده در لاگ تکرار نشود) + وضعیت قبلی/جدید.
   */
  const changedFields: string[] = [];
  if (review.content !== content) changedFields.push("content");
  if (review.tag !== tag) changedFields.push("tag");
  if ((review.overallRating ?? null) !== overallRating) changedFields.push("overallRating");
  if (review.companyId !== companyId) changedFields.push("companyId");
  if (review.status !== status) changedFields.push("status");
  if (review.rejectionReason !== rejectionReason) changedFields.push("rejectionReason");

  let logAction: string | null = null;
  if (statusChanged || contentChanged) {
    logAction = "update";
    if (statusChanged) {
      if (review.status === "deleted" && status !== "deleted") logAction = "restore";
      else if (status === "approved") logAction = "approve";
      else if (status === "rejected") logAction = "reject";
      else if (status === "revision_requested") logAction = "revision_requested";
      else if (status === "deleted") logAction = "delete";
      else if (status === "pending") logAction = "pending";
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.review.update({
      where: { id: reviewId },
      data: {
        content,
        tag,
        overallRating,
        status,
        companyId,
        rejectionReason,
        ...(statusChanged
          ? { moderatedAt: new Date(), moderatedById: staff.id }
          : {}),
      },
    });

    if (logAction) {
      await tx.moderationLog.create({
        data: {
          reviewId,
          actorId: staff.id,
          action: logAction,
          reason: rejectionReason,
        },
      });

      await tx.adminActionLog.create({
        data: {
          actorId: staff.id,
          targetType: "review",
          targetId: reviewId,
          action: logAction,
          meta: JSON.stringify({
            fields: changedFields,
            fromStatus: review.status,
            toStatus: status,
            contentChanged,
          }),
        },
      });
    }
  });

  // هر تغییری که روی آمار اثر دارد (وضعیت/امتیاز/شرکت) → باز محاسبهٔ شرکت‌های متأثر
  if (statusChanged || ratingChanged || companyChanged) {
    const affected = Array.from(new Set([review.companyId, companyId]));
    for (const cid of affected) {
      await calculateCompanyRatings(cid);
    }
  }

  revalidatePath("/admin/reviews");
  revalidatePath(`/admin/reviews/${reviewId}`);
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/reviews");
  revalidatePath(`/company/${review.companyId}`);
  if (companyChanged) revalidatePath(`/company/${companyId}`);
  revalidatePath("/ranking");
  redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "review-updated" }));
}

/**
 * حذف نظر — فقط admin.
 * soft (پیش‌فرض): status → "deleted" + دلیل در rejectionReason + لاگ؛ قابل بازیابی.
 * hard: فقط وقتی هیچ وابستگی (reply/like/log/rating) نداشته باشد.
 */
export async function deleteReview(formData: FormData) {
  await assertSameOrigin();
  const staff = await requireStaff("admin");
  const reviewIdHint = String(formData.get("reviewId") ?? "");
  assertCsrfTokenOr(formData, staff.id, () =>
    redirect(backUrl(`/admin/reviews/${reviewIdHint}`, { ok: "error", code: "csrf" })),
  );
  if (!rateLimit(actorRateLimitKey("deleteReview", staff.id), { limit: 20 }).ok) {
    redirect(backUrl("/admin/reviews", { ok: "error", code: "rate-limited" }));
  }

  const reviewId = (formData.get("reviewId") as string) ?? "";
  const parsed = deleteReviewSchema.safeParse({
    reviewId,
    reason: formData.get("reason") as string,
    hard: formData.get("hard") === "true",
  });
  if (!parsed.success) {
    redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "invalid" }));
  }
  const { reason, hard } = parsed.data;

  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review) {
    redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "notfound" }));
  }

  if (hard) {
    // بررسی وابستگی و حذف در یک تراکنش انجام می‌شود تا race رخ ندهد
    const hasDeps = await prisma.$transaction(async (tx) => {
      const [replies, likes, logs, ratings] = await Promise.all([
        tx.review.count({ where: { parentId: reviewId } }),
        tx.reviewLike.count({ where: { reviewId } }),
        tx.moderationLog.count({ where: { reviewId } }),
        tx.reviewRating.count({ where: { reviewId } }),
      ]);
      if (replies + likes + logs + ratings > 0) return true;

      await tx.review.delete({ where: { id: reviewId } });
      await tx.adminActionLog.create({
        data: {
          actorId: staff.id,
          targetType: "review",
          targetId: reviewId,
          action: "delete",
          meta: JSON.stringify({ hard: true, companyId: review.companyId }),
        },
      });
      return false;
    });
    if (hasDeps) {
      redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "hard-has-deps" }));
    }
  } else {
    if (review.status === "deleted") {
      redirect(backUrl(`/admin/reviews/${reviewId}`, { ok: "error", code: "already-deleted" }));
    }
    await prisma.$transaction(async (tx) => {
      await tx.review.update({
        where: { id: reviewId },
        data: {
          status: "deleted",
          rejectionReason: reason,
          moderatedAt: new Date(),
          moderatedById: staff.id,
        },
      });
      await tx.moderationLog.create({
        data: { reviewId, actorId: staff.id, action: "delete", reason },
      });
      await tx.adminActionLog.create({
        data: {
          actorId: staff.id,
          targetType: "review",
          targetId: reviewId,
          action: "delete",
          meta: JSON.stringify({ hard: false, companyId: review.companyId }),
        },
      });
    });
    // آمار شرکت باید فوراً بدون نظر حذف‌شده بازمحاسبه شود
    await calculateCompanyRatings(review.companyId);
  }

  revalidatePath("/admin/reviews");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/reviews");
  revalidatePath(`/company/${review.companyId}`);
  revalidatePath("/ranking");
  redirect(`/admin/reviews?review-deleted=1`);
}

// ---------- بارگذاری داده (صفحات) ----------

export interface CompanyListItem {
  id: string;
  name: string;
  nameEn: string | null;
  slug: string;
  phone: string | null;
  website: string | null;
  isActive: boolean;
  /** دادهٔ نمایشی/تأییدنشده — در صفحات عمومی «نمونه» برچسب می‌خورد */
  isSample: boolean;
  createdAt: Date;
  _count: { reviews: number; companyRatings: number };
}

export async function listCompanies(opts: {
  page?: number;
  q?: string;
  active?: "all" | "active" | "inactive";
}) {
  await requireStaff("moderator");

  const page = Math.max(1, opts.page ?? 1);
  const q = opts.q?.trim();
  const active = opts.active ?? "all";

  const where: Record<string, unknown> = {};
  if (q) where.name = { contains: q };
  if (active !== "all") where.isActive = active === "active";

  const [items, total] = await Promise.all([
    prisma.company.findMany({
      where,
      select: {
        id: true,
        name: true,
        nameEn: true,
        slug: true,
        phone: true,
        website: true,
        isActive: true,
        isSample: true,
        createdAt: true,
        _count: { select: { reviews: true, companyRatings: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.company.count({ where }),
  ]);

  return {
    items: items as CompanyListItem[],
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PER_PAGE)),
  };
}

export async function getCompanyDetail(id: string) {
  await requireStaff("moderator");

  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      _count: { select: { reviews: true, companyRatings: true } },
      companyRatings: true,
      reviews: {
        where: { parentId: null },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          content: true,
          status: true,
          tag: true,
          isAnonymous: true,
          createdAt: true,
          user: { select: { publicId: true, displayName: true } },
        },
      },
    },
  });

  if (!company) return null;

  // ناشناس‌ها برای ادمین/ناظر هویتشان آشکار نمی‌شود (الگوی موجود پنل)
  return {
    ...company,
    reviews: company.reviews.map((r) =>
      r.isAnonymous ? { ...r, user: { publicId: null, displayName: "کاربر ناشناس" } } : r,
    ),
  };
}

export async function getCompaniesForSelect() {
  await requireStaff("moderator");
  return prisma.company.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export interface ReviewListItem {
  id: string;
  content: string;
  tag: string;
  status: string;
  overallRating: number | null;
  isAnonymous: boolean;
  createdAt: Date;
  companyId: string;
  user: { publicId: string | null; displayName: string | null } | null;
  company: { id: string; name: string; slug: string };
  _count: { likes: number; replies: number };
}

export async function listReviews(opts: {
  page?: number;
  q?: string;
  status?: string;
  companyId?: string;
  tag?: string;
}) {
  await requireStaff("moderator");

  const page = Math.max(1, opts.page ?? 1);
  const q = opts.q?.trim();
  const status = opts.status?.trim();
  const companyId = opts.companyId?.trim();
  const tag = opts.tag?.trim();

  const where: Record<string, unknown> = {};
  if (q) where.content = { contains: q };
  if (status && (REVIEW_STATUSES as readonly string[]).includes(status)) where.status = status;
  if (companyId) where.companyId = companyId;
  if (tag) where.tag = tag;

  const [items, total] = await Promise.all([
    prisma.review.findMany({
      where,
      select: {
        id: true,
        content: true,
        tag: true,
        status: true,
        overallRating: true,
        isAnonymous: true,
        createdAt: true,
        companyId: true,
        user: { select: { publicId: true, displayName: true } },
        company: { select: { id: true, name: true, slug: true } },
        _count: { select: { likes: true, replies: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.review.count({ where }),
  ]);

  return {
    items: (items as ReviewListItem[]).map((r) =>
      r.isAnonymous ? { ...r, user: { publicId: null, displayName: "کاربر ناشناس" } } : r,
    ),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PER_PAGE)),
  };
}

export async function getReviewDetail(id: string) {
  await requireStaff("moderator");

  const review = await prisma.review.findUnique({
    where: { id },
    include: {
      user: { select: { publicId: true, displayName: true } },
      company: { select: { id: true, name: true, slug: true } },
      parent: { select: { id: true, content: true } },
      moderatedBy: { select: { displayName: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          content: true,
          status: true,
          isAnonymous: true,
          createdAt: true,
          user: { select: { publicId: true, displayName: true } },
        },
      },
      moderationLogs: {
        orderBy: { createdAt: "desc" },
        select: {
          action: true,
          reason: true,
          createdAt: true,
          actor: { select: { displayName: true } },
        },
      },
      _count: { select: { likes: true, replies: true, moderationLogs: true } },
    },
  });

  if (!review) return null;

  const ratingsCount = await prisma.reviewRating.count({ where: { reviewId: id } });

  return {
    ...review,
    user: review.isAnonymous
      ? { publicId: null, displayName: "کاربر ناشناس" }
      : review.user,
    replies: review.replies.map((r) =>
      r.isAnonymous ? { ...r, user: { publicId: null, displayName: "کاربر ناشناس" } } : r,
    ),
    ratingsCount,
  };
}

/** آیا حذف سخت این نظر ممکن است؟ (هیچ وابستگی ندارد) */
export async function canHardDeleteReview(id: string) {
  const [replies, likes, logs, ratings] = await Promise.all([
    prisma.review.count({ where: { parentId: id } }),
    prisma.reviewLike.count({ where: { reviewId: id } }),
    prisma.moderationLog.count({ where: { reviewId: id } }),
    prisma.reviewRating.count({ where: { reviewId: id } }),
  ]);
  return replies + likes + logs + ratings === 0;
}
