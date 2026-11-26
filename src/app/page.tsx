import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate, getTagLabel, toPersianDigits } from "@/lib/utils";
import HeroSection from "@/components/HeroSection";
import CompanyTile from "@/components/CompanyTile";
import Reveal from "@/components/motion/Reveal";
import { BentoGrid } from "@/components/ui/bento-grid";
import { Marquee } from "@/components/ui/marquee";
import { ShineBorder } from "@/components/ui/shine-border";
import { RatingBarDisplay } from "@/components/RatingBar";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Button } from "@/components/ui/button";
import LikeButton from "@/components/LikeButton";
import ReviewThread from "@/components/ReviewThread";
import { getReviewWhere, getReviewOrderBy } from "@/lib/review-filters";
import { getSession } from "@/lib/session";

interface HomePageProps {
  searchParams: Promise<{ q?: string }>;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

async function ReviewTickerSection() {
  const reviews = await prisma.review.findMany({
    where: { status: "approved", parentId: null, overallRating: { not: null } },
    include: { company: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  if (reviews.length === 0) {
    return null;
  }

  return (
    <section aria-label="آخرین امتیازها" className="bg-surface-2 border-b border-line py-[14px] overflow-hidden">
      <Marquee pauseOnHover aria-label="آخرین امتیازها" className="[--gap:2.5rem]">
        {reviews.map((review) => (
          <Link
            key={review.id}
            href={`/company/${review.company.id}#review-${review.id}`}
            className="flex items-center gap-2 text-[11px] font-medium text-muted whitespace-nowrap font-vazirmatn hover:text-ink"
          >
            <span className="text-ink font-bold">{review.company.name}</span>
            <span aria-hidden="true" className="text-accent-deep">◆</span>
            <span className="max-w-[320px] truncate">«{review.content}»</span>
            <span aria-hidden="true" className="text-accent-deep">◆</span>
            <span className="text-accent-deep font-bold">
              {toPersianDigits(review.overallRating)} از ۵
            </span>
          </Link>
        ))}
      </Marquee>
    </section>
  );
}

async function CompaniesSection() {
  const companies = await prisma.company.findMany({
    where: { isActive: true },
    include: {
      reviews: {
        where: { status: "approved" },
        select: { tag: true, overallRating: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 14,
  });

  if (companies.length === 0) {
    return null;
  }

  return (
    <section id="companies" className="bg-inkbg text-on-dark relative overflow-hidden py-[76px] pb-[82px]">
      <div className="absolute inset-0 opacity-[0.18] pointer-events-none" aria-hidden="true" />
      <div className="relative z-10 page-container">
        <div className="flex flex-col md:flex-row justify-between items-end gap-[20px] mb-[30px]">
          <div>
            <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-orange">
              01 / انتخاب جامعه
            </div>
            <h2 className="font-black text-[clamp(34px,5vw,66px)] leading-[1.05] tracking[-.06em] mt-[10px] text-on-dark">
              شرکت‌های <br /> پُرگفت‌وگو
            </h2>
            <p className="section-desc text-muted text-[12px] leading-[2] max-w-[330px] mt-[4px]">
              روی هر خانه برو تا امتیاز مصاحبه و همکاری آن شرکت را ببینی. لوگوها
              عمداً مونو و کم‌رنگ‌اند؛ با حرکت نشانگر، جزئیات جان می‌گیرند.
            </p>
          </div>
        </div>
        <Reveal className="company-grid company-tile-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7">
          {companies.map((company, idx) => {
            const bg = idx % 3 === 0 ? "#e7dfd2" : idx % 3 === 1 ? "#d4c8b8" : "#b8aa96";
            const rated = company.reviews.filter(
              (review) => review.overallRating !== null && review.overallRating !== undefined,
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
                key={company.id}
                company={company}
                overallScore={overallScore}
                interviewScore={interviewScore}
                workScore={workScore}
                ratedCount={rated.length}
                background={bg}
              />
            );
          })}
        </Reveal>
        <div className="section-foot flex justify-between items-center mt-[25px] text-[11px] text-muted">
          <span>نمونه اولیه چینه · نام شرکت‌ها برای نمایش چیدمان‌اند</span>
          <Link
            href="/ranking"
            className="text-accent-deep font-bold border-b border-current pb-[4px] hover:opacity-80"
          >
            دیدن همه شرکت‌ها ↗
          </Link>
        </div>
      </div>
    </section>
  );
}

async function LatestReviewsSection() {
  const where = getReviewWhere({});
  const userId = await getSession();

  const [reviews, total, likedRows] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        company: { select: { id: true, name: true } },
        user: { select: { publicId: true } },
        replies: {
          where: { status: "approved" },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            content: true,
            isAnonymous: true,
            user: { select: { publicId: true } },
          },
        },
        _count: { select: { likes: true } },
      },
      orderBy: getReviewOrderBy(),
      take: 12,
    }),
    prisma.review.count({ where }),
    userId
      ? prisma.reviewLike.findMany({ where: { userId }, select: { reviewId: true } })
      : Promise.resolve([]),
  ]);
  const likedIds = new Set(likedRows.map((row) => row.reviewId));

  if (total === 0) {
    return null;
  }

  return (
    <section id="latest" className="bg-paper py-[78px]">
      <div className="page-container">
        <Reveal>
          <div className="flex flex-col md:flex-row justify-between items-end gap-[20px] mb-[30px]">
            <div>
              <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent-deep">
                02 / از دل تجربه‌ها
              </div>
              <h2 className="font-black text-[clamp(34px,5vw,66px)] leading-[1.05] tracking[-.06em] mt-[10px] text-ink">
                تازه‌ترین <br /> روایت‌ها
              </h2>
            </div>
          </div>
          <div className="review-list border-t-[2px] border-ink">
            {reviews.map((review) => {
              const tags =
                review.tag === "work"
                  ? ["تجربه همکاری"]
                  : review.tag === "interview"
                  ? ["تجربه مصاحبه"]
                  : review.tag === "rumor"
                  ? ["شنیده‌ها"]
                  : ["سایر"];
              return (
                <article
                  key={review.id}
                  id={`review-${review.id}`}
                  className="review grid grid-cols-1 md:grid-cols-[1fr_150px] gap-[14px] md:gap-[22px] py-[25px] border-b border-line items-start hover:bg-surface-2 transition-colors scroll-mt-28"
                >
                  <div>
                    <Link
                      href={`/company/${review.company.id}#review-${review.id}`}
                      className="review-company font-bold text-[11px] mb-[8px] text-ink hover:text-accent-deep"
                    >
                      {review.company.name}
                    </Link>
                    <h3 className="review-title font-black text-[22px] leading-none tracking[-0.8px] mb-[7px] text-ink">
                      {review.content.slice(0, 60)}{review.content.length > 60 ? "…" : ""}
                    </h3>
                    <div className="tags flex gap-[6px] flex-wrap mt-[12px]">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="tag border border-line px-[8px] py-[4px] text-[9px]"
                        >
                          {t}
                        </span>
                      ))}
                      {review.overallRating !== null && review.overallRating !== undefined && (
                        <RatingBarDisplay value={review.overallRating} className="mt-[2px]" />
                      )}
                    </div>
                    <ReviewThread
                      parentId={review.id}
                      replies={review.replies}
                      isAuthenticated={Boolean(userId)}
                      loginHref={`/login?callbackUrl=${encodeURIComponent(
                        `/company/${review.company.id}#review-${review.id}`,
                      )}`}
                    />
                  </div>
                  <div className="review-meta text-start text-[10px] text-muted leading-[2]">
                    ثبت: {formatDate(review.createdAt) ?? "—"}<br />
                    {getTagLabel(review.tag)}
                    <div className="mt-[8px]">
                      <LikeButton
                        reviewId={review.id}
                        liked={likedIds.has(review.id)}
                        count={review._count.likes}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <div style={{ textAlign: "center", marginTop: "32px" }}>
            <Link href="/reviews" className="top-action inline-block">
              مشاهده همه روایت‌ها ↗
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

async function AboutSection() {
  const [companyCount, reviewCount, firstCompany] = await Promise.all([
    prisma.company.count({ where: { isActive: true } }),
    prisma.review.count({ where: { status: "approved", parentId: null } }),
    prisma.company.findFirst({
      where: {
        isActive: true,
        reviews: { some: { status: "approved", parentId: null } },
      },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    }),
  ]);

  const steps = [
    { title: "تجربه‌ات را بنویس", hint: "مصاحبه، همکاری یا هر نکته‌ای که مهم بوده" },
    { title: "ناشناس بمان", hint: "هویتت در فضای عمومی دیده نمی‌شود" },
    { title: "ما بررسی می‌کنیم", hint: "هر روایت پیش از انتشار خوانده می‌شود" },
    { title: "به رتبه‌بندی کمک می‌کنی", hint: "امتیازها از همین تجربه‌های واقعی می‌آیند" },
  ];

  const reviewHref = firstCompany ? `/company/${firstCompany.id}` : "/login";

  return (
    <section id="about" className="about bg-surface-2 py-[70px]">
      <div className="page-container">
        <Reveal>
          <BentoGrid className="grid-cols-1 md:grid-cols-3 auto-rows-[minmax(180px,auto)] gap-[14px]">
            {/* ۱ — داستان برند */}
            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-white p-[26px] md:col-span-2">
              <ShineBorder
                shineColor="var(--accent)"
                borderWidth={1}
                duration={14}
                className="opacity-0 group-hover:opacity-30 transition-opacity duration-300"
              />
              <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent-deep">
                ۰۳ / دربارهٔ چینه
              </div>
              <div className="about-big font-black text-[clamp(32px,5vw,56px)] leading-[1.05] tracking-[-.05em] text-ink mt-[10px]">
                شفاف‌تر انتخاب کن.
              </div>
              <p className="mt-4 max-w-xl text-[14px] leading-[2.1] text-muted">
                پشت نام شرکت‌ها چه می‌گذرد؟ قبل از مصاحبه یا شروع کار، تجربهٔ کسی را
                بخوان که قبلاً آنجا بوده. بی‌نام، امن، واقعی.
              </p>
            </div>

            {/* ۲ — چطور کار می‌کند */}
            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-white p-[26px]">
              <h3 className="font-black text-[16px] text-ink">چطور کار می‌کند</h3>
              <ol className="mt-4 space-y-3">
                {steps.map((step, index) => (
                  <li
                    key={step.title}
                    className={`flex gap-3 ${
                      index < steps.length - 1 ? "border-b border-line pb-3" : ""
                    }`}
                  >
                    <span className="font-black text-[15px] text-accent-deep">
                      {toPersianDigits(index + 1)}
                    </span>
                    <span>
                      <span className="block text-[13px] font-bold text-ink">{step.title}</span>
                      <span className="mt-1 block text-[13px] leading-6 text-muted">{step.hint}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {/* ۳ — آمار زندهٔ شرکت‌ها */}
            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-ink text-paper p-[26px]">
              <strong className="block font-black text-[40px] leading-none">
                <NumberTicker value={companyCount} />
              </strong>
              <span className="mt-2 block text-[12px] text-paper/70">شرکت ثبت‌شده</span>
            </div>

            {/* ۴ — آمار زندهٔ دیدگاه‌ها */}
            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-ink text-paper p-[26px]">
              <strong className="block font-black text-[40px] leading-none">
                <NumberTicker value={reviewCount} delay={0.12} />
              </strong>
              <span className="mt-2 block text-[12px] text-paper/70">دیدگاه تأییدشده</span>
            </div>

            {/* ۵ — CTA دوگانه */}
            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-white p-[26px] md:col-span-2 flex flex-col justify-between gap-[16px]">
              <ShineBorder
                shineColor="var(--accent)"
                borderWidth={1}
                duration={14}
                className="opacity-0 group-hover:opacity-30 transition-opacity duration-300"
              />
              <div className="font-black text-[20px] leading-[1.5] text-ink">
                تجربه‌ای داری؟ ثبتش کن.
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button asChild className="bg-accent text-white hover:bg-accent-deep">
                  <Link href={reviewHref}>ثبت تجربه</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="border-line bg-transparent text-ink hover:border-accent hover:text-accent-deep"
                >
                  <Link href="/reviews">مشاهدهٔ دیدگاه‌ها</Link>
                </Button>
              </div>
            </div>

            {/* ۶ — ارزش ناشناسی */}
            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-surface-2 p-[26px] flex flex-col justify-center gap-3">
              <span className="font-black text-[16px] leading-[1.7] text-ink">
                هویت نویسنده هرگز در فضای عمومی نمایش داده نمی‌شود.
              </span>
              <span className="text-[13px] leading-6 text-muted">
                بنویس، امن بمان و به انتخاب آگاهانهٔ نفر بعدی کمک کن.
              </span>
            </div>
          </BentoGrid>
        </Reveal>
      </div>
    </section>
  );
}

export default async function Home({ searchParams }: HomePageProps) {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <Suspense fallback={<div className="bg-paper min-h-[400px]" />}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function HomeContent({ searchParams }: HomePageProps) {
  const { q } = await searchParams;

  return q ? (
    <div className="page-container py-[86px] text-center">
      <h2 className="font-black text-[34px] text-ink mb-[6px]">
        نتایج جست‌وجو برای &quot;{q}&quot;
      </h2>
      <p className="text-muted text-[14px] mb-[10px]">
        لطفاً به صفحه شرکت‌ها مراجعه کنید یا عبارت دیگری را امتحان کنید.
      </p>
      <Link
        href="/ranking"
        className="text-accent-deep font-bold border-b border-current pb-[1px] underline decoration-accent-deep"
      >
        مشاهده همه شرکت‌ها ↗
      </Link>
    </div>
  ) : (
    <>
      <Suspense fallback={<div className="bg-paper h-[400px] flex items-center justify-center text-muted" />}>
        <HeroSection />
      </Suspense>
      <Suspense fallback={<div className="bg-surface-2 h-[52px]" />}>
        <ReviewTickerSection />
      </Suspense>
      <Suspense fallback={<div className="bg-inkbg h-[300px] flex items-center justify-center text-on-dark" />}>
        <CompaniesSection />
      </Suspense>
      <Suspense fallback={<div className="bg-paper h-[300px] flex items-center justify-center text-muted" />}>
        <LatestReviewsSection />
      </Suspense>
      <AboutSection />
    </>
  );
}
