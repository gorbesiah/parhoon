"use client";

import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import type { ExplorerCompany } from "./LandingExplorer";

interface CompanyDetailPanelProps {
  company: ExplorerCompany | null;
  onClose: () => void;
}

/**
 * پنل نمایش اطلاعات شرکت انتخاب‌شده
 */
export default function CompanyDetailPanel({ company, onClose }: CompanyDetailPanelProps) {
  if (!company) return null;

  return (
    <AnimatePresence>
      {company && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[170] bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* پنل اطلاعات */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-4 top-1/2 z-[180] max-h-[80vh] w-auto max-w-2xl -translate-y-1/2 overflow-y-auto rounded-2xl border border-[color:var(--line)] bg-[color:var(--surface)]/95 p-6 shadow-2xl backdrop-blur-xl md:inset-x-auto md:left-1/2 md:w-full md:-translate-x-1/2 md:p-8"
          >
            {/* نویز */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.03]"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' /%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' /%3E%3C/svg%3E")`,
                backgroundRepeat: 'repeat',
              }}
            />

            <div className="relative z-10">
              {/* دکمه بستن */}
              <button
                onClick={onClose}
                className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center border border-[color:var(--ink)] text-2xl text-[color:var(--ink)] transition-colors hover:bg-[color:var(--ink)] hover:text-[color:var(--bg)]"
              >
                ×
              </button>

              {/* نام شرکت */}
              <h2 className="mb-4 font-vazirmatn text-3xl font-black text-[color:var(--ink)] md:text-4xl">
                {company.name}
              </h2>

              {/* امتیاز */}
              {company.overallScore !== null && (
                <div className="mb-4 flex items-baseline gap-2">
                  <span className="font-vazirmatn text-5xl font-black text-[color:var(--red)]">
                    {company.overallScore.toFixed(1)}
                  </span>
                  <span className="text-sm text-[color:var(--sub)]">
                    از {company.ratedCount} نظر
                  </span>
                </div>
              )}

              {/* توضیحات */}
              {company.description && (
                <p className="mb-6 text-[15px] leading-relaxed text-[color:var(--sub)]">
                  {company.description}
                </p>
              )}

              {/* آدرس */}
              {company.location && (
                <div className="mb-6">
                  <p className="text-sm text-[color:var(--sub)]">
                    <span className="font-bold">آدرس:</span> {company.location}
                  </p>
                </div>
              )}

              {/* تجربه‌های اخیر */}
              {company.experiences.length > 0 && (
                <div className="mb-6">
                  <h3 className="mb-3 font-vazirmatn text-lg font-bold text-[color:var(--ink)]">
                    تجربه‌های اخیر
                  </h3>
                  <div className="space-y-3">
                    {company.experiences.slice(0, 3).map((exp) => (
                      <div
                        key={exp.id}
                        className="border-r-2 border-[color:var(--red)] bg-[color:var(--surface)] p-3 text-sm"
                      >
                        <p className="line-clamp-2 text-[color:var(--ink)]">{exp.content}</p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-[color:var(--sub)]">
                          <span>{exp.tagLabel}</span>
                          <span>•</span>
                          <span>{exp.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* دکمه مشاهده کامل */}
              <Link
                href={`/company/${company.id}`}
                className="inline-flex items-center justify-center gap-2 border-2 border-[color:var(--ink)] bg-[color:var(--ink)] px-6 py-3 font-vazirmatn text-sm font-bold text-[color:var(--bg)] transition-colors hover:bg-transparent hover:text-[color:var(--ink)]"
              >
                مشاهده صفحه شرکت
              </Link>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
