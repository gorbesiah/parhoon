"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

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
  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const address = formData.get("address") as string;
  const phone = formData.get("phone") as string;
  const website = formData.get("website") as string;
  const instagram = formData.get("instagram") as string;
  const linkedin = formData.get("linkedin") as string;

  if (!name || name.trim().length < 2) {
    return;
  }

  const slug = generateSlug(name);

  await prisma.company.create({
    data: {
      name: name.trim(),
      slug,
      description: description?.trim() || null,
      address: address?.trim() || null,
      phone: phone?.trim() || null,
      website: website?.trim() || null,
      instagram: instagram?.trim() || null,
      linkedin: linkedin?.trim() || null,
    },
  });

  revalidatePath("/");
  revalidatePath("/ranking");
  revalidatePath("/admin");
}