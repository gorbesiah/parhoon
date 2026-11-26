import { prisma } from "@/lib/prisma";
import { Pagination, PaginationContent, PaginationItem, PaginationLink } from "@/components/ui/pagination";
import { Suspense } from "react";
import Link from "next/link";
import { Metadata } from "next";
import { toPersianDigits, toPersianNumber } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { NumberTicker } from "@/components/ui/number-ticker";
import Reveal from "@/components/motion/Reveal";
import { cn } from "@/lib/cn";

interface RankingPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

async function RankingList({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q, page = "1" } = await searchParams;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const perPage = 10;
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
          where: { status: "approved" },
          select: { tag: true, overallRating: true },
        },
        _count: {
          select: { reviews: { where: { status: "approved" } } },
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
        workAvg: Math.round(workAvg! * 10) / 10,
        interviewAvg: Math.round(interviewAvg! * 10) / 10,
        weightedAvg: Math.round(weightedAvg! * 10) / 10,
        reviewCount,
      };
    })
    .sort((a, b) => {
      const aScore = a.weightedAvg ?? 0;
      const bScore = b.weightedAvg ?? 0;
      if (bScore !== aScore) {
        return bScore - aScore;
      }
      return b.reviewCount - a.reviewCount;
    });

  const paginated = ranked.slice(skip, skip + perPage);
  const totalPages = Math.ceil(total / perPage);

  return (
    <Reveal className="space-y-4">
      {q && (
        <div className="bg-surface-2 border border-line rounded-[2px] p-4 mb-6">
          <p className="text-ink font-vazirmatn">
            نتایج جستجو برای: <span className="font-medium">&quot;{q}&quot;</span>
            {total > 0 && <span className="ms-2">({toPersianDigits(total)} نتیجه)</span>}
          </p>
        </div>
      )}

      {paginated.length === 0 ? (
        <div className="bg-white border border-line rounded-[2px] p-8 text-center text-muted font-vazirmatn">
          {q ? "شرکتی با این کلمه یافت نشد." : "هنوز شرکتی ثبت نشده است."}
        </div>
      ) : (
        <>
          {paginated.map((company, index) => (
            <Link
              key={company.id}
              href={`/company/${company.id}`}
              className="bg-white border border-line rounded-[2px] p-5 flex items-center gap-4 hover:border-line transition-colors font-vazirmatn"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-[2px] bg-surface-2 flex items-center justify-center text-xl font-bold text-muted">
                {toPersianNumber(skip + index + 1)}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-ink mb-1">
                  {company.name}
                </h3>
                <p className="text-sm text-muted mt-1">
                  {company.weightedAvg !== null ? (
                    <>
                      <NumberTicker
                        value={company.weightedAvg}
                        decimalPlaces={1}
                        delay={Math.min(index * 0.04, 0.4)}
                        className="text-inherit font-medium"
                      />{" "}
                      میانگین وزنی ({toPersianDigits(company.interviewAvg?.toFixed(1) ?? "-")} مصاحبه, {toPersianDigits(company.workAvg?.toFixed(1) ?? "-")} کار)
                    </>
                  ) : (
                    `${toPersianDigits(company.reviewCount)} نظر بدون امتیاز`
                  )}
                </p>
              </div>
            </Link>
          ))}

          {totalPages > 1 && (
            <Pagination className="mt-6">
              <PaginationContent>
                <PaginationItem>
                  {pageNum > 1 && (
                    <PaginationLink
                      href={`/ranking?${q ? `q=${encodeURIComponent(q)}&` : ""}page=${pageNum - 1}`}
                      size="default"
                      aria-label="صفحه قبلی"
                      className="px-4 font-vazirmatn"
                    >
                      قبلی
                    </PaginationLink>
                  )}
                </PaginationItem>
                <PaginationItem>
                  <span className="px-4 text-sm text-muted font-vazirmatn">
                    صفحه {toPersianDigits(pageNum)} از {toPersianDigits(totalPages)}
                  </span>
                </PaginationItem>
                <PaginationItem>
                  {pageNum < totalPages && (
                    <PaginationLink
                      href={`/ranking?${q ? `q=${encodeURIComponent(q)}&` : ""}page=${pageNum + 1}`}
                      size="default"
                      aria-label="صفحه بعدی"
                      className="px-4 font-vazirmatn"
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
    title: q ? `جستجو: ${q} - رتبه‌بندی شرکت‌ها` : "رتبه‌بندی شرکت‌ها",
    description:
      "رتبه‌بندی شرکت‌ها بر اساس امتیاز کلی کاربران (مصاحبه و همکاری)",
  };
}

export default async function RankingPage({ searchParams }: RankingPageProps) {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-ink mb-3 tracking-tight">
            رتبه‌بندی شرکت‌ها
          </h1>
          <p className="text-lg text-muted">
            مرتب‌شده بر اساس امتیاز کلی کاربران (مصاحبه و همکاری)
          </p>
        </div>

        <form action="/ranking" method="GET" className="mb-8 flex gap-3">
          <Input
            type="search"
            name="q"
            aria-label="جستجوی شرکت"
            placeholder="جستجوی شرکت، شغل، مهارت..."
            className="flex-1 px-4 py-3 text-base font-vazirmatn"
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
            <div className="bg-white border border-line rounded-[2px] p-8 text-muted">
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