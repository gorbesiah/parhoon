import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin-access";
import { getUserDetail, changeRole, toggleActive } from "@/actions/admin-users";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import CsrfField from "@/components/admin-management/csrf-field";
import Reveal from "@/components/motion/Reveal";
import { toPersianDigits, formatDate } from "@/lib/utils";

const SUCCESS_MESSAGES: Record<string, string> = {
  "role-changed": "نقش کاربر تغییر کرد.",
  "active-toggled": "وضعیت فعال‌بودن کاربر تغییر کرد.",
};

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "ورودی معتبر نیست — مقدارها را بررسی کنید.",
  notfound: "کاربر موردنظر یافت نشد.",
  forbidden: "این عملیات فقط برای مدیر مجاز است.",
  "self-target": "نمی‌توانید نقش یا وضعیت حساب خودتان را تغییر دهید.",
  "invalid-role": "تنها تغییر نقش بین «کاربر» و «ناظر» مجاز است.",
  "same-role": "کاربر از قبل همین نقش را دارد.",
  "last-admin": "آخرین مدیر فعال را نمی‌توان غیرفعال کرد.",
  csrf: "درخواست نامعتبر یا منقضی شده است — صفحه را تازه کنید و دوباره تلاش کنید.",
};

function UserResultBanner({
  params,
}: {
  params: Record<string, string | string[] | undefined>;
}) {
  const successKey = Object.keys(SUCCESS_MESSAGES).find((k) => params[k] === "1");
  const errorParam = typeof params.error === "string" ? params.error : undefined;
  const errorKey =
    Object.keys(ERROR_MESSAGES).find((k) => params[k] === "1") ??
    (errorParam && errorParam in ERROR_MESSAGES ? errorParam : undefined);
  if (!successKey && !errorKey) return null;

  return (
    <p
      role={errorKey ? "alert" : "status"}
      className={
        errorKey
          ? "mb-6 rounded-[2px] border border-accent/30 bg-accent/10 px-4 py-3 text-sm font-vazirmatn text-accent-deep"
          : "mb-6 rounded-[2px] border border-g-400/30 bg-g-400/15 px-4 py-3 text-sm font-vazirmatn text-g-800"
      }
    >
      {errorKey ? ERROR_MESSAGES[errorKey] : SUCCESS_MESSAGES[successKey!]}
    </p>
  );
}

function roleLabel(role: string) {
  if (role === "admin") return "مدیر";
  if (role === "moderator") return "ناظر";
  if (role === "employer") return "کارفرما";
  return "کاربر";
}

function formatMeta(meta: string | null) {
  if (!meta) return "—";
  try {
    const parsed = JSON.parse(meta) as Record<string, unknown>;
    const parts = Object.entries(parsed).map(
      ([key, value]) => `${key}: ${String(value)}`,
    );
    return parts.join(" · ") || "—";
  } catch {
    return meta;
  }
}

