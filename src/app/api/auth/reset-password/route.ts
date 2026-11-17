import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { resetPasswordSchema } from "@/lib/validations";
import { validateCSRFToken, getCSRFTokenFromRequest } from "@/lib/csrf";

export async function POST(request: Request) {
  // CSRF validation
  const csrfToken = getCSRFTokenFromRequest(request);
  if (!csrfToken || !validateCSRFToken(csrfToken)) {
    return NextResponse.json({ error: "اعتبار CSRF نامعتبر است" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ورودی نامعتبر است" },
      { status: 400 },
    );
  }

  const { token, password } = parsed.data;

  const record = await prisma.passwordResetToken.findUnique({
    where: { token },
  });

  if (!record) {
    return NextResponse.json({ error: "توکن بازنشانی یافت نشد" }, { status: 404 });
  }

  if (record.expiresAt < new Date()) {
    return NextResponse.json({ error: "توکن بازنشانی منقضی شده است" }, { status: 410 });
  }

  const passwordHash = await hashPassword(password);

  await prisma.user.update({
    where: { id: record.userId },
    data: { passwordHash },
  });

  // Add all user's refresh tokens to blacklist (invalidate all sessions)
  await prisma.refreshTokenBlacklist.create({
    data: {
      userId: record.userId,
      token: `reset-${Date.now()}`, // placeholder - actual refresh tokens will be invalidated via this entry
      expiresAt: new Date(Date.now() + 60 * 60 * 24 * 1000), // 24 hours
    },
  });

  await prisma.passwordResetToken.delete({
    where: { id: record.id },
  });

  return NextResponse.json({ success: true, message: "رمز عبور با موفقیت بازنشانی شد" });
}
