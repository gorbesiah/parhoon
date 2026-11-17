import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getTagLabel } from "@/lib/utils";

async function ProfileContent() {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/profile");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      displayName: true,
      email: true,
      phone: true,
      role: true,
      emailVerified: true,
      createdAt: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  const [myReviews, pendingReviews, rejectedReviews] = await Promise.all([
    prisma.review.findMany({
      where: { userId, status: "approved" },
      include: { company: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.review.findMany({
      where: { userId, status: "pending" },
      include: { company: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.review.findMany({
      where: { userId, status: { in: ["rejected", "revision_requested"] } },
      include: { company: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="grid gap-6">
      <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">تنظیمات حساب</h2>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              user.emailVerified ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
            }`}>
              {user.emailVerified ? "ایمیل تأیید شده" : "ایمیل تأیید نشده"}
            </span>
            <a href="/profile/edit" className="text-sm text-blue-600 hover:underline font-vazirmatn">
              ویرایش
            </a>
          </div>
        </div>
        <dl className="grid md:grid-cols-2 gap-4 text-sm font-vazirmatn">
          <div>
            <dt className="text-gray-500">نام نمایشی</dt>
            <dd className="font-medium text-gray-900">{user.displayName || "تنظیم نشده"}</dd>
          </div>
          <div>
            <dt className="text-gray-500">ایمیل</dt>
            <dd className="font-medium text-gray-900">{user.email}</dd>
          </div>
          <div>
            <dt className="text-gray-500">شماره موبایل</dt>
            <dd className="font-medium text-gray-900">{user.phone || "تنظیم نشده"}</dd>
          </div>
          <div>
            <dt className="text-gray-500">نقش</dt>
            <dd className="font-medium text-gray-900">{user.role}</dd>
          </div>
          <div>
            <dt className="text-gray-500">تاریخ عضویت</dt>
            <dd className="font-medium text-gray-900">
              {new Date(user.createdAt).toLocaleDateString("fa-IR")}
            </dd>
          </div>
        </dl>
      </section>

      <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          نظرات تأییدشده ({myReviews.length})
        </h2>
        {myReviews.length === 0 ? (
          <p className="text-gray-500 text-sm">هنوز نظری ثبت نکرده‌اید.</p>
        ) : (
          <ul className="space-y-3">
            {myReviews.map((review) => (
              <li key={review.id} className="bg-gray-50 border rounded-lg p-4">
                <div className="flex flex-wrap items-start gap-3 mb-2 text-sm text-gray-500 font-vazirmatn">
                  <span className="font-medium text-gray-800">{review.company.name}</span>
                  <span>•</span>
                  <span>امتیاز: {review.rating} از ۶</span>
                  <span>•</span>
                  <span>{getTagLabel(review.tag)}</span>
                </div>
                <p className="text-gray-800 line-clamp-2 font-vazirmatn">{review.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          در انتظار تأیید ({pendingReviews.length})
        </h2>
        {pendingReviews.length === 0 ? (
          <p className="text-gray-500 text-sm">موردی وجود ندارد.</p>
        ) : (
          <ul className="space-y-3">
            {pendingReviews.map((review) => (
              <li key={review.id} className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex flex-wrap items-start gap-3 mb-2 text-sm text-gray-500 font-vazirmatn">
                  <span className="font-medium text-gray-800">{review.company.name}</span>
                  <span>•</span>
                  <span>امتیاز: {review.rating} از ۶</span>
                  <span>•</span>
                  <span>{getTagLabel(review.tag)}</span>
                </div>
                <p className="text-gray-800 line-clamp-2 font-vazirmatn">{review.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          رد شده / نیاز به اصلاح ({rejectedReviews.length})
        </h2>
        {rejectedReviews.length === 0 ? (
          <p className="text-gray-500 text-sm">موردی وجود ندارد.</p>
        ) : (
          <ul className="space-y-3">
            {rejectedReviews.map((review) => (
              <li key={review.id} className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex flex-wrap items-start gap-3 mb-2 text-sm text-gray-500 font-vazirmatn">
                  <span className="font-medium text-gray-800">{review.company.name}</span>
                  <span>•</span>
                  <span className="font-medium">
                    {review.status === "rejected" ? "رد شده" : "نیاز به اصلاح"}
                  </span>
                </div>
                <p className="text-gray-800 line-clamp-2 font-vazirmatn">{review.content}</p>
                {review.rejectionReason && (
                  <p className="text-sm text-red-700 mt-2 font-vazirmatn">
                    دلیل: {review.rejectionReason}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          پیام به ادمین
        </h2>
        <p className="text-gray-500 text-sm mb-4">
          اگر سوالی، پیشنهاد یا گزارش دارید می‌توانید از اینجا با تیم مدیریت در ارتباط باشید.
        </p>
        <a
          href="/admin/conversations/new"
          className="inline-block bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors"
        >
          ارسال پیام جدید
        </a>
      </section>
    </div>
  );
}

export default async function ProfilePage() {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/profile");
  }

  return (
    <main className="min-h-screen bg-gray-50 font-vazirmatn">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-3 tracking-tight">
            پروفایل من
          </h1>
          <p className="text-lg text-gray-600">
            مدیریت نظرات، تنظیمات حساب و پیام‌ها
          </p>
        </div>

        <Suspense fallback={<div className="text-gray-500">در حال بارگذاری پروفایل...</div>}>
          <ProfileContent />
        </Suspense>
      </div>
    </main>
  );
}
