"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function createReview(formData: FormData) {
  const companyId = formData.get("companyId") as string;
  const content = formData.get("content") as string;
  const rating = Number(formData.get("rating"));
  const tag = formData.get("tag") as string;
  const experienceDate = formData.get("experienceDate") as string;

  if (!companyId || !content || content.trim().length < 10) {
    return { error: "متن نظر باید حداقل ۱۰ کاراکتر باشد" };
  }

  if (!rating || rating < 1 || rating > 6) {
    return { error: "امتیاز باید بین ۱ تا ۶ باشد" };
  }

  if (!tag) {
    return { error: "انتخاب تگ الزامی است" };
  }

  // فعلاً یک کاربر موقت می‌سازیم (بعداً با سیستم لاگین جایگزین می‌شود)
  let tempUser = await prisma.user.findFirst({
    where: { email: "temp@parhoon.local" },
  });

  if (!tempUser) {
    tempUser = await prisma.user.create({
      data: {
        email: "temp@parhoon.local",
        phone: "09000000000",
        passwordHash: "temp",
        displayName: "کاربر موقت",
        role: "user",
      },
    });
  }

  await prisma.review.create({
    data: {
      content: content.trim(),
      rating,
      tag,
      experienceDate: experienceDate ? new Date(experienceDate) : null,
      status: "pending",
      isAnonymous: true,
      userId: tempUser.id,
      companyId,
    },
  });

  revalidatePath(`/company/${companyId}`);
  revalidatePath("/admin");

  return { success: true };
}