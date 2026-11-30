import Link from "next/link";
import ReplyForm from "@/components/ReplyForm";

export interface PublicReply {
  id: string;
  content: string;
  isAnonymous: boolean;
  user?: {
    publicId?: string | null;
    displayName?: string | null;
  } | null;
}

interface ReviewThreadProps {
  parentId: string;
  replies: PublicReply[];
  isAuthenticated: boolean;
  /** مسیر بازگشت پس از ورود (برای ساخت لینک ورود) */
  loginHref: string;
}

function replyAuthor(reply: PublicReply): string {
  if (reply.isAnonymous) return "کاربر ناشناس";
  return reply.user?.displayName || reply.user?.publicId || "کاربر";
}

function ReplyIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0"
    >
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h9a7 7 0 0 1 7 7v4" />
    </svg>
  );
}

/**
 * نمایش پاسخ‌های تأییدشدهٔ یک تجربه و فرم پاسخ عمومی.
 * پاسخ‌ها فقط در صورت تأیید مدیر نمایش داده می‌شوند.
 */
export default function ReviewThread({
  parentId,
  replies,
  isAuthenticated,
  loginHref,
}: ReviewThreadProps) {
  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      {replies.length > 0 && (
        <ul className="space-y-2">
          {replies.map((reply) => (
            <li
              key={reply.id}
              className="rounded-[2px] border border-line bg-surface-2 p-3"
            >
              <div className="mb-1 flex items-center gap-2 text-xs text-muted">
                <span className="font-medium text-ink">{replyAuthor(reply)}</span>
                <span aria-hidden="true">•</span>
                <span>پاسخ</span>
              </div>
              <p className="text-[15px] leading-8 text-ink">{reply.content}</p>
            </li>
          ))}
        </ul>
      )}

      <details className="group">
        <summary
          className="inline-flex cursor-pointer list-none items-center gap-2 rounded-[2px] border border-line bg-surface-2 px-4 py-2 text-[13px] font-medium text-ink transition-[background-color,border-color,color,transform] duration-200 ease-out hover:-translate-y-px hover:border-accent hover:bg-accent-solid hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden"
          aria-label="پاسخ به این تجربه"
        >
          <ReplyIcon />
          <span>پاسخ</span>
        </summary>

        <div className="mt-3">
          {isAuthenticated ? (
            <ReplyForm parentId={parentId} />
          ) : (
            <p className="text-[13px] leading-7 text-muted">
              برای ثبت پاسخ{" "}
              <Link href={loginHref} className="font-medium text-accent-deep underline">
                وارد شوید
              </Link>
              .
            </p>
          )}
        </div>
      </details>
    </div>
  );
}
