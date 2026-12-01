import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin-access";
import {
  getReviewDetail,
  getCompaniesForSelect,
  canHardDeleteReview,
  updateReview,
  deleteReview,
} from "@/actions/admin-management";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ReviewStatusBadge } from "@/components/admin-management/review-status-badge";
import CsrfField from "@/components/admin-management/csrf-field";
import { ResultBanner } from "@/components/admin-management/result-banner";
import { RatingBarDisplay } from "@/components/RatingBar";
import Reveal from "@/components/motion/Reveal";
import { toPersianDigits, formatDate, getTagLabel } from "@/lib/utils";

const LOG_ACTION_LABELS: Record<string, string> = {
  approve: "تأیید",
  reject: "رد",
  revision_requested: "درخواست اصلاح",
  restore: "بازیابی",
  delete: "حذف",
  pending: "بازگشت به صف بررسی",
  update: "به‌روزرسانی",
};

const TAG_OPTIONS = [
  { value: "work", label: "تجربه همکاری" },
  { value: "interview", label: "تجربه مصاحبه" },
  { value: "rumor", label: "شنیده‌ها" },
  { value: "other", label: "سایر" },
];

export default async function AdminReviewDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaff("moderator");
  const { id } = await params;
  const sp = await searchParams;
  const review = await getReviewDetail(id);
  if (!review) notFound();

  const isAdmin = staff.role === "admin";
  const canHardDelete = isAdmin ? await canHardDeleteReview(id) : false;
  const companies = await getCompaniesForSelect();

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink mb-2 tracking-tight">
            جزئیات نظر
          </h1>
          <p className="text-muted">
            <Link href="/admin/reviews" className="text-accent-deep hover:underline">نظرات</Link>
            {" / "}
            {review.company.name}
          </p>
        </div>

        <ResultBanner params={sp} />

        <div className="grid lg:grid-cols-2 gap-6 items-start">
          {/* جزئیات */}
          <Reveal>
            <section className="bg-surface border border-line rounded-[2px] p-6">
              <div className="flex items-center gap-2 flex-wrap mb-4">
                <Link
                  href={`/company/${review.company.id}`}
                  className="font-medium text-ink hover:text-accent-deep hover:underline"
                >
                  {review.company.name}
                </Link>
                <Badge variant="secondary">{getTagLabel(review.tag)}</Badge>
                <ReviewStatusBadge status={review.status} />
              </div>

              {review.isAnonymous && (
                <p className="text-xs text-muted mb-2">🕶 نظر ناشناس</p>
              )}
              <p className="text-ink mb-4 whitespace-pre-wrap">{review.content}</p>

              {review.overallRating != null && (
                <div className="mb-4">
                  <RatingBarDisplay value={review.overallRating} />
                </div>
              )}

              {review.rejectionReason && (
                <p className="mb-4 rounded-[2px] border border-g-600/30 bg-g-600/15 px-3 py-2 text-sm text-g-500">
                  {review.status === "deleted" ? "دلیل حذف: " : "دلیل: "}
                  {review.rejectionReason}
                </p>
              )}

              <dl className="space-y-2 text-sm font-vazirmatn">
                <div className="flex gap-2">
                  <dt className="text-muted shrink-0">نویسنده:</dt>
                  <dd className="text-ink">
                    {review.user?.displayName ?? "کاربر"}
                    {review.user?.publicId ? ` (${review.user.publicId})` : ""}
                  </dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-muted shrink-0">آمار:</dt>
                  <dd className="text-ink">
                    {toPersianDigits(review._count.likes)} لایک ·{" "}
                    {toPersianDigits(review._count.replies)} پاسخ · ثبت:{" "}
                    {formatDate(review.createdAt)}
                  </dd>
                </div>
                {review.moderatedBy && (
                  <div className="flex gap-2">
                    <dt className="text-muted shrink-0">آخرین moderate:</dt>
                    <dd className="text-ink">{formatDate(review.moderatedAt ?? null)}</dd>
                  </div>
                )}
              </dl>

              {/* پاسخ‌ها */}
              <h3 className="text-base font-bold text-ink mt-6 mb-3">
                پاسخ‌ها ({toPersianDigits(review.replies.length)})
              </h3>
              {review.replies.length === 0 ? (
                <p className="text-sm text-muted">پاسخی ثبت نشده است.</p>
              ) : (
                <ul className="space-y-3">
                  {review.replies.map((r) => (
                    <li key={r.id} className="border border-line rounded-[2px] p-3 bg-paper">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-sm text-ink">{r.user.displayName}</span>
                        {r.user.publicId && (
                          <span className="text-xs text-muted">({r.user.publicId})</span>
                        )}
                        <ReviewStatusBadge status={r.status} />
                      </div>
                      <p className="text-sm text-ink line-clamp-2">{r.content}</p>
                    </li>
                  ))}
                </ul>
              )}

              {/* تاریخچهٔ moderate */}
              <h3 className="text-base font-bold text-ink mt-6 mb-3">تاریخچه</h3>
              {review.moderationLogs.length === 0 ? (
                <p className="text-sm text-muted">اقدامی ثبت نشده است.</p>
              ) : (
                <ul className="space-y-2">
                  {review.moderationLogs.map((log, i) => (
                    <li key={i} className="text-sm font-vazirmatn flex flex-wrap gap-2 items-baseline">
                      <span className="text-ink font-medium">
                        {LOG_ACTION_LABELS[log.action] ?? log.action}
                      </span>
                      <span className="text-muted">
                        {log.actor?.displayName ?? "کاربر"} · {formatDate(log.createdAt)}
                      </span>
                      {log.reason && <span className="text-muted">— {log.reason}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Reveal>

          {/* ویرایش + حذف */}
          <div className="space-y-6">
            <Reveal>
              <section className="bg-surface border border-line rounded-[2px] p-6">
                <h2 className="text-lg font-bold text-ink mb-1">
                  {isAdmin ? "ویرایش نظر" : "Moderate کردن"}
                </h2>
                {!isAdmin && (
                  <p className="text-xs text-muted mb-4">
                    با نقش ناظر فقط وضعیت قابل تغییر است؛ ویرایش محتوایی فقط برای مدیر.
                  </p>
                )}
                <form action={updateReview} className="space-y-4">
                  <input type="hidden" name="reviewId" value={review.id} />
                  <CsrfField />

                  {isAdmin ? (
                    <>
                      <div>
                        <Label htmlFor="edit-content" className="text-ink mb-1.5">
                          متن نظر
                        </Label>
                        <Textarea
                          id="edit-content"
                          name="content"
                          rows={4}
                          maxLength={5000}
                          defaultValue={review.content}
                          required
                          minLength={10}
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="edit-tag" className="text-ink mb-1.5">
                            دسته
                          </Label>
                          <select
                            id="edit-tag"
                            name="tag"
                            defaultValue={review.tag}
                            className="h-9 w-full rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn"
                          >
                            {TAG_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label htmlFor="edit-rating" className="text-ink mb-1.5">
                            امتیاز کلی
                          </Label>
                          <select
                            id="edit-rating"
                            name="overallRating"
                            defaultValue={review.overallRating ?? ""}
                            className="h-9 w-full rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn"
                          >
                            <option value="">بدون امتیاز</option>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>
                                {toPersianDigits(n)} از ۵
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="edit-company" className="text-ink mb-1.5">
                          شرکت
                        </Label>
                        <ReviewCompanySelect
                          name="companyId"
                          defaultValue={review.companyId}
                          options={companies}
                        />
                      </div>
                    </>
                  ) : null}

                  <div>
                    <Label htmlFor="edit-status" className="text-ink mb-1.5">
                      وضعیت
                    </Label>
                    <select
                      id="edit-status"
                      name="status"
                      defaultValue={review.status}
                      className="h-9 w-full rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn"
                    >
                      {(isAdmin
                        ? [
                            { value: "pending", label: "در انتظار بررسی" },
                            { value: "approved", label: "تأییدشده" },
                            { value: "rejected", label: "ردشده" },
                            { value: "revision_requested", label: "درخواست اصلاح" },
                            { value: "deleted", label: "حذفشده" },
                          ]
                        : [
                            { value: "approved", label: "تأییدشده" },
                            { value: "rejected", label: "ردشده" },
                            { value: "revision_requested", label: "درخواست اصلاح" },
                          ]
                      ).map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="edit-reason" className="text-ink mb-1.5">
                      دلیل (برای رد/اصلاح/حذف)
                    </Label>
                    <Input
                      id="edit-reason"
                      type="text"
                      name="rejectionReason"
                      maxLength={500}
                      defaultValue={review.rejectionReason ?? ""}
                      placeholder="دلیل اقدام (اختیاری)"
                    />
                  </div>

                  <Button type="submit" className="hover:bg-accent">
                    ذخیره
                  </Button>
                </form>
              </section>
            </Reveal>

            {isAdmin && (
              <Reveal>
                <section className="bg-surface border border-line rounded-[2px] p-6">
                  <h2 className="text-lg font-bold text-ink mb-1">حذف</h2>
                  <p className="text-xs text-muted mb-4">
                    حذف نرم قابل بازیابی است (وضعیت → حذفشده، دلیل ثبت می‌شود). حذف کامل فقط وقتی
                    نظر هیچ وابستگی (پاسخ/لایک/لاگ/امتیاز) نداشته باشد ممکن است.
                  </p>
                  <form action={deleteReview} className="space-y-4">
                    <input type="hidden" name="reviewId" value={review.id} />
                    <CsrfField />
                    <div>
                      <Label htmlFor="delete-reason" className="text-ink mb-1.5">
                        دلیل حذف *
                      </Label>
                      <Input
                        id="delete-reason"
                        type="text"
                        name="reason"
                        required
                        minLength={5}
                        maxLength={500}
                        placeholder="مثال: توهین‌آمیز، اسپم، ناوارد"
                      />
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button type="submit" name="hard" value="false" variant="outline">
                        حذف نرم (بازیابی‌پذیر)
                      </Button>
                      {canHardDelete ? (
                        <Button type="submit" name="hard" value="true" variant="destructive">
                          حذف کامل
                        </Button>
                      ) : (
                        <span className="text-xs text-muted self-center">
                          این نظر وابستگی دارد — حذف کامل در دسترس نیست.
                        </span>
                      )}
                    </div>
                  </form>
                </section>
              </Reveal>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function ReviewCompanySelect({
  name,
  defaultValue,
  options,
}: {
  name: string;
  defaultValue: string;
  options: { id: string; name: string }[];
}) {
  // شرکت فعلی ممکن است غیرفعال باشد؛ در لیست انتخاب‌ها حتماً حاضر شود
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      aria-label="شرکت نظر"
      className="h-9 w-full rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn max-w-full"
    >
      <option value={defaultValue}>{options.find((o) => o.id === defaultValue)?.name ?? "—"}</option>
      {options
        .filter((o) => o.id !== defaultValue)
        .map((o) => (
          <option key={o.id} value={o.id}>{o.name}</option>
        ))}
    </select>
  );
}
