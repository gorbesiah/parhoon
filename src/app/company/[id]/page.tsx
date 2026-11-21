import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTagLabel } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import Link from "next/link";
import ReviewForm from "@/components/ReviewForm";

type Props = {
  params: Promise<{ id: string }>;
};

const criteriaLabels: Record<string, string> = {
  "technical-level": "سطح فنی",
  "workflow-quality": "کیفیت گردش کار",
  "management-leadership": "مدیریت و رهبری",
  "workplace-environment": "محیط کار",
  "work-life-balance": "تعادل کار و زندگی",
  "shift-overtime": "مدیریت شیفت و اضافه‌کاری",
  "employee-benefits": "مزایای کارکنان",
  "professional-growth": "رشد حرفه‌ای",
  "compensation-payment": "پرداخت و مزایای مالی",
  "question-relevance": "ارتباط سؤال‌ها با شرح شغل",
  "boundary-respect": "احترام به مرزهای شخصی",
  "scheduling": "زمان‌بندی مصاحبه",
  "result-communication": "اعلان به‌وقت نتایج",
  "rejection-transparency": "شفافیت دلایل رد",
  "office-access": "دسترسی به محل کار",
  "professional-behavior": "رفتار حرفه‌ای و محترمانه",
  "job-clarity": "شفافیت شرح شغل و شرایط استخدام",
};

