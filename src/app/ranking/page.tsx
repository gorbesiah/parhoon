import { prisma } from "@/lib/prisma";
import { Suspense } from "react";
import Link from "next/link";

async function RankingList() {
  const companies = await prisma.company.findMany({
    include: {
      reviews: {
        where: { status: "approved" },
      },
    },
  });

  const ranked = companies
    .map((company) => {
      const reviews = company.reviews;
      const avg =
        reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : 0;

      return {
        ...company,
        averageRating: avg,
        reviewCount: reviews.length,
      };
    })
    .sort((a, b) => {
      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }
      return b.reviewCount - a.reviewCount;
    });

  return (
    <div className="space-y-4">
      {ranked.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500 font-vazirmatn">
          هنوز شرکتی ثبت نشده است.
        </div>
      ) : (
        ranked.map((company, index) => (
          <Link
            key={company.id}
            href={`/company/${company.id}`}
            className="bg-white border border-gray-200 rounded-xl p-5 flex items-center gap-4 hover:border-blue-200 transition-colors font-vazirmatn"
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-xl font-bold text-gray-500">
              {index + 1}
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
        ))
      )}
    </div>
  );
}

export default function RankingPage() {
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

        <Suspense
          fallback={
            <div className="bg-white border border-gray-200 rounded-xl p-8 text-gray-500">
              در حال بارگذاری...
            </div>
          }
        >
          <RankingList />
        </Suspense>
      </div>
    </main>
  );
}
