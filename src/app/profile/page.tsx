import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import Reveal from "@/components/motion/Reveal";
import { cn } from "@/lib/cn";
import { getRoleLabel, getTagLabel, toPersianDigits } from "@/lib/utils";
import type { Metadata } from "next";

// پروفایل شخصی — نباید در موتورهای جستجو ایندکس شود
export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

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
      <Reveal>
      <section className="bg-surface border border-line rounded-[2px] p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-ink">تنظیمات حساب</h2>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              user.emailVerified ? "bg-g-400/15 text-g-800" : "bg-g-600/15 text-g-500"
            }`}>
              {user.emailVerified ? "ایمیل تأیید شده" : "ایمیل تأیید نشده"}
            </span>
            <a href="/profile/edit" className="text-sm text-accent-deep hover:underline font-vazirmatn">
              ویرایش
            </a>
          </div>
        </div>
        <dl className="grid md:grid-cols-2 gap-4 text-sm font-vazirmatn">
          <div>
            <dt className="text-muted">نام نمایشی</dt>
            <dd className="font-medium text-ink">{user.displayName || "تنظیم نشده"}</dd>
          </div>
          <div>
            <dt className="text-muted">ایمیل</dt>
            <dd className="font-medium text-ink">{user.email}</dd>
          </div>
          <div>
            <dt className="text-muted">شماره موبایل</dt>
            <dd className="font-medium text-ink">{user.phone || "تنظیم نشده"}</dd>
          </div>
          <div>
            <dt className="text-muted">نقش</dt>
            <dd className="font-medium text-ink">{getRoleLabel(user.role)}</dd>
          </div>
          <div>
            <dt className="text-muted">تاریخ عضویت</dt>
            <dd className="font-medium text-ink">
              {new Date(user.createdAt).toLocaleDateString("fa-IR")}
            </dd>
          </div>
        </dl>
      </section>
      </Reveal>

      <Reveal>
      <section className="bg-surface border border-line rounded-[2px] p-6 shadow-sm">
        <h2 className="text-xl font-bold text-ink mb-4">
          نظرات تأییدشده ({toPersianDigits(myReviews.length)})
        </h2>
        {myReviews.length === 0 ? (
          <p className="text-muted text-sm">هنوز نظری ثبت نکرده‌اید.</p>
        ) : (
          <ul className="space-y-3">
            {myReviews.map((review) => (
              <li key={review.id} className="bg-paper border rounded-[2px] p-4">
                <div className="flex flex-wrap items-start gap-3 mb-2 text-sm text-muted font-vazirmatn">
                  <span className="font-medium text-ink">{review.company.name}</span>
                  <span>•</span>
                  <span>{getTagLabel(review.tag)}</span>
                </div>
                <p className="text-ink line-clamp-2 font-vazirmatn">{review.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      </Reveal>

      <Reveal>
      <section className="bg-surface border border-line rounded-[2px] p-6 shadow-sm">
        <h2 className="text-xl font-bold text-ink mb-4">
          در انتظار تأیید ({toPersianDigits(pendingReviews.length)})
        </h2>
        {pendingReviews.length === 0 ? (
          <p className="text-muted text-sm">موردی وجود ندارد.</p>
        ) : (
          <ul className="space-y-3">
            {pendingReviews.map((review) => (
              <li key={review.id} className="bg-g-100/20 border border-g-100 rounded-[2px] p-4">
                <div className="flex flex-wrap items-start gap-3 mb-2 text-sm text-muted font-vazirmatn">
                  <span className="font-medium text-ink">{review.company.name}</span>
                  <span>•</span>
                  <span>{getTagLabel(review.tag)}</span>
                </div>
                <p className="text-ink line-clamp-2 font-vazirmatn">{review.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      </Reveal>

      <Reveal>
      <section className="bg-surface border border-line rounded-[2px] p-6 shadow-sm">
        <h2 className="text-xl font-bold text-ink mb-4">
          رد شده / نیاز به اصلاح ({toPersianDigits(rejectedReviews.length)})
        </h2>
        {rejectedReviews.length === 0 ? (
          <p className="text-muted text-sm">موردی وجود ندارد.</p>
        ) : (
          <ul className="space-y-3">
            {rejectedReviews.map((review) => (
              <li key={review.id} className="bg-accent/10 border border-accent/30 rounded-[2px] p-4">
                <div className="flex flex-wrap items-start gap-3 mb-2 text-sm text-muted font-vazirmatn">
                  <span className="font-medium text-ink">{review.company.name}</span>
                  <span>•</span>
                  <span className="font-medium">
                    {review.status === "rejected" ? "رد شده" : "نیاز به اصلاح"}
                  </span>
                </div>
                <p className="text-ink line-clamp-2 font-vazirmatn">{review.content}</p>
                {review.rejectionReason && (
                  <p className="text-sm text-accent-deep mt-2 font-vazirmatn">
                    دلیل: {review.rejectionReason}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      </Reveal>

      <Reveal>
      <section className="bg-surface border border-line rounded-[2px] p-6 shadow-sm">
        <h2 className="text-xl font-bold text-ink mb-4">
          پیام به ادمین
        </h2>
        <p className="text-muted text-sm mb-4">
          اگر سوالی، پیشنهاد یا گزارش دارید می‌توانید از اینجا با تیم مدیریت در ارتباط باشید.
        </p>
        <Link
          href="/admin/conversations/new"
          className={cn(buttonVariants(), "hover:bg-accent")}
        >
          ارسال پیام جدید
        </Link>
      </section>
      </Reveal>
    </div>
  );
}

export default async function ProfilePage() {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/profile");
  }

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold text-ink mb-3 tracking-tight">
            پروفایل من
          </h1>
          <p className="text-lg text-muted">
            مدیریت نظرات، تنظیمات حساب و پیام‌ها
          </p>
        </div>

        <Suspense fallback={<div className="text-muted">در حال بارگذاری پروفایل...</div>}>
          <ProfileContent />
        </Suspense>
      </div>
    </main>
  );
}
