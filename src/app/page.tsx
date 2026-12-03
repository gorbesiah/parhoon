import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate, getTagLabel, toPersianDigits } from "@/lib/utils";
import LandingExplorer, { type ExplorerCompany } from "@/components/LandingExplorer";
import LandingShell from "@/components/LandingShell";
import LandingSearch from "@/components/LandingSearch";
import Footer from "@/components/Footer";
import { getSession } from "@/lib/session";
import { scoreFromReviews } from "@/lib/company-score";

interface HomePageProps {
  searchParams: Promise<{ q?: string }>;
}

async function loadExplorerCompanies(): Promise<ExplorerCompany[]> {
  const [companies, ratingSamples, experienceCounts] = await Promise.all([
    prisma.company.findMany({
      where: {
        isActive: true,
        reviews: { some: { status: "approved", parentId: null } },
      },
      orderBy: { name: "asc" },
      include: {
        reviews: {
          where: { status: "approved", parentId: null },
          orderBy: { createdAt: "desc" },
          take: 8,
          select: {
            id: true,
            content: true,
            tag: true,
            overallRating: true,
            createdAt: true,
          },
        },
      },
    }),
    // نمونه‌های امتیازدار برای محاسبهٔ امتیاز تجمیعی؛ محاسبه در
    // src/lib/company-score.ts متمرکز است (وزن: همکاری ۳، مصاحبه ۱).
    prisma.review.findMany({
      where: { status: "approved", parentId: null, overallRating: { not: null } },
      select: { companyId: true, tag: true, overallRating: true },
    }),
    prisma.review.groupBy({
      by: ["companyId"],
      where: { status: "approved", parentId: null },
      _count: { _all: true },
    }),
  ]);

  const samplesByCompany = new Map<string, { tag: string; overallRating: number | null }[]>();
  for (const sample of ratingSamples) {
    const list = samplesByCompany.get(sample.companyId) ?? [];
    list.push({ tag: sample.tag, overallRating: sample.overallRating });
    samplesByCompany.set(sample.companyId, list);
  }

  const counts = new Map(
    experienceCounts.map((row) => [row.companyId, row._count._all ?? 0]),
  );

  return companies.map((company) => {
    const score = scoreFromReviews(samplesByCompany.get(company.id) ?? []);
    return {
      id: company.id,
      name: company.name,
      isSample: company.isSample,
      description: company.description,
      location: company.address,
      experienceCount: counts.get(company.id) ?? company.reviews.length,
      overallScore: score.isSupported ? score.overallScore : null,
      ratedCount: score.ratedCount,
      experiences: company.reviews.map((review) => ({
        id: review.id,
        content: review.content,
        tagLabel: getTagLabel(review.tag),
        rating: review.overallRating ?? null,
        date: formatDate(review.createdAt) ?? "—",
      })),
    };
  });
}

async function Landing() {
  const [companies, userId] = await Promise.all([loadExplorerCompanies(), getSession()]);

  return (
    <LandingShell>
      <section className="landing-rail-section" aria-label="مرور شرکت‌ها">
        <div className="page-container">
          <div className="landing-rail-head">
            <h2 className="landing-rail-title">شرکت‌ها</h2>
            <div className="landing-rail-search">
              <LandingSearch />
            </div>
          </div>

          <LandingExplorer companies={companies} authed={Boolean(userId)} />
        </div>
      </section>

      <section className="landing-about" aria-labelledby="about-title">
        <div className="page-container grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h2
              id="about-title"
              className="font-vazirmatn text-[clamp(22px,3vw,32px)] font-black leading-[1.3] text-ink"
            >
              چینه چیست؟
            </h2>
            <p className="mt-3 max-w-[52ch] text-[14px] leading-[2] text-muted">
              چینه جایی است برای خواندن تجربه‌های واقعی کار در شرکت‌ها — پیش از آنکه تصمیم بگیری.
              هر تجربه پیش از انتشار بررسی می‌شود و نویسنده می‌تواند ناشناس بماند.
            </p>
            <p className="mt-3 max-w-[52ch] text-[14px] leading-[2] text-muted">
              امتیازها میانگین تجربه‌های امتیازدار هستند؛ تعداد تجربه‌ها کنارشان می‌آید تا معلوم
              باشد میانگین از چند تجربه به دست آمده است.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/reviews" className="btn-outline">
                خواندن تجربه‌ها
              </Link>
              <Link href="/about" className="btn-text inline-flex min-h-[28px] items-center underline">
                دربارهٔ چینه
              </Link>
            </div>
          </div>

          <dl className="landing-stats">
            <div className="landing-stat">
              <dt className="text-[12px] text-muted">شرکت‌های فعال</dt>
              <dd className="mt-1 font-vazirmatn text-[28px] font-black text-ink">
                {toPersianDigits(companies.length)}
              </dd>
            </div>
            <div className="landing-stat">
              <dt className="text-[12px] text-muted">تجربه‌های تأییدشده</dt>
              <dd className="mt-1 font-vazirmatn text-[28px] font-black text-ink">
                {toPersianDigits(
                  companies.reduce((sum, company) => sum + company.experienceCount, 0),
                )}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <Footer />
    </LandingShell>
  );
}

export default function Home({ searchParams }: HomePageProps) {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <Suspense fallback={<div className="bg-paper min-h-[400px]" />}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/**
 * محتوای صفحه داخل مرز Suspense تا دسترسی به `searchParams` جریانِ پیش‌رندر را متوقف نکند.
 */
async function HomeContent({ searchParams }: HomePageProps) {
  const { q } = await searchParams;

  if (q) {
    return (
      <div className="page-container py-[86px] text-center">
        <h2 className="font-vazirmatn text-[30px] font-black text-ink">
          نتایج جست‌وجو برای «{q}»
        </h2>
        <p className="mt-2 text-[14px] text-muted">
          برای دیدن نتایج صفحهٔ شرکت‌ها را باز کن یا عبارت دیگری را امتحان کن.
        </p>
        <Link href="/ranking" className="btn-text mt-4 inline-block underline">
          مشاهدهٔ شرکت‌ها
        </Link>
      </div>
    );
  }

  return <Landing />;
}
