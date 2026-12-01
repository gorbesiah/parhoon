"use server";

import { assertSameOrigin, validateCsrfToken } from "@/lib/csrf";
import { CSRF_FORM_FIELD } from "@/lib/csrf-constants";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { createReviewSchema, createReplySchema } from "@/lib/validations";

export async function createReview(formData: FormData) {
  await assertSameOrigin();
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/company/" + formData.get("companyId"));
  }

  // لایهٔ دوم ضد CSRF: توکن نشست‌محور باید با نشست کاربر بخواند
  const csrfToken = formData.get(CSRF_FORM_FIELD);
  if (
    !validateCsrfToken(
      typeof csrfToken === "string" ? csrfToken : null,
      userId,
    )
  ) {
    return {
      success: false,
      errors: {
        form: ["نشست شما منقضی شده است — صفحه را تازه کنید و دوباره تلاش کنید."],
      },
    };
  }

  // فیلد توکن نباید در اعتبارسنجی Schema دیده شود
  formData.delete(CSRF_FORM_FIELD);

  const companyId = formData.get("companyId") as string;
  const content = formData.get("content") as string;
  const tag = formData.get("tag") as string;
  const anonymousValue = formData.get("isAnonymous");
  const isAnonymous = anonymousValue === "true" || anonymousValue === "on";

  // کاربر فقط یک امتیاز کلی ۱ تا ۵ ثبت می‌کند (امتیاز ریز/معیارها حذف شده)
  let overallRating: number | null = null;
  const rawOverall = formData.get("overallRating");
  if (rawOverall !== null && rawOverall !== "") {
    const numValue = Number(rawOverall);
    if (!Number.isNaN(numValue) && numValue >= 1 && numValue <= 5) {
      overallRating = numValue;
    }
  }

  const raw = {
    companyId,
    content,
    tag,
    isAnonymous,
    overallRating,
  };

  const parsed = createReviewSchema.safeParse(raw);
  if (!parsed.success) {
    // Return errors for client-side display
    return { success: false, errors: parsed.error.flatten().fieldErrors };
  }

  const { overallRating: validatedOverallRating, ...reviewData } = parsed.data;

  // overallRating الزامی است برای work و interview، برای rumor/other می‌تواند null باشد
  if (
    (reviewData.tag === "work" || reviewData.tag === "interview") &&
    (validatedOverallRating == null || validatedOverallRating < 1 || validatedOverallRating > 5)
  ) {
    return {
      success: false,
      errors: { overallRating: ["برای تجربه همکاری و مصاحبه، امتیاز از ۱ تا ۵ الزامی است"] },
    };
  }

  const review = await prisma.review.create({
    data: {
      content: reviewData.content.trim(),
      tag: reviewData.tag,
      isAnonymous: reviewData.isAnonymous,
      status: "pending",
      userId,
      companyId,
      overallRating: validatedOverallRating,
    },
  });

  revalidatePath("/");
  revalidatePath(`/company/${companyId}`);
  revalidatePath("/reviews");
  revalidatePath("/admin");

  return { success: true, reviewId: review.id };
}

/**
 * ثبت پاسخ عمومی روی یک نظر سطح‌بالا.
 * پاسخ‌ها همیشه در وضعیت «در انتظار تأیید» ذخیره می‌شوند و تا تأیید
 * مدیر در هیچ صفحهٔ عمومی نمایش داده نمی‌شوند.
 */
export async function createReply(formData: FormData) {
  await assertSameOrigin();
  const rawParentId = formData.get("parentId");
  const parentId = typeof rawParentId === "string" ? rawParentId.trim() : "";
  const rawContent = formData.get("content");
  const content = typeof rawContent === "string" ? rawContent : "";
  const anonymousValue = formData.get("isAnonymous");
  const isAnonymous = anonymousValue === "true" || anonymousValue === "on";

  const parsed = createReplySchema.safeParse({ parentId, content, isAnonymous });
  if (!parsed.success) {
    return { success: false, errors: parsed.error.flatten().fieldErrors };
  }

  // شرکت همیشه از نظر والد گرفته می‌شود و به ورودی کاربر اعتماد نمی‌شود.
  const parent = await prisma.review.findUnique({
    where: { id: parsed.data.parentId },
    select: { id: true, companyId: true, parentId: true, status: true },
  });

  if (!parent) {
    return { success: false, errors: { parentId: ["نظر یافت نشد"] } };
  }

  const userId = await getSession();
  if (!userId) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(`/company/${parent.companyId}`)}`,
    );
  }

  // لایهٔ دوم ضد CSRF: توکن نشست‌محور باید با نشست کاربر بخواند
  const csrfToken = formData.get(CSRF_FORM_FIELD);
  if (
    !validateCsrfToken(
      typeof csrfToken === "string" ? csrfToken : null,
      userId,
    )
  ) {
    return {
      success: false,
      errors: {
        form: ["نشست شما منقضی شده است — صفحه را تازه کنید و دوباره تلاش کنید."],
      },
    };
  }

  // پاسخ به پاسخ مجاز نیست؛ فقط نظرهای سطح‌بالا پاسخ‌پذیرند.
  if (parent.parentId) {
    return {
      success: false,
      errors: { parentId: ["پاسخ به پاسخ مجاز نیست"] },
    };
  }

  if (parent.status !== "approved") {
    return { success: false, errors: { parentId: ["نظر یافت نشد"] } };
  }

  const reply = await prisma.review.create({
    data: {
      content: parsed.data.content.trim(),
      tag: "other",
      status: "pending",
      isAnonymous: parsed.data.isAnonymous,
      overallRating: null,
      parentId: parent.id,
      companyId: parent.companyId,
      userId,
    },
  });

  revalidatePath("/");
  revalidatePath(`/company/${parent.companyId}`);
  revalidatePath("/reviews");
  revalidatePath("/admin");

  return { success: true, replyId: reply.id };
}

type ToggleLikeResult =
  | { success: true; liked: boolean; count: number }
  | { success: false; error: string };

/**
 * لایک/برداشتن لایک یک نظر.
 *
 * توکن CSRF نشست‌محور از سمت کلاینت ارسال می‌شود (کلاینت پیش از فراخوانی
 * آن را از سرور می‌گیرد) تا مهاجم بین‌سایتی نتواند لایک جعلی ثبت کند.
 */
export async function toggleLike(
  reviewId: string,
  csrfToken: string | null = null,
): Promise<ToggleLikeResult> {
  await assertSameOrigin();
  const userId = await getSession();
  if (!userId) {
    redirect("/login");
  }

  if (!validateCsrfToken(csrfToken, userId)) {
    return {
      success: false,
      error: "نشست شما منقضی شده است — صفحه را تازه کنید و دوباره تلاش کنید.",
    };
  }

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { companyId: true },
  });
  if (!review) {
    return { success: false, error: "نظر یافت نشد" };
  }

  const existing = await prisma.reviewLike.findUnique({
    where: { userId_reviewId: { userId, reviewId } },
  });

  let liked: boolean;
  if (existing) {
    await prisma.reviewLike.delete({ where: { id: existing.id } });
    liked = false;
  } else {
    await prisma.reviewLike.create({ data: { userId, reviewId } });
    liked = true;
  }

  const count = await prisma.reviewLike.count({ where: { reviewId } });

  revalidatePath("/");
  revalidatePath("/reviews");
  revalidatePath(`/company/${review.companyId}`);

  return { success: true, liked, count };
}
