"use client";

import { type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

/**
 * گذار بین صفحه‌ها — کوتاه و آرام (۱۸۰ms).
 *
 * نکتهٔ hydration: مقدار `initial` باید روی سرور و کلاینت یکسان باشد،
 * وگرنه React خطای hydration می‌دهد (کاربرانی که
 * `prefers-reduced-motion: reduce` دارند در رندر اولیه مقدار متفاوتی
 * از `useReducedMotion()` می‌گیرند). بنابراین:
 *   - `initial` همیشه یکسان است (fade + ۸ پیکسل جابه‌جایی)
 *   - فقط مدت‌زمان ترنزیشن بر پایهٔ ترجیح کاربر تغییر می‌کند
 *   - برای کاربرانی که کاهش حرکت را خواسته‌اند، CSS در globals.css
 *     استایل اولیه را خنثی می‌کند تا محتوا فوراً و بدون پرش دیده شود.
 */
export default function Template({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      data-page-transition
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.18, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