export default async function AdminUserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaff("moderator");
  const { id } = await params;
  const sp = await searchParams;

  const user = await getUserDetail(id);
  if (!user) notFound();

  const isSelf = user.id === staff.id;

  /**
   * حفاظت از دادهٔ شخصی (PII): ناظر فقط نقش و وضعیت را می‌بیند؛
   * ایمیل و شمارهٔ تماس فقط برای مدیر کامل نمایش داده می‌شود.
   */
  const canSeeContactInfo = staff.role === "admin";
  const maskContact = (value: string | null | undefined) =>
    value ? `${value.slice(0, 2)}***` : "";

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink mb-2 tracking-tight">
            {user.displayName || user.anonymousName || user.publicId}
          </h1>
          <p className="text-muted">
            <Link href="/admin" className="text-accent-deep hover:underline">پنل مدیریت</Link>
            {" / "}
            <Link href="/admin/users" className="text-accent-deep hover:underline">کاربران</Link>
          </p>
        </div>

        <UserResultBanner params={sp} />

        <Reveal>
          <section className="bg-surface border border-line rounded-[2px] p-6 mb-6">
            <h2 className="text-lg font-bold text-ink mb-4">اطلاعات حساب</h2>

            <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div className="flex gap-2">
                <dt className="text-muted">ایمیل:</dt>
                <dd className="text-ink">
                  {canSeeContactInfo ? user.email : maskContact(user.email)}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted">موبایل:</dt>
                <dd className="text-ink">
                  {canSeeContactInfo
                    ? (user.phone ?? "—")
                    : user.phone
                      ? maskContact(user.phone)
                      : "—"}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted">شناسهٔ عمومی:</dt>
                <dd className="text-ink">{user.publicId ?? "—"}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted">نام ناشناس:</dt>
                <dd className="text-ink">{user.anonymousName ?? "—"}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted">ایمیل تاییدشده:</dt>
                <dd className="text-ink">{user.emailVerified ? "بله" : "خیر"}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted">ثبت‌نام:</dt>
                <dd className="text-ink">{formatDate(user.createdAt)}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted">آخرین تغییر:</dt>
                <dd className="text-ink">{formatDate(user.updatedAt)}</dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="border-line bg-surface-2 text-muted">
                {roleLabel(user.role)}
              </Badge>
              <Badge
                variant="outline"
                className={
                  user.isActive
                    ? "bg-g-400/15 text-g-800 border-g-400/30"
                    : "bg-surface-2 text-muted border-line"
                }
              >
                {user.isActive ? "فعال" : "غیرفعال"}
              </Badge>
              {user.isAnonymous && (
                <Badge variant="outline" className="border-line bg-surface-2 text-muted">
                  حساب ناشناس
                </Badge>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
              <span>نظرها: {toPersianDigits(user._count.reviews)}</span>
              <span>لایک‌ها: {toPersianDigits(user._count.reviewLikes)}</span>
              <span>پیام‌ها: {toPersianDigits(user._count.sentMessages)}</span>
            </div>
          </section>
        </Reveal>

        {staff.role === "admin" && (
          <Reveal>
            <section className="bg-surface border border-line rounded-[2px] p-6 mb-6">
              <h2 className="text-lg font-bold text-ink mb-4">اقدامات مدیریتی</h2>

              {isSelf && (
                <p className="mb-4 rounded-[2px] border border-line bg-surface-2 px-4 py-3 text-sm text-muted">
                  این حساب شما (مدیر جاری) است؛ تغییر نقش یا غیرفعال‌سازی آن مجاز نیست.
                </p>
              )}

              <div className="flex flex-wrap items-end gap-4">
                <form action={changeRole} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="userId" value={user.id} />
                  <CsrfField />
                  <div>
                    <Label htmlFor="role" className="text-ink mb-1.5">
                      تغییر نقش (کاربر ↔ ناظر)
                    </Label>
                    <select
                      id="role"
                      name="role"
                      defaultValue={user.role === "moderator" ? "moderator" : "user"}
                      disabled={isSelf || (user.role !== "user" && user.role !== "moderator")}
                      className="h-9 rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn disabled:opacity-60"
                    >
                      <option value="user">کاربر</option>
                      <option value="moderator">ناظر</option>
                    </select>
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSelf || (user.role !== "user" && user.role !== "moderator")}
                  >
                    ذخیره نقش
                  </Button>
                </form>

                <form action={toggleActive} className="inline">
                  <input type="hidden" name="userId" value={user.id} />
                  <CsrfField />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={isSelf}
                  >
                    {user.isActive ? "غیرفعال‌سازی حساب" : "فعال‌سازی حساب"}
                  </Button>
                </form>
              </div>
            </section>
          </Reveal>
        )}

        <Reveal>
          <section className="bg-surface border border-line rounded-[2px] p-6 mb-6">
            <h2 className="text-lg font-bold text-ink mb-4">
              آخرین نظرها ({toPersianDigits(user.recentReviews.length)})
            </h2>
            {user.recentReviews.length === 0 ? (
              <p className="text-muted text-sm">نظری برای این کاربر ثبت نشده است.</p>
            ) : (
              <ul className="divide-y divide-line">
                {user.recentReviews.map((r) => (
                  <li key={r.id} className="py-3">
                    <Link
                      href={`/admin/reviews/${r.id}`}
                      className="font-medium text-ink hover:text-accent-deep hover:underline"
                    >
                      {r.company.name}
                    </Link>
                    <div className="text-xs text-muted mt-1">
                      وضعیت: {r.status} · امتیاز:{" "}
                      {r.overallRating ? toPersianDigits(r.overallRating) : "—"} ·{" "}
                      {formatDate(r.createdAt)}
                    </div>
                    <p className="text-sm text-muted mt-1 line-clamp-2">{r.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Reveal>

        <Reveal>
          <section className="bg-surface border border-line rounded-[2px] p-6">
            <h2 className="text-lg font-bold text-ink mb-4">تاریخچهٔ اقدامات مدیریتی</h2>
            {user.actionLogs.length === 0 ? (
              <p className="text-muted text-sm">اقدامی روی این کاربر ثبت نشده است.</p>
            ) : (
              <ul className="divide-y divide-line">
                {user.actionLogs.map((log) => (
                  <li key={log.id} className="py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-ink">{log.action}</span>
                      <span className="text-muted">{formatMeta(log.meta)}</span>
                    </div>
                    <div className="text-xs text-muted mt-1">
                      توسط {log.actor.displayName || log.actor.email} · {formatDate(log.createdAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4">
              <Link
                href="/admin/users"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                بازگشت به فهرست کاربران
              </Link>
            </div>
          </section>
        </Reveal>
      </div>
    </main>
  );
}
