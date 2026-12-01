import Link from "next/link";
import { requireStaff } from "@/lib/admin-access";
import { addCompany } from "@/actions/admin-management";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Reveal from "@/components/motion/Reveal";
import CsrfField from "@/components/admin-management/csrf-field";

export default async function NewCompanyPage() {
  await requireStaff("admin");

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink mb-2 tracking-tight">
            شرکت جدید
          </h1>
          <p className="text-muted">
            <Link href="/admin/companies" className="text-accent-deep hover:underline">شرکت‌ها</Link>
            {" / "}فرم افزودن
          </p>
        </div>

        <Reveal>
          <section className="bg-surface border border-line rounded-[2px] p-8 shadow-sm max-w-3xl">
            <form action={addCompany} className="space-y-5">
              <CsrfField />
              <div>
                <Label htmlFor="company-name" className="text-ink mb-1.5">
                  نام شرکت *
                </Label>
                <Input
                  id="company-name"
                  type="text"
                  name="name"
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder="مثال: شرکت فناوری آریا"
                />
              </div>

              <div>
                <Label htmlFor="company-nameEn" className="text-ink mb-1.5">
                  نام انگلیسی شرکت
                </Label>
                <Input
                  id="company-nameEn"
                  type="text"
                  name="nameEn"
                  maxLength={120}
                  placeholder="مثال: Aria Technology Co."
                />
              </div>

              <div>
                <Label htmlFor="company-description" className="text-ink mb-1.5">
                  توضیحات
                </Label>
                <Textarea
                  id="company-description"
                  name="description"
                  rows={3}
                  maxLength={2000}
                  placeholder="توضیح کوتاه درباره شرکت"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="company-address" className="text-ink mb-1.5">
                    آدرس
                  </Label>
                  <Input
                    id="company-address"
                    type="text"
                    name="address"
                    maxLength={300}
                    placeholder="آدرس کامل"
                  />
                </div>
                <div>
                  <Label htmlFor="company-phone" className="text-ink mb-1.5">
                    تلفن
                  </Label>
                  <Input
                    id="company-phone"
                    type="tel"
                    name="phone"
                    maxLength={40}
                    placeholder="021-xxxxxxxx"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="company-website" className="text-ink mb-1.5">
                  وبسایت
                </Label>
                <Input
                  id="company-website"
                  type="url"
                  name="website"
                  placeholder="https://example.com"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="company-instagram" className="text-ink mb-1.5">
                    اینستاگرام
                  </Label>
                  <Input
                    id="company-instagram"
                    type="text"
                    name="instagram"
                    maxLength={120}
                    placeholder="@username یا لینک کامل"
                  />
                </div>
                <div>
                  <Label htmlFor="company-linkedin" className="text-ink mb-1.5">
                    لینکدین
                  </Label>
                  <Input
                    id="company-linkedin"
                    // شناسه/اسلاگ لینکدین (نه لینک کامل)
                    type="text"
                    name="linkedin"
                    placeholder="company-slug یا linkedin.com/company/..."
                    maxLength={120}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="company-logoUrl" className="text-ink mb-1.5">
                  لینک لوگو
                </Label>
                <Input
                  id="company-logoUrl"
                  // مسیر داخلی آپلودشده (/uploads/companies/...) یا URL کامل
                  type="text"
                  name="logoUrl"
                  placeholder="https://example.com/logo.png"
                />
                <p className="text-xs text-muted mt-1">
                  پس از ثبت، لوگو را از صفحهٔ شرکت آپلود کنید (فقط مدیر).
                </p>
              </div>

              <label className="flex items-start gap-3 rounded-[2px] border border-line bg-paper p-3">
                <input
                  type="checkbox"
                  name="isSample"
                  value="1"
                  className="mt-1 h-4 w-4 accent-[var(--accent)]"
                />
                <span className="text-[13px] leading-7 text-muted">
                  داده‌های این شرکت <strong className="text-ink">نمایشی/تأییدنشده</strong> است؛
                  در صفحات عمومی با برچسب «نمونه» مشخص می‌شود. برای شرکت‌های
                  واقعی این گزینه را خاموش بگذارید.
                </span>
              </label>

              <div className="flex items-center gap-3">
                <Button type="submit" className="hover:bg-accent">
                  ثبت شرکت
                </Button>
                <Link href="/admin/companies" className="text-sm text-muted hover:underline">
                  بازگشت به فهرست
                </Link>
              </div>
            </form>
          </section>
        </Reveal>
      </div>
    </main>
  );
}
