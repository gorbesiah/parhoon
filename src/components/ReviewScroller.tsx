"use client";

import { useEffect } from "react";

/**
 * پس از باز شدن صفحه با لنگر (#review-...)، همان نظر را در نمای دیده می‌آورد
 * و اسکرول نرم تا آن انجام می‌دهد.
 */
export default function ReviewScroller() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const id = hash.replace("#", "");
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.classList.add("review-target");
  }, []);

  return null;
}
