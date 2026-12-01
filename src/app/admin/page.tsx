import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { createCompany } from "@/actions/company";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { getPendingReviews, getConversations } from "@/actions/admin";
import { getTagLabel, toPersianDigits } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import Reveal from "@/components/motion/Reveal";
import CompanyLogoUpload from "@/components/CompanyLogoUpload";
import CsrfField from "@/components/admin-management/csrf-field";
import { ResultBanner } from "@/components/admin-management/result-banner";

async function checkAdminAccess() {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/admin");
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || (user.role !== "admin" && user.role !== "moderator")) {
    redirect("/");
  }
}

async function CompaniesList() {
  const companies = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <section className="bg-surface border border-line rounded-[2px] p-6">
      <h2 className="text-xl font-bold text-ink mb-6 font-vazirmatn">
        لیست شرکت‌ها ({toPersianDigits(companies.length)})
      </h2>

      {companies.length === 0 ? (
        <p className="text-muted text-sm font-vazirmatn">
          هنوز شرکتی ثبت نشده است.
        </p>
      ) : (
        <ul className="space-y-3">
          {companies.map((company) => (
            <li
              key={company.id}
              className="bg-paper border rounded-[2px] p-4 hover:bg-surface-2 transition-colors"
            >
              <div className="flex flex-wrap items-center gap-2">
                <div className="font-medium text-ink font-vazirmatn">
                  {company.name}
                </div>
                {company.isSample ? (
                  <span className="rounded-[2px] border border-line bg-surface-2 px-1.5 py-[2px] text-[10px] font-bold text-muted">
                    دادهٔ نمونه
                  </span>
                ) : null}
              </div>
              {company.description && (
                <p className="text-sm text-muted mt-1 line-clamp-2 font-vazirmatn">
                  {company.description}
                </p>
              )}
              <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted font-vazirmatn">
                {company.phone && <span>تلفن: {company.phone}</span>}
                {company.website && <span>وبسایت: {company.website}</span>}
                {company.instagram && <span>اینستاگرام: {company.instagram}</span>}
                {company.linkedin && <span>لینکدین: {company.linkedin}</span>}
              </div>
              <CompanyLogoUpload
                companyId={company.id}
                currentLogo={company.logoUrl}
              />
              <Link
                href={`/company/${company.id}`}
                className="mt-3 inline-block text-sm text-accent-deep hover:underline font-medium font-vazirmatn"
              >
                مشاهده صفحه شرکت
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function PendingReviewsSection() {
  const reviews = await getPendingReviews();

  return (
    <section className="bg-surface border border-line rounded-[2px] p-6 mb-10">
      <h2 className="text-xl font-bold text-ink mb-6 font-vazirmatn">
        نظرات در انتظار بررسی ({toPersianDigits(reviews.length)})
      </h2>

      {reviews.length === 0 ? (
        <p className="text-muted text-sm font-vazirmatn">
          نظر در انتظار بررسی وجود ندارد.
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="bg-g-600/15 border border-g-600/30 rounded-[2px] p-4"
            >
              <div className="flex flex-wrap items-start gap-4 mb-3">
                <div className="flex-1 min-w-[200px]">
                  <div className="font-medium text-ink font-vazirmatn">
                    {review.company.name}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted mt-1 font-vazirmatn">
                    <span>نویسنده: {review.user?.displayName || "کاربر"}</span>
                    <span>{review.user?.publicId}</span>
                    <Badge variant="secondary" className="font-vazirmatn">
                      {getTagLabel(review.tag)}
                    </Badge>
                  </div>
                </div>
                <div className="text-sm text-muted font-vazirmatn">
                  {new Date(review.createdAt).toLocaleDateString("fa-IR")}
                </div>
              </div>
              <p className="text-ink mb-4 font-vazirmatn">{review.content}</p>
              <form action={async (formData: FormData) => {
                "use server";
                const { moderateReview } = await import("@/actions/admin");
                return moderateReview(formData);
              }} className="flex flex-wrap gap-3 items-center">
                <input type="hidden" name="reviewId" value={review.id} />
                <CsrfField />
                <Input
                  type="text"
                  name="reason"
                  aria-label="دلیل رد/درخواست اصلاح (اختیاری)"
                  placeholder="دلیل رد/درخواست اصلاح (اختیاری)"
                  className="hidden sm:block flex-1"
                />
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="submit"
                    name="action"
                    value="approve"
                    className="bg-g-400 hover:bg-g-400/90 text-ink"
                  >
                    تأیید
                  </Button>
                  <Button
                    type="submit"
                    name="action"
                    value="reject"
                    variant="destructive"
                  >
                    رد
                    {review.rejectionReason && (
                      <span className="ms-2 text-xs text-white/80">(دلیل قبلی: {review.rejectionReason})</span>
                    )}
                  </Button>
                  <Button
                    type="submit"
                    name="action"
                    value="revision_requested"
                    className="bg-g-600 hover:bg-g-600/90 text-ink"
                  >
                    درخواست اصلاح
                    {review.rejectionReason && (
                      <span className="ms-2 text-xs text-white/80">(دلیل قبلی: {review.rejectionReason})</span>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

async function ConversationsSection() {
  const conversations = await getConversations();

  return (
    <section className="bg-surface border border-line rounded-[2px] p-6">
      <h2 className="text-xl font-bold text-ink mb-6 font-vazirmatn">
        پیام‌های کاربران ({toPersianDigits(conversations.length)})
      </h2>

      {conversations.length === 0 ? (
        <p className="text-muted text-sm font-vazirmatn">
          پیامی وجود ندارد.
        </p>
      ) : (
        <ul className="space-y-3">
          {conversations.map((conv) => {
            const participant = conv.participants[0];
            const user = participant?.user;
            return (
              <li
                key={conv.id}
                className="bg-paper border rounded-[2px] p-4 hover:bg-surface-2 transition-colors"
              >
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div>
                    <div className="font-medium text-ink font-vazirmatn">
                      {user?.displayName || "کاربر"}
                    </div>
                    <div className="text-sm text-muted font-vazirmatn">
                      {user?.publicId}
                    </div>
                    {conv.messages[0] && (
                      <p className="text-muted text-sm mt-1 line-clamp-1 font-vazirmatn">
                        {conv.messages[0].content}
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/admin/conversations/${conv.id}`}
                    className="text-sm text-accent-deep hover:underline font-medium font-vazirmatn whitespace-nowrap"
                  >
                    مشاهده و پاسخ
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await checkAdminAccess();
  const sp = await searchParams;

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <ResultBanner params={sp} />
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-ink mb-3 tracking-tight">
            پنل مدیریت
          </h1>
          <p className="text-lg text-muted">
            مدیریت شرکت‌ها، نظرات و پیام‌ها
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/admin/companies"
              className="inline-flex h-9 items-center rounded-[2px] border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-2 transition-colors"
            >
              مدیریت شرکت‌ها
            </Link>
            <Link
              href="/admin/reviews"
              className="inline-flex h-9 items-center rounded-[2px] border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-2 transition-colors"
            >
              مدیریت نظرات
            </Link>
            <Link
              href="/admin/users"
              className="inline-flex h-9 items-center rounded-[2px] border border-line bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-2 transition-colors"
            >
              مدیریت کاربران
            </Link>
          </div>
        </div>

        <Reveal>
        <section className="bg-surface border border-line rounded-[2px] p-8 mb-10 shadow-sm">
          <h2 className="text-xl font-bold text-ink mb-6">
            افزودن شرکت جدید
          </h2>

          <form action={createCompany} className="space-y-5">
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
                  placeholder="آدرس کامل"
                />
              </div>
              <div>
                <Label htmlFor="company-phone" className="text-ink mb-1.5">
                  تلفن
                </Label>
                <Input
                  id="company-phone"
                  type="text"
                  name="phone"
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
                  placeholder="@username یا لینک کامل"
                />
              </div>
              <div>
                <Label htmlFor="company-linkedin" className="text-ink mb-1.5">
                  لینکدین
                </Label>
                <Input
                  id="company-linkedin"
                  type="text"
                  name="linkedin"
                  placeholder="لینک صفحه لینکدین"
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
            </div>

            <Button type="submit" className="w-full py-2.5 hover:bg-accent">
              ثبت شرکت
            </Button>
          </form>
        </section>
        </Reveal>

        <Reveal>
        <Suspense
          fallback={
            <div className="bg-surface border border-line rounded-[2px] p-6 text-muted">
              در حال بارگذاری نظرات در انتظار...
            </div>
          }
        >
          <PendingReviewsSection />
        </Suspense>
        </Reveal>

        <Reveal>
        <Suspense
          fallback={
            <div className="bg-surface border border-line rounded-[2px] p-6 text-muted">
              در حال بارگذاری پیام‌ها...
            </div>
          }
        >
          <ConversationsSection />
        </Suspense>
        </Reveal>

        <Reveal>
        <Suspense
          fallback={
            <div className="bg-surface border border-line rounded-[2px] p-6 text-muted">
              در حال بارگذاری لیست شرکت‌ها...
            </div>
          }
        >
          <CompaniesList />
        </Suspense>
        </Reveal>
      </div>
    </main>
  );
}
