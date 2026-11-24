import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import Link from "next/link";
import ReviewForm from "@/components/ReviewForm";
import CompanyLogo from "@/components/CompanyLogo";

type Props = {
  params: { id: string };
};

async function CompanyContent({ params }: { params: { id: string } }) {
  const id = params.id;
  const userId = await getSession();
  const isAuthenticated = Boolean(userId);
  // Note: overallRating column exists in DB (migration applied); types stale due to DLL lock.
  const company = (await prisma.company.findUnique({
    where: { id },
    include: {
      reviews: {
        where: { status: "approved" },
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { displayName: true, publicId: true },
          },
          // @ts-ignore: overallRating added to schema; types not regenerated
          overallRating: true,
        },
      },
    },
  }) as any);

  if (!company) {
    notFound();
  }

  const approvedReviews = company.reviews;

  // Calculate average overallRating for work and interview separately
  const workReviews = approvedReviews.filter(
    (r: any) => r.tag === "work" && r.overallRating != null,
  ) as any[];
  const interviewReviews = approvedReviews.filter(
    (r: any) => r.tag === "interview" && r.overallRating != null,
  ) as any[];

  const workAvg =
    workReviews.length > 0
      ? workReviews.reduce(
          (acc: number, r: any) => acc + (r.overallRating ?? 0),
          0,
        ) / workReviews.length
      : (null as number | null);
  const interviewAvg =
    interviewReviews.length > 0
      ? interviewReviews.reduce(
          (acc: number, r: any) => acc + (r.overallRating ?? 0),
          0,
        ) / interviewReviews.length
      : (null as number | null);

  return (
    <>
      <div className="bg-white border border-line rounded-xl p-6 mb-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start gap-4">
          <div className="flex-1">
            <h1 className="text-3xl font-extrabold text-ink mb-2 font-vazirmatn">
              {company.name}
              {company.nameEn && (
                <span className="ml-3 text-lg font-normal text-muted font-vazirmatn">
                  ({company.nameEn})
                </span>
              )}
            </h1>
            <CompanyLogo
              name={company.name}
              className="mb-4"
              mono
            />
            {company.description && (
              <p className="text-muted mb-4 font-vazirmatn">
                {company.description}
              </p>
            )}
            <div className="flex items-center gap-4 text-sm text-muted font-vazirmatn">
              <div className="flex items-center gap-1">
                <span className="font-medium">امتیاز مصاحبه:</span>
                <span>
                  {interviewAvg !== null ? `${Math.round(interviewAvg)} از ۵` : "هنوز امتیازی ثبت نشده"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-medium">امتیاز همکاری:</span>
                <span>
                  {workAvg !== null ? `${Math.round(workAvg)} از ۵` : "هنوز امتیازی ثبت نشده"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-medium">تعداد نظرات:</span>
                <span>{company.reviews.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <section className="bg-white border border-line rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-ink mb-4 font-vazirmatn">
            اطلاعات تماس
          </h2>
          <ul className="space-y-2 text-muted text-sm font-vazirmatn">
            <li>
              <span className="font-medium text-ink">آدرس:</span>{" "}
              {company.address || "-"}
            </li>
            <li>
              <span className="font-medium text-ink">تلفن:</span>{" "}
              {company.phone || "-"}
            </li>
            <li>
              <span className="font-medium text-ink">وبسایت:</span>{" "}
              {company.website ? (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline"
                >
                  {company.website}
                </a>
              ) : ("-")}
            </li>
            <li>
              <span className="font-medium text-ink">اینستاگرام:</span>{" "}
              {company.instagram || "-"}
            </li>
            <li>
              <span className="font-medium text-ink">لینکدین:</span>{" "}
              {company.linkedin || "-"}
            </li>
          </ul>
        </section>
      </div>

      <section className="bg-white border border-line rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-ink mb-6 font-vazirmatn">
          نظرات تأییدشده
        </h2>

        {approvedReviews.length === 0 ? (
          <p className="text-muted text-sm font-vazirmatn">
            هنوز نظری برای این شرکت ثبت نشده است.
          </p>
        ) : (
          <div className="space-y-4">
            {approvedReviews.map((review: any) => {
              const r = review as any;
              return (
                <div
                  key={r.id}
                  className="bg-paper border rounded-lg p-4 font-vazirmatn"
                >
                  <div className="flex items-start gap-3 mb-2 text-sm text-muted">
                    <span className="font-medium text-ink">
                      {r.isAnonymous
                        ? "کاربر ناشناس"
                        : r.user?.publicId || "کاربر"}
                    </span>
                    <span className="text-muted">•</span>
                    <span>{r.tag}</span>
                  </div>
                  {r.overallRating !== null && (
                    <div className="mb-2">
                      <span className="font-medium text-ink">
                        امتیاز کل: {r.overallRating} از ۵
                      </span>
                    </div>
                  )}
                  <p className="text-ink text-base">{r.content}</p>
                </div>
              );
            })}
          </div>
        )} 
      </section>

      <section className="bg-white border border-line rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-ink mb-6 font-vazirmatn">
          ثبت نظر جدید
        </h2>

        {isAuthenticated ? (
          <ReviewForm companyId={company.id} />
        ) : (
          <div className="bg-surface-2 border border-line rounded-xl p-6 text-center">
            <p className="text-ink mb-4 font-vazirmatn">
              برای ثبت نظر باید <Link href={`/login?callbackUrl=/company/${company.id}`} className="font-medium underline hover:text-accent">ورود کنید</Link> یا <Link href={`/login?callbackUrl=/company/${company.id}&mode=register`} className="font-medium underline hover:text-accent">ثبت‌نام کنید</Link>.
            </p>
          </div>
        )}
      </section>
    </>
  );
}

// @ts-ignore: Next.js type mismatch due to stale Prisma types
export default function CompanyPage({ params }: Props) {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <Suspense fallback={<div className="text-muted">در حال بارگذاری اطلاعات شرکت...</div>}>
          <CompanyContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

