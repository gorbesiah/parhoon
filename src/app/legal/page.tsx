import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "قوانین و حریم خصوصی",
  description: "چه داده‌ای در چینه جمع می‌شود و چه قوانینی برای ثبت نظر اعمال می‌شود.",
};

export default function LegalPage() {
  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <header className="mb-12">
          <h1 className="text-4xl font-extrabold text-ink mb-3 tracking-tight">
            قوانین و حریم خصوصی
          </h1>
          <p className="text-lg text-muted">چینه — لایه‌های تجربه</p>
        </header>

        <section className="border border-line bg-surface p-8 mb-12">
          <h2 className="text-2xl font-bold text-ink mb-5 font-vazirmatn">
            حریم خصوصی
          </h2>

          <h3 className="text-lg font-bold text-ink mb-3 font-vazirmatn">
            چه داده‌ای جمع می‌شود
          </h3>
          <ul className="list-disc list-inside space-y-3 text-lg text-ink/90 leading-7 font-vazirmatn">
            <li>
              ایمیل و شماره موبایل فقط برای ساخت و احراز هویت حساب کاربری ذخیره
              می‌شود.
            </li>
            <li>
              در نظرات ناشناس، هیچ نامی از نویسنده نمایش داده نمی‌شود و فقط
              متن تجربه در صفحه‌های عمومی دیده می‌شود.
            </li>
            <li>
              در نظرات امضاشده، تنها «نام نمایشی»‌ای که خودِ کاربر انتخاب
              کرده نمایش داده می‌شود؛ ایمیل و شمارهٔ تماس هرگز در فضای
              عمومی نمایش داده نمی‌شوند. اگر نام نمایشی‌تان نام واقعی‌تان
              باشد، همان نام دیده می‌شود.
            </li>
            <li>
              حذف حساب کاربری هنوز به‌صورت خودکار در سایت فعال نیست؛ برای
              حذف حساب از طریق راه ارتباطیِ صفحهٔ «درباره ما» درخواست بدهید.
            </li>
          </ul>
        </section>

        <section className="border border-line bg-surface p-8">
          <h2 className="text-2xl font-bold text-ink mb-5 font-vazirmatn">
            قوانین ثبت نظر
          </h2>
          <ul className="list-disc list-inside space-y-3 text-lg text-ink/90 leading-7 font-vazirmatn">
            <li>
              نظرات باید صادقانه و بر اساس تجربهٔ واقعی کاربر در محیط کار یا
              مصاحبه باشند.
            </li>
            <li>
              توهین و اشاعه‌پراکنی ممنوع است و قابل حذف توسط مودرین است.
            </li>
            <li>هر شخص فقط یک حساب کاربری می‌تواند داشته باشد.</li>
            <li>
              تیم مودرین حق بازمحاسبهٔ نظرات (تأیید، رد، درخواست اصلاح یا حذف)
              را دارد.
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
