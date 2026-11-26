"use client";

import { useEffect } from "react";

const HIGHLIGHT_CLASS = "review-target";
const HIGHLIGHT_DURATION_MS = 2000;

/**
 * پس از باز شدن صفحه با لنگر (#review-...)، همان نظر را در نمای دیده می‌آورد
 * (اسکرول نرم، مگر prefers-reduced-motion) و برای ~۲ ثانیه هایلایت ملایمی
 * (ring accent) روی آن نگه می‌دارد.
 */
export default function ReviewScroller() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const id = hash.replace("#", "");
    const target = document.getElementById(id);
    if (!target) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "center",
    });
    target.classList.add(HIGHLIGHT_CLASS);
    const timer = setTimeout(() => {
      target.classList.remove(HIGHLIGHT_CLASS);
    }, HIGHLIGHT_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  return null;
}
