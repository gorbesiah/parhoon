import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createReview } from "@/actions/review";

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
      {/* Company Header */}
      <div className="bg-white border rounded-lg p-6 mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{company.name}</h1>
        {company.description && (
          <p className="text-gray-600 mb-4">{company.description}</p>
        )}

        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
          <div>
            <span className="font-medium">امتیاز میانگین:</span>{" "}
            {averageRating ? `${averageRating} از ۶` : "هنوز امتیازی ثبت نشده"}
          </div>
          <div>
            <span className="font-medium">تعداد نظرات:</span> {approvedReviews.length}
          </div>
        </div>
      </div>

      {/* Company Info */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <section className="bg-white border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">اطلاعات تماس</h2>
          <ul className="space-y-2 text-gray-600 text-sm">
            <li>
              <span className="font-medium">آدرس:</span> {company.address || "-"}
            </li>
            <li>
              <span className="font-medium">تلفن:</span> {company.phone || "-"}
            </li>
            <li>
              <span className="font-medium">وبسایت:</span>{" "}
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
              <span className="font-medium">اینستاگرام:</span> {company.instagram || "-"}
            </li>
            <li>
              <span className="font-medium">لینکدین:</span> {company.linkedin || "-"}
            </li>
          </ul>
        </section>

        <section className="bg-white border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">موقعیت روی نقشه</h2>
          <div className="h-48 bg-gray-100 rounded flex items-center justify-center text-gray-400 text-sm">
            نقشه به‌زودی اضافه می‌شود
          </div>
        </section>
      </div>

      {/* Reviews */}
      <section className="bg-white border rounded-lg p-6 mb-8">
        <h2 className="text-xl font-semibold mb-6">نظرات تأییدشده</h2>

        {approvedReviews.length === 0 ? (
  <p className="text-gray-500 text-sm">هنوز نظری برای این شرکت ثبت نشده است.</p>
) : (
  <div className="space-y-4">
    {approvedReviews.map((review) => (
      <div key={review.id} className="border rounded-md p-4">
        <div className="flex items-center gap-3 mb-2 text-sm text-gray-500">
          <span className="font-medium text-gray-700">
            {review.isAnonymous
              ? "کاربر ناشناس"
              : review.user?.displayName || "کاربر"}
          </span>
          <span>•</span>
          <span>امتیاز: {review.rating} از ۶</span>
          <span>•</span>
          <span>{getTagLabel(review.tag)}</span>
        </div>
        <p className="text-gray-800">{review.content}</p>
      </div>
    ))}
  </div>
)}
      </section>

      {/* Add Review Form */}
      <section className="bg-white border rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">ثبت نظر جدید</h2>

        <form action={createReview} className="space-y-4">
          <input type="hidden" name="companyId" value={company.id} />

          <div>
            <label className="block text-sm font-medium mb-1">امتیاز (از ۱ تا ۶) *</label>
            <select
              name="rating"
              required
              className="w-full border rounded-md px-3 py-2 text-sm"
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
            <label className="block text-sm font-medium mb-1">تگ *</label>
            <select
              name="tag"
              required
              className="w-full border rounded-md px-3 py-2 text-sm"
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
            <label className="block text-sm font-medium mb-1">تاریخ وقوع تجربه</label>
            <input
              type="date"
              name="experienceDate"
              className="w-full border rounded-md px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">متن نظر *</label>
            <textarea
              name="content"
              required
              rows={5}
              className="w-full border rounded-md px-3 py-2 text-sm"
              placeholder="تجربه خود را بنویسید (حداقل ۱۰ کاراکتر)"
            />
          </div>

          <button
            type="submit"
            className="bg-blue-600 text-white px-5 py-2 rounded-md text-sm hover:bg-blue-700"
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
    <main className="min-h-screen bg-gray-50">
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