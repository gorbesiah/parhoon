import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import ProfileEditForm from "@/components/ProfileEditForm";
import type { Metadata } from "next";

// ویرایش پروفایل — نباید در موتورهای جستجو ایندکس شود
export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

async function ProfileEditContent() {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/profile/edit");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { displayName: true, phone: true },
  });
  if (!user) {
    redirect("/login?callbackUrl=/profile/edit");
  }

  return (
    <ProfileEditForm
      initialDisplayName={user.displayName ?? ""}
      initialPhone={user.phone ?? ""}
    />
  );
}

export default function ProfileEditPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper" />}>
      <ProfileEditContent />
    </Suspense>
  );
}
