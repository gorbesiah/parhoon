import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-paper flex items-center justify-center px-4 font-vazirmatn">
      <div className="text-center">
        <h1 className="text-6xl font-extrabold text-muted mb-4">۴۰۴</h1>
        <h2 className="text-2xl font-bold text-ink mb-4">صفحه یافت نشد</h2>
        <p className="text-muted mb-8 max-w-md mx-auto">
          متأسفیم، صفحه‌ای که به دنبال آن هستید وجود ندارد یا منتقل شده است.
        </p>
        <Link
          href="/"
          className="inline-block bg-accent text-on-dark px-6 py-3 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
        >
          بازگشت به خانه
        </Link>
      </div>
    </main>
  );
}
