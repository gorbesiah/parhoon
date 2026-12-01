import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin-access";
import {
  getCompanyDetail,
  updateCompany,
  toggleCompanyActive,
} from "@/actions/admin-management";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ReviewStatusBadge } from "@/components/admin-management/review-status-badge";
import CsrfField from "@/components/admin-management/csrf-field";
import { ResultBanner } from "@/components/admin-management/result-banner";
import Reveal from "@/components/motion/Reveal";
import CompanyLogo from "@/components/CompanyLogo";
import { toPersianDigits, formatDate, getTagLabel } from "@/lib/utils";

export default async function AdminCompanyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaff("moderator");
  const { id } = await params;
  const sp = await searchParams;
  const company = await getCompanyDetail(id);
  if (!company) notFound();

  const isAdmin = staff.role === "admin";

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-ink mb-2 tracking-tight">
              {company.name}
            </h1>
            <p className="text-muted">
              <Link href="/admin/companies" className="text-accent-deep hover:underline">شرکت‌ها</Link>
              {" / "}{company.name}
            </p>
          </div>
          <Link
            href={`/company/${company.id}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            صفحهٔ عمومی شرکت ↗
          </Link>
        </div>

        <ResultBanner params={sp} />

        <div className="grid lg:grid-cols-2 gap-6 items-start">
          {/* جزئیات */}
          <Reveal>
            <section className="bg-surface border border-line rounded-[2px] p-6">
              <h2 className="text-lg font-bold text-ink mb-4">جزئیات</h2>

              <div className="mb-4 flex flex-wrap items-center gap-4">
                <div className="shrink-0">
                  <CompanyLogo src={company.logoUrl ?? undefined} name={company.name} />
                </div>
                <Badge
                  variant="outline"
                  className={
                    company.isActive
                      ? "bg-g-400/15 text-g-800 border-g-400/30"
                      : "bg-surface-2 text-muted border-line"
                  }
                >
                  {company.isActive ? "فعال" : "غیرفعال"}
                </Badge>
                {company.isSample ? (
                  <span className="rounded-[2px] border border-line bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-muted">
                    دادهٔ نمونه
                  </span>
                ) : null}
              </div>

              <dl className="space-y-2 text-sm font-vazirmatn">
                {(
                  [
                    ["اسلاگ", company.slug],
                    ["نام انگلیسی", company.nameEn],
                    ["آدرس", company.address],
                    ["تلفن", company.phone],
                    ["وبسایت", company.website],
                    ["اینستاگرام", company.instagram],
                    ["لینکدین", company.linkedin],
                    ["مختصات", company.latitude != null && company.longitude != null ? `${company.latitude}, ${company.longitude}` : null],
                  ] as [string, string | null][]
                ).map(([label, value]) =>
                  value ? (
                    <div key={label} className="flex gap-2">
                      <dt className="text-muted shrink-0">{label}:</dt>
                      <dd className="text-ink break-words">{value}</dd>
                    </div>
                  ) : null,
                )}
                {company.description && (
                  <div className="flex gap-2">
                    <dt className="text-muted shrink-0">توضیحات:</dt>
                    <dd className="text-ink whitespace-pre-wrap">{company.description}</dd>
                  </div>
                )}
                <div className="flex gap-2">
                  <dt className="text-muted shrink-0">آمار:</dt>
                  <dd className="text-ink">
                    {toPersianDigits(company._count.reviews)} نظر ·{" "}
                    {toPersianDigits(company._count.companyRatings)} رکورد امتیاز · ثبت:{" "}
                    {formatDate(company.createdAt)}
                  </dd>
                </div>
              </dl>

              {/* آخرین نظرات */}
              <h3 className="text-base font-bold text-ink mt-6 mb-3">آخرین نظرات</h3>
              {company.reviews.length === 0 ? (
                <p className="text-sm text-muted">نظری ثبت نشده است.</p>
              ) : (
                <ul className="space-y-3">
                  {company.reviews.map((r) => (
                    <li
                      key={r.id}
                      className="border border-line rounded-[2px] p-3 bg-paper"
                    >
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <Link
                          href={`/admin/reviews/${r.id}`}
                          className="text-sm text-accent-deep hover:underline"
                        >
                          {r.user.displayName}
                        </Link>
                        <Badge variant="secondary">{getTagLabel(r.tag)}</Badge>
                        <ReviewStatusBadge status={r.status} />
                      </div>
                      <p className="text-sm text-ink line-clamp-2">{r.content}</p>
                    </li>
                  ))}
                </ul>
              )}

              {isAdmin && (
                <div className="mt-6 pt-4 border-t border-line flex flex-wrap items-center gap-3">
                  <form action={toggleCompanyActive} className="inline">
                    <input type="hidden" name="companyId" value={company.id} />
                    <CsrfField />
                    <Button type="submit" variant="outline" size="sm">
                      {company.isActive ? "غیرفعال‌سازی شرکت" : "فعال‌سازی شرکت"}
                    </Button>
                  </form>
                  <p className="text-xs text-muted">
                    حذف فیزیکی شرکت نیست؛ غیرفعال‌سازی جایگزین امن و بازیابی‌پذیر است.
                  </p>
                </div>
              )}
            </section>
          </Reveal>

          {/* فرم ویرایش — فقط admin (moderator فقط مشاهده دارد) */}
          {isAdmin && (
          <Reveal>
            <section className="bg-surface border border-line rounded-[2px] p-6">
              <h2 className="text-lg font-bold text-ink mb-4">ویرایش</h2>
              <form action={updateCompany} className="space-y-4">
                <input type="hidden" name="companyId" value={company.id} />
                <CsrfField />

                <div>
                  <Label htmlFor="edit-name" className="text-ink mb-1.5">
                    نام شرکت *
                  </Label>
                  <Input
                    id="edit-name"
                    type="text"
                    name="name"
                    defaultValue={company.name}
                    required
                    minLength={2}
                    maxLength={120}
                  />
                </div>

                <div>
                  <Label htmlFor="edit-nameEn" className="text-ink mb-1.5">
                    نام انگلیسی
                  </Label>
                  <Input
                    id="edit-nameEn"
                    type="text"
                    name="nameEn"
                    defaultValue={company.nameEn ?? ""}
                    maxLength={120}
                  />
                </div>

                <div>
                  <Label htmlFor="edit-description" className="text-ink mb-1.5">
                    توضیحات
                  </Label>
                  <Textarea
                    id="edit-description"
                    name="description"
                    rows={3}
                    maxLength={2000}
                    defaultValue={company.description ?? ""}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-address" className="text-ink mb-1.5">
                      آدرس
                    </Label>
                    <Input
                      id="edit-address"
                      type="text"
                      name="address"
                      defaultValue={company.address ?? ""}
                      maxLength={300}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-phone" className="text-ink mb-1.5">
                      تلفن
                    </Label>
                    <Input
                      id="edit-phone"
                      type="tel"
                      name="phone"
                      defaultValue={company.phone ?? ""}
                      maxLength={40}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="edit-website" className="text-ink mb-1.5">
                    وبسایت
                  </Label>
                  <Input
                    id="edit-website"
                    type="url"
                    name="website"
                    defaultValue={company.website ?? ""}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-instagram" className="text-ink mb-1.5">
                      اینستاگرام
                    </Label>
                    <Input
                      id="edit-instagram"
                      type="text"
                      name="instagram"
                      defaultValue={company.instagram ?? ""}
                      maxLength={120}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-linkedin" className="text-ink mb-1.5">
                      لینکدین
                    </Label>
                    <Input
                      id="edit-linkedin"
                      // شناسه/اسلاگ لینکدین (نه لینک کامل) — همان چیزی که
                      // در صفحهٔ عمومی به آدرس لینکدین تبدیل می‌شود.
                      type="text"
                      name="linkedin"
                      defaultValue={company.linkedin ?? ""}
                      maxLength={120}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="edit-logoUrl" className="text-ink mb-1.5">
                    لینک لوگو
                  </Label>
                  <Input
                    id="edit-logoUrl"
                    // مسیر داخلی آپلودشده (/uploads/companies/...) یا URL کامل
                    type="text"
                    name="logoUrl"
                    defaultValue={company.logoUrl ?? ""}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-latitude" className="text-ink mb-1.5">
                      عرض جغرافیایی
                    </Label>
                    <Input
                      id="edit-latitude"
                      type="number"
                      name="latitude"
                      step="any"
                      min={-90}
                      max={90}
                      defaultValue={company.latitude ?? ""}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-longitude" className="text-ink mb-1.5">
                      طول جغرافیایی
                    </Label>
                    <Input
                      id="edit-longitude"
                      type="number"
                      name="longitude"
                      step="any"
                      min={-180}
                      max={180}
                      defaultValue={company.longitude ?? ""}
                    />
                  </div>
                </div>

                <label className="flex items-start gap-3 rounded-[2px] border border-line bg-paper p-3">
                  <input
                    type="checkbox"
                    name="isSample"
                    value="1"
                    defaultChecked={company.isSample}
                    className="mt-1 h-4 w-4 accent-[var(--accent)]"
                  />
                  <span className="text-[13px] leading-7 text-muted">
                    داده‌های این شرکت <strong className="text-ink">نمایشی/تأییدنشده</strong> است؛
                    در صفحات عمومی با برچسب «نمونه» مشخص می‌شود. برای شرکت‌های
                    واقعی این گزینه را خاموش بگذارید.
                  </span>
                </label>

                <Button type="submit" className="hover:bg-accent">
                  ذخیرهٔ تغییرات
                </Button>
              </form>
            </section>
          </Reveal>
          )}
        </div>
      </div>
    </main>
  );
}
