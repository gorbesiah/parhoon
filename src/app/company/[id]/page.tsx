import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import Link from "next/link";
import ReviewForm from "@/components/ReviewForm";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { NumberTicker } from "@/components/ui/number-ticker";
import Reveal from "@/components/motion/Reveal";
import CompanyLogo from "@/components/CompanyLogo";
import CompanyTile from "@/components/CompanyTile";
import ReviewScroller from "@/components/ReviewScroller";
import LikeButton from "@/components/LikeButton";
import ReviewThread from "@/components/ReviewThread";
import ReviewChipFilter from "@/components/ReviewChipFilter";
import { RatingBarDisplay } from "@/components/RatingBar";
import { getTagLabel } from "@/lib/utils";
import { getReviewOrderBy } from "@/lib/review-filters";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tag?: string; sort?: string }>;
};

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function normalizeUrl(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

function normalizeSocial(value: string, host: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${host}/${value.replace(/^@/, "")}`;
}

function ContactIcon({ kind }: { kind: "address" | "phone" | "website" | "instagram" | "linkedin" }) {
  const common = {
    className: "h-4 w-4 shrink-0 text-accent-deep",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  if (kind === "address") {
    return (
      <svg {...common}>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    );
  }
  if (kind === "phone") {
    return (
      <svg {...common}>
        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2.1Z" />
      </svg>
    );
  }
  if (kind === "website") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
      </svg>
    );
  }
  if (kind === "instagram") {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17.5 6.5h.01" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M16 8a6 6 0 0 1 6 6v6h-4v-6a2 2 0 0 0-4 0v6h-4v-6a6 6 0 0 1 6-6Z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

async function CompanyContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tag?: string; sort?: string }>;
}) {
  const { id } = await params;
  const { tag, sort } = await searchParams;
  const userId = await getSession();
  const isAuthenticated = Boolean(userId);

  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      reviews: {
        where: {
          status: "approved",
          parentId: null,
          ...(tag ? { tag } : {}),
        },
        orderBy: getReviewOrderBy(sort),
        select: {
          id: true,
          content: true,
          tag: true,
          isAnonymous: true,
          overallRating: true,
          user: {
            select: { displayName: true, publicId: true },
          },
          replies: {
            where: { status: "approved" },
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              content: true,
              isAnonymous: true,
              user: {
                select: { displayName: true, publicId: true },
              },
            },
          },
          _count: { select: { likes: true } },
        },
      },
    },
  });

  if (!company) {
    notFound();
  }

  const relatedCompanies = await prisma.company.findMany({
    where: { isActive: true, id: { not: id } },
    include: {
      reviews: {
        where: { status: "approved", parentId: null },
        select: { tag: true, overallRating: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 7,
  });

  const approvedReviews = company.reviews;

  const likedRows = userId
    ? await prisma.reviewLike.findMany({ where: { userId }, select: { reviewId: true } })
    : [];
  const likedIds = new Set(likedRows.map((row) => row.reviewId));

  // میانگین امتیاز همکاری و مصاحبه فقط از دیدگاه‌های سطح‌بالا محاسبه می‌شود.
  const workReviews = approvedReviews.filter(
    (r) => r.tag === "work" && r.overallRating != null,
  );
  const interviewReviews = approvedReviews.filter(
    (r) => r.tag === "interview" && r.overallRating != null,
  );

  const workAvg = average(workReviews.map((r) => r.overallRating as number));
  const interviewAvg = average(interviewReviews.map((r) => r.overallRating as number));

  const contactItems = [
    company.address
      ? { kind: "address" as const, label: "آدرس", value: company.address, href: null }
      : null,
    company.phone
      ? { kind: "phone" as const, label: "تلفن", value: company.phone, href: `tel:${company.phone}` }
      : null,
    company.website
      ? {
          kind: "website" as const,
          label: "وبسایت",
          value: company.website,
          href: normalizeUrl(company.website),
        }
      : null,
    company.instagram
      ? {
          kind: "instagram" as const,
          label: "اینستاگرام",
          value: company.instagram,
          href: normalizeSocial(company.instagram, "instagram.com"),
        }
      : null,
    company.linkedin
      ? {
          kind: "linkedin" as const,
          label: "لینکدین",
          value: company.linkedin,
          href: normalizeSocial(company.linkedin, "linkedin.com/company"),
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  const loginHref = `/login?callbackUrl=${encodeURIComponent(`/company/${company.id}`)}`;

  return (
    <>
      {/* اسکرول + هایلایت نظر وقتی با #review-<id> وارد صفحه شده‌ایم */}
      <ReviewScroller />
      <Reveal>
      <div className="bg-white border border-line rounded-[2px] p-6 mb-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start gap-4">
          <div className="flex-1">
            {/* جایگاه لوگو همیشه رزرو است؛ بدون لوگو، placeholder نمایش داده می‌شود */}
            <div className="mb-3">
              <CompanyLogo
                src={company.logoUrl ?? "/uploads/companies/placeholder.svg"}
                name={company.name}
                mono
              />
            </div>
            <h1 className="text-3xl font-extrabold text-ink mb-2 font-vazirmatn">
              {company.name}
              {company.nameEn && (
                <span className="ms-3 text-lg font-normal text-muted font-vazirmatn">
                  ({company.nameEn})
                </span>
              )}
            </h1>
            {company.description && (
              <p className="text-muted mb-4 font-vazirmatn">
                {company.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-sm text-muted font-vazirmatn">
              {interviewAvg !== null && (
                <div className="flex flex-col gap-1">
                  <span className="font-medium text-ink">امتیاز مصاحبه</span>
                  <RatingBarDisplay value={interviewAvg} decimalPlaces={1} />
                </div>
              )}
              {workAvg !== null && (
                <div className="flex flex-col gap-1">
                  <span className="font-medium text-ink">امتیاز همکاری</span>
                  <RatingBarDisplay value={workAvg} decimalPlaces={1} />
                </div>
              )}
              <div className="flex flex-col gap-1">
                <span className="font-medium text-ink">تعداد دیدگاه‌ها</span>
                <span>
                  <NumberTicker
                    value={approvedReviews.length}
                    delay={0.16}
                    className="text-inherit font-medium"
                  />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      </Reveal>

      <Reveal>
      <Card className="p-6 shadow-sm mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-ink font-vazirmatn">
            ثبت نظر
          </h2>
          {isAuthenticated && (
            <Dialog>
              <DialogTrigger asChild>
                <Button className="hover:bg-accent">ثبت تجربه</Button>
              </DialogTrigger>
              <DialogContent className="bg-paper text-ink font-vazirmatn max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="text-ink">ثبت نظر</DialogTitle>
                </DialogHeader>
                <ReviewForm companyId={company.id} />
              </DialogContent>
            </Dialog>
          )}
        </div>

        {!isAuthenticated && (
          <div className="bg-surface-2 border border-line rounded-[2px] p-6 text-center">
            <p className="text-ink mb-4 font-vazirmatn">
              برای ثبت نظر باید <Link href={loginHref} className="font-medium underline hover:text-accent">ورود کنید</Link> یا <Link href={`/login?callbackUrl=/company/${company.id}&mode=register`} className="font-medium underline hover:text-accent">ثبت‌نام کنید</Link>.
            </p>
          </div>
        )}
      </Card>
      </Reveal>

      {contactItems.length > 0 && (
        <Reveal>
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card className="p-6 shadow-sm">
            <h2 className="text-lg font-bold text-ink mb-4 font-vazirmatn">
              اطلاعات تماس
            </h2>
            <ul className="space-y-3 text-muted text-sm font-vazirmatn">
              {contactItems.map((item) => (
                <li key={item.kind} className="flex items-start gap-2">
                  <ContactIcon kind={item.kind} />
                  <span className="font-medium text-ink">{item.label}:</span>
                  {item.href ? (
                    <a
                      href={item.href}
                      target={item.kind === "phone" ? undefined : "_blank"}
                      rel="noopener noreferrer"
                      className="text-accent-deep hover:underline break-all"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <span className="break-all">{item.value}</span>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
        </Reveal>
      )}

      {relatedCompanies.length > 0 && (
        <Reveal>
          <section className="mb-8" aria-labelledby="other-companies-title">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent-deep">
                  گزینه‌های دیگر
                </div>
                <h2 id="other-companies-title" className="mt-2 text-2xl font-extrabold text-ink">
                  شرکت‌های دیگر
                </h2>
              </div>
            </div>
            <div className="company-tile-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7">
              {relatedCompanies.map((relatedCompany) => {
                const rated = relatedCompany.reviews.filter(
                  (review) =>
                    review.overallRating !== null && review.overallRating !== undefined,
                );
                const overallScore = average(
                  rated.map((review) => review.overallRating as number),
                );
                const interviewScore = average(
                  rated
                    .filter((review) => review.tag === "interview")
                    .map((review) => review.overallRating as number),
                );
                const workScore = average(
                  rated
                    .filter((review) => review.tag === "work")
                    .map((review) => review.overallRating as number),
                );

                return (
                  <CompanyTile
                    key={relatedCompany.id}
                    company={relatedCompany}
                    overallScore={overallScore}
                    interviewScore={interviewScore}
                    workScore={workScore}
                    ratedCount={rated.length}
                  />
                );
              })}
            </div>
          </section>
        </Reveal>
      )}

      <Reveal>
      <Card className="p-6 shadow-sm mb-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-xl font-bold text-ink font-vazirmatn">
            دیدگاه‌ها
          </h2>
          <ReviewChipFilter
            tag={tag}
            sort={sort}
            basePath={`/company/${company.id}`}
          />
        </div>

        {approvedReviews.length === 0 ? (
          <p className="text-muted text-sm font-vazirmatn">
            هنوز نظری برای این شرکت ثبت نشده است.
          </p>
        ) : (
          <div className="space-y-4">
            {approvedReviews.map((review) => (
              <div
                key={review.id}
                id={`review-${review.id}`}
                className="bg-paper border rounded-[2px] p-4 font-vazirmatn scroll-mt-28"
              >
                <div className="flex items-center gap-3 mb-2 text-sm text-muted">
                  <span className="font-medium text-ink">
                    {review.isAnonymous
                      ? "کاربر ناشناس"
                      : review.user?.publicId || "کاربر"}
                  </span>
                  <span className="text-muted">•</span>
                  <span>{getTagLabel(review.tag)}</span>
                  <span className="ms-auto">
                    <LikeButton
                      reviewId={review.id}
                      liked={likedIds.has(review.id)}
                      count={review._count.likes}
                    />
                  </span>
                </div>
                {/* rumor/other بدون امتیاز است: هیچ نشانه‌ای نمایش داده نمی‌شود */}
                {review.overallRating !== null && (
                  <div className="mb-2">
                    <RatingBarDisplay value={review.overallRating} />
                  </div>
                )}
                <p className="text-ink text-base">{review.content}</p>
                <ReviewThread
                  parentId={review.id}
                  replies={review.replies}
                  isAuthenticated={isAuthenticated}
                  loginHref={loginHref}
                />
              </div>
            ))}
          </div>
        )}
      </Card>
      </Reveal>
    </>
  );
}

export default function CompanyPage({ params, searchParams }: Props) {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <Suspense fallback={<div className="text-muted">در حال بارگذاری اطلاعات شرکت...</div>}>
          <CompanyContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
