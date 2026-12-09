import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import InnerShell from "@/components/frame/InnerShell";
import PageBack from "@/components/PageBack";
import SubmitExperienceForm, { type SubmitOffice } from "@/components/SubmitExperienceForm";

export const metadata: Metadata = {
  title: "ارسال تجربه",
  description:
    "ثبت تجربهٔ ناشناس دربارهٔ محیط کار، مصاحبه و فرهنگ سازمانی — تجربه‌ها پس از بررسی مودرین نمایش داده می‌شوند.",
};

/**
 * صفحهٔ «ارسال تجربهٔ ناشناس» — معادل view-submit در نسخهٔ مستقل v5.
 * فهرست دفترها از دیتابیس خوانده می‌شود (همهٔ دفترهای seed با برچسب «نمونه»)،
 * ولی ارسال هنوز نمایشی است: هیچ سرور اکشنی وجود ندارد و پیام موفقیت صراحتاً
 * می‌گوید چیزی ثبت نشده (فاز ۲: اتصال به بک‌اند).
 */
export default async function SubmitPage() {
  const companies = await prisma.company.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: {
      slug: true,
      name: true,
      description: true,
      address: true,
      isSample: true,
    },
  });

  const offices: SubmitOffice[] = companies.map((c) => ({
    slug: c.slug,
    name: c.name,
    description: c.description,
    address: c.address,
    isSample: c.isSample,
  }));

  return (
    <InnerShell label="ارسال تجربه">
      <PageBack label="بازگشت" />
      <div className="page-container-content py-10">
        <SubmitExperienceForm offices={offices} />
      </div>
    </InnerShell>
  );
}