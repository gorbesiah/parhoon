import Link from "next/link";
import type { Metadata } from "next";
import CopyButton from "@/components/CopyButton";
import Reveal from "@/components/motion/Reveal";
import InnerShell from "@/components/frame/InnerShell";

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
  usdtTrx: "TSampleUSDTTRC20Placeholder1234567890ABCDEF",
} as const;

export default function AboutPage() {
  return (
    <InnerShell label="درباره ما">
      <div className="page-container-content py-10">
        <header className="ch-page-head mb-12">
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
              مصاحبه‌ها و فرهنگ سازمانی شرکت‌ها ساخته شد. نویسندگان تجربه — کارمندان
              فعلی و قبلی — می‌توانند دیدگاه‌هایشان را ثبت کنند و در صورت تمایل
              آن را ناشناس منتشر کنند.
            </p>
            <p className="text-lg text-ink/90 leading-8 font-vazirmatn">
              چرا ناشناسی اختیاری مهم است: وقتی نویسندهٔ تجربه نخواهد شناخته شود،
              کارمندان صادقانه‌تر می‌نویسند. در تجربه‌های ناشناس، هیچ نامی همراه
              متن منتشر نمی‌شود؛ ایمیل و شمارهٔ تماس هم در هیچ صفحهٔ عمومی دیده
              نمی‌شوند. در تجربه‌های امضاشده فقط «نام نمایشی»‌ای که خودت انتخاب
              کرده‌ای دیده می‌شود.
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
            <p className="mb-4 inline-flex items-center gap-2 rounded-[2px] border border-line bg-paper px-3 py-1.5 text-[12px] text-muted font-vazirmatn">
              <span className="rounded-[2px] bg-surface-2 px-1.5 py-0.5 text-[11px] font-bold text-ink">
                نمونه
              </span>
              نشانی‌های زیر هنوز نهایی نشده‌اند و پیش از اعلام رسمی فعال
              نیستند.
            </p>
            <dl className="space-y-4 font-vazirmatn">
              <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                <dt className="shrink-0 text-muted text-sm">تلگرام</dt>
                <dd className="text-ink">
                  <span className="inline-flex min-h-[44px] items-center text-muted">
                    {SITE_CONFIG.telegram}
                  </span>
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                <dt className="shrink-0 text-muted text-sm">اینستاگرام</dt>
                <dd className="text-ink">
                  <span className="inline-flex min-h-[44px] items-center text-muted">
                    {SITE_CONFIG.instagram}
                  </span>
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-start gap-2">
                <dt className="shrink-0 text-muted text-sm">ایمیل</dt>
                <dd className="text-ink">
                  <span className="inline-flex min-h-[44px] items-center text-muted">
                    {SITE_CONFIG.email}
                  </span>
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-[12px] leading-7 text-muted font-vazirmatn">
              تا زمان اعلام نشانی‌های رسمی، راه ارتباطی عمومی فعال نیست.
            </p>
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
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <span className="text-muted font-vazirmatn">
                آدرس کیف پول USDT (TRC20):
              </span>
              <div className="flex items-center gap-2 font-mono text-xs text-muted break-all sm:break-normal">
                <span>{SITE_CONFIG.usdtTrx}</span>
                <CopyButton value={SITE_CONFIG.usdtTrx} successMessage="آدرس کیف پول کپی شد" />
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-7 text-muted font-vazirmatn">
              <span className="me-1 rounded-[2px] bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold text-ink">
                نمونه
              </span>
              آدرس بالا نمایشی است و برای واریز قابل استفاده نیست؛ آدرس رسمی
              به‌زودی جایگزین خواهد شد. تا آن زمان لطفاً به این آدرس وجهی واریز
              نکنید.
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
    </InnerShell>
  );
}
