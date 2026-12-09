import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate, getTagLabel, toPersianDigits } from "@/lib/utils";
import HeroJourney from "@/components/HeroJourney";
import CompanyTile from "@/components/CompanyTile";
import Reveal from "@/components/motion/Reveal";
import { BentoGrid } from "@/components/ui/bento-grid";
import { RatingBarDisplay } from "@/components/RatingBar";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Button } from "@/components/ui/button";
import LikeButton from "@/components/LikeButton";
import ReviewThread from "@/components/ReviewThread";
import LandingSearch from "@/components/LandingSearch";
import NewLanding from "@/components/NewLanding";
import { scoreFromReviews } from "@/lib/company-score";
import Footer from "@/components/Footer";
import { Marquee } from "@/components/ui/marquee";
import { getReviewWhere, getReviewOrderBy } from "@/lib/review-filters";
import { getSession } from "@/lib/session";
interface HomePageProps {
  searchParams: Promise<{ q?: string }>;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function scoresFromReviews(
  reviews: Array<{ tag: string; overallRating: number | null }>,
): { overallScore: number | null; interviewScore: number | null; workScore: number | null } {
  const rated = reviews.filter(
    (review) => review.overallRating !== null && review.overallRating !== undefined,
  );
  return {
    overallScore: average(rated.map((review) => review.overallRating as number)),
    interviewScore: average(
      rated
        .filter((review) => review.tag === "interview")
        .map((review) => review.overallRating as number),
    ),
    workScore: average(
      rated
        .filter((review) => review.tag === "work")
        .map((review) => review.overallRating as number),
    ),
  };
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
    <section
      aria-label="آخرین امتیازها"
      className="site-noise relative bg-surface-2 border-b border-line py-[14px] overflow-hidden"
    >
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

async function HeroJourneySection() {
  // شرکتی که بیشترین پاسخ را روی نظرات تأییدشدهٔ سطح‌بالا گرفته است.
  const groupedReplies = await prisma.review.groupBy({
    by: ["companyId"],
    where: { status: "approved", parentId: { not: null } },
    _count: { companyId: true },
    orderBy: { _count: { companyId: "desc" } },
    take: 1,
  });

  const heroCompanyId = groupedReplies[0]?.companyId;

  const [heroCompany, reviewPool] = await Promise.all([
    // شرکت فعالِ دارای بیشترین پاسخ؛ اگر نبود، اولین شرکت فعال با دیدگاه تأییدشده
    prisma.company.findFirst({
      where: {
        isActive: true,
        ...(heroCompanyId ? { id: heroCompanyId } : {}),
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        nameEn: true,
        logoUrl: true,
        reviews: {
          where: { status: "approved", parentId: null },
          select: { tag: true, overallRating: true },
        },
      },
    }).then(async (company) => {
      if (company) return company;
      return prisma.company.findFirst({
        where: {
          isActive: true,
          reviews: { some: { status: "approved", parentId: null } },
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          nameEn: true,
          logoUrl: true,
          reviews: {
            where: { status: "approved", parentId: null },
            select: { tag: true, overallRating: true },
          },
        },
      });
    }),
    prisma.review.findMany({
      where: { status: "approved", parentId: null },
      include: { company: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
  ]);

  // انتخاب ۵ تا ۶ نظر از تگ‌های مختلف (بدون تصادف، برای پایداری رندر)
  const picked: typeof reviewPool = [];
  const seenTags = new Set<string>();
  for (const review of reviewPool) {
    if (picked.length >= 6) break;
    if (seenTags.has(review.tag)) continue;
    seenTags.add(review.tag);
    picked.push(review);
  }
  for (const review of reviewPool) {
    if (picked.length >= 6) break;
    if (picked.some((item) => item.id === review.id)) continue;
    picked.push(review);
  }

  const heroReviews = picked.map((review) => ({
    id: review.id,
    content: review.content.slice(0, 60),
    tagLabel: getTagLabel(review.tag),
    rating: review.overallRating ?? null,
    companyName: review.company.name,
  }));

  const scores = scoresFromReviews(heroCompany?.reviews ?? []);

  return (
    <div className="bg-paper border-b border-line">
      <HeroJourney
        company={{
          id: heroCompany?.id ?? "",
          name: heroCompany?.name ?? "چینه",
          nameEn: heroCompany?.nameEn ?? null,
          logoUrl: heroCompany?.logoUrl ?? null,
          overallScore: scores.overallScore,
          interviewScore: scores.interviewScore,
          workScore: scores.workScore,
        }}
        reviews={heroReviews}
        reviewHref={heroCompany ? `/company/${heroCompany.id}` : "/reviews"}
      />
    </div>
  );
}

async function SearchSection() {
  return (
    <section className="site-noise relative bg-paper border-b border-line py-[52px]">
      <div className="page-container">
        <Reveal>
          <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent-deep">
            01 / جست‌وجو
          </div>
          <h2 className="font-black text-[clamp(34px,6vw,74px)] leading-[1.04] tracking-[-.05em] text-ink mt-[10px] max-w-[900px]">
            پشت نام شرکت‌ها چه می‌گذرد؟
          </h2>
          <p className="mt-4 max-w-[620px] text-[14px] leading-[2] text-muted">
            نام شرکت یا موضوعی که دنبالش می‌گردی را بنویس: مصاحبه، همکاری، محیط کار
            و هر چیزی که تجربه‌های واقعی دربارهٔ آن نوشته‌اند.
          </p>
          <div className="mt-7">
            <LandingSearch />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

async function IntroSection() {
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

  const reviewHref = firstCompany ? `/company/${firstCompany.id}` : "/login";

  const blocks = [
    {
      title: "چینه چیست؟",
      body: "چینه پلتفرم تجربه‌های کاری است. روایت‌های واقعی از مصاحبه‌ها و همکاری‌ها را بخوان — قبل از اینکه تصمیم بگیری.",
    },
    {
      title: "امتیازها از کجا می‌آیند؟",
      body: "هر تجربه می‌تواند از ۱ تا ۵ امتیاز بگیرد. امتیاز کل شرکت میانگین وزنی تجربه‌های تأییدشده است؛ همکاری وزن بیشتری از مصاحبه دارد.",
    },
    {
      title: "چطور نظر بدهم؟",
      body: "ورود یا ثبت‌نام → صفحه شرکت را باز کن → نوع تجربه را انتخاب کن (مصاحبه، همکاری، شنیده‌ها، سایر) → اگر تجربه مصاحبه یا همکاری است امتیاز بده و بنویس → پس از بررسی منتشر می‌شود.",
    },
    {
      title: "چرا ناشناس؟",
      body: "ناشناسی، ستون اصلی صداقت است. نویسنده می‌تواند ناشناس بماند و هویتش هرگز در فضای عمومی نمایش داده نمی‌شود.",
    },
  ];

  return (
    <section id="about" className="site-noise relative bg-surface-2 py-[70px]">
      <div className="page-container">
        <Reveal>
          <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent-deep">
            02 / چینه
          </div>
          <h2 className="font-black text-[clamp(30px,4.6vw,58px)] leading-[1.06] tracking-[-.05em] text-ink mt-[10px]">
            آگاهانه انتخاب کن
          </h2>
        </Reveal>
        <Reveal>
          <BentoGrid className="grid-cols-1 md:grid-cols-2 auto-rows-[minmax(160px,auto)] gap-[14px] mt-[26px]">
            {blocks.map((block, index) => (
              <div
                key={block.title}
                className="relative overflow-hidden rounded-[2px] border border-line bg-white p-[22px]"
              >
                <div className="flex items-baseline gap-2">
                  <span className="font-black text-[13px] text-accent-deep">
                    {toPersianDigits(index + 1)}
                  </span>
                  <h3 className="font-black text-[17px] text-ink">{block.title}</h3>
                </div>
                <p className="mt-3 text-[13px] leading-[2] text-muted">{block.body}</p>
                {index === 0 && (
                  <div className="mt-5 flex flex-wrap items-center gap-6">
                    <div>
                      <strong className="block font-black text-[28px] leading-none text-ink">
                        <NumberTicker value={companyCount} />
                      </strong>
                      <span className="mt-1 block text-[11px] text-muted">شرکت فعال</span>
                    </div>
                    <div>
                      <strong className="block font-black text-[28px] leading-none text-ink">
                        <NumberTicker value={reviewCount} delay={0.12} />
                      </strong>
                      <span className="mt-1 block text-[11px] text-muted">دیدگاه تأییدشده</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </BentoGrid>
        </Reveal>
        <Reveal>
          <div className="mt-[14px] flex flex-col gap-4 rounded-[2px] border border-line bg-white p-[22px] sm:flex-row sm:items-center sm:justify-between">
            <div className="font-black text-[19px] leading-[1.6] text-ink">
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
        </Reveal>
      </div>
    </section>
  );
}

async function TopDiscussedSection() {
  const grouped = await prisma.review.groupBy({
    by: ["companyId"],
    where: { status: "approved", parentId: { not: null } },
    _count: { companyId: true },
    orderBy: { _count: { companyId: "desc" } },
    take: 7,
  });

  if (grouped.length === 0) {
    return null;
  }

  const replyCounts = new Map(
    grouped.map((row) => [row.companyId, row._count?.companyId ?? 0]),
  );

  const companies = await prisma.company.findMany({
    where: { id: { in: grouped.map((row) => row.companyId) }, isActive: true },
    include: {
      reviews: {
        where: { status: "approved", parentId: null },
        select: { tag: true, overallRating: true },
      },
    },
  });

  const ordered = companies
    .filter((company) => replyCounts.has(company.id))
    .sort(
      (a, b) => (replyCounts.get(b.id) ?? 0) - (replyCounts.get(a.id) ?? 0),
    );

  if (ordered.length === 0) {
    return null;
  }

  return (
    <section id="companies" className="site-noise bg-inkbg text-on-dark relative overflow-hidden py-[76px] pb-[82px]">
      <div className="relative z-10 page-container">
        <div className="flex flex-col md:flex-row justify-between items-end gap-[20px] mb-[30px]">
          <div>
            <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent">
              03 / انتخاب جامعه
            </div>
            <h2 className="font-black text-[clamp(34px,5vw,66px)] leading-[1.05] tracking-[-.06em] mt-[10px] text-on-dark">
              پُرگفت‌وگوترین <br /> شرکت‌ها
            </h2>
            <p className="section-desc text-muted text-[12px] leading-[2] max-w-[360px] mt-[4px]">
              شرکت‌هایی که بیشترین گفت‌وگو را در روایت‌های کاربران داشته‌اند؛ روی هر
              کاشی برو تا امتیازها و جزئیات را ببینی.
            </p>
          </div>
        </div>
        <Reveal className="company-grid company-tile-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7">
          {ordered.map((company) => {
            const scores = scoresFromReviews(company.reviews);
            const replyCount = replyCounts.get(company.id) ?? 0;
            return (
              <CompanyTile
                key={company.id}
                company={company}
                overallScore={scores.overallScore}
                interviewScore={scores.interviewScore}
                workScore={scores.workScore}
                ratedCount={company.reviews.filter((review) => review.overallRating !== null).length}
                badge={`${toPersianDigits(replyCount)} پاسخ`}
              />
            );
          })}
        </Reveal>
        <div className="section-foot flex justify-between items-center mt-[25px] text-[11px] text-muted">
          <span>پُرگفت‌وگوترین شرکت‌ها بر اساس تعداد پاسخ‌های تأییدشده</span>
          <Link
            href="/ranking"
            className="text-accent font-bold border-b border-current pb-[4px] hover:opacity-80"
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
    <section id="latest" className="site-noise relative bg-paper py-[78px]">
      <div className="page-container">
        <Reveal>
          <div className="flex flex-col md:flex-row justify-between items-end gap-[20px] mb-[30px]">
            <div>
              <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent-deep">
                04 / از دل تجربه‌ها
              </div>
              <h2 className="font-black text-[clamp(34px,5vw,66px)] leading-[1.05] tracking-[-.06em] mt-[10px] text-ink">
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
                    <h3 className="review-title font-black text-[22px] leading-none tracking-[-0.8px] mb-[7px] text-ink">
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

export default async function Home({ searchParams }: HomePageProps) {
  return (
    <main className="min-h-screen font-vazirmatn">
      <Suspense fallback={<div className="bg-paper min-h-[400px]" />}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LandingSection() {
  const companies = await prisma.company.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      isSample: true,
      reviews: {
        where: { status: "approved", parentId: null },
        select: { tag: true, overallRating: true },
      },
    },
  });

  const items = companies.map((company) => {
    const score = scoreFromReviews(company.reviews);
    return {
      id: company.id,
      slug: company.slug,
      name: company.name,
      count: company.reviews.length,
      score: score.isSupported ? score.overallScore : null,
      isSample: company.isSample,
    };
  });

  return <NewLanding items={items} />;
}

async function HomeContent({ searchParams }: HomePageProps) {
  const { q } = await searchParams;

  return q ? (
    <div className="page-container py-[86px] text-center">
      <h2 className="font-black text-[34px] text-ink mb-[6px]">
        نتایج جست‌وجو برای «{q}»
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
    <Suspense fallback={<div className="bg-paper h-screen" />}>
      <LandingSection />
    </Suspense>
  );
}

/* ---------- لندینگ قدیمی (v3) — برای بازگشت آسان نگه داشته شده ---------- */
export async function LegacyHomeContent({ searchParams }: HomePageProps) {
  const { q } = await searchParams;

  return q ? (
    <div className="page-container py-[86px] text-center">
      <h2 className="font-black text-[34px] text-ink mb-[6px]">
        نتایج جست‌وجو برای «{q}»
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
      <Suspense fallback={<div className="bg-paper h-[420px]" />}>
        <HeroJourneySection />
      </Suspense>
      <Suspense fallback={<div className="bg-paper h-[220px]" />}>
        <SearchSection />
      </Suspense>
      <Suspense fallback={<div className="bg-surface-2 h-[320px]" />}>
        <IntroSection />
      </Suspense>
      <Suspense fallback={<div className="bg-inkbg h-[320px]" />}>
        <TopDiscussedSection />
      </Suspense>
      <Suspense fallback={<div className="bg-paper h-[320px]" />}>
        <LatestReviewsSection />
      </Suspense>
      <Suspense fallback={<div className="bg-surface-2 h-[52px]" />}>
        <ReviewTickerSection />
      </Suspense>
      <Footer />
    </>
  );
}
