"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import CompanyLogo from "@/components/CompanyLogo";
import { RatingBarDisplay } from "@/components/RatingBar";
import { toPersianDigits } from "@/lib/utils";

export interface ExplorerReview {
  id: string;
  content: string;
  tagLabel: string;
  rating: number | null;
  date: string;
}

export interface ExplorerCompany {
  id: string;
  name: string;
  logoUrl: string | null;
  reviewCount: number;
  overallScore: number | null;
  interviewScore: number | null;
  workScore: number | null;
  topReviews: ExplorerReview[];
}

interface LandingExplorerProps {
  companies: ExplorerCompany[];
  /** آیا کاربر لاگین است (برای مسیر دکمهٔ ثبت تجربه) */
  authed: boolean;
}

function scoreRows(company: ExplorerCompany) {
  return [
    { label: "کلی", value: company.overallScore },
    { label: "مصاحبه", value: company.interviewScore },
    { label: "همکاری", value: company.workScore },
  ].filter((row) => row.value !== null);
}

function PanelBody({ company, authed }: { company: ExplorerCompany; authed: boolean }) {
  const rows = scoreRows(company);
  const submitHref = authed
    ? `/company/${company.id}`
    : `/login?callbackUrl=${encodeURIComponent(`/company/${company.id}`)}`;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-4">
        <div className="shrink-0">
          <CompanyLogo src={company.logoUrl ?? undefined} name={company.name} size="lg" bare />
        </div>
        <div className="min-w-0">
          <h3 className="font-vazirmatn text-[26px] font-black leading-[1.3] tracking-tight text-ink">
            {company.name}
          </h3>
          <div className="mt-[6px] text-[12px] font-medium text-muted">
            {toPersianDigits(company.reviewCount)} تجربهٔ تأییدشده
          </div>
        </div>
      </div>

      {rows.length > 0 && (
        <div className="mt-[18px] flex flex-col gap-[10px] rounded-[2px] border border-line bg-white p-[14px]">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3">
              <span className="text-[12px] font-semibold text-muted">{row.label}</span>
              <RatingBarDisplay value={row.value} decimalPlaces={1} />
            </div>
          ))}
        </div>
      )}

      <div className="mt-[18px] flex-1">
        <div className="mb-[10px] flex items-center justify-between">
          <span className="text-[12px] font-bold text-ink">تازه‌ترین تجربه‌ها</span>
          <span aria-hidden="true" className="h-[2px] w-[22px] rounded-full bg-accent" />
        </div>
        {company.topReviews.length === 0 ? (
          <p className="text-[12px] leading-[2] text-muted">
            هنوز تجربه‌ای ثبت نشده — اولین تجربه را شما ثبت کنید.
          </p>
        ) : (
          <ul className="flex flex-col gap-[10px]">
            {company.topReviews.map((review) => (
              <li key={review.id}>
                <Link
                  href={`/company/${company.id}#review-${review.id}`}
                  className="group block rounded-[2px] border border-line bg-white p-[12px] transition-colors duration-200 hover:border-accent"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-line bg-surface-2 px-[7px] py-[3px] text-[9px] font-bold text-muted">
                      {review.tagLabel}
                    </span>
                    {review.rating !== null && (
                      <RatingBarDisplay value={review.rating} className="scale-90" />
                    )}
                    <span className="mr-auto text-[10px] text-muted">{review.date}</span>
                  </div>
                  <p className="mt-[8px] text-[13px] leading-[1.9] text-ink">
                    {review.content.slice(0, 90)}
                    {review.content.length > 90 ? "…" : ""}
                  </p>
                  <span className="mt-[6px] inline-block text-[10px] font-bold text-accent-deep group-hover:underline">
                    ادامهٔ تجربه ↗
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-[18px] flex flex-wrap items-center gap-3 border-t border-line pt-[14px]">
        <Link
          href={submitHref}
          className="rounded-[2px] bg-accent px-[18px] py-[10px] text-[13px] font-bold text-ink transition-opacity duration-200 hover:opacity-85"
        >
          ثبت تجربه
        </Link>
        <Link
          href={`/company/${company.id}`}
          className="rounded-[2px] border border-line px-[18px] py-[10px] text-[13px] font-bold text-ink transition-colors duration-200 hover:border-accent hover:text-accent-deep"
        >
          پروفایل شرکت
        </Link>
      </div>
    </div>
  );
}

/**
 * لندینگ جدید: ستون عمودی شرکت‌ها + پنل پروفایل/تجربه‌ها (دسکتاپ) و
 * strip افقی اسکرول‌شونده + شیت پایین (موبایل).
 */
export default function LandingExplorer({ companies, authed }: LandingExplorerProps) {
  const reduced = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string | null>(companies[0]?.id ?? null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const columnRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => companies.find((c) => c.id === selectedId) ?? companies[0] ?? null,
    [companies, selectedId],
  );

  // اسکرول ستون ← انتخاب شرکت نزدیک‌ترین به مرکز (فقط وقتی کاربر خودش کلیک نکرده)
  useEffect(() => {
    const root = columnRef.current;
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-company-card]"));
    if (cards.length === 0) return;

    let raf = 0;
    const pickCenter = () => {
      raf = 0;
      const rect = root.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      let best: HTMLElement | null = null;
      let bestDist = Infinity;
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        if (r.bottom < rect.top || r.top > rect.bottom) continue;
        const dist = Math.abs(r.top + r.height / 2 - mid);
        if (dist < bestDist) {
          bestDist = dist;
          best = card;
        }
      }
      if (best) setSelectedId(best.dataset.companyCard ?? null);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(pickCenter);
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced, companies]);

  function select(companyId: string, openSheet: boolean) {
    setSelectedId(companyId);
    if (openSheet) setSheetOpen(true);
    if (!openSheet) {
      const card = columnRef.current?.querySelector<HTMLElement>(
        `[data-company-card="${companyId}"]`,
      );
      card?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    }
  }

  if (companies.length === 0) {
    return (
      <div className="rounded-[2px] border border-line bg-white p-[26px] text-center">
        <p className="text-[14px] text-muted">
          هنوز شرکتی ثبت نشده. صفحهٔ شرکت‌ها را ببینید.
        </p>
        <Link
          href="/ranking"
          className="mt-[10px] inline-block text-[13px] font-bold text-accent-deep underline underline-offset-4"
        >
          مشاهدهٔ شرکت‌ها ↗
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* دسکتاپ: پنل راست + ستون ۲۲۰px چپ */}
      <div className="hidden lg:grid lg:grid-cols-[1fr_220px] lg:items-start lg:gap-[22px]">
        <div className="rounded-[2px] border border-line bg-white p-[24px]">
          {selected && <PanelBody company={selected} authed={authed} />}
        </div>
        <div className="lg:sticky lg:top-[20px]">
          <div
            ref={columnRef}
            role="tablist"
            aria-label="فهرست شرکت‌ها"
            aria-orientation="vertical"
            className="flex max-h-[calc(100vh-60px)] flex-col gap-[8px] overflow-y-auto rounded-[2px] border border-line bg-surface-2 p-[8px] [scrollbar-width:thin]"
          >
            {companies.map((company) => {
              const active = company.id === selected?.id;
              return (
                <button
                  key={company.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-company-card={company.id}
                  onClick={() => select(company.id, false)}
                  className={`flex shrink-0 items-center gap-[10px] rounded-[2px] border p-[10px] text-start transition-[background-color,border-color] duration-200 ${
                    active
                      ? "border-accent bg-white shadow-[0_1px_0_0_var(--line)]"
                      : "border-transparent bg-white/60 hover:border-line"
                  }`}
                >
                  <CompanyLogo src={company.logoUrl ?? undefined} name={company.name} size="sm" mono />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold text-ink">
                      {company.name}
                    </span>
                    <span className={`block text-[10px] ${active ? "text-accent-deep" : "text-muted"}`}>
                      {toPersianDigits(company.reviewCount)} تجربه
                    </span>
                  </span>
                  {active && (
                    <span aria-hidden="true" className="h-[18px] w-[3px] shrink-0 rounded-full bg-accent" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* موبایل/تبلت: strip افقی با snap */}
      <div className="lg:hidden">
        <div
          role="tablist"
          aria-label="فهرست شرکت‌ها"
          className="flex snap-x snap-mandatory gap-[10px] overflow-x-auto pb-[10px] [scrollbar-width:thin]"
        >
          {companies.map((company) => {
            const active = company.id === selected?.id;
            return (
              <button
                key={company.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => select(company.id, true)}
                className={`flex w-[124px] shrink-0 snap-center flex-col items-center gap-[8px] rounded-[2px] border p-[12px] transition-[border-color,background-color] duration-200 ${
                  active ? "border-accent bg-white" : "border-line bg-white"
                }`}
              >
                <CompanyLogo src={company.logoUrl ?? undefined} name={company.name} size="sm" mono />
                <span className="w-full truncate text-center text-[12px] font-bold text-ink">
                  {company.name}
                </span>
                <span className="text-[10px] text-muted">
                  {toPersianDigits(company.reviewCount)} تجربه
                </span>
              </button>
            );
          })}
        </div>

        {/* شیت پایین: پروفایل + تجربه‌ها */}
        {sheetOpen && selected && (
          <div className="fixed inset-x-0 bottom-0 z-[90]">
            <button
              type="button"
              aria-label="بستن پنل شرکت"
              onClick={() => setSheetOpen(false)}
              className="fixed inset-0 -z-10 bg-ink/40"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`پروفایل ${selected.name}`}
              className="max-h-[75vh] overflow-y-auto border-t-[2px] border-ink bg-paper px-[18px] py-[18px] [scrollbar-width:thin]"
            >
              <div className="mb-[14px] flex items-center justify-between">
                <span className="h-[3px] w-[44px] rounded-full bg-accent" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="rounded-[2px] border border-line px-[12px] py-[6px] text-[11px] font-bold text-muted hover:border-accent hover:text-accent-deep"
                >
                  بستن ✕
                </button>
              </div>
              <PanelBody company={selected} authed={authed} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
