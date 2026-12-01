"use client";

import Link from "next/link";
import { RatingBarDisplay } from "@/components/RatingBar";
import SampleBadge from "@/components/SampleBadge";
import { toPersianDigits } from "@/lib/utils";

interface RankingTileProps {
  company: {
    id: string;
    name: string;
    nameEn?: string | null;
    /** دادهٔ نمایشی/تأییدنشده — با برچسب «نمونه» مشخص می‌شود */
    isSample?: boolean;
  };
  overallScore: number | null;
  interviewScore: number | null;
  workScore: number | null;
  /** تعداد تجربه‌های تأییدشدهٔ سطح‌بالا */
  reviewCount: number;
  /** تعداد تجربه‌های امتیازدار (مبنای محاسبهٔ امتیاز) */
  ratedCount: number;
  /** جایگاه در فهرست (شماره‌گذاری واقعی، نه تزئین) */
  position?: number;
}

/**
 * ردیف فهرست شرکت‌ها — چیدمان تحریریه و سطری:
 * فقط نام، شمار تجربه و امتیاز؛ بدون لوگو و بدون کارت‌های شبکه‌ای
 * (Design Brief §3، §5 و §13).
 */
export default function RankingTile({
  company,
  overallScore,
  interviewScore,
  workScore,
  reviewCount,
  ratedCount,
  position,
}: RankingTileProps) {
  return (
    <Link
      href={`/company/${company.id}`}
      className="group flex w-full items-center justify-between gap-4 border-b border-line py-4 transition-colors duration-200 hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
    >
      <span className="flex min-w-0 items-baseline gap-3">
        {position !== undefined && (
          <span className="w-6 shrink-0 text-[12px] font-bold text-muted">
            {toPersianDigits(position)}
          </span>
        )}
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-vazirmatn text-[16px] font-bold leading-tight text-ink">
              {company.name}
            </span>
            {company.isSample ? <SampleBadge /> : null}
          </span>
          <span className="text-[12px] text-muted">
            {reviewCount > 0
              ? `${toPersianDigits(reviewCount)} تجربهٔ تأییدشده`
              : "هنوز تجربه‌ای ثبت نشده"}
            {(interviewScore !== null || workScore !== null) && (
              <span className="ms-3">
                {interviewScore !== null && `مصاحبه ${toPersianDigits(interviewScore.toFixed(1))}`}
                {interviewScore !== null && workScore !== null && " — "}
                {workScore !== null && `همکاری ${toPersianDigits(workScore.toFixed(1))}`}
              </span>
            )}
            {overallScore !== null && (
              <span className="ms-3">بر پایهٔ {toPersianDigits(ratedCount)} تجربهٔ امتیازدار</span>
            )}
          </span>
        </span>
      </span>

      <span className="flex shrink-0 items-center gap-3">
        <RatingBarDisplay value={overallScore} decimalPlaces={1} />
        <span className="score-stamp text-[13px]">
          {overallScore === null
            ? "بدون امتیاز"
            : `${toPersianDigits(overallScore.toFixed(1))} از ۵`}
        </span>
      </span>
    </Link>
  );
}
