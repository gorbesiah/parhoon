import { prisma } from "@/lib/prisma";
import { Suspense } from "react";
import Link from "next/link";
import { getTagLabel } from "@/lib/utils";

interface HomePageProps {
  searchParams: Promise<{ companiesPage?: string; reviewsPage?: string }>;
}

async function CompaniesSection({ searchParams }: { searchParams: Promise<{ companiesPage?: string }> }) {
  const { companiesPage = "1" } = await searchParams;
  const pageNum = Math.max(1, parseInt(companiesPage) || 1);
  const perPage = 9;
  const skip = (pageNum - 1) * perPage;

  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      skip,
      take: perPage,
    }),
    prisma.company.count({ where: { isActive: true } }),
  ]);

  const totalPages = Math.ceil(total / perPage);

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 font-vazirmatn">
          شرکت‌ها ({total})
        </h2>
        <Link
          href="/ranking"
          className="text-sm text-blue-600 hover:underline font-vazirmatn"
        >
          مشاهده همه
        </Link>
      </div>

      {companies.length === 0 ? (
        <div className="bg-white border rounded-xl p-8 text-center text-gray-500 font-vazirmatn">
          هنوز شرکتی ثبت نشده است.
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.map((company) => (
              <Link
                key={company.id}
                href={`/company/${company.id}`}
                className="bg-white border rounded-xl p-5 hover:border-blue-200 transition-colors"
              >
                <h3 className="font-semibold text-gray-900 mb-1 font-vazirmatn">
                  {company.name}
                </h3>
                {company.description && (
                  <p className="text-sm text-gray-600 line-clamp-2 mb-3 font-vazirmatn">
                    {company.description}
                  </p>
                )}
                <div className="flex items-center gap-2 text-xs text-gray-400 font-vazirmatn">
                  {company.phone && <span>تلفن</span>}
                  {company.instagram && <span>اینستاگرام</span>}
                </div>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              {pageNum > 1 && (
                <Link
                  href={`/?companiesPage=${pageNum - 1}`}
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
                  href={`/?companiesPage=${pageNum + 1}`}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors font-vazirmatn"
                >
                  بعدی
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

async function LatestReviews({ searchParams }: { searchParams: Promise<{ reviewsPage?: string }> }) {
  const { reviewsPage = "1" } = await searchParams;
  const pageNum = Math.max(1, parseInt(reviewsPage) || 1);
  const perPage = 10;
  const skip = (pageNum - 1) * perPage;

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where: { status: "approved" },
      include: {
        company: true,
        user: { select: { displayName: true } },
        ratings: true,
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: perPage,
    }),
    prisma.review.count({ where: { status: "approved" } }),
  ]);

  const totalPages = Math.ceil(total / perPage);

  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 font-vazirmatn">
          تازه‌ترین نظرات ({total})
        </h2>
        <Link
          href="/reviews"
          className="text-sm text-blue-600 hover:underline font-vazirmatn"
        >
          مشاهده همه
        </Link>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white border rounded-xl p-8 text-center text-gray-500 font-vazirmatn">
          هنوز نظری تأیید نشده است.
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {reviews.map((review) => (
              <Link
                key={review.id}
                href={`/company/${review.companyId}`}
                className="block bg-white border rounded-xl p-5 hover:border-blue-200 transition-colors"
              >
                <div className="flex items-start gap-3 text-sm text-gray-500 mb-3 font-vazirmatn">
                  <span className="font-medium text-gray-700">
                    {review.isAnonymous
                      ? "کاربر ناشناس"
                      : review.user?.displayName || "کاربر"}
                  </span>
                  <span className="text-gray-300">•</span>
                  <span className="font-medium text-gray-800">{review.company.name}</span>
                  <span className="text-gray-300">•</span>
                  <span>
                    {review.ratings && review.ratings.length > 0
                      ? (() => {
                          const validRatings = review.ratings.filter((r) => r.value !== null);
                          if (validRatings.length === 0) return "بدون امتیاز";
                          const avg = validRatings.reduce((sum, r) => sum + (r.value || 0), 0) / validRatings.length;
                          return `${avg.toFixed(1)} از ۵`;
                        })()
                      : "بدون امتیاز"}
                  </span>
                  <span className="text-gray-300">•</span>
                  <span>{getTagLabel(review.tag)}</span>
                </div>
                <p className="text-gray-800 line-clamp-2 text-base font-vazirmatn">
                  {review.content}</p>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              {pageNum > 1 && (
                <Link
                  href={`/?reviewsPage=${pageNum - 1}`}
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
                  href={`/?reviewsPage=${pageNum + 1}`}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors font-vazirmatn"
                >
                  بعدی
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

async function SearchSection() {
  return (
    <section className="mb-10">
      <form action="/ranking" method="GET" className="flex gap-3">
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
      <p className="text-sm text-gray-500 mt-2 font-vazirmatn text-center">
        یا <Link href="/ranking" className="text-blue-600 hover:underline">مشاهده همه شرکت‌ها</Link>
      </p>
    </section>
  );
}

export default async function Home({ searchParams }: HomePageProps) {
  return (
    <main className="min-h-screen bg-gray-50 font-vazirmatn">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-12">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-3 tracking-tight">
            پرهون
          </h1>
          <p className="text-lg text-gray-600">
            نظرات و تجربیات ناشناس درباره شرکت‌ها
          </p>
        </div>

        <SearchSection />

        <Suspense
          fallback={
            <div className="bg-white border rounded-xl p-8 text-gray-500 font-vazirmatn">
              در حال بارگذاری شرکت‌ها...
            </div>
          }
        >
          <CompaniesSection searchParams={searchParams} />
        </Suspense>

        <Suspense
          fallback={
            <div className="bg-white border rounded-xl p-8 mb-12 text-gray-500 font-vazirmatn">
              در حال بارگذاری نظرات...
            </div>
          }
        >
          <LatestReviews searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}