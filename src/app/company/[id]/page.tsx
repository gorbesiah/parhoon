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
import { RatingBarDisplay } from "@/components/RatingBar";
import { getTagLabel } from "@/lib/utils";

type Props = {
  params: Promise<{ id: string }>;
};

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

async function CompanyContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getSession();
  const isAuthenticated = Boolean(userId);
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      reviews: {
        where: { status: "approved" },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          content: true,
          tag: true,
          isAnonymous: true,
          overallRating: true,
          user: {
            select: { displayName: true, publicId: true },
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
        where: { status: "approved" },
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

  // Calculate average overallRating for work and interview separately
  const workReviews = approvedReviews.filter(
    (r) => r.tag === "work" && r.overallRating != null,
  );
  const interviewReviews = approvedReviews.filter(
    (r) => r.tag === "interview" && r.overallRating != null,
  );

  const workAvg =
    workReviews.length > 0
      ? workReviews.reduce(
          (acc: number, r) => acc + (r.overallRating ?? 0),
          0,
        ) / workReviews.length
      : (null as number | null);
  const interviewAvg =
    interviewReviews.length > 0
      ? interviewReviews.reduce(
          (acc: number, r) => acc + (r.overallRating ?? 0),
          0,
        ) / interviewReviews.length
      : (null as number | null);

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
                src={company.logoUrl ?? "/uploads/companies/placeholder.png"}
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
            <div className="flex items-center gap-4 text-sm text-muted font-vazirmatn">
              <div className="flex items-center gap-1">
                <span className="font-medium">امتیاز مصاحبه:</span>
                <span>
                  {interviewAvg !== null ? (
                    <>
                      <NumberTicker
                        value={Math.round(interviewAvg)}
                        delay={0}
                        className="text-inherit font-medium"
                      />{" "}
                      از ۵
                    </>
                  ) : "هنوز امتیازی ثبت نشده"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-medium">امتیاز همکاری:</span>
                <span>
                  {workAvg !== null ? (
                    <>
                      <NumberTicker
                        value={Math.round(workAvg)}
                        delay={0.08}
                        className="text-inherit font-medium"
                      />{" "}
                      از ۵
                    </>
                  ) : "هنوز امتیازی ثبت نشده"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-medium">تعداد نظرات:</span>
                <NumberTicker
                  value={company.reviews.length}
                  delay={0.16}
                  className="text-inherit font-medium"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      </Reveal>

      <Reveal>
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Card className="p-6 shadow-sm">
          <h2 className="text-lg font-bold text-ink mb-4 font-vazirmatn">
            اطلاعات تماس
          </h2>
          <ul className="space-y-2 text-muted text-sm font-vazirmatn">
            <li>
              <span className="font-medium text-ink">آدرس:</span>{" "}
              {company.address || "-"}
            </li>
            <li>
              <span className="font-medium text-ink">تلفن:</span>{" "}
              {company.phone || "-"}
            </li>
            <li>
              <span className="font-medium text-ink">وبسایت:</span>{" "}
              {company.website ? (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-deep hover:underline"
                >
                  {company.website}
                </a>
              ) : ("-")}
            </li>
            <li>
              <span className="font-medium text-ink">اینستاگرام:</span>{" "}
              {company.instagram || "-"}
            </li>
            <li>
              <span className="font-medium text-ink">لینکدین:</span>{" "}
              {company.linkedin || "-"}
            </li>
          </ul>
        </Card>
      </div>
      </Reveal>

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
        <h2 className="text-xl font-bold text-ink mb-6 font-vazirmatn">
          نظرات تأییدشده
        </h2>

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
              </div>
            ))}
          </div>
        )}
      </Card>
      </Reveal>

      <Reveal>
      <Card className="p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-ink font-vazirmatn">
            ثبت نظر جدید
          </h2>
          {isAuthenticated && (
            <Dialog>
              <DialogTrigger asChild>
                <Button className="hover:bg-accent">ثبت تجربه</Button>
              </DialogTrigger>
              <DialogContent className="bg-paper text-ink font-vazirmatn max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="text-ink">ثبت نظر جدید</DialogTitle>
                </DialogHeader>
                <ReviewForm companyId={company.id} />
              </DialogContent>
            </Dialog>
          )}
        </div>

        {!isAuthenticated && (
          <div className="bg-surface-2 border border-line rounded-[2px] p-6 text-center">
            <p className="text-ink mb-4 font-vazirmatn">
              برای ثبت نظر باید <Link href={`/login?callbackUrl=/company/${company.id}`} className="font-medium underline hover:text-accent">ورود کنید</Link> یا <Link href={`/login?callbackUrl=/company/${company.id}&mode=register`} className="font-medium underline hover:text-accent">ثبت‌نام کنید</Link>.
            </p>
          </div>
        )}
      </Card>
      </Reveal>
    </>
  );
}

export default function CompanyPage({ params }: Props) {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <Suspense fallback={<div className="text-muted">در حال بارگذاری اطلاعات شرکت...</div>}>
          <CompanyContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

