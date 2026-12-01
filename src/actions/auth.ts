"use server";

import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  verifyPassword,
  createAccessToken,
  createRefreshToken,
  verifyToken,
} from "@/lib/auth";
import {
  getSession,
  setSessionCookies,
  destroySession,
} from "@/lib/session";
import { sendEmail, buildVerifyEmailUrl, buildVerifyEmailHtml } from "@/lib/email";
import { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema } from "@/lib/validations";
import {
  authRateLimitKey,
  getClientIp,
  loginRateLimitKey,
  rateLimit,
  RATE_LIMIT_MESSAGE,
} from "@/lib/rate-limit";
import {
  blacklistRefreshToken,
  isRefreshTokenRevoked,
  revokeUserSessions,
} from "@/lib/session-revocation";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { assertSameOrigin, validateCsrfFormToken } from "@/lib/csrf";

type ActionResult =
  | { success: true; message?: string }
  | { success: false; error: string };

export async function register(formData: FormData): Promise<ActionResult> {
  // محافظت CSRF: درخواست باید same-origin باشد (لایهٔ دوم: خود Next.js هم
  // هدر Origin را با Host مقایسه می‌کند). این کار جلوی «ثبت‌نام اجباری» را می‌گیرد.
  await assertSameOrigin();
  if (!(await validateCsrfFormToken(formData))) {
    return { success: false, error: "اعتبار امنیتی نامعتبر است — صفحه را تازه کنید." };
  }

  // محدودیت نرخ: ۱۰ درخواست در دقیقه برای هر IP روی ثبت‌نام
  const requestHeaders = await headers();
  const rate = rateLimit(authRateLimitKey("register", getClientIp(requestHeaders)));
  if (!rate.ok) {
    return { success: false, error: RATE_LIMIT_MESSAGE };
  }

  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
    confirmPassword: formData.get("confirmPassword") as string,
    displayName: (formData.get("displayName") as string) || undefined,
    phone: (formData.get("phone") as string) || undefined,
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "ورودی نامعتبر است" };
  }

  const { email, password, displayName, phone } = parsed.data;

  // نرمال‌سازی یکسان با ذخیره‌سازی، تا «Admin@x» کاربر «admin@x» را تکراری نبینَد
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: normalizedEmail }, ...(phone ? [{ phone }] : [])] },
  });
  if (existing) {
    return { success: false, error: "این ایمیل یا شماره موبایل قبلاً ثبت شده است" };
  }

  const passwordHash = await hashPassword(password);

  let user;
  try {
    user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        phone: phone?.trim() || undefined,
        passwordHash,
        displayName: displayName?.trim() || null,
        publicId: crypto.randomUUID(),
        role: "user",
        emailVerified: false,
      },
    });
  } catch (error) {
    // P2002 = ثبت هم‌زمان همان ایمیل/شماره بین دو درخواست
    if ((error as { code?: string }).code === "P2002") {
      return { success: false, error: "این ایمیل یا شماره موبایل قبلاً ثبت شده است" };
    }
    throw error;
  }

  // Create email verification token
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  await prisma.emailVerificationToken.create({
    data: {
      userId: user.id,
      token,
      expiresAt,
    },
  });

  const verifyUrl = buildVerifyEmailUrl(token);
  await sendEmail({
    to: user.email,
    subject: "تایید آدرس ایمیل - پرهون",
    text: `سلام${user.displayName ? ` ${user.displayName}` : ""}، برای تایید ایمیل خود این لینک را باز کنید: ${verifyUrl}`,
    html: buildVerifyEmailHtml(verifyUrl, user.displayName || undefined),
  });

  // Auto-login after registration
  const [accessToken, refreshToken] = await Promise.all([
    createAccessToken(user.id),
    createRefreshToken(user.id),
  ]);
  await setSessionCookies(accessToken, refreshToken);

  return { success: true, message: "ثبت‌نام با موفقیت انجام شد. ایمیل تاییدیه ارسال شد." };
}

