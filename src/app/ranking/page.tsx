import { prisma } from "@/lib/prisma";
import { Suspense } from "react";
import Link from "next/link";
import { Metadata } from "next";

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

  // Get companies with their CompanyRating (weighted average)
  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where: { ...where, isActive: true },
      include: {
        companyRatings: {
          where: {
            reviewType: { key: "work" }, // Use work reviewType as reference for weighted rating
          },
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
      const companyRating = company.companyRatings[0];
      const avg = companyRating?.averageValue ?? 0;
      const reviewCount = company._count.reviews;

      return {
        ...company,
        averageRating: avg,
        reviewCount,
      };
    })
    .sort((a, b) => {
      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }
      return b.reviewCount - a.reviewCount;
    });

  const paginated = ranked.slice(skip, skip + perPage);
  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="space-y-4">
      {q && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <p className="text-blue-800 font-vazirmatn">
            نتایج جستجو برای: <span className="font-medium">"{q}"</span>
            {total > 0 && <span className="ml-2">({total} نتیجه)</span>}
          </p>
        </div>
      )}

      {paginated.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500 font-vazirmatn">
          {q ? "شرکتی با این کلمه یافت نشد." : "هنوز شرکتی ثبت نشده است."}
        </div>
      ) : (
        <>
          {paginated.map((company, index) => (
            <Link
              key={company.id}
              href={`/company/${company.id}`}
              className="bg-white border border-gray-200 rounded-xl p-5 flex items-center gap-4 hover:border-blue-200 transition-colors font-vazirmatn"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-xl font-bold text-gray-500">
                {skip + index + 1}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">
                  {company.name}
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  {company.reviewCount > 0
                    ? `امتیاز ${company.averageRating.toFixed(1)} از ۶ • ${company.reviewCount} نظر`
                    : "هنوز نظری ثبت نشده"}
                </p>
              </div>
            </Link>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              {pageNum > 1 && (
                <Link
                  href={`/ranking${q ? `?q=${encodeURIComponent(q)}` : ""}&page=${pageNum - 1}`}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors font-vazirmatn"
                >
                  قبلی
                </Link>
              )}
              <span className="px-4 py-2 text-sm text-gray-600 font-vazirmatn">
                صفحه {pageNum} از {totalPages}
              </span>
              {pageNum < totalPages && (
                <Link
                  href={`/ranking${q ? `?q=${encodeURIComponent(q)}` : ""}&page=${pageNum + 1}`}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors font-vazirmatn"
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
    description: "رتبه‌بندی شرکت‌ها بر اساس امتیاز کاربران و تعداد نظرات",
  };
}

export default async function RankingPage({ searchParams }: RankingPageProps) {
  return (
    <main className="min-h-screen bg-gray-50 font-vazirmatn">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-3 tracking-tight">
            رتبه‌بندی شرکت‌ها
          </h1>
          <p className="text-lg text-gray-600">
            مرتب‌شده بر اساس امتیاز کاربران و تعداد نظرات
          </p>
        </div>

        <form action="/ranking" method="GET" className="mb-8 flex gap-3">
          <input
            type="search"
            name="q"
            placeholder="جستجوی شرکت، شغل، مهارت..."
            className="flex-1 border border-gray-300 rounded-xl px-4 py-3 text-base font-vazirmatn focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            dir="rtl"
          />
          <button
            type="submit"
            className="bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            جستجو
          </button>
        </form>

        <Suspense
          fallback={
            <div className="bg-white border border-gray-200 rounded-xl p-8 text-gray-500">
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
