import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Suspense } from "react";
import { getTagLabel } from "@/lib/utils";

interface HomePageProps {
  searchParams: Promise<{ q?: string }>;
}

async function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-line bg-paper pb-[48px] pt-[56px]">
      <div className="absolute inset-0 opacity-[0.22] pointer-events-none" aria-hidden="true">
        <div
          className="w-full h-full"
          style={{
            backgroundImage:
              "linear-gradient(90deg,transparent 49.8%,rgba(37,35,31,.16) 50%,transparent 50.2%),linear-gradient(0deg,transparent 49.8%,rgba(37,35,31,.12) 50%,transparent 50.2%)",
            backgroundSize: "80px 80px",
          }}
        />
      </div>
      <div className="relative z-10 max-w-[1320px] mx-auto px-4">
        <div className="flex items-center gap-12 mb-[28px] mt-[22px]">
          <span className="eyebrow flex items-center gap-3 font-black text-[12px] tracking-[2px] uppercase text-ink">
            <span className="h-[2px] w-[34px] bg-accent block" />
            پلتفرم تجربه‌های کاری · نسخه ۰۱
          </span>
        </div>
        <h1 className="hero-title font-black text-[clamp(62px,10.5vw,148px)] leading-[.91] tracking-[-.09em] mb-[22px] max-w-[1100px] leading-tight">
          <span className="block">پشتِ</span>
          <span className="block">نامِ شرکت‌ها</span>
          <span className="block text-accent">چه می‌گذرد؟</span>
        </h1>
        <div className="grid md:grid-cols-[1.1fr_0.9fr] gap-[40px] items-end mt-[40px]">
          <div>
            <p className="hero-copy font-medium text-[18px] leading-[1.9] max-w-[540px] mb-[24px]">
              چینه جایی است برای کنار هم نشاندن لایه‌های تجربه؛ روایت‌های واقعی از
              محیط کار، مصاحبه‌ها و فرهنگ سازمانی شرکت‌ها. بی‌نام بخوان، آگاهانه
              انتخاب کن.
            </p>
            <div className="searchbox max-w-[590px]">
              <input
                id="searchInput"
                type="search"
                placeholder="نام شرکت یا موضوع موردنظرت را جست‌وجو کن..."
                aria-label="جست‌وجوی شرکت و نظر"
                dir="rtl"
                className="bg-transparent border-0 outline-0 flex-1 min-w-0 px-[12px] py-[14px] text-[14px] text-ink font-vazirmatn"
              />
              <button
                onClick={() => {
                  const q = (document.getElementById("searchInput") as HTMLInputElement | null)?.value.trim();
                  if (!q) return;
                  window.location.href = `/ranking?q=${encodeURIComponent(q)}`;
                }}
                className="bg-accent text-white px-[22px] font-bold cursor-pointer"
              >
                جست‌وجو ↗
              </button>
            </div>
            <div className="search-hint font-bold text-[10px] mt-[16px] text-ink">
              مثلاً: تجربه مصاحبه · حقوق و مزایا · محیط کار
            </div>
          </div>
          <div>
            <div className="hero-note border-r border-ink pl-[15px] max-w-[270px] text-[11px] leading-[1.9] mt-[24px]">
              اینجا قرار نیست رزومه شرکت‌ها را بخوانی؛ قرار است تجربه آدم‌هایی را بخوانی
              که آنجا بوده‌اند.
            </div>
            <div className="font-bold text-[10px] mt-[38px] text-ink">
              ناشناس بمان. تجربه‌ات را ثبت کن.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

