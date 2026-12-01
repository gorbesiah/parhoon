"use client";

import { useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { toggleLike } from "@/actions/review";
import { getCsrfToken } from "@/lib/csrf-client";
import { toPersianDigits } from "@/lib/utils";
import { cn } from "@/lib/cn";

interface LikeButtonProps {
  reviewId: string;
  liked: boolean;
  count: number;
  className?: string;
}

/**
 * دکمهٔ لایک نظر: قلب + تعداد با ارقام فارسی.
 * وقتی داخل <Link> کارت قرار دارد، کلیک روی آن صفحه را عوض نمی‌کند.
 */
export default function LikeButton({
  reviewId,
  liked,
  count,
  className,
}: LikeButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [state, setState] = useState({ liked, count });
  const [error, setError] = useState("");

  async function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // کارت‌های نظر خودشان لینک هستند؛ جلوگیری از ناوبری
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;
    setPending(true);

    // لایهٔ دوم ضد CSRF: توکن نشست‌محور پیش از فراخوانی گرفته می‌شود.
    // اگر نشستی نبود، توکن null است و سرور کاربر را به صفحهٔ ورود هدایت می‌کند.
    const csrfToken = await getCsrfToken();

    const result = await toggleLike(reviewId, csrfToken);
    setPending(false);
    if (result && result.success) {
      setState({ liked: result.liked, count: result.count });
      setError("");
    } else if (result && !result.success) {
      setError(result.error);
    }
    router.refresh();
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-pressed={state.liked}
        aria-label={state.liked ? "حذف لایک" : "لایک کردن"}
        className={cn(
          "inline-flex items-center gap-1 rounded-[2px] border px-2 py-1 text-xs font-medium transition-colors",
          state.liked
            ? "text-accent border-accent/40 bg-accent/10"
            : "text-muted border-line hover:text-ink",
          className,
        )}
      >
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill={state.liked ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
        <span>{toPersianDigits(state.count)}</span>
      </button>
      {error && (
        <span role="status" className="text-xs text-accent-deep">
          {error}
        </span>
      )}
    </span>
  );
}
