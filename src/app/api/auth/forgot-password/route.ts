import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail, buildResetPasswordUrl, buildResetPasswordHtml } from "@/lib/email";
import { forgotPasswordSchema } from "@/lib/validations";
import { validateCSRFToken, getCSRFTokenFromRequest } from "@/lib/csrf";

export async function POST(request: Request) {
  // CSRF validation
  const csrfToken = getCSRFTokenFromRequest(request);
  if (!csrfToken || !validateCSRFToken(csrfToken)) {
    return NextResponse.json({ error: "اعتبار CSRF نامعتبر است" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ورودی نامعتبر است" },
      { status: 400 },
    );
  }

  const { email } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Don't reveal whether the email exists
    return NextResponse.json({ success: true, message: "اگر ایمیل موجود است، لینک بازنشانی ارسال شد" });
  }

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.passwordResetToken.create({
    data: { userId: user.id, token, expiresAt },
  });

  const url = buildResetPasswordUrl(token);
  await sendEmail({
    to: user.email,
    subject: "بازنشانی رمز عبور - پرهون",
    text: `سلام${user.displayName ? ` ${user.displayName}` : ""}، برای بازنشانی رمز عبور این لینک را باز کنید: ${url}`,
    html: buildResetPasswordHtml(url, user.displayName || undefined),
  });

  return NextResponse.json({ success: true, message: "اگر ایمیل موجود است، لینک بازنشانی ارسال شد" });
}
