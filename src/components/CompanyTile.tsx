"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import CompanyTileLogo from "@/components/CompanyTileLogo";
import { RatingBarDisplay } from "@/components/RatingBar";
import { toPersianDigits } from "@/lib/utils";

interface CompanyTileProps {
  company: {
    id: string;
    name: string;
    nameEn?: string | null;
    logoUrl?: string | null;
  };
  overallScore: number | null;
  interviewScore: number | null;
  workScore: number | null;
  ratedCount: number;
  background?: string;
  /** نشان اختیاری روی کاشی (مثلاً «۱۲ پاسخ») */
  badge?: string | null;
}

function formatScore(value: number | null): string {
  if (value === null) return "—";
  return `${toPersianDigits(value.toFixed(1))} از ۵`;
}

export default function CompanyTile({
  company,
  overallScore,
  interviewScore,
  workScore,
  ratedCount,
  background,
  badge,
}: CompanyTileProps) {
  const reduced = useReducedMotion();

  return (
    <Link
      href={`/company/${company.id}`}
      className="company-card group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      data-background={background}
    >
      {badge ? (
        <span className="company-tile-badge absolute top-2 start-2 z-[2] rounded-full border border-line bg-paper px-[8px] py-[3px] text-[10px] font-bold text-ink">
          {badge}
        </span>
      ) : null}

      {/* قاب لوگو: نمایان‌شدن تدریجی لوگو، همراه با «مهر» امتیاز */}
      <div className="company-tile-logo-slot relative flex flex-col items-center gap-3 pt-4">
        <motion.span
          className="company-tile-logo-frame relative flex size-16 items-center justify-center rounded-2xl border border-line bg-paper/70 p-2"
          initial={reduced ? false : { opacity: 0, scale: 0.86, rotate: -4 }}
          whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
          whileHover={reduced ? undefined : { scale: 1.06, rotate: 1.5 }}
        >
          <CompanyTileLogo
            src={company.logoUrl}
            name={company.name}
            nameEn={company.nameEn}
          />
        </motion.span>

        <span className="max-w-full text-[13px] font-bold leading-tight text-ink">
          {company.name}
        </span>
      </div>

      <div className="company-tile-details mt-auto flex flex-col items-center gap-2 border-t border-line pt-3 text-center">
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

        <span className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] leading-relaxed text-muted-foreground">
          {interviewScore !== null && (
            <span>مصاحبه {formatScore(interviewScore)}</span>
          )}
          {workScore !== null && (
            <span>همکاری {formatScore(workScore)}</span>
          )}
        </span>

        <span className="text-[10px] font-medium leading-relaxed text-muted-foreground">
          {ratedCount > 0
            ? `بر اساس ${toPersianDigits(ratedCount)} نظر امتیازدار`
            : "هنوز نظر امتیازداری ثبت نشده"}
        </span>
      </div>
    </Link>
  );
}
