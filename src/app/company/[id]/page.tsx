import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import Link from "next/link";
import ReviewForm from "@/components/ReviewForm";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import Reveal from "@/components/motion/Reveal";
import CompanyTile from "@/components/CompanyTile";
import ReviewScroller from "@/components/ReviewScroller";
import LikeButton from "@/components/LikeButton";
import ReviewThread from "@/components/ReviewThread";
import ReviewChipFilter from "@/components/ReviewChipFilter";
import EmptyExperienceState from "@/components/EmptyExperienceState";
import SectionTitle from "@/components/SectionTitle";
import SampleBadge from "@/components/SampleBadge";
import { RatingBarDisplay } from "@/components/RatingBar";
import { getTagLabel, toPersianDigits } from "@/lib/utils";
import {
  instagramDisplayLabel,
  linkedinDisplayLabel,
  normalizeCompanyInstagram,
  normalizeCompanyLinkedin,
  normalizeCompanyWebsite,
} from "@/lib/company-links";
import { getReviewOrderBy } from "@/lib/review-filters";
import { scoreFromReviews } from "@/lib/company-score";
import InnerShell from "@/components/frame/InnerShell";
import PageBack from "@/components/PageBack";
import type { Metadata } from "next";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tag?: string; sort?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const company = await prisma.company.findUnique({
    where: { id },
    select: { name: true, nameEn: true, description: true },
  });
  if (!company) return { robots: { index: false } };
  const name = company.nameEn ? `${company.name} (${company.nameEn})` : company.name;
  const description =
    company.description?.trim() ||
    `تجربه‌های واقعی و ناشناس کارمندان از ${name} — تجربهٔ مصاحبه، محیط کار و فرهنگ سازمانی.`;
  return {
    title: `تجربه‌ها و امتیاز ${name}`,
    description,
    openGraph: {
      title: `تجربه‌ها و امتیاز ${name}`,
      description,
    },
  };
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
        // فیلتر دسته در حافظه اعمال می‌شود تا امتیاز تجمیعیِ پروفایل با تغییر
        // فیلتر صفحه عوض نشود (Design Brief §7: امتیاز باید قابل توضیح باشد).
        where: {
          status: "approved",
          parentId: null,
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
  // فیدِ نمایش‌داده‌شده با فیلتر دسته محدود می‌شود؛ اما امتیاز و شمارش کل
  // همیشه از کل تجربه‌های تأییدشده می‌آید.
  const visibleReviews = tag ? approvedReviews.filter((r) => r.tag === tag) : approvedReviews;

  const likedRows = userId
    ? await prisma.reviewLike.findMany({ where: { userId }, select: { reviewId: true } })
    : [];
  const likedIds = new Set(likedRows.map((row) => row.reviewId));

  // امتیاز تجمیعی فقط از تجربه‌های تأییدشدهٔ سطح‌بالا و امتیازدار محاسبه می‌شود.
  // محاسبه در src/lib/company-score.ts متمرکز است (وزن: همکاری ۳، مصاحبه ۱)
  // و در صورت کمبود داده، امتیاز نمایش داده نمی‌شود.
  const score = scoreFromReviews(approvedReviews);
  const workAvg = score.workAvg;
  const interviewAvg = score.interviewAvg;
  const overallScore = score.isSupported ? score.overallScore : null;

  /**
   * لینک‌های تماس از همان helper مشترک (`src/lib/company-links.ts`) ساخته
   * می‌شوند که در اعتبارسنجی هم استفاده می‌شود؛ بنابراین:
   * - `linkedin.com/company/aria-tech` دوباره‌شدن مسیر نمی‌گیرد،
   * - `@handle` و اسلاگ خام درست به آدرس واقعی تبدیل می‌شوند،
   * - مقادیر ناامن (`javascript:`/`data:`) اصلاً به `href` تبدیل نمی‌شوند.
   */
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
          href: normalizeCompanyWebsite(company.website),
        }
      : null,
    company.instagram
      ? {
          kind: "instagram" as const,
          label: "اینستاگرام",
          value: instagramDisplayLabel(company.instagram) ?? company.instagram,
          href: normalizeCompanyInstagram(company.instagram),
        }
      : null,
    company.linkedin
      ? {
          kind: "linkedin" as const,
          label: "لینکدین",
          value: linkedinDisplayLabel(company.linkedin) ?? company.linkedin,
          href: normalizeCompanyLinkedin(company.linkedin),
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  const loginHref = `/login?callbackUrl=${encodeURIComponent(`/company/${company.id}`)}`;

  return (
    <>
      {/* اسکرول + هایلایت نظر وقتی با #review-<id> وارد صفحه شده‌ایم */}
      <ReviewScroller />

      <nav aria-label="مسیر صفحه" className="mb-4 flex flex-wrap items-center gap-2 text-[13px] leading-7 text-muted">
        <Link href="/" className="transition-colors hover:text-accent-deep">
          خانه
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/ranking" className="transition-colors hover:text-accent-deep">
          شرکت‌ها
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-ink">{company.name}</span>
      </nav>

      <Reveal>
      <div className="ch-page-head mb-8 border border-line bg-surface p-6">
        <h1 className="mb-2 flex flex-wrap items-center gap-3 font-vazirmatn text-3xl font-extrabold text-ink">
          <span>{company.name}</span>
          {company.isSample ? <SampleBadge /> : null}
          {company.nameEn && (
            <span className="text-lg font-normal text-muted font-vazirmatn">
              ({company.nameEn})
            </span>
          )}
        </h1>
        <p className="text-[15px] leading-8 text-muted">
          {toPersianDigits(approvedReviews.length)} تجربهٔ تأییدشده
          {company.isSample ? " — داده‌های این شرکت نمایشی است و تأییدنشده." : ""}
        </p>

        {score.isSupported && (overallScore !== null || interviewAvg !== null || workAvg !== null) && (
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {overallScore !== null && (
              <div className="rounded-[2px] border border-line bg-paper p-4">
                <span className="block text-[11px] font-medium text-muted">امتیاز کل</span>
                <span className="mt-1 block font-black text-2xl text-ink">
                  {toPersianDigits(overallScore.toFixed(1))}
                </span>
                <RatingBarDisplay value={overallScore} decimalPlaces={1} className="mt-2" />
                <span className="mt-2 block text-[11px] leading-5 text-muted">
                  بر پایهٔ {toPersianDigits(score.ratedCount)} تجربهٔ امتیازدار
                </span>
              </div>
            )}
            {interviewAvg !== null && (
              <div className="rounded-[2px] border border-line bg-paper p-4">
                <span className="block text-[11px] font-medium text-muted">امتیاز مصاحبه</span>
                <span className="mt-1 block font-black text-2xl text-ink">
                  {toPersianDigits(interviewAvg.toFixed(1))}
                </span>
                <RatingBarDisplay value={interviewAvg} decimalPlaces={1} className="mt-2" />
                <span className="mt-2 block text-[11px] leading-5 text-muted">
                  بر پایهٔ {toPersianDigits(score.interviewCount)} تجربه
                </span>
              </div>
            )}
            {workAvg !== null && (
              <div className="rounded-[2px] border border-line bg-paper p-4">
                <span className="block text-[11px] font-medium text-muted">امتیاز همکاری</span>
                <span className="mt-1 block font-black text-2xl text-ink">
                  {toPersianDigits(workAvg.toFixed(1))}
                </span>
                <RatingBarDisplay value={workAvg} decimalPlaces={1} className="mt-2" />
                <span className="mt-2 block text-[11px] leading-5 text-muted">
                  بر پایهٔ {toPersianDigits(score.workCount)} تجربه
                </span>
              </div>
            )}
          </div>
        )}
        {score.ratedCount > 0 && !score.isSupported && (
          <p className="mt-4 text-[13px] leading-7 text-muted">
            برای این شرکت {toPersianDigits(score.ratedCount)} تجربهٔ امتیازدار ثبت شده است.
            تا وقتی تعداد تجربه‌های امتیازدار به {toPersianDigits(3)} یا بیشتر برسد، میانگین
            امتیاز نشان داده نمی‌شود تا بر پایهٔ چند تجربه، عددی قطعی به نظر نرسد.
          </p>
        )}
      </div>
      </Reveal>

      <Reveal>
      <div className="grid gap-6 mb-8 md:grid-cols-3">
        <Card className={`p-6 shadow-sm ${contactItems.length > 0 ? "md:col-span-2" : "md:col-span-3"}`}>
          <h2 className="mb-3 text-lg font-bold text-ink">
            دربارهٔ {company.name}
          </h2>
          <p className="text-[15px] leading-8 text-muted">
            {company.description ||
              "هنوز توضیحی برای این شرکت ثبت نشده است. اگر تجربه‌ای از این مجموعه داری، تجربه‌ات را بنویس تا دیگران هم آگاهانه انتخاب کنند."}
          </p>
        </Card>

        {contactItems.length > 0 && (
          <Card className="p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-ink">
              اطلاعات تماس
            </h2>
            <ul className="space-y-3 text-[14px] leading-8 text-muted">
              {contactItems.map((item) => (
                <li key={item.kind} className="flex items-start gap-2">
                  <ContactIcon kind={item.kind} />
                  <span className="font-medium text-ink">{item.label}:</span>
                  {item.href ? (
                    <a
                      href={item.href}
                      target={item.kind === "phone" ? undefined : "_blank"}
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center text-accent-deep hover:underline break-all"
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
        )}
      </div>
      </Reveal>

      <Reveal>
      <Card id="ثبت-تجربه" className="mb-8 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-ink">
            ثبت تجربه
          </h2>
          {isAuthenticated && (
            <Dialog>
              <DialogTrigger asChild>
                <Button className="hover:bg-accent hover:border-accent">ثبت تجربه</Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] overflow-y-auto bg-paper text-ink sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="text-ink">ثبت تجربه</DialogTitle>
                </DialogHeader>
                <ReviewForm companyId={company.id} />
              </DialogContent>
            </Dialog>
          )}
        </div>

        {!isAuthenticated && (
          <div className="mt-4 flex flex-col items-start gap-4 rounded-[2px] border border-line bg-surface-2 p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[15px] leading-8 text-ink">
              تجربهٔ واقعی‌ات از {company.name} برای نفر بعدی ارزشمند است. با یک حساب
              رایگان بنویس و ناشناس بمان.
            </p>
            <Button asChild className="hover:bg-accent hover:border-accent">
              <Link href={loginHref}>ورود / ثبت‌نام</Link>
            </Button>
          </div>
        )}
      </Card>
      </Reveal>

      <Reveal>
          <section className="mb-8" aria-labelledby="other-companies-title">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <div className="font-vazirmatn text-[12px] font-bold tracking-[1.5px] text-accent-deep">
                  گزینه‌های دیگر
                </div>
                <h2 id="other-companies-title" className="mt-2 text-2xl font-extrabold text-ink">
                  شرکت‌های دیگر
                </h2>
              </div>
            </div>
            <div className="company-tile-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7">
              {relatedCompanies.map((relatedCompany) => {
                const relatedScore = scoreFromReviews(relatedCompany.reviews);

                return (
                  <CompanyTile
                    key={relatedCompany.id}
                    company={relatedCompany}
                    overallScore={relatedScore.isSupported ? relatedScore.overallScore : null}
                    interviewScore={
                      relatedScore.isSupported ? relatedScore.interviewAvg : null
                    }
                    workScore={relatedScore.isSupported ? relatedScore.workAvg : null}
                    ratedCount={relatedScore.ratedCount}
                  />
                );
              })}
              {relatedCompanies.length < 3 && (
                <div
                  className={`flex flex-col items-center justify-center gap-2 rounded-[2px] border border-dashed border-line bg-surface-2 p-4 text-center ${
                    relatedCompanies.length === 0 ? "md:col-span-3" : "aspect-[1/3]"
                  }`}
                >
                  <span className="text-[13px] font-bold text-ink">هنوز شرکت جدیدی ثبت نشده</span>
                  <span className="text-[12px] leading-7 text-muted">
                    با ثبت اولین تجربه، اینجا پرتر می‌شود.
                  </span>
                </div>
              )}
            </div>
          </section>
        </Reveal>

      <Reveal>
      <Card className="mb-8 p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <SectionTitle
            level={2}
            kicker="دفتر تجربه‌ها"
            title="تجربه‌ها"
            className="mb-0"
          />
          <ReviewChipFilter
            tag={tag}
            sort={sort}
            basePath={`/company/${company.id}`}
          />
        </div>

        {visibleReviews.length === 0 ? (
          approvedReviews.length > 0 ? (
            // حالت «فیلتر نتیجه‌ای ندارد» — متفاوت از «هنوز تجربه‌ای ثبت نشده»
            <div className="rounded-[2px] border border-line bg-paper px-6 py-12 text-center">
              <span
                aria-hidden="true"
                className="mx-auto mb-5 block h-[3px] w-14 rounded-[2px] bg-accent"
              />
              <h3 className="text-xl font-extrabold tracking-tight text-ink">
                با این فیلتر تجربه‌ای پیدا نشد
              </h3>
              <p className="mx-auto mt-3 max-w-md text-[15px] leading-8 text-muted">
                برای این شرکت {toPersianDigits(approvedReviews.length)} تجربهٔ
                تأییدشده وجود دارد، اما هیچ‌کدام با فیلتر انتخابی هم‌خوان
                نیست.
              </p>
              <div className="mt-6 flex justify-center">
                <Link
                  href={`/company/${company.id}`}
                  className="inline-flex items-center justify-center rounded-[2px] bg-accent-solid px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-accent-deep dark:hover:bg-accent-hover"
                >
                  پاک‌کردن فیلترها
                </Link>
              </div>
            </div>
          ) : (
            <EmptyExperienceState
              companyName={company.name}
              isAuthenticated={isAuthenticated}
              loginHref={loginHref}
              action={
                isAuthenticated ? (
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button className="hover:bg-accent hover:border-accent">
                        ثبت تجربه
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-h-[90vh] overflow-y-auto bg-card text-card-foreground sm:max-w-lg">
                      <DialogHeader>
                        <DialogTitle className="text-ink">ثبت تجربه</DialogTitle>
                      </DialogHeader>
                      <ReviewForm companyId={company.id} />
                    </DialogContent>
                  </Dialog>
                ) : undefined
              }
            />
          )
        ) : (
          <div className="space-y-4">
            {visibleReviews.map((review) => (
              <div
                key={review.id}
                id={`review-${review.id}`}
                className="rounded-[2px] border bg-paper p-4 scroll-mt-28"
              >
                <div className="mb-2 flex items-center gap-3 text-[13px] leading-7 text-muted">
                  <span className="font-medium text-ink">
                    {review.isAnonymous
                      ? "کاربر ناشناس"
                      : review.user?.displayName || review.user?.publicId || "کاربر"}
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
                <p className="text-[17px] leading-[2.1] text-ink">{review.content}</p>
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
    <InnerShell label="صفحهٔ شرکت">
      <PageBack />
      <div className="page-container-content py-10">
        <Suspense fallback={<div className="text-muted">در حال بارگذاری اطلاعات شرکت...</div>}>
          <CompanyContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </InnerShell>
  );
}
