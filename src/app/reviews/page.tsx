import { prisma } from "@/lib/prisma";
import { Suspense } from "react";
import Link from "next/link";
import { getTagLabel } from "@/lib/utils";

interface ReviewsPageProps {
  searchParams: Promise<{ page?: string; company?: string; tag?: string }>;
}

async function ReviewsList({ searchParams }: { searchParams: Promise<{ page?: string; company?: string; tag?: string }> }) {
  const { page = "1", company, tag } = await searchParams;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const perPage = 20;
  const skip = (pageNum - 1) * perPage;

  const where: Record<string, unknown> = {
    status: "approved",
  };

  if (company) {
    where.companyId = company;
  }
  if (tag) {
    where.tag = tag;
  }

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        company: { select: { id: true, name: true } },
        user: { select: { displayName: true, publicId: true } },
        ratings: {
          include: { criterion: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: perPage,
    }),
    prisma.review.count({ where }),
  ]);

  const totalPages = Math.ceil(total / perPage);

  const companies = await prisma.company.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const tags = [
    { key: "work", label: "تجربه کاری" },
    { key: "interview", label: "تجربه مصاحبه" },
    { key: "rumor", label: "شنیده‌ها" },
    { key: "other", label: "سایر" },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <form method="GET" className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-gray-700 mb-1.5 font-vazirmatn">
              فیلتر بر اساس شرکت
            </label>
            <select
              name="company"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            >
              <option value="">همه شرکت‌ها</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id} selected={company === c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-gray-700 mb-1.5 font-vazirmatn">
              فیلتر بر اساس تگ
            </label>
            <select
              name="tag"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            >
              <option value="">همه تگ‌ها</option>
              {tags.map((t) => (
                <option key={t.key} value={t.key} selected={tag === t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap self-end"
          >
            اعمال فیلتر
          </button>
        </form>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500 font-vazirmatn">
          نظری با این فیلترها یافت نشد.
        </div>
      ) : (
        <div>
          <div className="space-y-4">
            {reviews.map((review) => (
              <Link
                key={review.id}
                href={`/company/${review.companyId}`}
                className="block bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-200 transition-colors"
              >
                <div className="flex flex-wrap items-start gap-3 mb-3 text-sm text-gray-500 font-vazirmatn">
                  <span className="font-medium text-gray-700">
                    {review.isAnonymous
                      ? "کاربر ناشناس"
                      : review.user?.publicId || "کاربر"}
                  </span>
                  <span className="text-gray-300">•</span>
                  <Link
                    href={`/company/${review.companyId}`}
                    className="font-medium text-gray-800 hover:text-blue-600"
                  >
                    {review.company.name}
                  </Link>
                  <span className="text-gray-300">•</span>
                  <span className="font-medium text-gray-900">
                    {(() => {
                      if (!review.ratings || review.ratings.length === 0) return "بدون امتیاز تفصیلی";
                      const validRatings = review.ratings.filter((r) => r.value !== null);
                      if (validRatings.length === 0) return "بدون امتیاز تفصیلی";
                      const avg = validRatings.reduce((sum, r) => sum + (r.value || 0), 0) / validRatings.length;
                      return `${avg.toFixed(1)} از ۵`;
                    })()}
                  </span>
                  <span className="text-gray-300">•</span>
                  <span>{getTagLabel(review.tag)}</span>
                  <span className="text-gray-300">•</span>
                  <span>{new Date(review.createdAt).toLocaleDateString("fa-IR")}</span>
                </div>
                <p className="text-gray-800 line-clamp-3 text-base font-vazirmatn">{review.content}</p>
                {review.ratings && review.ratings.length > 0 && (
                  <div className="mt-3 grid md:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                    {review.ratings.map((cr) => (
                      <div key={cr.id} className="bg-gray-50 rounded p-2">
                        <span className="text-gray-500">{cr.criterion?.label || "معیار"}:</span>
                        <span className="font-medium text-gray-900 ml-1">
                          {cr.value !== null ? cr.value : "—"} از ۵
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              {pageNum > 1 && (
                <Link
                  href={`/reviews?page=${pageNum - 1}${company ? `&company=${company}` : ""}${tag ? `&tag=${tag}` : ""}`}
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
                  href={`/reviews?page=${pageNum + 1}${company ? `&company=${company}` : ""}${tag ? `&tag=${tag}` : ""}`}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors font-vazirmatn"
                >
                  بعدی
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  return (
    <main className="min-h-screen bg-gray-50 font-vazirmatn">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-3 tracking-tight">
            همه نظرات
          </h1>
          <p className="text-lg text-gray-600">
            لیست کامل نظرات تأییدشده کاربران
          </p>
        </div>

        <Suspense
          fallback={
            <div className="bg-white border border-gray-200 rounded-xl p-8 text-gray-500">
              در حال بارگذاری نظرات...
            </div>
          }
        >
          <ReviewsList searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}