async function CompaniesSection() {
  const [companies] = await Promise.all([
    prisma.company.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
  ]);

  if (companies.length === 0) {
    return null;
  }

  return (
    <section id="companies" className="bg-ink color-white relative overflow-hidden py-[76px] pb-[82px]">
      <div className="absolute inset-0 opacity-[0.18] pointer-events-none" aria-hidden="true" />
      <div className="relative z-10 max-w-[1320px] mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-end gap-[20px] mb-[30px]">
          <div>
            <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-orange">
              01 / انتخاب جامعه
            </div>
            <h2 className="font-black text-[clamp(34px,5vw,66px)] leading-[1.05] tracking[-.06em] mt-[10px] text-white">
              شرکت‌های <br /> پُرگفت‌وگو
            </h2>
            <p className="section-desc text-[#bdb4a6] text-[12px] leading-[2] max-w-[330px] mt-[4px]">
              روی هر خانه برو تا هویت شرکت آشکار شود. اینجا لوگوها عمداً در حالت
              عادی محو و کم‌رنگ‌اند؛ با حرکت نشانگر، رنگ و جزئیات جان می‌گیرند.
            </p>
          </div>
        </div>
        <div className="company-grid grid grid-cols-[repeat(4,minmax(0,1fr))] gap-[10px]">
          {companies.map((company, idx) => {
            const bg = idx % 3 === 0 ? "#e7dfd2" : idx % 3 === 1 ? "#d4c8b8" : "#b8aa96";
            return (
              <Link
                key={company.id}
                href={`/company/${company.id}`}
                className={`group relative overflow-hidden aspect-[1.38] min-h-[125px] flex items-center justify-center font-black text-center tracking-[-1.5px] transition-all duration-300 orangetile ${bg}`}
              >
                <span className="logo text-[clamp(17px,2vw,27px)] filter:grayscale(1) opacity-[0.58] text-[#25231f] group-hover:filter:grayscale(0) group-hover:opacity-100 group-hover:text-white">
                  {company.nameEn ? company.nameEn.split(" ")[0] : company.name.slice(0, 8)}
                </span>
                <small className="absolute bottom-[10px] right-[12px] text-[9px] opacity-[0.62] text-[#25231f] group-hover:text-white group-hover:opacity-80">
                  {company.isActive ? "فعال" : "غیرفعال"}
                </small>
              </Link>
            );
          })}
        </div>
        <div className="section-foot flex justify-between items-center mt-[25px] text-[11px] color-[#bdb4a6]">
          <span>نمونه اولیه چینه · نام شرکت‌ها برای نمایش چیدمان‌اند</span>
          <Link
            href="/ranking"
            className="text-link text-[#e18a72] font-bold border-b border-current pb-[4px] hover:opacity-80"
          >
            دیدن همه شرکت‌ها ↗
          </Link>
        </div>
      </div>
    </section>
  );
}

async function LatestReviewsSection() {
  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where: { status: "approved" },
      include: {
        company: { select: { id: true, name: true } },
        user: { select: { publicId: true } },
        ratings: true,
      },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.review.count({ where: { status: "approved" } }),
  ]);

  if (total === 0) {
    return null;
  }

  return (
    <section id="latest" className="bg-paper py-[78px]">
      <div className="max-w-[1320px] mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-end gap-[20px] mb-[30px]">
          <div>
            <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent">
              02 / از دل تجربه‌ها
            </div>
            <h2 className="font-black text-[clamp(34px,5vw,66px)] leading-[1.05] tracking[-.06em] mt-[10px] text-ink">
              تازه‌ترین <br /> روایت‌ها
            </h2>
          </div>
          <div className="filters flex gap-[7px] flex-wrap">
            <button className="filter border border-line bg-transparent px-[13px] py-[8px] text-[10px] cursor-pointer hover:bg-ink hover:text-white transition-colors active:bg-ink active:text-white">
              همه تجربه‌ها
            </button>
            {["مصاحبه", "تجربه کاری", "شنیده‌ها"].map((label) => (
              <button
                key={label}
                className="filter border border-line bg-transparent px-[13px] py-[8px] text-[10px] cursor-pointer hover:bg-ink hover:text-white transition-colors"
              >
                {label}
              </button>
            ))}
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
              <article
                key={review.id}
                className="review grid grid-cols-[70px_1fr_150px] gap-[22px] py-[25px] border-b border-line items-start"
              >
                <div className="review-num font-black text-[13px] text-accent">
                  {String(idx + 1).padStart(2, "0")}
                </div>
                <div>
                  <div className="review-company font-bold text-[11px] mb-[8px]">
                    {review.company.name}
                  </div>
                  <h3 className="review-title font-black text-[22px] leading-none tracking[-0.8px] mb-[7px]">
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
                  </div>
                </div>
                <div className="review-meta text-left text-[10px] text-muted leading-[2]">
                  ثبت: ۲ روز پیش<br />
                  ঘটনা: مهر ۱۴۰۵
                </div>
              </article>
            );
          })}
        </div>
        <div style={{ textAlign: "center", marginTop: "32px" }}>
          <button className="top-action">مشاهده همه روایت‌ها ↗</button>
        </div>
      </div>
    </section>
  );
}

