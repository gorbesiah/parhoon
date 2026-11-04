export default function ProfilePage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          پروفایل من
        </h1>
        <p className="text-gray-600 mb-10">
          مدیریت نظرات، تنظیمات حساب و پیام‌ها
        </p>

        <div className="grid gap-6">
          {/* My Reviews */}
          <section className="bg-white border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">نظرات من</h2>
            <p className="text-gray-500">هنوز نظری ثبت نکرده‌اید.</p>
          </section>

          {/* Pending Reviews */}
          <section className="bg-white border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">در انتظار تأیید</h2>
            <p className="text-gray-500">موردی وجود ندارد.</p>
          </section>

          {/* Rejected Reviews */}
          <section className="bg-white border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">نظرات رد شده</h2>
            <p className="text-gray-500">موردی وجود ندارد.</p>
          </section>

          {/* Settings */}
          <section className="bg-white border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">تنظیمات حساب</h2>
            <p className="text-gray-500">تغییر نام نمایشی، رمز عبور و حالت ناشناس به‌زودی اضافه می‌شود.</p>
          </section>

          {/* Messages */}
          <section className="bg-white border rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">پیام به ادمین</h2>
            <p className="text-gray-500">سیستم پیام‌رسانی به‌زودی اضافه می‌شود.</p>
          </section>
        </div>
      </div>
    </main>
  );
}