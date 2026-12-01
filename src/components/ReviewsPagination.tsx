import Link from "next/link";
import { toPersianDigits } from "@/lib/utils";

interface ReviewsPaginationProps {
  page: number;
  totalPages: number;
  /** ساخت لینک هر صفحه (پارامترهای فیلتر باید حفظ شوند) */
  hrefFor: (page: number) => string;
}

function pageWindow(page: number, totalPages: number): (number | "gap")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, totalPages, page]);
  for (const offset of [1, 2]) {
    if (page - offset >= 1) pages.add(page - offset);
    if (page + offset <= totalPages) pages.add(page + offset);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  let previous = 0;
  for (const current of sorted) {
    if (previous && current - previous > 1) result.push("gap");
    result.push(current);
    previous = current;
  }
  return result;
}

function Chevron({ direction }: { direction: "next" | "prev" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      {direction === "next" ? (
        <path d="m15 6-6 6 6 6" />
      ) : (
        <path d="m9 6 6 6-6 6" />
      )}
    </svg>
  );
}

/**
 * صفحه‌بندی فارسی با شمارهٔ صفحه، دکمهٔ قبلی/بعدی و نشانگر صفحهٔ فعال.
 */
export default function ReviewsPagination({
  page,
  totalPages,
  hrefFor,
}: ReviewsPaginationProps) {
  if (totalPages <= 1) return null;

  const pages = pageWindow(page, totalPages);
  const base =
    "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-[2px] border px-3 text-[12px] font-medium transition-colors max-lg:min-h-[44px] max-lg:min-w-[44px]";

  return (
    <nav aria-label="صفحه‌بندی دیدگاه‌ها" className="mt-6 flex justify-center">
      <ul className="flex flex-wrap items-center gap-1">
        <li>
          {page > 1 ? (
            <Link
              href={hrefFor(page - 1)}
              rel="prev"
              className={`${base} border-line bg-surface text-ink hover:border-accent hover:text-accent-deep`}
            >
              <Chevron direction="prev" />
              <span>قبلی</span>
            </Link>
          ) : (
            <span
              aria-hidden="true"
              className={`${base} border-line bg-surface-2 text-muted opacity-50`}
            >
              <Chevron direction="prev" />
              <span>قبلی</span>
            </span>
          )}
        </li>

        {pages.map((item, index) =>
          item === "gap" ? (
            <li
              key={`gap-${index}`}
              aria-hidden="true"
              className="px-1 text-[12px] text-muted"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={hrefFor(item)}
                aria-current={item === page ? "page" : undefined}
                className={
                  item === page
                    ? `${base} border-accent-solid bg-accent-solid text-white hover:bg-accent-deep dark:hover:bg-accent-hover`
                    : `${base} border-line bg-surface text-ink hover:border-accent hover:text-accent-deep`
                }
              >
                {toPersianDigits(item)}
              </Link>
            </li>
          ),
        )}

        <li>
          {page < totalPages ? (
            <Link
              href={hrefFor(page + 1)}
              rel="next"
              className={`${base} border-line bg-surface text-ink hover:border-accent hover:text-accent-deep`}
            >
              <span>بعدی</span>
              <Chevron direction="next" />
            </Link>
          ) : (
            <span
              aria-hidden="true"
              className={`${base} border-line bg-surface-2 text-muted opacity-50`}
            >
              <span>بعدی</span>
              <Chevron direction="next" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
