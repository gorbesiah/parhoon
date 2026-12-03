"use client";

import { useRouter } from "next/navigation";
import { BlurFade } from "@/components/ui/blur-fade";

export default function HeroSection() {
  const router = useRouter();

  const handleSearch = () => {
    const input = document.getElementById("searchInput") as HTMLInputElement | null;
    const q = input?.value.trim();
    if (!q) return;
    router.push(`/ranking?q=${encodeURIComponent(q)}`);
  };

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
      <div className="relative z-10 page-container">
        <div className="flex items-center gap-12 mb-[28px] mt-[22px]">
          <span className="eyebrow flex items-center gap-3 font-black text-[12px] tracking-[2px] uppercase text-ink">
            <span className="h-[2px] w-[34px] bg-accent block" />
            پلتفرم تجربه‌های کاری · نسخه ۰۱
          </span>
        </div>
        <BlurFade duration={0.45}>
          <h1 className="hero-title font-black text-[clamp(62px,10.5vw,148px)] leading-[.91] tracking-[-.09em] mb-[22px] max-w-[1100px] leading-tight">
            <span className="block">پشتِ</span>
            <span className="block">نامِ شرکت‌ها</span>
            <span className="block text-accent">چه می‌گذرد؟</span>
          </h1>
        </BlurFade>
        <div className="grid md:grid-cols-[1.1fr_0.9fr] gap-[40px] items-end mt-[40px]">
          <div>
            <p className="hero-copy font-medium text-[18px] leading-[1.9] max-w-[540px] mb-[24px]">
              چینه جایی است برای کنار هم نشاندن لایه‌های تجربه؛ تجربه‌های واقعی از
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
                onClick={handleSearch}
                className="bg-accent-solid text-white px-[22px] font-bold cursor-pointer"
              >
                جست‌وجو ↗
              </button>
            </div>
            <div className="search-hint font-bold text-[10px] mt-[16px] text-ink">
              مثلاً: تجربه مصاحبه · حقوق و مزایا · محیط کار
            </div>
          </div>
          <div>
            <div className="hero-note border-s border-ink ps-[15px] max-w-[270px] text-[11px] leading-[1.9] mt-[24px]">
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
