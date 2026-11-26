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
}: CompanyTileProps) {
  return (
    <Link
      href={`/company/${company.id}`}
      className="company-tile snow-noise group relative block overflow-hidden text-center font-black tracking-[-1.5px]"
      data-background={background}
    >
      <div className="company-tile-content flex h-full flex-col items-center justify-end px-3 py-5">
        <div className="company-tile-logo-slot absolute inset-0 flex items-center justify-center">
          <CompanyTileLogo
            src={company.logoUrl}
            name={company.name}
            nameEn={company.nameEn}
          />
        </div>

        <div className="company-tile-details flex w-full flex-col items-center gap-2 pb-3">
          <span className="max-w-full text-[13px] font-bold leading-tight text-ink">
            {company.name}
          </span>
          <RatingBarDisplay
            value={overallScore}
            decimalPlaces={1}
            className="company-tile-rating justify-center"
          />
          <span className="text-[11px] font-medium leading-relaxed text-ink">
            مصاحبه: {formatScore(interviewScore)} · همکاری: {formatScore(workScore)}
          </span>
          <span className="text-[11px] font-medium leading-relaxed text-ink">
            بر اساس {toPersianDigits(ratedCount)} نظر امتیازدار
          </span>
        </div>
      </div>
    </Link>
  );
}