export async function login(formData: FormData): Promise<ActionResult> {
  // محافظت CSRF: جلوگیری از «ورود اجباری» (login CSRF)
  await assertSameOrigin();
  if (!(await validateCsrfFormToken(formData))) {
    return { success: false, error: "اعتبار امنیتی نامعتبر است — صفحه را تازه کنید." };
  }

  // محدودیت نرخ: ۱۰ تلاش در دقیقه برای هر IP + حساب (بدون قفل‌کردن کاربران پشت IP مشترک)
  const requestHeaders = await headers();
  const clientIp = getClientIp(requestHeaders);
  const rate = rateLimit(
    loginRateLimitKey(clientIp, String(formData.get("email") ?? "")),
  );
  if (!rate.ok) {
    return { success: false, error: RATE_LIMIT_MESSAGE };
  }

  // سقف مکمل برای هر IP: جلوگیری از امتحان‌کردن انبوه ایمیل‌های مختلف از یک مبدأ
  const ipRate = rateLimit(authRateLimitKey("login-ip", clientIp), { limit: 30 });
  if (!ipRate.ok) {
    return { success: false, error: RATE_LIMIT_MESSAGE };
  }

  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "ورودی نامعتبر است" };
  }

  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  if (!user) {
    return { success: false, error: "ایمیل یا رمز عبور اشتباه است" };
  }

  // حساب غیرفعال‌شده توسط مدیر، حتی با رمز درست وارد نمی‌شود
  if (!user.isActive) {
    return { success: false, error: "حساب غیرفعال است" };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { success: false, error: "ایمیل یا رمز عبور اشتباه است" };
  }

  const [accessToken, refreshToken] = await Promise.all([
    createAccessToken(user.id),
    createRefreshToken(user.id),
  ]);
  await setSessionCookies(accessToken, refreshToken);

  if (!user.emailVerified) {
    return {
      success: true,
      message: "ورود موفقیت‌آمیز بود، لطفاً ایمیل خود را تایید کنید.",
    };
  }

  return { success: true, message: "ورود موفقیت‌آمیز بود" };
}

export async function logout(): Promise<ActionResult> {
  await assertSameOrigin();

  // Add refresh token to blacklist before destroying session
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("refresh_token")?.value;
  if (refreshToken) {
    const userId = await verifyToken(refreshToken, "refresh");
    if (userId) {
      await blacklistRefreshToken(refreshToken, userId);
    }
  }
  await destroySession();
  redirect("/login");
}

// Logout action for use in forms (doesn't redirect, returns void)
export async function logoutAction(): Promise<void> {
  await assertSameOrigin();

  // Add refresh token to blacklist before destroying session
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("refresh_token")?.value;
  if (refreshToken) {
    const userId = await verifyToken(refreshToken, "refresh");
    if (userId) {
      await blacklistRefreshToken(refreshToken, userId);
    }
  }
  await destroySession();
  // Note: redirect happens on client side via router.refresh()
}

export async function refreshSession(): Promise<ActionResult> {
  // Get refresh token from cookie
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("refresh_token")?.value;
  if (!refreshToken) {
    return { success: false, error: "جلسه منقضی شده است، لطفاً دوباره وارد شوید" };
  }

  // Check if refresh token is blacklisted
  const blacklisted = await prisma.refreshTokenBlacklist.findUnique({
    where: { token: refreshToken },
  });
  if (blacklisted) {
    return { success: false, error: "جلسه منقضی شده است، لطفاً دوباره وارد شوید" };
  }

  // Verify the token
  const userId = await verifyToken(refreshToken, "refresh");
  if (!userId) {
    return { success: false, error: "جلسه منقضی شده است، لطفاً دوباره وارد شوید" };
  }

  // ابطال نشست: توکن‌های صادرشده پیش از مهر ابطال (تغییر رمز و...) رد می‌شوند
  if (await isRefreshTokenRevoked(refreshToken, userId)) {
    return { success: false, error: "جلسه منقضی شده است، لطفاً دوباره وارد شوید" };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { success: false, error: "کاربر یافت نشد" };
  }

  const [accessToken, newRefresh] = await Promise.all([
    createAccessToken(user.id),
    createRefreshToken(user.id),
  ]);

  // Add old refresh token to blacklist (rotation)
  await blacklistRefreshToken(refreshToken, userId);

  // Set new cookies
  await setSessionCookies(accessToken, newRefresh);

  return { success: true };
}

