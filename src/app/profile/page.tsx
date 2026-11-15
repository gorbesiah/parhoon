export default function ProfilePage() {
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

        <div className="grid gap-6">
          <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              نظرات من
            </h2>
            <p className="text-gray-500 text-sm">هنوز نظری ثبت نکرده‌اید.</p>
          </section>

          <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              در انتظار تأیید
            </h2>
            <p className="text-gray-500 text-sm">موردی وجود ندارد.</p>
          </section>

          <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              نظرات رد شده
            </h2>
            <p className="text-gray-500 text-sm">موردی وجود ندارد.</p>
          </section>

          <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              تنظیمات حساب
            </h2>
            <p className="text-gray-500 text-sm">
              تغییر نام نمایشی، رمز عبور، ایمیل و حالت ناشناس به‌زودی اضافه می‌شود.
            </p>
          </section>

          <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              پیام به ادمین
            </h2>
            <p className="text-gray-500 text-sm">
              سیستم پیام‌رسانی به‌زودی اضافه می‌شود.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
