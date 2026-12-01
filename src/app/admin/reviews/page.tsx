import Link from "next/link";
import { requireStaff } from "@/lib/admin-access";
import { listReviews, getCompaniesForSelect } from "@/actions/admin-management";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ReviewStatusBadge } from "@/components/admin-management/review-status-badge";
import { AdminPagination } from "@/components/admin-management/admin-pagination";
import { ResultBanner } from "@/components/admin-management/result-banner";
import Reveal from "@/components/motion/Reveal";
import { toPersianDigits, formatDate, getTagLabel } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "", label: "همه وضعیت‌ها" },
  { value: "pending", label: "در انتظار بررسی" },
  { value: "approved", label: "تأییدشده" },
  { value: "rejected", label: "ردشده" },
  { value: "revision_requested", label: "درخواست اصلاح" },
  { value: "deleted", label: "حذفشده" },
];

const TAG_OPTIONS = [
  { value: "", label: "همه تگ‌ها" },
  { value: "work", label: "تجربه همکاری" },
  { value: "interview", label: "تجربه مصاحبه" },
  { value: "rumor", label: "شنیده‌ها" },
  { value: "other", label: "سایر" },
];

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStaff("moderator");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const companyId = typeof sp.companyId === "string" ? sp.companyId : "";
  const tag = typeof sp.tag === "string" ? sp.tag : "";

  const { items, total, page: curPage, totalPages } = await listReviews({
    page,
    q,
    status,
    companyId,
    tag,
  });
  const companies = await getCompaniesForSelect();

  const url = new URL("/admin/reviews", "http://localhost");
  if (q) url.searchParams.set("q", q);
  if (status) url.searchParams.set("status", status);
  if (companyId) url.searchParams.set("companyId", companyId);
  if (tag) url.searchParams.set("tag", tag);
  const baseUrl = url.pathname + url.search;

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink mb-2 tracking-tight">
            مدیریت نظرات
          </h1>
          <p className="text-muted">
            <Link href="/admin" className="text-accent-deep hover:underline">پنل مدیریت</Link>
            {" / "}
            <Link href="/admin/companies" className="text-accent-deep hover:underline">شرکت‌ها</Link>
          </p>
        </div>

        <ResultBanner params={sp} />

        {/* جست‌وجو + فیلترها */}
        <form method="GET" className="mb-6 flex flex-wrap gap-3 items-center">
          <Input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="جست‌وجو در متن نظر"
            aria-label="جست‌وجو در متن نظر"
            className="max-w-xs"
          />
          <select
            name="status"
            defaultValue={status}
            aria-label="فیلتر وضعیت"
            className="h-9 rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <select
            name="companyId"
            defaultValue={companyId}
            aria-label="فیلتر شرکت"
            className="h-9 rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn max-w-[220px]"
          >
            <option value="">همه شرکت‌ها</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            name="tag"
            defaultValue={tag}
            aria-label="فیلتر تگ"
            className="h-9 rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn"
          >
            {TAG_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <Button type="submit" size="sm">جست‌وجو</Button>
          {(q || status || companyId || tag) && (
            <Link href="/admin/reviews" className="text-sm text-muted hover:underline">
              پاک کردن فیلترها
            </Link>
          )}
        </form>

        <Reveal>
          <section className="bg-surface border border-line rounded-[2px] p-6">
            <h2 className="text-lg font-bold text-ink mb-4">
              نظرات ({toPersianDigits(total)})
            </h2>

            {items.length === 0 ? (
              <p className="text-muted text-sm">نظری با این فیلترها یافت نشد.</p>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((r) => (
                  <li key={r.id} className="py-4 flex flex-wrap items-start gap-4">
                    <div className="flex-1 min-w-[240px]">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <Link
                          href={`/company/${r.company.id}`}
                          className="text-sm font-medium text-ink hover:text-accent-deep hover:underline"
                        >
                          {r.company.name}
                        </Link>
                        <Badge variant="secondary">{getTagLabel(r.tag)}</Badge>
                        <ReviewStatusBadge status={r.status} />
                      </div>
                      <p className="text-sm text-ink line-clamp-2 mb-1">{r.content}</p>
                      <div className="text-xs text-muted flex flex-wrap gap-3">
                        <span>
                          نویسنده: {r.user?.displayName ?? "کاربر"}
                          {r.user?.publicId ? ` (${r.user.publicId})` : ""}
                        </span>
                        {r.overallRating != null && (
                          <span>امتیاز: {toPersianDigits(r.overallRating)}/۵</span>
                        )}
                        <span>{toPersianDigits(r._count.likes)} لایک</span>
                        <span>{toPersianDigits(r._count.replies)} پاسخ</span>
                        <span>{formatDate(r.createdAt)}</span>
                      </div>
                    </div>
                    <Link
                      href={`/admin/reviews/${r.id}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      مشاهده و ویرایش
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <AdminPagination page={curPage} totalPages={totalPages} baseUrl={baseUrl} />
          </section>
        </Reveal>
      </div>
    </main>
  );
}
