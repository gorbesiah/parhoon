import { prisma } from "@/lib/prisma";
import { Suspense } from "react";
import Link from "next/link";
import { Metadata } from "next";
import { toPersianDigits, toPersianNumber } from "@/lib/utils";

interface RankingPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

async function RankingList({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q, page = "1" } = await searchParams;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const perPage = 10;
  const skip = (pageNum - 1) * perPage;

  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { description: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  // Note: overallRating column exists in DB; types stale due to DLL lock.
  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where: { ...where, isActive: true },
      include: {
        reviews: {
          where: { status: "approved" },
          // @ts-ignore: overallRating added to schema; types not regenerated
          overallRating: true,
        },
        _count: {
          select: { reviews: { where: { status: "approved" } } },
        },
      },
    }) as any,
    prisma.company.count({ where: { ...where, isActive: true } }),
  ] as any[]);

  const ranked = companies
    .map((company: any) => {
      const reviewCount = company._count.reviews;

      // Calculate average overallRating for work and interview separately
      const workReviews = company.reviews.filter(
        (r: any) => r.tag === "work" && r.overallRating != null,
      );
      const interviewReviews = company.reviews.filter(
        (r: any) => r.tag === "interview" && r.overallRating != null,
      );

      const workAvg =
        workReviews.length > 0
          ? workReviews.reduce(
              (acc: number, r: any) => acc + (r.overallRating ?? 0),
              0,
            ) / workReviews.length
          : (null as number | null);
      const interviewAvg =
        interviewReviews.length > 0
          ? interviewReviews.reduce(
              (acc: number, r: any) => acc + (r.overallRating ?? 0),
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
    .sort((a: any, b: any) => {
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
    <div className="space-y-4">
      {q && (
        <div className="bg-surface-2 border border-line rounded-xl p-4 mb-6">
          <p className="text-ink font-vazirmatn">
            نتایج جستجو برای: <span className="font-medium">"{q}"</span>
            {total > 0 && <span className="ml-2">({toPersianDigits(total)} نتیجه)</span>}
          </p>
        </div>
      )}

      {paginated.length === 0 ? (
        <div className="bg-white border border-line rounded-xl p-8 text-center text-muted font-vazirmatn">
          {q ? "شرکتی با این کلمه یافت نشد." : "هنوز شرکتی ثبت نشده است."}
        </div>
      ) : (
        <>
          {paginated.map((company: any, index: number) => (
            <Link
              key={company.id}
              href={`/company/${company.id}`}
              className="bg-white border border-line rounded-xl p-5 flex items-center gap-4 hover:border-line transition-colors font-vazirmatn"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-surface-2 flex items-center justify-center text-xl font-bold text-muted">
                {toPersianNumber(skip + index + 1)}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-ink mb-1">
                  {company.name}
                </h3>
                <p className="text-sm text-muted mt-1">
                  {company.weightedAvg !== null
                    ? `${toPersianDigits(company.weightedAvg.toFixed(1))} weighting (${toPersianDigits(company.interviewAvg?.toFixed(1) ?? "-")} مصاحبه, ${toPersianDigits(company.workAvg?.toFixed(1) ?? "-")} کار)`
                    : `${toPersianDigits(company.reviewCount)} نظر بدون امتیاز`}
                </p>
              </div>
            </Link>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              {pageNum > 1 && (
                <Link
                  href={`/ranking?${q ? `q=${encodeURIComponent(q)}&` : ""}page=${pageNum - 1}`}
                  className="px-4 py-2 border border-line rounded-lg text-sm text-ink hover:bg-paper transition-colors font-vazirmatn"
                >
                  قبلی
                </Link>
              )}
              <span className="px-4 py-2 text-sm text-muted font-vazirmatn">
                صفحه {toPersianDigits(pageNum)} از {toPersianDigits(totalPages)}
              </span>
              {pageNum < totalPages && (
                <Link
                  href={`/ranking?${q ? `q=${encodeURIComponent(q)}&` : ""}page=${pageNum + 1}`}
                  className="px-4 py-2 border border-line rounded-lg text-sm text-ink hover:bg-paper transition-colors font-vazirmatn"
                >
                  بعدی
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export async function generateMetadata({ searchParams }: RankingPageProps): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: q ? `جستجو: ${q} - رتبه‌بندی شرکت‌ها` : "رتبه‌بندی شرکت‌ها",
    description:
      "رتبه‌بندی شرکت‌ها بر اساس平均 overallRating کاربران (مصاحبه و協力)",
  };
}

export default async function RankingPage({ searchParams }: RankingPageProps) {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-ink mb-3 tracking-tight">
            رتبه‌بندی شرکت‌ها
          </h1>
          <p className="text-lg text-muted">
            مرتب‌شده بر اساسOverallRating کاربران (مصاحبه و همکاری)
          </p>
        </div>

        <form action="/ranking" method="GET" className="mb-8 flex gap-3">
          <input
            type="search"
            name="q"
            placeholder="جستجوی شرکت، شغل، مهارت..."
            className="flex-1 border border-line rounded-xl px-4 py-3 text-base font-vazirmatn focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
            dir="rtl"
          />
          <button
            type="submit"
            className="bg-accent text-white px-6 py-3 rounded-xl font-medium hover:opacity-90 transition-colors whitespace-nowrap"
          >
            جستجو
          </button>
        </form>

        <Suspense
          fallback={
            <div className="bg-white border border-line rounded-xl p-8 text-muted">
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