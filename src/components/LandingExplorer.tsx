"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { RatingBarDisplay } from "@/components/RatingBar";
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
  name: string;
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

/**
 * لندینگ بر اساس Design Brief §5–§7:
 *  - دسکتاپ: انتخابگر عمودی نام شرکت‌ها (فقط متن، بدون لوگو) در سمت راست
 *    با نشانگر ثابت در مرکز؛ محتوای اصلی (پروفایل + فید تجربه‌ها) در میانه.
 *  - موبایل: نوار افقی نام شرکت‌ها + محتوا زیر آن.
 *  - فعال‌سازی شرکت هم با اسکرول و هم با کلیک/لمس.
 */
export default function LandingExplorer({ companies, authed }: LandingExplorerProps) {
  const reduced = useReducedMotion();
  const [activeId, setActiveId] = useState<string | null>(companies[0]?.id ?? null);
  const columnRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const initialCentered = useRef(false);

  const active = useMemo(
    () => companies.find((company) => company.id === activeId) ?? companies[0] ?? null,
    [companies, activeId],
  );

  /** انتخاب شرکتی که از مرکز انتخابگر عمودی عبور می‌کند */
  const pickFromCenter = useCallback(() => {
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
    const item = columnRef.current?.querySelector<HTMLElement>(`[data-company-name="${id}"]`);
    item?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  }
  function selectFromStrip(id: string) {
    setActiveId(id);
    const item = stripRef.current?.querySelector<HTMLElement>(`[data-company-name="${id}"]`);
    item?.scrollIntoView({ inline: "center", block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }

  if (companies.length === 0) {
    return (
      <div className="border border-line bg-surface p-8 text-center">
        <p className="text-[14px] text-muted">هنوز شرکتی با تجربهٔ تأییدشده ثبت نشده است.</p>
        <Link href="/ranking" className="btn-text mt-3 inline-block underline">
          مشاهدهٔ شرکت‌ها
        </Link>
      </div>
    );
  }

  return (
    <div className="landing-grid">
      {/* انتخابگر شرکت‌ها — دسکتاپ */}
      <div className="relative hidden lg:block">
        <div className="sticky top-[88px]">
          <p className="mb-2 text-[11px] font-bold text-muted">
            {toPersianDigits(companies.length)} شرکت
          </p>
          <div
            ref={columnRef}
            role="group"
            aria-label="فهرست شرکت‌ها"
            className="relative max-h-[calc(100vh-180px)] overflow-y-auto border-y border-line pe-1 [scrollbar-width:thin]"
          >
            {companies.map((company) => (
              <button
                key={company.id}
                type="button"
                data-company-name={company.id}
                aria-pressed={company.id === active?.id}
                onClick={() => selectFromColumn(company.id)}
                className="selector-name"
                data-active={company.id === active?.id}
              >
                {company.name}
              </button>
            ))}
          </div>
          <span className="selector-marker" aria-hidden="true" />
        </div>
      </div>

      {/* انتخابگر شرکت‌ها — موبایل/تبلت */}
      <div className="lg:hidden">
        <p className="mb-2 text-[11px] font-bold text-muted">
          {toPersianDigits(companies.length)} شرکت
        </p>
        <div
          ref={stripRef}
          role="group"
          aria-label="فهرست شرکت‌ها"
          className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]"
        >
          {companies.map((company) => (
            <button
              key={company.id}
              type="button"
              data-company-name={company.id}
              aria-pressed={company.id === active?.id}
              onClick={() => selectFromStrip(company.id)}
              className="shrink-0 whitespace-nowrap border px-3 py-2 text-[13px] transition-colors duration-200"
              style={{
                borderColor: company.id === active?.id ? "var(--accent)" : "var(--line)",
                color: company.id === active?.id ? "var(--ink)" : "var(--muted)",
                fontWeight: company.id === active?.id ? 800 : 400,
                background: company.id === active?.id ? "var(--surface)" : "transparent",
              }}
            >
              {company.name}
            </button>
          ))}
        </div>
      </div>

      {/* محتوای اصلی — پروفایل + فید تجربه‌ها */}
      <div className="min-w-0">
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
              <header className="border-b border-line pb-5">
                <h2 className="font-vazirmatn text-[clamp(26px,3.4vw,40px)] font-black leading-[1.25] tracking-tight text-ink">
                  {active.name}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
                  <span>{toPersianDigits(active.experienceCount)} تجربهٔ تأییدشده</span>
                  {active.location && <span>{active.location}</span>}
                  {active.overallScore !== null && (
                    <span className="flex flex-wrap items-center gap-2">
                      میانگین امتیاز
                      <RatingBarDisplay value={active.overallScore} decimalPlaces={1} />
                      <span className="text-[12px] text-muted">
                        بر پایهٔ {toPersianDigits(active.ratedCount)} تجربهٔ امتیازدار
                      </span>
                    </span>
                  )}
                </div>
                {active.description && (
                  <p className="mt-4 max-w-[60ch] text-[14px] leading-[2] text-muted">
                    {active.description}
                  </p>
                )}
              </header>

              <section aria-label="تازه‌ترین تجربه‌ها" className="pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-vazirmatn text-[17px] font-bold text-ink">تازه‌ترین تجربه‌ها</h3>
                  <Link href="/reviews" className="btn-text inline-flex min-h-[28px] items-center text-[12px] underline">
                    همهٔ تجربه‌ها
                  </Link>
                </div>

                {active.experiences.length === 0 ? (
                  <p className="mt-4 border border-line bg-surface p-6 text-[13px] leading-[2] text-muted">
                    هنوز تجربه‌ای برای این شرکت منتشر نشده. اگر تجربه‌ای داری، اولین نفری باش که
                    آن را ثبت می‌کند.
                  </p>
                ) : (
                  <ul className="mt-3 flex flex-col">
                    {active.experiences.map((experience) => (
                      <li key={experience.id} className="border-b border-line">
                        <Link
                          href={`/company/${active.id}#review-${experience.id}`}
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
                        ? `/company/${active.id}`
                        : `/login?callbackUrl=${encodeURIComponent(`/company/${active.id}`)}`
                    }
                    className="btn-primary"
                  >
                    ثبت تجربه
                  </Link>
                  <Link href={`/company/${active.id}`} className="btn-outline">
                    صفحهٔ شرکت
                  </Link>
                </div>
              </section>
            </motion.article>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
