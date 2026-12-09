import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import NotebookFrame, { type NotebookExperience } from "@/components/frame/NotebookFrame";
import { formatDate, getTagLabel } from "@/lib/utils";
import { scoreFromReviews } from "@/lib/company-score";

/**
 * صفحهٔ «دفتر» — اسکلت HANDOFF §4 با دادهٔ واقعی از دیتابیس.
 *
 * الگوی خواندن داده دقیقاً مطابق src/app/company/[id]/page.tsx است:
 *  - prisma.company.findUnique({ where: { slug } }) → name/description/address
 *  - تجربه‌های تأییدشدهٔ سطح‌بالا (status: approved، parentId: null)
 *  - امتیاز تجمیعی از src/lib/company-score.ts (وزن: همکاری ۳، مصاحبه ۱)
 *  - شرکت isSample → برچسب «دادهٔ نمونه»؛ غیرنمونه بدون برچسب
 *  - slug نامعتبر یا دفتر غیرفعال → notFound()
 */

/** حداکثر تعداد تجربهٔ نمایش‌داده‌شده در بخش «تجربه‌ها» */
const MAX_EXPERIENCES_SHOWN = 5;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const company = await prisma.company.findUnique({
    where: { slug },
    select: { name: true, description: true, isActive: true },
  });
  if (!company || !company.isActive) return { robots: { index: false } };
  return {
    title: `دفتر ${company.name}`,
    description:
      company.description?.trim() || `تجربه‌های ناشناس کارمندان از ${company.name}.`,
    robots: { index: false },
  };
}

async function NotebookContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const company = await prisma.company.findUnique({
    where: { slug },
    include: {
      reviews: {
        where: { status: "approved", parentId: null },
        orderBy: { createdAt: "desc" },
        select: {
          content: true,
          tag: true,
          overallRating: true,
          createdAt: true,
          isAnonymous: true,
          user: {
            select: { displayName: true, publicId: true },
          },
        },
      },
    },
  });

  if (!company || !company.isActive) {
    notFound();
  }

  const reviewCount = company.reviews.length;

  // امتیاز تجمیعی فقط وقتی دادهٔ کافی باشد نمایش داده می‌شود (آستانهٔ ۳ تجربهٔ
  // امتیازدار در src/lib/company-score.ts متمرکز است).
  const score = scoreFromReviews(company.reviews);
  const overallRating = score.isSupported ? score.overallScore : null;

  const experiences: NotebookExperience[] = company.reviews
    .slice(0, MAX_EXPERIENCES_SHOWN)
    .map((review) => ({
      tagLabel: getTagLabel(review.tag),
      rating: review.overallRating,
      content: review.content,
      dateLabel: formatDate(review.createdAt) ?? "—",
      author: review.isAnonymous
        ? "کاربر ناشناس"
        : review.user?.displayName || review.user?.publicId || "کاربر",
    }));

  return (
    <NotebookFrame
      name={company.name}
      description={company.description?.trim() || null}
      address={company.address || null}
      reviewCount={reviewCount}
      overallRating={overallRating}
      ratedCount={score.ratedCount}
      isSample={company.isSample}
      experiences={experiences}
    />
  );
}

export default function NotebookPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={null}>
      <NotebookContent params={params} />
    </Suspense>
  );
}
