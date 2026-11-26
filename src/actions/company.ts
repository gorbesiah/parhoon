"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { createCompanySchema } from "@/lib/validations";

/** اسلاگ یکتا: در صورت تکرار، پسوند -2، -3 ... می‌گیرد */
async function generateUniqueSlug(name: string) {
  const base = name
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

export async function createCompany(formData: FormData) {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/admin");
  }

  const actingUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!actingUser || (actingUser.role !== "admin" && actingUser.role !== "moderator")) {
    redirect("/");
  }

  const raw = {
    name: formData.get("name") as string,
    nameEn: formData.get("nameEn") as string | null,
    description: formData.get("description") as string,
    address: formData.get("address") as string,
    phone: formData.get("phone") as string,
    website: formData.get("website") as string,
    instagram: formData.get("instagram") as string,
    linkedin: formData.get("linkedin") as string,
    logoUrl: formData.get("logoUrl") as string | null,
  };

  const parsed = createCompanySchema.safeParse(raw);
  if (!parsed.success) {
    return;
  }

  const { name, nameEn, description, address, phone, website, instagram, linkedin, logoUrl } = parsed.data;

  const slug = await generateUniqueSlug(name);

  await prisma.company.create({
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
    },
  });

  revalidatePath("/");
  revalidatePath("/ranking");
  revalidatePath("/admin");
}

/** جست‌وجوی شرکت برای فیلتر (محدود به شرکت‌های فعال، حداکثر ۸ نتیجه) */
export async function searchCompanies(query: string) {
  const q = query.trim();
  if (q.length < 2) {
    return [];
  }
  return prisma.company.findMany({
    where: { isActive: true, name: { contains: q } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
    take: 8,
  });
}