import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { validateCSRFRequest } from "@/lib/csrf";
import { revalidatePath } from "next/cache";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const MAX_SIZE = 2 * 1024 * 1024; // 2MB

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // محافظت CSRF (double-submit) — مسیر تغییردهندهٔ وضعیت
  if (!validateCSRFRequest(request)) {
    return NextResponse.json({ error: "درخواست نامعتبر است" }, { status: 403 });
  }

  // فقط admin (الگوی session/RBAC موجود پنل ادمین)
  const userId = await getSession();
  if (!userId) {
    return NextResponse.json({ error: "نیاز به ورود است" }, { status: 401 });
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "فقط مدیر می‌تواند لوگو بارگذاری کند" },
      { status: 403 },
    );
  }

  const { id } = await params;
  const company = await prisma.company.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!company) {
    return NextResponse.json({ error: "شرکت یافت نشد" }, { status: 404 });
  }

  const formData = await request.formData();
  const file = formData.get("logo");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "فایل لوگو ارسال نشده است" },
      { status: 400 },
    );
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "فرمت مجاز: png، jpeg یا webp" },
      { status: 400 },
    );
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json(
      { error: "حجم فایل باید حداکثر ۲ مگابایت باشد" },
      { status: 400 },
    );
  }

  const dir = path.join(process.cwd(), "public", "uploads", "companies");
  await mkdir(dir, { recursive: true });
  const fileName = `${company.id}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, fileName), buffer);

  const logoUrl = `/uploads/companies/${fileName}`;
  await prisma.company.update({
    where: { id: company.id },
    data: { logoUrl },
  });

  revalidatePath("/");
  revalidatePath("/ranking");
  revalidatePath(`/company/${company.id}`);
  revalidatePath("/admin");

  return NextResponse.json({ success: true, logoUrl });
}
