import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "توکن تایید نامعتبر است" }, { status: 400 });
  }

  const record = await prisma.emailVerificationToken.findUnique({
    where: { token },
  });

  if (!record) {
    return NextResponse.json({ error: "توکن تایید یافت نشد" }, { status: 404 });
  }

  if (record.expiresAt < new Date()) {
    return NextResponse.json({ error: "توکن تایید منقضی شده است" }, { status: 410 });
  }

  await prisma.user.update({
    where: { id: record.userId },
    data: { emailVerified: true },
  });

  await prisma.emailVerificationToken.delete({
    where: { id: record.id },
  });

  return NextResponse.json({ success: true, message: "ایمیل با موفقیت تایید شد" });
}