async function CompanyContent({ id }: { id: string }) {
  const userId = await getSession();
  const isAuthenticated = Boolean(userId);
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      reviews: {
        where: { status: "approved" },
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { displayName: true },
          },
          ratings: {
            include: {
              criterion: true,
            },
          },
        },
      },
    },
  });

  if (!company) {
    notFound();
  }

  const approvedReviews = company.reviews;
  // Calculate overall average from criteria ratings (since review.rating field was removed)
  const allRatingValues: number[] = [];
  for (const review of approvedReviews) {
    for (const rating of review.ratings) {
      if (rating.value !== null) {
        allRatingValues.push(rating.value);
      }
    }
  }
  const averageRating =
    allRatingValues.length > 0
      ? (allRatingValues.reduce((sum, r) => sum + r, 0) / allRatingValues.length).toFixed(1)
      : null;

  // Calculate average criteria ratings across all reviews
  const criteriaAverages: Record<string, { avg: number; count: number; label: string }> = {};
  for (const review of approvedReviews) {
    for (const rating of review.ratings) {
      const key = rating.criterion?.key || "";
      if (!key) continue;
      if (!criteriaAverages[key]) {
        criteriaAverages[key] = { avg: 0, count: 0, label: rating.criterion?.label || key };
      }
      if (rating.value !== null) {
        criteriaAverages[key].avg += rating.value;
        criteriaAverages[key].count += 1;
      }
    }
  }
  for (const key of Object.keys(criteriaAverages)) {
    criteriaAverages[key].avg = Math.round((criteriaAverages[key].avg / criteriaAverages[key].count) * 10) / 10;
  }

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start gap-4">
          <div className="flex-1">
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2 font-vazirmatn">
              {company.name}
              {company.nameEn && (
                <span className="ml-3 text-lg font-normal text-gray-500 font-vazirmatn">
                  ({company.nameEn})
                </span>
              )}
            </h1>
            {company.logoUrl && (
              <div className="mb-4">
                <img
                  src={company.logoUrl}
                  alt={`${company.name} logo`}
                  className="h-16 w-auto object-contain rounded-lg bg-gray-50 p-2 border border-gray-200"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              </div>
            )}
            {company.description && (
              <p className="text-gray-600 mb-4 font-vazirmatn">
                {company.description}
              </p>
            )}
            <div className="flex items-center gap-4 text-sm text-gray-600 font-vazirmatn">
              <div className="flex items-center gap-1">
                <span className="font-medium">امتیاز میانگین:</span>
                <span>
                  {averageRating ? `${averageRating} از ۶` : "هنوز امتیازی ثبت نشده"}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-medium">تعداد نظرات:</span>
                <span>{approvedReviews.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-4 font-vazirmatn">
            اطلاعات تماس
          </h2>
          <ul className="space-y-2 text-gray-600 text-sm font-vazirmatn">
            <li>
              <span className="font-medium text-gray-900">آدرس:</span>{" "}
              {company.address || "-"}
            </li>
            <li>
              <span className="font-medium text-gray-900">تلفن:</span>{" "}
              {company.phone || "-"}
            </li>
            <li>
              <span className="font-medium text-gray-900">وبسایت:</span>{" "}
              {company.website ? (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  {company.website}
                </a>
              ) : (
                "-"
              )}
            </li>
            <li>
              <span className="font-medium text-gray-900">اینستاگرام:</span>{" "}
              {company.instagram || "-"}
            </li>
            <li>
              <span className="font-medium text-gray-900">لینکدین:</span>{" "}
              {company.linkedin || "-"}
            </li>
          </ul>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col">
          <h2 className="text-lg font-bold text-gray-900 mb-4 font-vazirmatn">
            موقعیت روی نقشه
          </h2>
          <div className="flex-1 h-48 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 text-sm font-vazirmatn">
            نقشه به‌زودی اضافه می‌شود
          </div>
        </section>
      </div>

      {Object.keys(criteriaAverages).length > 0 && (
        <section className="bg-white border border-gray-200 rounded-xl p-6 mb-8 shadow-sm">
          <h2 className="text-xl font-bold text-gray-900 mb-6 font-vazirmatn">
            امتیازهای تفصیلی
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(criteriaAverages).map(([key, data]) => (
              <div key={key} className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-900 font-vazirmatn mb-2">
                  {data.label}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${(data.avg / 5) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700 font-vazirmatn w-10 text-left">
                    {data.avg} از ۵
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1 font-vazirmatn">
                  بر اساس {data.count} نظر
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-white border border-gray-200 rounded-xl p-6 mb-8 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-6 font-vazirmatn">
          نظرات تأییدشده
        </h2>

        {approvedReviews.length === 0 ? (
          <p className="text-gray-500 text-sm font-vazirmatn">
            هنوز نظری برای این شرکت ثبت نشده است.
          </p>
        ) : (
          <div className="space-y-4">
            {approvedReviews.map((review) => (
              <div
                key={review.id}
                className="bg-gray-50 border rounded-lg p-4 font-vazirmatn"
              >
                <div className="flex items-start gap-3 mb-2 text-sm text-gray-500">
                  <span className="font-medium text-gray-700">
                    {review.isAnonymous
                      ? "کاربر ناشناس"
                      : review.user?.displayName || "کاربر"}
                  </span>
                  <span className="text-gray-300">•</span>
                  <span className="font-medium text-gray-900">امتیاز: {review.rating} از ۶</span>
                  <span className="text-gray-300">•</span>
                  <span>{getTagLabel(review.tag)}</span>
                </div>
                {review.ratings.length > 0 && (
                  <div className="mb-3 grid md:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                    {review.ratings.map((cr) => {
                      const key = cr.criterion?.key || "";
                      return (
                        <div key={cr.id} className="bg-white rounded p-2">
                          <span className="text-gray-500">{cr.criterion?.label || key}:</span>
                          <span className="font-medium text-gray-900 ml-1">{cr.value !== null ? cr.value : "—"} از ۵</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <p className="text-gray-800 text-base">{review.content}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-6 font-vazirmatn">
          ثبت نظر جدید
        </h2>

        {isAuthenticated ? (
          <ReviewForm companyId={company.id} />
        ) : (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 text-center">
            <p className="text-blue-800 mb-4 font-vazirmatn">
              برای ثبت نظر باید <Link href={`/login?callbackUrl=/company/${company.id}`} className="font-medium underline hover:text-blue-600">ورود کنید</Link> یا <Link href={`/login?callbackUrl=/company/${company.id}&mode=register`} className="font-medium underline hover:text-blue-600">ثبت‌نام کنید</Link>.
            </p>
          </div>
        )}
      </section>
    </>
  );
}

export default function CompanyPage({ params }: Props) {
  return (
    <main className="min-h-screen bg-gray-50 font-vazirmatn">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <Suspense fallback={<div className="text-gray-500">در حال بارگذاری اطلاعات شرکت...</div>}>
          <CompanyContentWrapper params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function CompanyContentWrapper({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CompanyContent id={id} />;
}
