"use server";

import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword, createSession, destroySession } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function register(formData: FormData) {
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const password = formData.get("password") as string;
  const displayName = formData.get("displayName") as string;

  if (!email || !phone || !password) {
    return { error: "همه فیلدهای الزامی را پر کنید" };
  }

  if (password.length < 6) {
    return { error: "رمز عبور باید حداقل ۶ کاراکتر باشد" };
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { phone }],
    },
  });

  if (existing) {
    return { error: "این ایمیل یا شماره موبایل قبلاً ثبت شده است" };
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      passwordHash,
      displayName: displayName?.trim() || null,
      role: "user",
    },
  });

  await createSession(user.id);
  redirect("/profile");
}

export async function login(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "ایمیل و رمز عبور الزامی است" };
  }

  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });

  if (!user) {
    return { error: "ایمیل یا رمز عبور اشتباه است" };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { error: "ایمیل یا رمز عبور اشتباه است" };
  }

  await createSession(user.id);
  redirect("/profile");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}