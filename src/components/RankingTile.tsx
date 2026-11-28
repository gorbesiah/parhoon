"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import CompanyTileLogo from "@/components/CompanyTileLogo";
import { RatingBarDisplay } from "@/components/RatingBar";
import { toPersianDigits } from "@/lib/utils";

interface RankingTileProps {
  company: {
    id: string;
    name: string;
    nameEn?: string | null;
    logoUrl?: string | null;
  };
  overallScore: number | null;
  interviewScore: number | null;
  workScore: number | null;
  /** تعداد تجربه‌های تأییدشدهٔ سطح‌بالا */
  reviewCount: number;
}

function formatScore(value: number | null): string {
  if (value === null) return "—";
  return `${toPersianDigits(value.toFixed(1))} از ۵`;
}

/**
 * تایل شرکت برای صفحهٔ /ranking — نسبتاً بلند (tall)، با لوگو، نام و مهر امتیاز.
 * رنگ‌ها فقط از توکن‌های موجود در globals.css گرفته شده‌اند.
 */
export default function RankingTile({
  company,
  overallScore,
  interviewScore,
  workScore,
  reviewCount,
}: RankingTileProps) {
  const reduced = useReducedMotion();

  return (
    <Link
      href={`/company/${company.id}`}
      className="group relative flex w-full aspect-[3/4] min-h-[260px] flex-col items-center justify-between gap-4 rounded-[2px] border border-line bg-white p-4 text-center transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] w-full origin-center scale-x-0 bg-accent transition-transform duration-200 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />

      <div className="flex w-full flex-col items-center gap-3 pt-2">
        <motion.span
          className="flex size-20 items-center justify-center rounded-[2px] border border-line bg-paper/70 p-2"
          whileHover={reduced ? undefined : { scale: 1.06 }}
          transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <CompanyTileLogo
            src={company.logoUrl}
            name={company.name}
            nameEn={company.nameEn}
          />
        </motion.span>

        <span className="max-w-full text-[15px] font-bold leading-tight text-ink">
          {company.name}
        </span>
        {company.nameEn ? (
          <span className="font-vazirmatn text-[11px] leading-tight text-muted">
            {company.nameEn}
          </span>
        ) : null}
      </div>

      <div className="flex w-full flex-col items-center gap-2 border-t border-line pt-3">
        <span className="score-stamp text-[13px]">
          {overallScore === null
            ? "بدون امتیاز"
            : `${toPersianDigits(overallScore.toFixed(1))} از ۵`}
        </span>

        <RatingBarDisplay
          value={overallScore}
          decimalPlaces={1}
          className="company-tile-rating justify-center"
        />

        <span className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] leading-relaxed text-muted">
          {interviewScore !== null && <span>مصاحبه {formatScore(interviewScore)}</span>}
          {workScore !== null && <span>همکاری {formatScore(workScore)}</span>}
        </span>

        <span className="text-[12px] font-medium leading-relaxed text-muted">
          {reviewCount > 0
            ? `${toPersianDigits(reviewCount)} تجربهٔ تأییدشده`
            : "هنوز تجربه‌ای ثبت نشده"}
        </span>
      </div>
    </Link>
  );
}
