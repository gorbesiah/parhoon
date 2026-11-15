import Link from "next/link";

export default function Header() {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-bold text-gray-900 font-vazirmatn"
        >
          پرهون
        </Link>

        <nav className="flex items-center gap-5 text-sm font-vazirmatn">
          <Link href="/" className="text-gray-600 hover:text-gray-900 transition-colors">
            خانه
          </Link>
          <Link href="/ranking" className="text-gray-600 hover:text-gray-900 transition-colors">
            رتبه‌بندی
          </Link>
          <Link href="/profile" className="text-gray-600 hover:text-gray-900 transition-colors">
            پروفایل
          </Link>
          <Link href="/admin" className="text-gray-600 hover:text-gray-900 transition-colors">
            ادمین
          </Link>
          <Link href="/login" className="text-gray-600 hover:text-gray-900 transition-colors">
            ورود
          </Link>
        </nav>
      </div>
    </header>
  );
}