import Link from "next/link";
import { requireStaff } from "@/lib/admin-access";
import { listCompanies } from "@/actions/admin-management";
import { toggleCompanyActive } from "@/actions/admin-management";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AdminPagination } from "@/components/admin-management/admin-pagination";
import CsrfField from "@/components/admin-management/csrf-field";
import { ResultBanner } from "@/components/admin-management/result-banner";
import Reveal from "@/components/motion/Reveal";
import { toPersianDigits, formatDate } from "@/lib/utils";

export default async function AdminCompaniesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaff("moderator");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = typeof sp.q === "string" ? sp.q : "";
  const active: "all" | "active" | "inactive" =
    typeof sp.active === "string" && (sp.active === "active" || sp.active === "inactive")
      ? sp.active
      : "all";

  const { items, total, page: curPage, totalPages } = await listCompanies({ page, q, active });

  const baseUrl = `/admin/companies${q ? `?q=${encodeURIComponent(q)}` : ""}${active !== "all" ? `${q ? "&" : "?"}active=${active}` : ""}`;

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-ink mb-2 tracking-tight">
              مدیریت شرکت‌ها
            </h1>
            <p className="text-muted">
              <Link href="/admin" className="text-accent-deep hover:underline">پنل مدیریت</Link>
              {" / "}
              <Link href="/admin/reviews" className="text-accent-deep hover:underline">نظرات</Link>
            </p>
          </div>
          {staff.role === "admin" && (
            <Link href="/admin/companies/new" className={buttonVariants({ size: "sm" })}>
              + افزودن شرکت
            </Link>
          )}
        </div>

        <ResultBanner params={sp} />

        {/* جست‌وجو + فیلتر */}
        <form method="GET" className="mb-6 flex flex-wrap gap-3 items-center">
          <Input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="جست‌وجو در نام شرکت"
            aria-label="جست‌وجو در نام شرکت"
            className="max-w-xs"
          />
          <select
            name="active"
            defaultValue={active}
            aria-label="فیلتر وضعیت"
            className="h-9 rounded-[2px] border border-line bg-surface px-3 text-sm text-ink font-vazirmatn"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="active">فعال</option>
            <option value="inactive">غیرفعال</option>
          </select>
          <Button type="submit" size="sm">جست‌وجو</Button>
        </form>

        <Reveal>
          <section className="bg-surface border border-line rounded-[2px] p-6">
            <h2 className="text-lg font-bold text-ink mb-4">
              شرکت‌ها ({toPersianDigits(total)})
            </h2>

            {items.length === 0 ? (
              <p className="text-muted text-sm">شرکتی با این فیلترها یافت نشد.</p>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((c) => (
                  <li key={c.id} className="py-4 flex flex-wrap items-center gap-4">
                    <div className="flex-1 min-w-[220px]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/admin/companies/${c.id}`}
                          className="font-medium text-ink hover:text-accent-deep hover:underline"
                        >
                          {c.name}
                        </Link>
                        <Badge
                          variant="outline"
                          className={
                            c.isActive
                              ? "bg-g-400/15 text-g-800 border-g-400/30"
                              : "bg-surface-2 text-muted border-line"
                          }
                        >
                          {c.isActive ? "فعال" : "غیرفعال"}
                        </Badge>
                        {c.isSample ? (
                          <span className="rounded-[2px] border border-line bg-surface-2 px-1.5 py-[2px] text-[10px] font-bold text-muted">
                            دادهٔ نمونه
                          </span>
                        ) : null}
                      </div>
                      <div className="text-sm text-muted mt-1">
                        {c.nameEn ? `${c.nameEn} · ` : ""}
                        {c._count.reviews} نظر · ثبت: {formatDate(c.createdAt)}
                      </div>
                      <div className="text-xs text-muted mt-1 flex flex-wrap gap-3">
                        {staff.role === "admin" && c.phone && (
                          <span>تلفن: {c.phone}</span>
                        )}
                        {staff.role === "admin" && c.website && (
                          <span>وبسایت: {c.website}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/admin/companies/${c.id}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        مشاهده و ویرایش
                      </Link>
                      {staff.role === "admin" && (
                        <form action={toggleCompanyActive} className="inline">
                          <input type="hidden" name="companyId" value={c.id} />
                          <CsrfField />
                          <Button type="submit" variant="outline" size="sm">
                            {c.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"}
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
