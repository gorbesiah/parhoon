"use client";

import { useRouter } from "next/navigation";
import { SORT_OPTIONS, TAG_FILTER_OPTIONS } from "@/lib/review-filters";

interface ReviewChipFilterProps {
  tag?: string;
  sort?: string;
}

const CHIP_CLASS =
  "rounded-[2px] border px-3 py-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2";

export default function ReviewChipFilter({ tag, sort }: ReviewChipFilterProps) {
  const router = useRouter();
  const activeSort = sort ?? "newest";

  function navigate(nextTag: string, nextSort: string) {
    const params = new URLSearchParams();
    if (nextTag) params.set("tag", nextTag);
    if (nextSort !== "newest") params.set("sort", nextSort);
    const query = params.toString();
    router.replace(query ? `/?${query}` : "/", { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="فیلتر و مرتب‌سازی نظرات">
      {TAG_FILTER_OPTIONS.map((option) => {
        const active = (tag ?? "") === option.key;
        return (
          <button
            key={option.key || "all"}
            type="button"
            aria-pressed={active}
            onClick={() => navigate(option.key, activeSort)}
            className={cnChip(active)}
          >
            {option.label}
          </button>
        );
      })}

      <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />

      <span className="me-1 text-[11px] font-medium text-muted">مرتب‌سازی:</span>
      {SORT_OPTIONS.map((option) => {
        const active = activeSort === option.key;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={active}
            onClick={() => navigate(tag ?? "", option.key)}
            className={cnChip(active)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function cnChip(active: boolean): string {
  return `${CHIP_CLASS} ${
    active
      ? "border-ink bg-ink text-paper hover:bg-accent hover:border-accent"
      : "border-line bg-white text-ink hover:border-accent hover:text-accent-deep"
  }`;
}
