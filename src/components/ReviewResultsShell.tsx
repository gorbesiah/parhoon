"use client";

import { motion, useReducedMotion } from "motion/react";
import { useSearchParams } from "next/navigation";

/**
 * پوستهٔ نتایج تجربه‌ها. با تغییر فیلتر/مرتب‌سازی (تغییر query string) لیست
 * دوباره mount می‌شود و یک fade/shift کوتاه (فقط transform و opacity، زیر ۳۰۰ms)
 * اجرا می‌کند. در prefers-reduced-motion انیمیشن حذف می‌شود.
 */
export default function ReviewResultsShell({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();
  const reduced = useReducedMotion();
  const queryKey = searchParams.toString();

  return (
    <motion.div
      key={queryKey}
      data-reveal
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.24, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}
