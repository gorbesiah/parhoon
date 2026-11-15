import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createReview } from "@/actions/review";
import { getTagLabel } from "@/lib/utils";

type Props = {
  params: Promise<{ id: string }>;
};

async function CompanyContent({ id }: { id: string }) {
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
        },
      },
    },
  });

  if (!company) {
    notFound();
  }

  const approvedReviews = company.reviews;
  const averageRating =
    approvedReviews.length > 0
      ? (
          approvedReviews.reduce((sum, r) => sum + r.rating, 0) /
          approvedReviews.length
        ).toFixed(1)
      : null;

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start gap-4">
          <div className="flex-1">
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2 font-vazirmatn">
              {company.name}
            </h1>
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

        <form action={createReview} className="space-y-5">
          <input type="hidden" name="companyId" value={company.id} />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              امتیاز (از ۱ تا ۶) *
            </label>
            <select
              name="rating"
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              defaultValue=""
            >
              <option value="" disabled>
                انتخاب امتیاز
              </option>
              <option value="1">۱ - خیلی ضعیف</option>
              <option value="2">۲ - ضعیف</option>
              <option value="3">۳ - متوسط</option>
              <option value="4">۴ - خوب</option>
              <option value="5">۵ - خیلی خوب</option>
              <option value="6">۶ - عالی</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              تگ *
            </label>
            <select
              name="tag"
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              defaultValue=""
            >
              <option value="" disabled>
                انتخاب تگ
              </option>
              <option value="interview">تجربه مصاحبه</option>
              <option value="work">تجربه کاری</option>
              <option value="rumor">شنیده‌ها</option>
              <option value="other">سایر</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              تاریخ وقوع تجربه
            </label>
            <input
              type="date"
              name="experienceDate"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              متن نظر *
            </label>
            <textarea
              name="content"
              required
              rows={5}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="تجربه خود را بنویسید (حداقل ۱۰ کاراکتر)"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            ارسال نظر (در انتظار تأیید)
          </button>
        </form>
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
