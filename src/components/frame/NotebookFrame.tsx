"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import InnerShell from "./InnerShell";
import { toPersianDigits } from "@/lib/utils";

/**
 * صفحهٔ «دفتر» (اسکلت HANDOFF §4) — با گذار دایره‌ای باز شدن و بسته شدن:
 * - ورود: دایره از وسط صفحه باز می‌شود (clip-path، ۰٫۸s)
 * - خروج: دکمهٔ بازگشت یا Esc → دایره بسته می‌شود و به صفحهٔ قبل برمی‌گردد
 * - در prefers-reduced-motion بدون انیمیشن و فوری
 *
 * داده‌ها از دیتابیس می‌آیند (src/app/notebook/[slug]/page.tsx). فقط وقتی شرکت
 * `isSample` است، برچسب «دادهٔ نمونه» و یادداشت نمایشی نمایش داده می‌شوند؛
 * در غیر این‌صورت آمار و تجربه‌ها واقعی‌اند و بدون برچسب می‌مانند.
 */

export interface NotebookExperience {
  /** برچسب فارسی دسته (از getTagLabel) */
  tagLabel: string;
  rating: number | null;
  content: string;
  dateLabel: string;
  /** نام نمایشی نویسنده («کاربر ناشناس» برای تجربه‌های ناشناس) */
  author: string;
}

export interface NotebookFrameProps {
  name: string;
  description?: string | null;
  address?: string | null;
  reviewCount: number;
  overallRating: number | null;
  ratedCount: number;
  /** دادهٔ نمایشی/تأییدنشده — با برچسب «دادهٔ نمونه» مشخص می‌شود */
  isSample: boolean;
  experiences: NotebookExperience[];
}

const OPEN_MS = 800;

/** امتیاز با رقم اعشار فارسی: «۴٫۱» (قرارداد صفحات) */
const faDecimal = (n: number) => toPersianDigits(n.toFixed(1)).replace(".", "٫");

export default function NotebookFrame(props: NotebookFrameProps) {
  const { name, description, address, reviewCount, overallRating, ratedCount, isSample, experiences } = props;
  const router = useRouter();
  const closingRef = useRef(false);
  // SSR/هایدریشن: همیشه از فاز open شروع می‌شود؛ reduced-motion داخل effect تصمیم می‌گیرد
  const [circle, setCircle] = useState<"open" | "close" | undefined>("open");
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!rm) return;
    // با کاهش حرکت: گذار دایره‌ای اجرا نمی‌شود (fallback فوری)
    const t = setTimeout(() => {
      setReduceMotion(true);
      setCircle(undefined);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const go = () => {
      if (window.history.length > 1) router.back();
      else router.replace("/");
    };
    if (reduceMotion) {
      go();
      return;
    }
    setCircle("close");
    // بعد از پایان انیمیشنِ بسته شدن (۰٫۸s + کمی حاشیه) برگشت
    window.setTimeout(go, OPEN_MS + 80);
  }, [reduceMotion, router]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  function onCircleEnd(phase: "open" | "close") {
    // بعد از باز شدن کامل، ویژگی clip را بردار تا اسکرول/رندر عادی باشد
    if (phase === "open") setCircle(undefined);
  }

  return (
    <InnerShell label={`دفتر ${name}`} circle={circle} onCircleEnd={onCircleEnd}>
      <div className="ch-nb-wrap py-10 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <span className="ch-hand text-[13px] text-[color:var(--sub)]" aria-hidden="true">
            با Esc هم برمی‌گردی
          </span>
          <button type="button" className="ch-back" onClick={close}>
            بازگشت
          </button>
        </div>

        <header>
          <p className="ch-nb-kicker">دفتر تجربه‌ها</p>
          <h1 className="ch-nb-title">{name}</h1>
          {isSample && (
            <p className="ch-nb-sample">
              <span className="ch-sample-badge">دادهٔ نمونه</span>
            </p>
          )}
          {description && <p className="ch-nb-desc">{description}</p>}
          {address && <p className="ch-nb-loc">{address}</p>}
        </header>

        <hr className="ch-nb-rule" />

        <section aria-label="آمار دفتر">
          <div className="ch-nb-score-grid">
            <div className="ch-nb-score">
              <span className="ch-nb-score-label">تجربه‌ها</span>
              <span className="ch-nb-score-value">{toPersianDigits(reviewCount)}</span>
              <span className="ch-nb-score-base">تجربهٔ تأییدشده</span>
            </div>
            <div className="ch-nb-score">
              <span className="ch-nb-score-label">امتیاز کلی از ۵</span>
              <span className="ch-nb-score-value">
                {overallRating === null ? "—" : faDecimal(overallRating)}
              </span>
              <span className="ch-nb-score-base">
                {overallRating === null
                  ? ratedCount === 0
                    ? "هنوز تجربهٔ امتیازداری ثبت نشده"
                    : "تجربهٔ امتیازدار کافی نیست"
                  : `بر پایهٔ ${toPersianDigits(ratedCount)} تجربهٔ امتیازدار`}
              </span>
            </div>
          </div>
          {isSample && (
            <p className="ch-nb-note">
              داده‌های این دفتر (آمار و تجربه‌های زیر) نمایشی‌اند و ثبت یا تأیید
              واقعی ندارند.
            </p>
          )}
        </section>

        <section className="mt-10" aria-label="تجربه‌ها">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="ch-nb-h2">تجربه‌ها</h2>
            {isSample && <span className="ch-sample-badge">دادهٔ نمونه</span>}
          </div>
          {experiences.length === 0 ? (
            <p className="ch-nb-empty">
              هنوز تجربهٔ تأییدشده‌ای برای این دفتر ثبت نشده است.
            </p>
          ) : (
            <div>
              {experiences.map((exp, i) => (
                <article key={i} className="ch-nb-item">
                  <div className="ch-nb-item-meta">
                    <span>{exp.tagLabel}</span>
                    {exp.rating !== null && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span className="ch-nb-item-rating">{faDecimal(exp.rating)}</span>
                      </>
                    )}
                    <span aria-hidden="true">•</span>
                    <span>{exp.author}</span>
                  </div>
                  <p className="ch-nb-item-text">{exp.content}</p>
                  <p className="ch-nb-item-date">{exp.dateLabel}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </InnerShell>
  );
}
