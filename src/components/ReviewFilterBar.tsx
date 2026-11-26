"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { searchCompanies } from "@/actions/company";
import { TAG_FILTER_OPTIONS, SORT_OPTIONS } from "@/lib/review-filters";

interface ReviewFilterBarProps {
  /** id شرکت انتخاب‌شده (اگر فیلتر شرکت فعال باشد) */
  company?: string;
  /** نام شرکت انتخاب‌شده برای نمایش اولیه در input */
  companyName?: string;
  tag?: string;
  sort?: string;
  /** مسیر صفحه: "/" برای لندینگ، "/reviews" برای صفحهٔ تجربه‌ها */
  basePath: string;
}

interface CompanyOption {
  id: string;
  name: string;
}

const FIELD_CLASS =
  "w-full border border-line rounded-[2px] px-3 py-2.5 text-sm text-ink bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors";

/**
 * نوار فیلتر مشترک بخش «تجربه‌ها» لندینگ و صفحهٔ reviews:
 * جست‌وجوی شرکت (typing → پیشنهادهای نام → انتخاب)، فیلتر تگ و مرتب‌سازی.
 * هر تغییر مستقیماً URL صفحه را به‌روز می‌کند (GET-friendly).
 */
export default function ReviewFilterBar({
  company,
  companyName,
  tag,
  sort,
  basePath,
}: ReviewFilterBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(companyName ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(company ?? null);
  const [matches, setMatches] = useState<CompanyOption[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // جست‌وجوی debounce‌شدهٔ نام شرکت
  useEffect(() => {
    if (selectedId || query.trim().length < 2) return;
    const timer = setTimeout(() => {
      searchCompanies(query).then((rows) => {
        setMatches(rows);
        setOpen(true);
      });
    }, 250);
    return () => clearTimeout(timer);
  }, [query, selectedId]);

  // بستن dropdown با کلیک بیرون
  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function navigate(next: { company?: string; tag?: string; sort?: string }) {
    const params = new URLSearchParams();
    if (next.company) params.set("company", next.company);
    if (next.tag) params.set("tag", next.tag);
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    const qs = params.toString();
    router.replace(qs ? `${basePath}?${qs}` : basePath);
  }

  function selectCompany(option: CompanyOption) {
    setSelectedId(option.id);
    setQuery(option.name);
    setOpen(false);
    navigate({ company: option.id, tag, sort });
  }

  function clearCompany() {
    setSelectedId(null);
    setQuery("");
    setMatches([]);
    setOpen(false);
    navigate({ tag, sort });
  }

  return (
    <div className="flex flex-wrap gap-4 items-end">
      <div className="flex-1 min-w-[220px]" ref={wrapRef}>
        <label
          htmlFor="filter-company-search"
          className="block text-sm font-medium text-ink mb-1.5 font-vazirmatn"
        >
          فیلتر بر اساس شرکت
        </label>
        <div className="relative">
          <input
            id="filter-company-search"
            type="text"
            value={query}
            placeholder="جست‌وجوی نام شرکت..."
            className={FIELD_CLASS}
            role="combobox"
            aria-expanded={open}
            aria-controls="company-suggestions"
            aria-autocomplete="list"
            onChange={(event) => {
              const value = event.target.value;
              setQuery(value);
              setSelectedId(null);
              if (value.trim().length < 2) {
                setMatches([]);
                setOpen(false);
              }
            }}
            onFocus={() => {
              if (matches.length > 0) setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
            }}
          />
          {selectedId && (
            <button
              type="button"
              onClick={clearCompany}
              aria-label="حذف فیلتر شرکت"
              className="absolute top-1/2 -translate-y-1/2 end-2 h-6 w-6 rounded-[2px] text-muted hover:text-ink hover:bg-surface-2"
            >
              ×
            </button>
          )}
          {open && matches.length > 0 && (
            <ul
              id="company-suggestions"
              className="absolute z-20 mt-1 w-full bg-white border border-line rounded-[2px] shadow-sm max-h-60 overflow-y-auto"
            >
              {matches.map((option) => (
                <li key={option.id}>
                  <button
                    type="button"
                    className="w-full text-start px-3 py-2 text-sm text-ink hover:bg-surface-2 font-vazirmatn"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      selectCompany(option);
                    }}
                  >
                    {option.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="w-[170px]">
        <label
          htmlFor="filter-tag"
          className="block text-sm font-medium text-ink mb-1.5 font-vazirmatn"
        >
          فیلتر بر اساس تگ
        </label>
        <select
          id="filter-tag"
          className={FIELD_CLASS}
          value={tag ?? ""}
          onChange={(event) =>
            navigate({ company: selectedId ?? undefined, tag: event.target.value, sort })
          }
        >
          {TAG_FILTER_OPTIONS.map((option) => (
            <option key={option.key || "all"} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="w-[170px]">
        <label
          htmlFor="filter-sort"
          className="block text-sm font-medium text-ink mb-1.5 font-vazirmatn"
        >
          مرتب‌سازی
        </label>
        <select
          id="filter-sort"
          className={FIELD_CLASS}
          value={sort ?? "newest"}
          onChange={(event) =>
            navigate({ company: selectedId ?? undefined, tag, sort: event.target.value })
          }
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