export async function getCurrentUserId(): Promise<string | null> {
  return getSession();
}

export async function updateProfile(formData: FormData): Promise<ActionResult> {
  // این اکشن «use server» است و می‌تواند مستقیماً از کلاینت صدا زده شود،
  // بنابراین محافظت same-origin اینجا هم لازم است (لایهٔ CSRF روت API جداگانه است).
  await assertSameOrigin();

  const userId = await getSession();
  if (!userId) {
    return { success: false, error: "احراز هویت نامعتبر است" };
  }

  const raw: { displayName?: string; phone?: string } = {};
  const displayNameValue = formData.get("displayName");
  const phoneValue = formData.get("phone");
  if (typeof displayNameValue === "string") raw.displayName = displayNameValue;
  if (typeof phoneValue === "string") raw.phone = phoneValue;

  const parsed = updateProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "ورودی نامعتبر است" };
  }

  const { displayName, phone } = parsed.data;

  // فقط فیلدهای ارسال‌شده به‌روزرسانی می‌شوند تا ذخیرهٔ ناقص، نام نمایشی را پاک نکند.
  const data: { displayName?: string; phone?: string | null } = {};
  if (typeof displayName === "string" && displayName.trim().length > 0) {
    data.displayName = displayName.trim();
  }
  if (typeof phone === "string") {
    data.phone = phone.trim() || null;
  }

  if (Object.keys(data).length === 0) {
    return { success: false, error: "تغییری برای ذخیره وجود ندارد" };
  }

  await prisma.user.update({
    where: { id: userId },
    data,
  });

  return { success: true, message: "پروفایل با موفقیت به‌روزرسانی شد" };
}

export async function changePassword(formData: FormData): Promise<ActionResult> {
  // این اکشن «use server» است و می‌تواند مستقیماً از کلاینت صدا زده شود،
  // بنابراین محافظت same-origin اینجا هم لازم است.
  await assertSameOrigin();

  const userId = await getSession();
  if (!userId) {
    return { success: false, error: "احراز هویت نامعتبر است" };
  }

  const raw = {
    currentPassword: formData.get("currentPassword") as string,
    newPassword: formData.get("newPassword") as string,
    confirmNewPassword: formData.get("confirmNewPassword") as string,
  };

  const parsed = changePasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "ورودی نامعتبر است" };
  }

  const { currentPassword, newPassword } = parsed.data;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { success: false, error: "کاربر یافت نشد" };
  }

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    return { success: false, error: "رمز عبور فعلی اشتباه است" };
  }

  const passwordHash = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  // با تغییر رمز، توکن‌های بازنشانی باقی‌مانده نیز بی‌اثر می‌شوند
  await prisma.passwordResetToken.deleteMany({ where: { userId } });

  // ابطال واقعی نشست‌ها: مهر ابطال ثبت می‌شود و همه توکن‌های قدیمی‌تر
  // هنگام refresh رد خواهند شد (توکن‌ها stateless هستند).
  await revokeUserSessions(userId);

  // خروج فوری همین مرورگر؛ access token حداکثر ۱۵ دقیقه بی‌اثر می‌ماند.
  await destroySession();

  return { success: true, message: "رمز عبور با موفقیت تغییر کرد. لطفاً دوباره وارد شوید." };
}
