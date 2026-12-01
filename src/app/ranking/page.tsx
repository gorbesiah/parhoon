import { prisma } from "@/lib/prisma";
import { Pagination, PaginationContent, PaginationItem, PaginationLink } from "@/components/ui/pagination";
import { Suspense } from "react";
import { Metadata } from "next";
import { toPersianDigits } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import Reveal from "@/components/motion/Reveal";
import { cn } from "@/lib/cn";
import RankingTile from "@/components/RankingTile";
import SectionTitle from "@/components/SectionTitle";

interface RankingPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

async function RankingList({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q, page = "1" } = await searchParams;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const perPage = 12;
  const skip = (pageNum - 1) * perPage;

  // Note: Prisma's SQLite connector has no `mode: "insensitive"` filter;
  // `contains` (LIKE) is already case-insensitive for ASCII, so no mode is used.
  const where = q
    ? {
        OR: [
          { name: { contains: q } },
          { description: { contains: q } },
        ],
      }
    : {};

  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where: { ...where, isActive: true },
      include: {
        reviews: {
          where: { status: "approved", parentId: null },
          select: { tag: true, overallRating: true },
        },
        _count: {
          select: {
            reviews: { where: { status: "approved", parentId: null } },
          },
        },
      },
    }),
    prisma.company.count({ where: { ...where, isActive: true } }),
  ]);

  const ranked = companies
    .map((company) => {
      const reviewCount = company._count.reviews;

      // Calculate average overallRating for work and interview separately
      const workReviews = company.reviews.filter(
        (r) => r.tag === "work" && r.overallRating != null,
      );
      const interviewReviews = company.reviews.filter(
        (r) => r.tag === "interview" && r.overallRating != null,
      );

      const workAvg =
        workReviews.length > 0
          ? workReviews.reduce(
              (acc: number, r) => acc + (r.overallRating ?? 0),
              0,
            ) / workReviews.length
          : (null as number | null);
      const interviewAvg =
        interviewReviews.length > 0
          ? interviewReviews.reduce(
              (acc: number, r) => acc + (r.overallRating ?? 0),
              0,
            ) / interviewReviews.length
          : (null as number | null);

      const weightedAvg =
        workAvg !== null && interviewAvg !== null
          ? (workAvg * 3 + interviewAvg * 1) / 4
          : workAvg !== null
          ? workAvg
          : interviewAvg !== null
          ? interviewAvg
          : null;

      return {
        ...company,
        workAvg: workAvg === null ? null : Math.round(workAvg * 10) / 10,
        interviewAvg: interviewAvg === null ? null : Math.round(interviewAvg * 10) / 10,
        weightedAvg: weightedAvg === null ? null : Math.round(weightedAvg * 10) / 10,
        reviewCount,
      };
    })
    // دادهٔ بازدید در دسترس نیست؛ به‌جای آن پرتجربه‌ترین شرکت‌ها (تعداد تجربهٔ
    // تأییدشدهٔ سطح‌بالا) بالا می‌آیند و امتیاز فقط نقش tie-break دارد.
    .sort((a, b) => {
      if (b.reviewCount !== a.reviewCount) {
        return b.reviewCount - a.reviewCount;
      }
      const aScore = a.weightedAvg ?? 0;
      const bScore = b.weightedAvg ?? 0;
      if (bScore !== aScore) {
        return bScore - aScore;
      }
      return a.name.localeCompare(b.name, "fa");
    });

  const paginated = ranked.slice(skip, skip + perPage);
  const totalPages = Math.ceil(total / perPage);

  return (
    <Reveal className="space-y-4">
      {q && (
        <div className="mb-6 rounded-[2px] border border-line bg-surface-2 p-4">
          <p className="text-ink">
            نتایج جستجو برای: <span className="font-medium">«{q}»</span>
            {total > 0 && <span className="ms-2">({toPersianDigits(total)} نتیجه)</span>}
          </p>
        </div>
      )}

      {paginated.length === 0 ? (
        <div className="rounded-[2px] border border-line bg-surface p-10 text-center text-muted">
          {q ? "شرکتی با این کلمه یافت نشد." : "هنوز شرکتی ثبت نشده است."}
        </div>
      ) : (
        <>
          <ul className="border-t border-line">
            {paginated.map((company, index) => (
              <li key={company.id} className="flex">
                <RankingTile
                  company={{
                    id: company.id,
                    name: company.name,
                    nameEn: company.nameEn,
                    logoUrl: company.logoUrl,
                  }}
                  overallScore={company.weightedAvg}
                  interviewScore={company.interviewAvg}
                  workScore={company.workAvg}
                  reviewCount={company.reviewCount}
                  position={skip + index + 1}
                />
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <Pagination className="mt-8">
              <PaginationContent>
                <PaginationItem>
                  {pageNum > 1 && (
                    <PaginationLink
                      href={`/ranking?${q ? `q=${encodeURIComponent(q)}&` : ""}page=${pageNum - 1}`}
                      size="default"
                      aria-label="صفحه قبلی"
                      className="px-4"
                    >
                      قبلی
                    </PaginationLink>
                  )}
                </PaginationItem>
                <PaginationItem>
                  <span className="px-4 text-sm text-muted">
                    صفحه {toPersianDigits(pageNum)} از {toPersianDigits(totalPages)}
                  </span>
                </PaginationItem>
                <PaginationItem>
                  {pageNum < totalPages && (
                    <PaginationLink
                      href={`/ranking?${q ? `q=${encodeURIComponent(q)}&` : ""}page=${pageNum + 1}`}
                      size="default"
                      aria-label="صفحه بعدی"
                      className="px-4"
                    >
                      بعدی
                    </PaginationLink>
                  )}
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      )}
    </Reveal>
  );
}

export async function generateMetadata({ searchParams }: RankingPageProps): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: q ? `جستجو: ${q} - شرکت‌ها` : "شرکت‌ها",
    description:
      "فهرست شرکت‌ها بر اساس تعداد تجربه‌های تأییدشده، همراه با امتیاز مصاحبه و همکاری",
  };
}

export default async function RankingPage({ searchParams }: RankingPageProps) {
  return (
    <main className="min-h-screen bg-paper">
      <div className="page-container-content py-10">
        <SectionTitle
          level={1}
          kicker="فهرست شرکت‌ها"
          title="شرکت‌هایی که تجربه دارند"
          description="شرکت‌ها بر اساس تعداد تجربه‌های تأییدشده مرتب شده‌اند؛ هر تایل میانگین امتیاز مصاحبه و همکاری را هم نشان می‌دهد."
        />

        <form action="/ranking" method="GET" className="mb-8 flex gap-3">
          <Input
            type="search"
            name="q"
            aria-label="جستجوی شرکت"
            placeholder="جستجوی شرکت، شغل، مهارت..."
            className="flex-1 px-4 py-3 text-base"
            dir="rtl"
          />
          <button
            type="submit"
            className={cn(buttonVariants(), "px-6 py-3 hover:bg-accent")}
          >
            جستجو
          </button>
        </form>

        <Suspense
          fallback={
            <div className="rounded-[2px] border border-line bg-surface p-8 text-muted">
              در حال بارگذاری...
            </div>
          }
        >
          <RankingList searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
