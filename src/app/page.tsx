import { prisma } from "@/lib/prisma";
import { Suspense } from "react";
import Link from "next/link";
import { getTagLabel } from "@/lib/utils";

async function LatestReviews() {
  const reviews = await prisma.review.findMany({
    where: { status: "approved" },
    include: {
      company: true,
      user: {
        select: { displayName: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return (
    <section className="mb-12">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        تازه‌ترین نظرات
      </h2>

      {reviews.length === 0 ? (
        <div className="bg-white border rounded-lg p-6 text-gray-500">
          هنوز نظری تأیید نشده است.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <Link
              key={review.id}
              href={`/company/${review.companyId}`}
              className="block bg-white border rounded-lg p-5 hover:border-blue-300 transition"
            >
              <div className="flex items-center gap-3 text-sm text-gray-500 mb-2">
                <span className="font-medium text-gray-700">
                  {review.isAnonymous
                    ? "کاربر ناشناس"
                    : review.user?.displayName || "کاربر"}
                </span>
                <span>•</span>
                <span className="font-medium text-gray-800">
                  {review.company.name}
                </span>
                <span>•</span>
                <span>امتیاز: {review.rating} از ۶</span>
                <span>•</span>
                <span>{getTagLabel(review.tag)}</span>
              </div>
              <p className="text-gray-800 line-clamp-2">{review.content}</p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

async function CompaniesSection() {
  const companies = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return (
    <section>
      <h2 className="text-xl font-semibold text-gray-900 mb-4">شرکت‌ها</h2>

      {companies.length === 0 ? (
        <div className="bg-white border rounded-lg p-6 text-gray-500">
          هنوز شرکتی ثبت نشده است.
        </div>
      ) : (
        <div className="grid gap-4">
          {companies.map((company) => (
            <Link
              key={company.id}
              href={`/company/${company.id}`}
              className="bg-white border rounded-lg p-5 hover:border-blue-300 transition"
            >
              <h3 className="font-semibold text-gray-900">{company.name}</h3>
              {company.description && (
                <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                  {company.description}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">پرهون</h1>
          <p className="text-gray-600">
            نظرات و تجربیات ناشناس درباره شرکت‌ها
          </p>
        </div>

        <Suspense
          fallback={
            <div className="bg-white border rounded-lg p-6 mb-12 text-gray-500">
              در حال بارگذاری نظرات...
            </div>
          }
        >
          <LatestReviews />
        </Suspense>

        <Suspense
          fallback={
            <div className="bg-white border rounded-lg p-6 text-gray-500">
              در حال بارگذاری شرکت‌ها...
            </div>
          }
        >
          <CompaniesSection />
        </Suspense>
      </div>
    </main>
  );
}