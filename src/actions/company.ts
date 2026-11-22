"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { createCompanySchema } from "@/lib/validations";

function generateSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/gi, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/-+$/, "") || "company";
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

  const slug = generateSlug(name);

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