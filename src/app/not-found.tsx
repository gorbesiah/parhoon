import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 font-vazirmatn">
      <div className="text-center">
        <h1 className="text-6xl font-extrabold text-gray-200 mb-4">۴۰۴</h1>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">صفحه یافت نشد</h2>
        <p className="text-gray-600 mb-8 max-w-md mx-auto">
          متأسفیم، صفحه‌ای که به دنبال آن هستید وجود ندارد یا منتقل شده است.
        </p>
        <Link
          href="/"
          className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          بازگشت به خانه
        </Link>
      </div>
    </main>
  );
}