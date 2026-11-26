import { prisma } from "@/lib/prisma";
import { Pagination, PaginationContent, PaginationItem, PaginationLink } from "@/components/ui/pagination";
import { Suspense } from "react";
import Link from "next/link";
import { getTagLabel, toPersianDigits } from "@/lib/utils";
import Reveal from "@/components/motion/Reveal";
import ReviewScroller from "@/components/ReviewScroller";
import ReviewChipFilter from "@/components/ReviewChipFilter";
import ReviewThread from "@/components/ReviewThread";
import LikeButton from "@/components/LikeButton";
import { RatingBarDisplay } from "@/components/RatingBar";
import { getReviewWhere, getReviewOrderBy } from "@/lib/review-filters";
import { getSession } from "@/lib/session";

interface ReviewsPageProps {
  searchParams: Promise<{ page?: string; company?: string; tag?: string; sort?: string; review?: string }>;
}

const replySelect = {
  where: { status: "approved" },
  orderBy: { createdAt: "asc" },
  select: {
    id: true,
    content: true,
    isAnonymous: true,
    user: { select: { displayName: true, publicId: true } },
  },
} as const;

async function ReviewsList({ searchParams }: { searchParams: Promise<{ page?: string; company?: string; tag?: string; sort?: string; review?: string }> }) {
  const { page = "1", company, tag, sort, review: targetReviewId } = await searchParams;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const perPage = 20;
  const skip = (pageNum - 1) * perPage;

  const where = getReviewWhere({ company, tag });
  const userId = await getSession();

  const [reviews, total, likedRows, selectedCompany] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        company: { select: { id: true, name: true } },
        user: { select: { displayName: true, publicId: true } },
        replies: replySelect,
        _count: { select: { likes: true } },
      },
      orderBy: getReviewOrderBy(sort),
      skip,
      take: perPage,
    }),
    prisma.review.count({ where }),
    userId
      ? prisma.reviewLike.findMany({ where: { userId }, select: { reviewId: true } })
      : Promise.resolve([]),
    company
      ? prisma.company.findUnique({ where: { id: company }, select: { name: true } })
      : Promise.resolve(null),
  ]);
  const likedIds = new Set(likedRows.map((row) => row.reviewId));

  // اگر کاربر از صفحهٔ اصلی روی یک نظر مشخص کلیک کرده باشد، آن نظر باید
  // حتی اگر در این صفحه نبود هم در بالای فهرست دیده شود.
  let visibleReviews = reviews;
  if (targetReviewId && !reviews.some((review) => review.id === targetReviewId)) {
    const target = await prisma.review.findFirst({
      where: { id: targetReviewId, status: "approved", parentId: null },
      include: {
        company: { select: { id: true, name: true } },
        user: { select: { displayName: true, publicId: true } },
        replies: replySelect,
        _count: { select: { likes: true } },
      },
    });
    if (target) {
      visibleReviews = [target, ...reviews];
    }
  }

  const totalPages = Math.ceil(total / perPage);

  const pageQuery = (page: number) => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (company) params.set("company", company);
    if (tag) params.set("tag", tag);
    if (sort) params.set("sort", sort);
    return `/reviews?${params.toString()}`;
  };

  return (
    <Reveal className="space-y-6">
      <ReviewScroller />
      <div className="bg-white border border-line rounded-[2px] p-6">
        <ReviewChipFilter tag={tag} sort={sort} basePath="/reviews" company={company} />
        {selectedCompany?.name && (
          <p className="mt-3 text-xs text-muted">
            شرکت: <span className="font-medium text-ink">{selectedCompany.name}</span>
          </p>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white border border-line rounded-[2px] p-8 text-center text-muted font-vazirmatn">
          نظری با این فیلترها یافت نشد.
        </div>
      ) : (
        <div>
          <div className="space-y-4">
            {visibleReviews.map((review) => (
              <article
                key={review.id}
                id={`review-${review.id}`}
                className="block bg-white border border-line rounded-[2px] p-5 hover:border-accent transition-colors scroll-mt-28"
              >
                <div className="flex flex-wrap items-center gap-3 mb-3 text-sm text-muted font-vazirmatn">
                  <span className="font-medium text-ink">
                    {review.isAnonymous
                      ? "کاربر ناشناس"
                      : review.user?.publicId || "کاربر"}
                  </span>
                  <span className="text-muted">•</span>
                  <Link
                    href={`/company/${review.company.id}#review-${review.id}`}
                    className="font-medium text-ink hover:text-accent-deep"
                  >
                    {review.company.name}
                  </Link>
                  {/* rumor/other بدون امتیاز است: هیچ نشانه‌ای نمایش داده نمی‌شود */}
                  {review.overallRating !== null && review.overallRating !== undefined && (
                    <>
                      <span className="text-muted">•</span>
                      <RatingBarDisplay value={review.overallRating} />
                    </>
                  )}
                  <span className="text-muted">•</span>
                  <span>{getTagLabel(review.tag)}</span>
                  <span className="text-muted">•</span>
                  <span>{new Date(review.createdAt).toLocaleDateString("fa-IR")}</span>
                  <span className="ms-auto">
                    <LikeButton
                      reviewId={review.id}
                      liked={likedIds.has(review.id)}
                      count={review._count.likes}
                    />
                  </span>
                </div>
                <p className="text-ink line-clamp-3 text-base font-vazirmatn">{review.content}</p>
                <ReviewThread
                  parentId={review.id}
                  replies={review.replies}
                  isAuthenticated={Boolean(userId)}
                  loginHref={`/login?callbackUrl=${encodeURIComponent(
                    `/company/${review.company.id}#review-${review.id}`,
                  )}`}
                />
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <Pagination className="mt-6">
              <PaginationContent>
                <PaginationItem>
                  {pageNum > 1 && (
                    <PaginationLink
                      href={pageQuery(pageNum - 1)}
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
                      href={pageQuery(pageNum + 1)}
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
