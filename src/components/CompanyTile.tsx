"use client";

import Link from "next/link";
import { RatingBarDisplay } from "@/components/RatingBar";
import SampleBadge from "@/components/SampleBadge";
import { toPersianDigits } from "@/lib/utils";

interface CompanyTileProps {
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
  ratedCount: number;
  background?: string;
  /** نشان اختیاری روی کاشی (مثلاً «۱۲ پاسخ») */
  badge?: string | null;
}

/**
 * تایل شرکت — نسخهٔ مینیمال و تحریریه:
 * فقط نام (بدون لوگو، مطابق Design Brief §3 و §13)، امتیاز و تعداد تجربه.
 * حالت تعامل با خط تاکید بالای کاشی و رنگ متن انجام می‌شود.
 */
export default function CompanyTile({
  company,
  overallScore,
  interviewScore,
  workScore,
  ratedCount,
  background,
  badge,
}: CompanyTileProps) {
  return (
    <Link
      href={`/company/${company.id}`}
      className="company-card group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      data-background={background}
    >
      {badge ? (
        <span className="absolute top-2 start-2 z-[2] border border-line bg-paper px-[8px] py-[3px] text-[10px] font-bold text-ink">
          {badge}
        </span>
      ) : null}

      <span className="flex flex-wrap items-center gap-2">
        <span className="font-vazirmatn text-[15px] font-bold leading-tight text-ink">
          {company.name}
        </span>
        {company.isSample ? <SampleBadge /> : null}
      </span>

      <div className="mt-auto flex flex-col gap-2 border-t border-line pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-bold text-ink">
            {overallScore === null
              ? "بدون امتیاز"
              : `${toPersianDigits(overallScore.toFixed(1))} از ۵`}
          </span>
          <RatingBarDisplay value={overallScore} decimalPlaces={1} />
        </div>

        {(interviewScore !== null || workScore !== null) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
            {interviewScore !== null && (
              <span>مصاحبه {toPersianDigits(interviewScore.toFixed(1))}</span>
            )}
            {workScore !== null && (
              <span>همکاری {toPersianDigits(workScore.toFixed(1))}</span>
            )}
          </div>
        )}

        <span className="text-[10px] leading-relaxed text-muted">
          {ratedCount > 0
            ? `بر اساس ${toPersianDigits(ratedCount)} تجربهٔ امتیازدار`
            : "هنوز تجربهٔ امتیازداری ثبت نشده"}
        </span>
      </div>
    </Link>
  );
}
