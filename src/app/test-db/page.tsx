import { prisma } from "@/lib/prisma";

export default async function TestDbPage() {
  const userCount = await prisma.user.count();
  const companyCount = await prisma.company.count();
  const reviewCount = await prisma.review.count();

  return (
    <main className="min-h-screen bg-gray-50 p-10">
      <div className="max-w-xl mx-auto bg-white border rounded-lg p-6">
        <h1 className="text-2xl font-bold mb-6">تست اتصال دیتابیس</h1>
        <ul className="space-y-2 text-gray-700">
          <li>تعداد کاربران: {userCount}</li>
          <li>تعداد شرکت‌ها: {companyCount}</li>
          <li>تعداد نظرات: {reviewCount}</li>
        </ul>
        <p className="mt-6 text-sm text-green-600">
          اگر این صفحه بدون ارور باز شد، اتصال دیتابیس درست است.
        </p>
      </div>
    </main>
  );
}