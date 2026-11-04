import Link from "next/link";

export default function Header() {
  return (
    <header className="bg-white border-b">
      <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold text-gray-900">
          پرهون
        </Link>

        <nav className="flex items-center gap-6 text-sm">
          <Link href="/" className="text-gray-600 hover:text-gray-900">
            خانه
          </Link>
          <Link href="/ranking" className="text-gray-600 hover:text-gray-900">
            رتبه‌بندی
          </Link>
          <Link href="/profile" className="text-gray-600 hover:text-gray-900">
            پروفایل
          </Link>
          <Link href="/admin" className="text-gray-600 hover:text-gray-900">
            ادمین
          </Link>
          <Link href="/login" className="text-gray-600 hover:text-gray-900">
            ورود
          </Link>
        </nav>
      </div>
    </header>
  );
}