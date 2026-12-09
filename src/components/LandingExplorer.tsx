"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { RatingBarDisplay } from "@/components/RatingBar";
import SampleBadge from "@/components/SampleBadge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toPersianDigits } from "@/lib/utils";

export interface ExplorerExperience {
  id: string;
  content: string;
  tagLabel: string;
  rating: number | null;
  date: string;
}

export interface ExplorerCompany {
  id: string;
  /** نشانی یکتای دفتر — برای صفحهٔ /notebook/[slug] */
  slug: string;
  name: string;
  /** دادهٔ نمایشی/تأییدنشده — با برچسب «نمونه» مشخص می‌شود */
  isSample: boolean;
  description: string | null;
  location: string | null;
  experienceCount: number;
  overallScore: number | null;
  /** تعداد تجربه‌های امتیازدار (مبنای امتیاز تجمیعی) */
  ratedCount: number;
  experiences: ExplorerExperience[];
}

interface LandingExplorerProps {
  companies: ExplorerCompany[];
  /** آیا کاربر وارد شده است (برای مسیر دکمهٔ ثبت تجربه) */
  authed: boolean;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * نوار عمودی شرکت‌ها (لندینگ v3):
 *  - دسکتاپ: نوار عمودی نام‌ها در سمت راست + پنل شرکت در کنار آن.
 *  - موبایل: نوار عمودی نام‌ها + شیت جزئیات شرکت.
 *  - لاجیک انتخاب (اسکرول/کلیک/وسط‌نهادن) حفظ شده است.
 */
export default function LandingExplorer({ companies, authed }: LandingExplorerProps) {
  const reduced = useReducedMotion();
  const [activeId, setActiveId] = useState<string | null>(companies[0]?.id ?? null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const columnRef = useRef<HTMLDivElement>(null);
  const initialCentered = useRef(false);

  const active = useMemo(
    () => companies.find((company) => company.id === activeId) ?? companies[0] ?? null,
    [companies, activeId],
  );

  /**
   * تا وقتی اسکرول برنامه‌نویسی‌شده (بعد از کلیک/لمس) در جریان است،
   * انتخاب بر اساس عبور از مرکز انجام نشود تا انتخاب کاربر بازنویسی نشود.
   */
  const manualSelectUntil = useRef(0);

  /** علامت‌گذاری انتخاب دستی (کلیک/لمس) تا پایان اسکرول نرم */
  const markManualSelect = useCallback(() => {
    manualSelectUntil.current = Date.now() + 1500;
  }, []);

  /** انتخاب شرکتی که از مرکز انتخابگر عمودی عبور می‌کند */
  const pickFromCenter = useCallback(() => {
    if (Date.now() < manualSelectUntil.current) return;
    const root = columnRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-company-name]"));
    if (items.length === 0) return;
    const rect = root.getBoundingClientRect();
    const middle = rect.top + rect.height / 2;
    let closest: HTMLElement | null = null;
    let closestDistance = Infinity;
    for (const item of items) {
      const itemRect = item.getBoundingClientRect();
      const distance = Math.abs(itemRect.top + itemRect.height / 2 - middle);
      if (distance < closestDistance) {
        closestDistance = distance;
        closest = item;
      }
    }
    const id = closest?.dataset.companyName;
    if (id) setActiveId(id);
  }, []);

  useEffect(() => {
    const root = columnRef.current;
    if (!root) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        pickFromCenter();
      });
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pickFromCenter]);

  /** در بار اول، نام فعال را روی نشانگر مرکزی می‌نشانیم (بدون اسکرول‌جک در ادامه) */
  useEffect(() => {
    if (initialCentered.current) return;
    const root = columnRef.current;
    const id = activeId;
    if (!root || !id) return;
    const item = root.querySelector<HTMLElement>(`[data-company-name="${id}"]`);
    if (!item) return;
    initialCentered.current = true;
    const rootRect = root.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    const delta =
      itemRect.top + itemRect.height / 2 - (rootRect.top + rootRect.height / 2);
    root.scrollTop += delta;
  }, [activeId]);

  function selectFromColumn(id: string) {
    setActiveId(id);
    // تا پایان اسکرول نرم، انتخاب دستی کاربر بازنویسی نشود
    markManualSelect();
    const item = columnRef.current?.querySelector<HTMLElement>(`[data-company-name="${id}"]`);
    item?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  }

  function selectOnMobile(id: string) {
    setActiveId(id);
    markManualSelect();
    setSheetOpen(true);
  }

  if (companies.length === 0) {
    return (
      <div className="landing-rail-empty">
        <p className="text-[14px] leading-[2] text-muted">
          هنوز شرکتی با تجربهٔ تأییدشده ثبت نشده است.
        </p>
        <Link href="/ranking" className="btn-text mt-3 inline-block underline">
          مشاهدهٔ شرکت‌ها
        </Link>
      </div>
    );
  }

  /**
   * واریانت‌ها عمداً بین سرور و کلاینت یکسان‌اند (تا هیدریشن mismatch ندهد).
   * حالت reduced-motion در CSS با media query اعمال می‌شود: نام‌ها فوری و
   * بدون stagger دیده می‌شوند.
   */
  const listVariants = {
    hidden: { opacity: 0, x: 48 },
    show: {
      opacity: 1,
      x: 0,
      transition: { staggerChildren: reduced ? 0 : 0.05 },
    },
  };
  const itemVariants = {
    hidden: { opacity: 0, x: 36 },
    show: {
      opacity: 1,
      x: 0,
      transition: { duration: reduced ? 0 : 0.45, ease: EASE },
    },
  };

  return (
    <div className="landing-rail-layout">
      {/* نوار عمودی شرکت‌ها — دسکتاپ */}
      <div className="hidden lg:block">
        <div className="sticky top-[88px]">
          <p className="mb-3 text-[11px] font-bold text-muted">
            {toPersianDigits(companies.length)} شرکت
          </p>
          <div
            ref={columnRef}
            role="group"
            aria-label="فهرست شرکت‌ها"
            className="landing-rail-scroll"
          >
            <motion.div
              variants={listVariants}
              initial="hidden"
              whileInView="show"
              viewport={{ once: false, amount: 0.2 }}
            >
              {companies.map((company) => (
                <motion.button
                  key={company.id}
                  type="button"
                  variants={itemVariants}
                  data-company-name={company.id}
                  aria-pressed={company.id === active?.id}
                  onClick={() => selectFromColumn(company.id)}
                  className="landing-rail-name"
                  data-active={company.id === active?.id}
                >
                  <span>{company.name}</span>
                  {company.isSample ? (
                    <span className="landing-rail-tag">نمونه</span>
                  ) : null}
                </motion.button>
              ))}
            </motion.div>
            <span className="selector-marker" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* نوار عمودی شرکت‌ها — موبایل */}
      <div className="lg:hidden">
        <p className="mb-3 text-[11px] font-bold text-muted">
          {toPersianDigits(companies.length)} شرکت
        </p>
        <motion.div
          variants={listVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: false, amount: 0.1 }}
        >
          {companies.map((company) => (
            <motion.button
              key={company.id}
              type="button"
              variants={itemVariants}
              data-company-name={company.id}
              aria-pressed={company.id === active?.id}
              onClick={() => selectOnMobile(company.id)}
              className="landing-rail-name landing-rail-name--mobile"
              data-active={company.id === active?.id}
            >
              <span>{company.name}</span>
              {company.isSample ? (
                <span className="landing-rail-tag">نمونه</span>
              ) : null}
            </motion.button>
          ))}
        </motion.div>
      </div>

      {/* پنل شرکت — دسکتاپ */}
      <div className="hidden min-w-0 lg:block">
        <AnimatePresence mode="wait" initial={false}>
          {active && (
            <motion.article
              key={active.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
              aria-live="polite"
            >
              <CompanyPanel company={active} authed={authed} />
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      {/* پنل شرکت — موبایل (شیت) */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="landing-sheet bg-paper text-ink">
          <SheetHeader>
            <SheetTitle className="sr-only">جزئیات شرکت</SheetTitle>
          </SheetHeader>
          {active ? (
            <div className="max-h-[72vh] overflow-y-auto px-5 pb-8">
              <CompanyPanel company={active} authed={authed} />
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function CompanyPanel({
  company,
  authed,
}: {
  company: ExplorerCompany;
  authed: boolean;
}) {
  return (
    <>
      <header className="border-b border-line pb-5">
        <h2 className="flex flex-wrap items-center gap-3 font-vazirmatn text-[clamp(26px,3.4vw,40px)] font-black leading-[1.25] tracking-tight text-ink">
          {company.name}
          {company.isSample ? <SampleBadge /> : null}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
          <span>{toPersianDigits(company.experienceCount)} تجربهٔ تأییدشده</span>
          {company.location && <span>{company.location}</span>}
          {company.overallScore !== null && (
            <span className="flex flex-wrap items-center gap-2">
              میانگین امتیاز
              <RatingBarDisplay value={company.overallScore} decimalPlaces={1} />
              <span className="text-[12px] text-muted">
                بر پایهٔ {toPersianDigits(company.ratedCount)} تجربهٔ امتیازدار
              </span>
            </span>
          )}
        </div>
        {company.description && (
          <p className="mt-4 max-w-[60ch] text-[14px] leading-[2] text-muted">
            {company.description}
          </p>
        )}
      </header>

      <section aria-label="تازه‌ترین تجربه‌ها" className="pt-5">
        <div className="flex items-center justify-between">
          <h3 className="font-vazirmatn text-[17px] font-bold text-ink">
            تازه‌ترین تجربه‌ها
          </h3>
          <Link
            href="/reviews"
            className="btn-text inline-flex min-h-[28px] items-center text-[12px] underline"
          >
            همهٔ تجربه‌ها
          </Link>
        </div>

        {company.experiences.length === 0 ? (
          <p className="mt-4 border border-line bg-surface p-6 text-[13px] leading-[2] text-muted">
            هنوز تجربه‌ای برای این شرکت منتشر نشده. اگر تجربه‌ای داری، اولین نفری باش که آن را
            ثبت می‌کنی.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col">
            {company.experiences.map((experience) => (
              <li key={experience.id} className="border-b border-line">
                <Link
                  href={`/company/${company.id}#review-${experience.id}`}
                  className="group block py-4 transition-colors duration-200"
                >
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
                    <span className="border border-line px-2 py-[2px] text-[10px] font-bold">
                      {experience.tagLabel}
                    </span>
                    {experience.rating !== null && (
                      <RatingBarDisplay value={experience.rating} decimalPlaces={1} />
                    )}
                    <span>{experience.date}</span>
                  </div>
                  <p className="mt-2 max-w-[60ch] text-[14px] leading-[2] text-ink">
                    {experience.content.slice(0, 220)}
                    {experience.content.length > 220 ? "…" : ""}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href={
              authed
                ? `/company/${company.id}`
                : `/login?callbackUrl=${encodeURIComponent(`/company/${company.id}`)}`
            }
            className="btn-primary"
          >
            ثبت تجربه
          </Link>
          <Link href={`/company/${company.id}`} className="btn-outline">
            صفحهٔ شرکت
          </Link>
        </div>
      </section>
    </>
  );
}
