import Link from "next/link";
import { requireStaff } from "@/lib/admin-access";
import { listUsers, toggleActive } from "@/actions/admin-users";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AdminPagination } from "@/components/admin-management/admin-pagination";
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

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaff("moderator");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = typeof sp.q === "string" ? sp.q : "";
  const role = typeof sp.role === "string" && sp.role ? sp.role : "all";

  const { items, total, page: curPage, totalPages } = await listUsers({ page, q, role });

  /**
   * حفاظت از دادهٔ شخصی (PII): ناظر فقط نقش و وضعیت را می‌بیند؛
   * ایمیل و شمارهٔ تماس فقط برای مدیر کامل نمایش داده می‌شود.
   */
  const canSeeContactInfo = staff.role === "admin";
  const maskContact = (value: string | null | undefined) =>
    value ? `${value.slice(0, 2)}***` : "";

  const baseUrl = `/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}${role !== "all" ? `${q ? "&" : "?"}role=${encodeURIComponent(role)}` : ""}`;

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-ink mb-2 tracking-tight">
              مدیریت کاربران
            </h1>
            <p className="text-muted">
              <Link href="/admin" className="text-accent-deep hover:underline">پنل مدیریت</Link>
              {" / "}
              <Link href="/admin/companies" className="text-accent-deep hover:underline">شرکت‌ها</Link>
              {" / "}
              <Link href="/admin/reviews" className="text-accent-deep hover:underline">نظرات</Link>
            </p>
          </div>
        </div>

        <UserResultBanner params={sp} />

        {/* جست‌وجو + فیلتر نقش */}
        <form method="GET" className="mb-6 flex flex-wrap gap-3 items-center">
          <Input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="جست‌وجو در نام، ایمیل، موبایل یا شناسهٔ عمومی"
            aria-label="جست‌وجوی کاربر"
            className="max-w-sm"
          />
          <select
            name="role"
            defaultValue={role}
            aria-label="فیلتر نقش"
            className="h-9 rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn"
          >
            <option value="all">همه نقش‌ها</option>
            <option value="user">کاربر</option>
            <option value="moderator">ناظر</option>
            <option value="employer">کارفرما</option>
            <option value="admin">مدیر</option>
          </select>
          <Button type="submit" size="sm">جست‌وجو</Button>
        </form>

        <Reveal>
          <section className="bg-surface border border-line rounded-[2px] p-6">
            <h2 className="text-lg font-bold text-ink mb-4">
              کاربران ({toPersianDigits(total)})
            </h2>

            {items.length === 0 ? (
              <p className="text-muted text-sm">کاربری با این فیلترها یافت نشد.</p>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((u) => (
                  <li key={u.id} className="py-4 flex flex-wrap items-center gap-4">
                    <div className="flex-1 min-w-[220px]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="font-medium text-ink hover:text-accent-deep hover:underline"
                        >
                          {u.displayName || u.anonymousName || u.publicId}
                        </Link>
                        <Badge variant="outline" className="border-line bg-surface-2 text-muted">
                          {roleLabel(u.role)}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={
                            u.isActive
                              ? "bg-g-400/15 text-g-800 border-g-400/30"
                              : "bg-surface-2 text-muted border-line"
                          }
                        >
                          {u.isActive ? "فعال" : "غیرفعال"}
                        </Badge>
                        {u.isAnonymous && (
                          <Badge variant="outline" className="border-line bg-surface-2 text-muted">
                            ناشناس
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted mt-1">
                        {canSeeContactInfo ? (
                          <>
                            {u.email}
                            {u.phone ? ` · ${u.phone}` : ""}
                          </>
                        ) : (
                          <span title="اطلاعات تماس فقط برای مدیر قابل مشاهده است">
                            {maskContact(u.email)}
                            {u.phone ? ` · ${maskContact(u.phone)}` : ""}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted mt-1 flex flex-wrap gap-3">
                        <span>نظرها: {toPersianDigits(u._count.reviews)}</span>
                        <span>ثبت: {formatDate(u.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/admin/users/${u.id}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        مشاهده پروفایل
                      </Link>
                      {staff.role === "admin" && (
                        <form action={toggleActive} className="inline">
                          <input type="hidden" name="userId" value={u.id} />
                          <CsrfField />
                          <Button type="submit" variant="outline" size="sm">
                            {u.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"}
                          </Button>
                        </form>
                      )}
                    </div>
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
