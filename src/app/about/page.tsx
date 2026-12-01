import Link from "next/link";
import type { Metadata } from "next";
import Reveal from "@/components/motion/Reveal";
import CopyWalletButton from "@/components/CopyWalletButton";

export const metadata: Metadata = {
  title: "درباره ما",
  description:
    "چرا چینه ساخته شد و چگونه تجربه‌های ناشناس و صادقانه کارمندان دربارهٔ محیط کار، مصاحبه و فرهنگ شرکت‌ها ثبت می‌شود.",
};

/**
 * PLACEHOLDER — مقادیر هنوز از کاربر دریافت نشده است.
 * قبل از انتشار، مقادیر واقعی را از کاربر بگیرید و جایگزین کنید.
 * هیچ آدرس واقعی در اینجا اختراع نشده است.
 */
const SITE_CONFIG = {
  telegram: "t.me/chineh_app",
  instagram: "instagram.com/chineh_app",
  email: "hello@chineh.example",
  supportLink: "#", // لینک درگاه پرداخت ارز دیجیتال (از کاربر دریافت شود)
  usdtTrx: "TSampleUSDTTRC20Placeholder1234567890ABCDEF",
} as const;

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <header className="mb-12">
          <h1 className="text-4xl font-extrabold text-ink mb-3 tracking-tight">
            درباره ما
          </h1>
          <p className="text-lg text-muted">چینه — لایه‌های تجربه</p>
        </header>

        {/* سکشن ۱: هدف ایجاد سایت */}
        <Reveal>
          <section className="border border-line bg-surface p-8 mb-12">
            <h2 className="text-2xl font-bold text-ink mb-5 font-vazirmatn">
              چرا چینه ساخته شد؟
            </h2>
            <p className="text-lg text-ink/90 leading-8 mb-6 font-vazirmatn">
              چینه برای ثبت تجربه‌های واقعی، صادقانه و بدون فیلتر از محیط کار،
              مصاحبه‌ها و فرهنگ سازمانی شرکت‌ها ساخته شد. روایت‌گران — کارمندان
              فعلی و قبلی — می‌توانند دیدگاه‌هایشان را ثبت کنند بدون اینکه
              هویتشان در فضای عمومی نشان داده شود.
            </p>
            <p className="text-lg text-ink/90 leading-8 font-vazirmatn">
              چرا ناشنامی مهم است: وقتی هویت نویسنده تنها به «شناسهٔ عمومی»
              محدود می‌شود، کارمندان صادقانه‌تر می‌نویسند و شرکت نمی‌تواند به
              فرد حمله کند. نظر ناشناس از هویت جدا ذخیره می‌شود و هرگز در
              فضای عمومی به‌عنوان هویت نویسنده نمایش داده نمی‌شود.
            </p>
          </section>
        </Reveal>

        {/* سکشن ۲: ارتباط */}
        <Reveal>
          <section className="border border-line bg-surface p-8 mb-12">
            <h2 className="text-2xl font-bold text-ink mb-5 font-vazirmatn">
              ارتباط با چینه
            </h2>
            <p className="text-muted mb-6 font-vazirmatn">
              هر وقت خواستید بگویید، سؤال بپرسید یا خبری دارید — از این مسیرها
              در دسترسیم.
            </p>
            <dl className="space-y-4 font-vazirmatn">
              <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                <dt className="shrink-0 text-muted text-sm">تلگرام</dt>
                <dd className="text-ink">
                  <a
                    href={`https://${SITE_CONFIG.telegram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center text-accent hover:underline"
                  >
                    {SITE_CONFIG.telegram}
                  </a>
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                <dt className="shrink-0 text-muted text-sm">اینستاگرام</dt>
                <dd className="text-ink">
                  <a
                    href={`https://${SITE_CONFIG.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center text-accent hover:underline"
                  >
                    {SITE_CONFIG.instagram}
                  </a>
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                <dt className="shrink-0 text-muted text-sm">ایمیل</dt>
                <dd className="text-ink">
                  <a href={`mailto:${SITE_CONFIG.email}`} className="inline-flex min-h-[44px] items-center text-accent hover:underline">
                    {SITE_CONFIG.email}
                  </a>
                </dd>
              </div>
            </dl>
          </section>
        </Reveal>

        {/* سکشن ۳: حمایت */}
        <Reveal>
          <section className="border border-line bg-surface p-8">
            <h2 className="text-2xl font-bold text-ink mb-5 font-vazirmatn">
              حمایت از چینه
            </h2>
            <p className="text-lg text-ink/90 leading-8 mb-5 font-vazirmatn">
              چینه سایت مستقلی و بدون تبلیغ است؛ حمایت شما حفظ استقلال آن را
              تضمین می‌کند. حمایت کاملاً اختیاری است.
            </p>
            <a
              href={SITE_CONFIG.supportLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-[2px] border border-line bg-paper px-4 py-2 text-sm font-medium text-ink hover:bg-surface-2 transition-colors font-vazirmatn"
            >
              لینک حمایت (ارز دیجیتال) ↗
            </a>
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-4">
              <span className="text-muted font-vazirmatn">
                آدرس کیف پول USDT (TRC20):
              </span>
              <span className="font-mono text-xs text-ink break-all sm:break-normal">
                {SITE_CONFIG.usdtTrx}
              </span>
              <CopyWalletButton value={SITE_CONFIG.usdtTrx} />
            </div>
            <p className="mt-3 text-[11px] text-muted font-vazirmatn">
              آدرس فعلی نمایشی است؛ آدرس رسمی به‌زودی جایگزین خواهد شد.
            </p>
          </section>
        </Reveal>

        <div className="mt-12 border-t border-line pt-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-sm font-medium text-accent hover:underline font-vazirmatn"
          >
            بازگشت به صفحهٔ اصلی
          </Link>
        </div>
      </div>
    </main>
  );
}
