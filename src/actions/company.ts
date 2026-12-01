"use server";

import { assertCsrfTokenOr, assertSameOrigin } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin-access";
import { createCompanySchema } from "@/lib/validations";
import { actorRateLimitKey, rateLimit } from "@/lib/rate-limit";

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
  await assertSameOrigin();
  // فقط مدیر — هم‌راستا با addCompany در admin-management.ts
  const staff = await requireStaff("admin");
  assertCsrfTokenOr(formData, staff.id, () => redirect("/admin?error=csrf"));

  if (!rateLimit(actorRateLimitKey("createCompany", staff.id), { limit: 20 }).ok) {
    redirect("/admin?error=rate-limited");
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