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

  // محاسبه امتیاز میانگین و مرتب‌سازی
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
      // اول بر اساس امتیاز، بعد تعداد نظرات
      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }
      return b.reviewCount - a.reviewCount;
    });

  return (
    <div className="space-y-4">
      {ranked.length === 0 ? (
        <div className="bg-white border rounded-lg p-6 text-gray-500">
          هنوز شرکتی ثبت نشده است.
        </div>
      ) : (
        ranked.map((company, index) => (
          <Link
            key={company.id}
            href={`/company/${company.id}`}
            className="bg-white border rounded-lg p-5 flex items-center gap-4 hover:border-blue-300 transition"
          >
            <div className="text-2xl font-bold text-gray-300 w-8">
              {index + 1}
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">{company.name}</h3>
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
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">رتبه‌بندی شرکت‌ها</h1>
        <p className="text-gray-600 mb-10">
          مرتب‌شده بر اساس امتیاز کاربران و تعداد نظرات
        </p>

        <Suspense fallback={<div className="text-gray-500">در حال بارگذاری...</div>}>
          <RankingList />
        </Suspense>
      </div>
    </main>
  );
}