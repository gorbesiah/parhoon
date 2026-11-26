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
  return reply.user?.publicId || reply.user?.displayName || "کاربر";
}

/**
 * نمایش پاسخ‌های تأییدشدهٔ یک نظر و فرم پاسخ عمومی.
 * پاسخ‌ها فقط در صورت تأیید مدیر نمایش داده می‌شوند.
 */
export default function ReviewThread({
  parentId,
  replies,
  isAuthenticated,
  loginHref,
}: ReviewThreadProps) {
  return (
    <div className="mt-3 space-y-2 border-t border-line pt-3">
      {replies.length > 0 && (
        <ul className="space-y-2">
          {replies.map((reply) => (
            <li
              key={reply.id}
              className="rounded-[2px] border border-line bg-surface-2 p-3 text-sm"
            >
              <div className="mb-1 flex items-center gap-2 text-xs text-muted">
                <span className="font-medium text-ink">{replyAuthor(reply)}</span>
                <span aria-hidden="true">•</span>
                <span>پاسخ</span>
              </div>
              <p className="text-ink">{reply.content}</p>
            </li>
          ))}
        </ul>
      )}

      <details className="group">
        <summary className="cursor-pointer list-none text-xs font-medium text-accent-deep underline decoration-accent-deep/40 underline-offset-4 hover:decoration-accent-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          پاسخ به این نظر
        </summary>

        <div className="mt-3">
          {isAuthenticated ? (
            <ReplyForm parentId={parentId} />
          ) : (
            <p className="text-xs text-muted">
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
