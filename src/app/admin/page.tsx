import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { createCompany } from "@/actions/company";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getPendingReviews, getConversations } from "@/actions/admin";
import { getTagLabel } from "@/lib/utils";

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
    <section className="bg-white border border-gray-200 rounded-xl p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-6 font-vazirmatn">
        لیست شرکت‌ها ({companies.length})
      </h2>

      {companies.length === 0 ? (
        <p className="text-gray-500 text-sm font-vazirmatn">
          هنوز شرکتی ثبت نشده است.
        </p>
      ) : (
        <ul className="space-y-3">
          {companies.map((company) => (
            <li
              key={company.id}
              className="bg-gray-50 border rounded-lg p-4 hover:bg-blue-50 transition-colors"
            >
              <div className="font-medium text-gray-900 font-vazirmatn">
                {company.name}
              </div>
              {company.description && (
                <p className="text-sm text-gray-600 mt-1 line-clamp-2 font-vazirmatn">
                  {company.description}
                </p>
              )}
              <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-400 font-vazirmatn">
                {company.phone && <span>تلفن: {company.phone}</span>}
                {company.website && <span>وبسایت: {company.website}</span>}
                {company.instagram && <span>اینستاگرام: {company.instagram}</span>}
                {company.linkedin && <span>لینکدین: {company.linkedin}</span>}
              </div>
              <a
                href={`/company/${company.id}`}
                className="mt-2 inline-block text-sm text-blue-600 hover:underline font-medium font-vazirmatn"
              >
                مشاهده صفحه شرکت
              </a>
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
    <section className="bg-white border border-gray-200 rounded-xl p-6 mb-10">
      <h2 className="text-xl font-bold text-gray-900 mb-6 font-vazirmatn">
        نظرات در انتظار بررسی ({reviews.length})
      </h2>

      {reviews.length === 0 ? (
        <p className="text-gray-500 text-sm font-vazirmatn">
          نظر در انتظار بررسی وجود ندارد.
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"
            >
              <div className="flex flex-wrap items-start gap-4 mb-3">
                <div className="flex-1 min-w-[200px]">
                  <div className="font-medium text-gray-900 font-vazirmatn">
                    {review.company.name}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-600 mt-1 font-vazirmatn">
                    <span>نویسنده: {review.user?.displayName || "کاربر"}</span>
                    <span>{review.user?.email}</span>
                    <span>امتیاز: {review.rating} از ۶</span>
                    <span>{getTagLabel(review.tag)}</span>
                  </div>
                </div>
                <div className="text-sm text-gray-500 font-vazirmatn">
                  {new Date(review.createdAt).toLocaleDateString("fa-IR")}
                </div>
              </div>
              <p className="text-gray-800 mb-4 font-vazirmatn">{review.content}</p>
              <form action={async (formData: FormData) => {
                "use server";
                const { moderateReview } = await import("@/actions/admin");
                return moderateReview(formData);
              }} className="flex flex-wrap gap-3">
                <input type="hidden" name="reviewId" value={review.id} />
                <input
                  type="text"
                  name="reason"
                  placeholder="دلیل rejet/ارزش‌دهی (اختیاری)"
                  className="hidden sm:block w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                />
                <button
                  type="submit"
                  name="action"
                  value="approve"
                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 transition-colors"
                >
                  تأیید
                </button>
                <button
                  type="submit"
                  name="action"
                  value="reject"
                  className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-700 transition-colors"
                >
                  رد
                  {review.rejectionReason && (
                    <span className="ml-2 text-xs text-gray-400">(دلیل قبلی: {review.rejectionReason})</span>
                  )}
                </button>
                <button
                  type="submit"
                  name="action"
                  value="revision_requested"
                  className="bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-yellow-700 transition-colors"
                >
                  درخواست اصلاح
                  {review.rejectionReason && (
                    <span className="ml-2 text-xs text-gray-400">(دلیل قبلی: {review.rejectionReason})</span>
                  )}
                </button>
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
    <section className="bg-white border border-gray-200 rounded-xl p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-6 font-vazirmatn">
        پیام‌های کاربران ({conversations.length})
      </h2>

      {conversations.length === 0 ? (
        <p className="text-gray-500 text-sm font-vazirmatn">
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
                className="bg-gray-50 border rounded-lg p-4 hover:bg-blue-50 transition-colors"
              >
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div>
                    <div className="font-medium text-gray-900 font-vazirmatn">
                      {user?.displayName || "کاربر"}
                    </div>
                    <div className="text-sm text-gray-500 font-vazirmatn">
                      {user?.email}
                    </div>
                    {conv.messages[0] && (
                      <p className="text-gray-600 text-sm mt-1 line-clamp-1 font-vazirmatn">
                        {conv.messages[0].content}
                      </p>
                    )}
                  </div>
                  <a
                    href={`/admin/conversations/${conv.id}`}
                    className="text-sm text-blue-600 hover:underline font-medium font-vazirmatn whitespace-nowrap"
                  >
                    مشاهده و پاسخ
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default async function AdminPage() {
  await checkAdminAccess();

  return (
    <main className="min-h-screen bg-gray-50 font-vazirmatn">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-3 tracking-tight">
            پنل مدیریت
          </h1>
          <p className="text-lg text-gray-600">
            مدیریت شرکت‌ها، نظرات و پیام‌ها
          </p>
        </div>

        <section className="bg-white border border-gray-200 rounded-xl p-8 mb-10 shadow-sm">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            افزودن شرکت جدید
          </h2>

          <form action={createCompany} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                نام شرکت *
              </label>
              <input
                type="text"
                name="name"
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                placeholder="مثال: شرکت فناوری آریا"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                نام انگلیسی شرکت
              </label>
              <input
                type="text"
                name="nameEn"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                placeholder="مثال: Aria Technology Co."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                توضیحات
              </label>
              <textarea
                name="description"
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                placeholder="توضیح کوتاه درباره شرکت"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  آدرس
                </label>
                <input
                  type="text"
                  name="address"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="آدرس کامل"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  تلفن
                </label>
                <input
                  type="text"
                  name="phone"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="021-xxxxxxxx"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                وبسایت
              </label>
              <input
                type="url"
                name="website"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                placeholder="https://example.com"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  اینستاگرام
                </label>
                <input
                  type="text"
                  name="instagram"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="@username یا لینک کامل"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  لینکدین
                </label>
                <input
                  type="text"
                  name="linkedin"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="لینک صفحه لینکدین"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                لینک لوگو
              </label>
              <input
                type="url"
                name="logoUrl"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                placeholder="https://example.com/logo.png"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              ثبت شرکت
            </button>
          </form>
        </section>

        <Suspense
          fallback={
            <div className="bg-white border border-gray-200 rounded-xl p-6 text-gray-500">
              در حال بارگذاری نظرات در انتظار...
            </div>
          }
        >
          <PendingReviewsSection />
        </Suspense>

        <Suspense
          fallback={
            <div className="bg-white border border-gray-200 rounded-xl p-6 text-gray-500">
              در حال بارگذاری پیام‌ها...
            </div>
          }
        >
          <ConversationsSection />
        </Suspense>

        <Suspense
          fallback={
            <div className="bg-white border border-gray-200 rounded-xl p-6 text-gray-500">
              در حال بارگذاری لیست شرکت‌ها...
            </div>
          }
        >
          <CompaniesList />
        </Suspense>
      </div>
    </main>
  );
}
