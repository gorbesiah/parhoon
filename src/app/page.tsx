import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate, getTagLabel, toPersianDigits, toPersianNumber } from "@/lib/utils";
import HeroSection from "@/components/HeroSection";
import CompanyTileLogo from "@/components/CompanyTileLogo";
import Reveal from "@/components/motion/Reveal";
import { BentoGrid } from "@/components/ui/bento-grid";
import { Marquee } from "@/components/ui/marquee";
import { NumberTicker } from "@/components/ui/number-ticker";
import { ShineBorder } from "@/components/ui/shine-border";

interface HomePageProps {
  searchParams: Promise<{ q?: string; tag?: string }>;
}

const REVIEW_FILTERS = [
  { key: "", label: "همه تجربه‌ها" },
  { key: "interview", label: "مصاحبه" },
  { key: "work", label: "تجربه کاری" },
  { key: "rumor", label: "شنیده‌ها" },
];

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function formatScore(value: number | null): string {
  if (value === null) return "—";
  return `${toPersianDigits(value.toFixed(1))} از ۵`;
}

async function ReviewTickerSection() {
  const reviews = await prisma.review.findMany({
    where: { status: "approved", overallRating: { not: null } },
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
          <span
            key={review.id}
            className="flex items-center gap-2 text-[11px] font-medium text-muted whitespace-nowrap font-vazirmatn"
          >
            <span className="text-ink font-bold">{review.company.name}</span>
            <span aria-hidden="true" className="text-accent-deep">◆</span>
            <span className="max-w-[320px] truncate">«{review.content}»</span>
            <span aria-hidden="true" className="text-accent-deep">◆</span>
            <span className="text-accent-deep font-bold">
              {toPersianDigits(review.overallRating)} از ۵
            </span>
          </span>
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
    take: 12,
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
        <Reveal className="company-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[10px]">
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
              <Link
                key={company.id}
                href={`/company/${company.id}`}
                className={`group relative overflow-hidden aspect-[2/3] min-h-[210px] flex items-center justify-center font-black text-center tracking-[-1.5px] transition-all duration-300 orangetile ${bg}`}
              >
                <div className="relative z-[1] flex flex-col items-center justify-center gap-1 px-3">
                  <CompanyTileLogo
                    src={company.logoUrl}
                    name={company.name}
                    nameEn={company.nameEn}
                  />
                  <span className="text-[12px] font-bold leading-tight text-ink">
                    {company.name}
                  </span>
                  <span className="text-[11px] font-medium text-ink">
                    امتیاز کلی:{" "}
                    {overallScore !== null && (
                      <>
                        <NumberTicker
                          value={overallScore}
                          decimalPlaces={1}
                          delay={Math.min(idx * 0.05, 0.5)}
                          className="text-inherit font-bold"
                        />{" "}
                        از ۵
                      </>
                    )}
                    {overallScore === null && "—"}
                  </span>
                  <span className="text-[11px] font-medium text-ink">
                    مصاحبه: {formatScore(interviewScore)} · همکاری: {formatScore(workScore)}
                  </span>
                  <span className="text-[11px] font-medium text-ink">
                    بر اساس {toPersianDigits(rated.length)} نظر امتیازدار
                  </span>
                </div>
                <small className="absolute bottom-[10px] end-[12px] z-[1] text-[11px] text-ink">
                  {company.isActive ? "فعال" : "غیرفعال"}
                </small>
              </Link>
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

async function LatestReviewsSection({ activeTag }: { activeTag?: string }) {
  const where: Record<string, unknown> = { status: "approved" };
  if (activeTag) {
    where.tag = activeTag;
  }

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        company: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.review.count({ where }),
  ]);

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
            <div className="filters flex gap-[7px] flex-wrap">
              {REVIEW_FILTERS.map((filter) => {
                const isActive = (activeTag ?? "") === filter.key;
                return (
                  <Link
                    key={filter.key || "all"}
                    href={filter.key ? `/?tag=${filter.key}` : "/"}
                    aria-current={isActive ? "page" : undefined}
                    className={`filter border border-line bg-transparent px-[13px] py-[8px] text-[10px] cursor-pointer hover:bg-ink hover:text-white transition-colors ${
                      isActive ? "filter-active" : ""
                    }`}
                  >
                    {filter.label}
                  </Link>
                );
              })}
            </div>
          </div>
          <div className="review-list border-t-[2px] border-ink">
            {reviews.map((review, idx) => {
              const tags =
                review.tag === "work"
                  ? ["تجربه کار", "تجربه کاری"]
                  : review.tag === "interview"
                  ? ["تجربه مصاحبه", "مصاحبه"]
                  : review.tag === "rumor"
                  ? ["شنیده‌ها"]
                  : ["سایر"];
              return (
                <Link
                  key={review.id}
                  href={`/reviews?company=${review.company.id}&review=${review.id}#review-${review.id}`}
                  className="review grid grid-cols-[44px_1fr] md:grid-cols-[70px_1fr_150px] gap-[14px] md:gap-[22px] py-[25px] border-b border-line items-start hover:bg-surface-2 transition-colors"
                >
                  <div className="review-num font-black text-[13px] text-accent-deep">
                    {toPersianNumber(idx + 1, 2)}
                  </div>
                  <div>
                    <div className="review-company font-bold text-[11px] mb-[8px] text-ink">
                      {review.company.name}
                    </div>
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
                        <span className="tag border border-line px-[8px] py-[4px] text-[9px] font-bold text-accent-deep">
                          امتیاز کلی: {toPersianDigits(review.overallRating)} از ۵
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="review-meta col-start-2 md:col-start-auto text-start text-[10px] text-muted leading-[2]">
                    ثبت: {formatDate(review.createdAt) ?? "—"}<br />
                    {getTagLabel(review.tag)}
                  </div>
                </Link>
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
  return (
    <section id="about" className="about bg-surface-2 py-[70px]">
      <div className="page-container">
        <Reveal>
          <BentoGrid className="grid-cols-1 md:grid-cols-3 auto-rows-[minmax(180px,auto)] gap-[14px]">
            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-white p-[26px] md:col-span-2">
              <ShineBorder
                shineColor="var(--accent)"
                borderWidth={1}
                duration={14}
                className="opacity-0 group-hover:opacity-30 transition-opacity duration-300"
              />
              <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent-deep">
                03 / درباره روایت
              </div>
              <div className="about-big font-black text-[clamp(40px,7vw,88px)] leading-[.98] tracking-[-.08em] text-ink mt-[4px]">
                شفاف‌تر<br />
                انتخاب کن.
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-white p-[26px]">
              <ShineBorder
                shineColor="var(--accent)"
                borderWidth={1}
                duration={14}
                className="opacity-0 group-hover:opacity-30 transition-opacity duration-300"
              />
              <p className="about-copy text-[14px] leading-[2.2] text-ink">
                روایت فضایی برای ثبت و خواندن تجربه‌های کاری است؛ از اولین مصاحبه تا
                روزهای همکاری. هر تجربه با موضوع و تاریخ وقوع مشخص می‌شود تا بتوانی
                روایت‌ها را بهتر کنار هم ببینی. هویت نویسنده در فضای عمومی نمایش داده
                نمی‌شود.
              </p>
            </div>

            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-inkbg text-on-dark p-[26px]">
              <ShineBorder
                shineColor="var(--accent)"
                borderWidth={1}
                duration={14}
                className="opacity-0 group-hover:opacity-30 transition-opacity duration-300"
              />
              <strong className="block font-black text-[34px]">۰۱</strong>
              <span className="text-[11px] text-on-dark/70">تجربه، یک دید تازه</span>
            </div>

            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-inkbg text-on-dark p-[26px]">
              <ShineBorder
                shineColor="var(--accent)"
                borderWidth={1}
                duration={14}
                className="opacity-0 group-hover:opacity-30 transition-opacity duration-300"
              />
              <strong className="block font-black text-[34px]">۱۰۰٪</strong>
              <span className="text-[11px] text-on-dark/70">تمرکز بر تجربه آدم‌ها</span>
            </div>

            <div className="group relative overflow-hidden rounded-[2px] border border-line bg-white p-[26px] flex flex-col justify-between gap-[16px]">
              <ShineBorder
                shineColor="var(--accent)"
                borderWidth={1}
                duration={14}
                className="opacity-0 group-hover:opacity-30 transition-opacity duration-300"
              />
              <div className="font-black text-[18px] leading-[1.6] text-ink">
                ناشناس بمان. <br />
                تجربه‌ات را ثبت کن.
              </div>
              <Link
                href="/reviews"
                className="text-accent-deep font-bold text-[13px] border-b border-current pb-[1px] hover:opacity-80"
              >
                ثبت تجربه ↗
              </Link>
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
  const { q, tag } = await searchParams;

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
        <LatestReviewsSection activeTag={tag} />
      </Suspense>
      <AboutSection />
    </>
  );
}
