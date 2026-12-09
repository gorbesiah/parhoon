import { prisma } from "@/lib/prisma";
import { Suspense } from "react";
import Link from "next/link";
import { getTagLabel, toPersianDigits } from "@/lib/utils";
import Reveal from "@/components/motion/Reveal";
import ReviewScroller from "@/components/ReviewScroller";
import ReviewChipFilter from "@/components/ReviewChipFilter";
import ReviewsPagination from "@/components/ReviewsPagination";
import ReviewThread from "@/components/ReviewThread";
import LikeButton from "@/components/LikeButton";
import { RatingBarDisplay } from "@/components/RatingBar";
import ReviewResultsShell from "@/components/ReviewResultsShell";
import SampleBadge from "@/components/SampleBadge";
import SectionTitle from "@/components/SectionTitle";
import { getReviewWhere, getReviewOrderBy } from "@/lib/review-filters";
import { getSession } from "@/lib/session";
import InnerShell from "@/components/frame/InnerShell";
import PageBack from "@/components/PageBack";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "تازه‌ترین تجربه‌ها",
  description:
    "تجربه‌های واقعی و ناشناس از محیط کار، مصاحبه و فرهنگ سازمانی شرکت‌ها — تازه‌ترین تجربه‌ها را بخوانید.",
};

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
        company: { select: { id: true, name: true, isSample: true } },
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

  // اگر کاربر از صفحهٔ اصلی روی یک تجربهٔ مشخص کلیک کرده باشد، آن تجربه باید
  // حتی اگر در این صفحه نبود هم در بالای فهرست دیده شود.
  let visibleReviews = reviews;
  if (targetReviewId && !reviews.some((review) => review.id === targetReviewId)) {
    const target = await prisma.review.findFirst({
      where: { id: targetReviewId, status: "approved", parentId: null },
      include: {
        company: { select: { id: true, name: true, isSample: true } },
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
      <div className="rounded-[2px] border border-line bg-surface p-6">
        <ReviewChipFilter
          tag={tag}
          sort={sort}
          basePath="/reviews"
          company={company}
          grouped
        />
        {selectedCompany?.name && (
          <p className="mt-4 text-[13px] leading-7 text-muted">
            شرکت: <span className="font-medium text-ink">{selectedCompany.name}</span>
          </p>
        )}
      </div>

      <ReviewResultsShell>
        {reviews.length === 0 ? (
          <div className="rounded-[2px] border border-line bg-surface p-10 text-center">
            <span aria-hidden="true" className="mx-auto mb-5 block h-[3px] w-14 rounded-[2px] bg-accent" />
            <p className="text-lg font-extrabold text-ink">تجربه‌ای با این فیلتر پیدا نشد</p>
            <p className="mt-2 text-[15px] leading-8 text-muted">
              فیلترها را پاک کن و همهٔ تجربه‌ها را ببین.
            </p>
            <Link
              href="/reviews"
              className="mt-5 inline-flex items-center justify-center rounded-[2px] bg-accent-solid px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-accent-deep dark:hover:bg-accent-hover"
            >
              پاک‌کردن فیلترها
            </Link>
          </div>
        ) : (
          <div>
            <div className="space-y-4">
              {visibleReviews.map((review) => (
                <article
                  key={review.id}
                  id={`review-${review.id}`}
                  className="block rounded-[2px] border border-line bg-surface p-5 transition-colors hover:border-accent scroll-mt-28"
                >
                  <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] leading-7 text-muted">
                    <span className="font-medium text-ink">
                      {review.isAnonymous
                        ? "کاربر ناشناس"
                        : review.user?.displayName || review.user?.publicId || "کاربر"}
                    </span>
                    <span aria-hidden="true">•</span>
                    <Link
                      href={`/company/${review.company.id}#review-${review.id}`}
                      className="font-medium text-ink hover:text-accent-deep"
                    >
                      {review.company.name}
                    </Link>
                    {review.company.isSample ? <SampleBadge /> : null}
                    {/* rumor/other بدون امتیاز است: هیچ نشانه‌ای نمایش داده نمی‌شود */}
                    {review.overallRating !== null && review.overallRating !== undefined && (
                      <>
                        <span aria-hidden="true">•</span>
                        <RatingBarDisplay value={review.overallRating} />
                      </>
                    )}
                    <span aria-hidden="true">•</span>
                    <span>{getTagLabel(review.tag)}</span>
                    <span aria-hidden="true">•</span>
                    <span>{new Date(review.createdAt).toLocaleDateString("fa-IR")}</span>
                    <span className="ms-auto">
                      <LikeButton
                        reviewId={review.id}
                        liked={likedIds.has(review.id)}
                        count={review._count.likes}
                      />
                    </span>
                  </div>
                  <p className="text-[17px] leading-[2.1] text-ink">{review.content}</p>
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

            <ReviewsPagination
              page={pageNum}
              totalPages={totalPages}
              hrefFor={pageQuery}
            />
          </div>
        )}
      </ReviewResultsShell>
    </Reveal>
  );
}

/** آمار بالای صفحه — دادهٔ پویا، باید داخل Suspense باشد تا prerender مسدود نشود */
async function ReviewsStats() {
  const [reviewCount, companyRows] = await Promise.all([
    prisma.review.count({ where: { status: "approved", parentId: null } }),
    prisma.review.findMany({
      where: { status: "approved", parentId: null },
      distinct: ["companyId"],
      select: { companyId: true },
    }),
  ]);
  const companyCount = companyRows.length;

  return (
    <p className="-mt-4 mb-8 text-[15px] leading-8 text-muted">
      {toPersianDigits(reviewCount)} تجربه از {toPersianDigits(companyCount)} شرکت
    </p>
  );
}

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  return (
    <InnerShell label="تازه‌ترین تجربه‌ها">
      <PageBack />
      <div className="page-container-content py-10">
        <SectionTitle
          level={1}
          className="ch-page-head"
          kicker="دفتر تجربه‌ها"
          title="تازه‌ترین تجربه‌ها"
          description="تجربهٔ واقعی آدم‌ها را قبل از مصاحبه یا شروع همکاری بخوان؛ هر تجربه پس از بررسی، همراه با امتیاز و پاسخ‌ها نمایش داده می‌شود."
        />

        <Suspense
          fallback={
            <p className="-mt-4 mb-8 text-[15px] leading-8 text-muted">در حال بارگذاری…</p>
          }
        >
          <ReviewsStats />
        </Suspense>

        <Suspense
          fallback={
            <div className="rounded-[2px] border border-line bg-surface p-8 text-muted">
              در حال بارگذاری تجربه‌ها...
            </div>
          }
        >
          <ReviewsList searchParams={searchParams} />
        </Suspense>
      </div>
    </InnerShell>
  );
}
