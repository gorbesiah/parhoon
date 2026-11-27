import Link from "next/link";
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
  return (
    <Link
      href={`/company/${company.id}`}
      className="company-tile snow-noise group relative block overflow-hidden text-center font-black tracking-[-1.5px]"
      data-background={background}
    >
      <div className="company-tile-content relative h-full w-full">
        {badge ? (
          <span className="company-tile-badge absolute top-2 start-2 z-[2] rounded-[2px] border border-line bg-paper px-[6px] py-[3px] text-[9px] font-bold text-ink">
            {badge}
          </span>
        ) : null}
        <div className="company-tile-logo-slot absolute inset-0 flex items-center justify-center">
          <span className="company-tile-logo-frame">
            <CompanyTileLogo
              src={company.logoUrl}
              name={company.name}
              nameEn={company.nameEn}
            />
          </span>
        </div>

        <div className="company-tile-details absolute inset-x-0 bottom-0 flex h-1/2 flex-col items-center justify-center gap-2 px-3 pb-3">
          <span className="max-w-full text-[13px] font-bold leading-tight text-ink">
            {company.name}
          </span>
          <RatingBarDisplay
            value={overallScore}
            decimalPlaces={1}
            className="company-tile-rating justify-center"
          />
          {interviewScore !== null && (
            <span className="text-[11px] font-medium leading-relaxed text-ink">
              مصاحبه: {formatScore(interviewScore)}
            </span>
          )}
          {workScore !== null && (
            <span className="text-[11px] font-medium leading-relaxed text-ink">
              همکاری: {formatScore(workScore)}
            </span>
          )}
          {ratedCount > 0 && (
            <span className="text-[10px] font-medium leading-relaxed text-ink">
              بر اساس {toPersianDigits(ratedCount)} نظر امتیازدار
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