async function AboutSection() {
  return (
    <section id="about" className="about bg-[#e4dccf] py-[70px]">
      <div className="max-w-[1320px] mx-auto px-4">
        <div className="about-grid grid grid-cols-[1fr_1fr] gap-[40px] items-center">
          <div>
            <div className="kicker font-bold text-[11px] tracking-[1.5px] uppercase text-accent">
              03 / درباره روایت
            </div>
            <div className="about-big font-black text-[clamp(40px,7vw,88px)] leading-[.98] tracking-[-.08em] text-ink mt-[4px]">
              شفاف‌تر<br />
              انتخاب کن.
            </div>
          </div>
          <div>
            <p className="about-copy text-[14px] leading-[2.2] max-w-[520px] text-ink">
              روایت فضایی برای ثبت و خواندن تجربه‌های کاری است؛ از اولین مصاحبه تا
              روزهای همکاری. هر تجربه با موضوع و تاریخ وقوع مشخص می‌شود تا بتوانی
              روایت‌ها را بهتر کنار هم ببینی. هویت نویسنده در فضای عمومی نمایش داده
              نمی‌شود.
            </p>
            <div className="stats flex gap-[35px] mt-[28px]">
              <div className="stat">
                <strong className="block font-black text-[27px]">۰۱</strong>
                <span className="text-[10px] text-muted">تجربه، یک دید تازه</span>
              </div>
              <div className="stat">
                <strong className="block font-black text-[27px]">۱۰۰٪</strong>
                <span className="text-[10px] text-muted">تمرکز بر تجربه آدم‌ها</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function Home({ searchParams }: HomePageProps) {
  const { q } = await searchParams;

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      {q ? (
        <div className="max-w-[1320px] mx-auto px-4 py-[86px] text-center">
          <h2 className="font-black text-[34px] text-ink mb-[6px]">
            نتایج جست‌وجو برای "{q}"
          </h2>
          <p className="text-muted text-[14px] mb-[10px]">
            لطفاً به صفحه شرکت‌ها مراجعه کنید یا عبارت دیگری را امتحان کنید.
          </p>
          <Link
            href="/ranking"
            className="text-accent font-bold border-b border-current pb-[1px] underline decoration-accent"
          >
            مشاهده همه شرکت‌ها ↗
          </Link>
        </div>
      ) : (
        <>
          <Suspense fallback={<div className="bg-paper h-[400px] flex items-center justify-center text-muted" />}>
            <HeroSection />
          </Suspense>
          <Suspense fallback={<div className="bg-ink h-[300px] flex items-center justify-center text-white" />}>
            <CompaniesSection />
          </Suspense>
          <Suspense fallback={<div className="bg-paper h-[300px] flex items-center justify-center text-muted" />}>
            <LatestReviewsSection />
          </Suspense>
          <AboutSection />
        </>
      )}
    </main>
  );
}
