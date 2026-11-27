"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * جست‌وجوی برجستهٔ لندینگ؛ همان رفتار فعلی پارامتر ?q= را روی صفحهٔ شرکت‌ها اعمال می‌کند.
 */
export default function LandingSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = value.trim();
    router.push(q ? `/ranking?q=${encodeURIComponent(q)}` : "/ranking");
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      aria-label="جست‌وجوی شرکت یا تجربه"
      className="flex w-full max-w-[720px] items-center gap-3 rounded-[2px] border-2 border-line bg-white px-4 transition-[border-color,box-shadow] duration-200 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25"
    >
      <span aria-hidden="true" className="shrink-0 text-muted">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.2-3.2" />
        </svg>
      </span>
      <label htmlFor="landing-search" className="sr-only">
        جست‌وجوی شرکت یا تجربه
      </label>
      <input
        id="landing-search"
        name="q"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="جست‌وجوی شرکت یا تجربه… (مثلاً: مصاحبه، محیط کار)"
        className="h-14 w-full min-w-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
      />
      <button
        type="submit"
        className="shrink-0 rounded-[2px] bg-accent px-5 py-3 text-[13px] font-bold text-white transition-colors hover:bg-accent-deep"
      >
        جست‌وجو
      </button>
    </form>
  );
}
