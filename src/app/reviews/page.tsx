import { prisma } from "@/lib/prisma";
import { Pagination, PaginationContent, PaginationItem, PaginationLink } from "@/components/ui/pagination";
import { Suspense } from "react";
import Link from "next/link";
import { getTagLabel, toPersianDigits } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import Reveal from "@/components/motion/Reveal";
import { cn } from "@/lib/cn";
import ReviewScroller from "@/components/ReviewScroller";

interface ReviewsPageProps {
  searchParams: Promise<{ page?: string; company?: string; tag?: string; review?: string }>;
}

async function ReviewsList({ searchParams }: { searchParams: Promise<{ page?: string; company?: string; tag?: string; review?: string }> }) {
  const { page = "1", company, tag, review: targetReviewId } = await searchParams;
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
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: perPage,
    }),
    prisma.review.count({ where }),
  ]);

  // اگر کاربر از صفحهٔ اصلی روی یک نظر مشخص کلیک کرده باشد، آن نظر باید
  // حتی اگر در این صفحه نبود هم در بالای فهرست دیده شود.
  let visibleReviews = reviews;
  if (targetReviewId && !reviews.some((review) => review.id === targetReviewId)) {
    const target = await prisma.review.findFirst({
      where: { id: targetReviewId, status: "approved" },
      include: {
        company: { select: { id: true, name: true } },
        user: { select: { displayName: true, publicId: true } },
      },
    });
    if (target) {
      visibleReviews = [target, ...reviews];
    }
  }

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
    <Reveal className="space-y-6">
      <ReviewScroller />
      <div className="bg-white border border-line rounded-[2px] p-6">
        <form method="GET" className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="filter-company" className="block text-sm font-medium text-ink mb-1.5 font-vazirmatn">
              فیلتر بر اساس شرکت
            </label>
            <select
              id="filter-company"
              name="company"
              defaultValue={company ?? ""}
              className="w-full border border-line rounded-[2px] px-3 py-2.5 text-sm text-ink bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
            >
              <option value="">همه شرکت‌ها</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[180px]">
            <label htmlFor="filter-tag" className="block text-sm font-medium text-ink mb-1.5 font-vazirmatn">
              فیلتر بر اساس تگ
            </label>
            <select
              id="filter-tag"
              name="tag"
              defaultValue={tag ?? ""}
              className="w-full border border-line rounded-[2px] px-3 py-2.5 text-sm text-ink bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
            >
              <option value="">همه تگ‌ها</option>
              {tags.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className={cn(buttonVariants(), "px-6 py-2.5 hover:bg-accent")}
          >
            اعمال فیلتر
          </button>
        </form>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white border border-line rounded-[2px] p-8 text-center text-muted font-vazirmatn">
          نظری با این فیلترها یافت نشد.
        </div>
      ) : (
        <div>
          <div className="space-y-4">
            {visibleReviews.map((review) => (
              <Link
                key={review.id}
                id={`review-${review.id}`}
                href={`/reviews?company=${review.companyId}&review=${review.id}#review-${review.id}`}
                className="block bg-white border border-line rounded-[2px] p-5 hover:border-accent transition-colors scroll-mt-28"
              >
                <div className="flex flex-wrap items-start gap-3 mb-3 text-sm text-muted font-vazirmatn">
                  <span className="font-medium text-ink">
                    {review.isAnonymous
                      ? "کاربر ناشناس"
                      : review.user?.publicId || "کاربر"}
                  </span>
                  <span className="text-muted">•</span>
                  <span className="font-medium text-ink">
                    {review.company.name}
                  </span>
                  <span className="text-muted">•</span>
                  <span className="font-medium text-ink">
                    {review.overallRating !== null && review.overallRating !== undefined
                      ? `${toPersianDigits(review.overallRating)} از ۵`
                      : "بدون امتیاز"}
                  </span>
                  <span className="text-muted">•</span>
                  <span>{getTagLabel(review.tag)}</span>
                  <span className="text-muted">•</span>
                  <span>{new Date(review.createdAt).toLocaleDateString("fa-IR")}</span>
                </div>
                <p className="text-ink line-clamp-3 text-base font-vazirmatn">{review.content}</p>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <Pagination className="mt-6">
              <PaginationContent>
                <PaginationItem>
                  {pageNum > 1 && (
                    <PaginationLink
                      href={`/reviews?page=${pageNum - 1}${company ? `&company=${company}` : ""}${tag ? `&tag=${tag}` : ""}`}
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
                      href={`/reviews?page=${pageNum + 1}${company ? `&company=${company}` : ""}${tag ? `&tag=${tag}` : ""}`}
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
        </div>
      )}
    </Reveal>
  );
}

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-ink mb-3 tracking-tight">
            همه نظرات
          </h1>
          <p className="text-lg text-muted">
            لیست کامل نظرات تأییدشده کاربران
          </p>
        </div>

        <Suspense
          fallback={
            <div className="bg-white border border-line rounded-[2px] p-8 text-muted">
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