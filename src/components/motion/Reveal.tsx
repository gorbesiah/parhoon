"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * نمایش تدریجی محتوا هنگام ورود به دید.
 *
 * نکتهٔ hydration: مقدار `initial` باید روی سرور و کلاینت یکسان باشد.
 * `useReducedMotion()` روی سرور همیشه `false` برمی‌گرداند ولی روی کلاینت
 * (برای کاربرانی که `prefers-reduced-motion: reduce` دارند) `true` است؛
 * اگر این مقدار در `initial` اثر بگذارد، HTML رندرشده با رندر کلاینت فرق
 * می‌کند و React خطای hydration می‌دهد.
 *
 * راه‌حل: `initial` همیشه یکسان است و فقط مدت‌زمان انیمیشن تغییر می‌کند؛
 * برای کاربرانی که کاهش حرکت را خواسته‌اند، CSS در globals.css
 * (`[data-reveal]`) استایل اولیه را خنثی می‌کند تا محتوا فوراً دیده شود.
 */
export default function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      data-reveal
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: reduced ? 0 : 0.35, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}
