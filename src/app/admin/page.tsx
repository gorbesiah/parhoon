import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { createCompany } from "@/actions/company";

async function CompaniesList() {
  const companies = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <section className="bg-white border rounded-lg p-6">
      <h2 className="text-xl font-semibold mb-4">
        لیست شرکت‌ها ({companies.length})
      </h2>

      {companies.length === 0 ? (
        <p className="text-gray-500 text-sm">هنوز شرکتی ثبت نشده است.</p>
      ) : (
        <ul className="space-y-3">
          {companies.map((company) => (
            <li key={company.id} className="border rounded-md p-4">
              <div className="font-medium">{company.name}</div>
              {company.description && (
                <p className="text-sm text-gray-600 mt-1">{company.description}</p>
              )}
              <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                {company.phone && <span>تلفن: {company.phone}</span>}
                {company.website && <span>وبسایت: {company.website}</span>}
                {company.instagram && <span>اینستاگرام: {company.instagram}</span>}
                {company.linkedin && <span>لینکدین: {company.linkedin}</span>}
              </div>
              <a
                href={`/company/${company.id}`}
                className="text-sm text-blue-600 hover:underline mt-2 inline-block"
              >
                مشاهده صفحه شرکت
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AdminPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">پنل مدیریت</h1>
        <p className="text-gray-600 mb-10">مدیریت شرکت‌ها و نظرات</p>

        {/* Add Company Form */}
        <section className="bg-white border rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">افزودن شرکت جدید</h2>

          <form action={createCompany} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">نام شرکت *</label>
              <input
                type="text"
                name="name"
                required
                className="w-full border rounded-md px-3 py-2 text-sm"
                placeholder="مثال: شرکت فناوری آریا"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">توضیحات</label>
              <textarea
                name="description"
                rows={3}
                className="w-full border rounded-md px-3 py-2 text-sm"
                placeholder="توضیح کوتاه درباره شرکت"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">آدرس</label>
                <input
                  type="text"
                  name="address"
                  className="w-full border rounded-md px-3 py-2 text-sm"
                  placeholder="آدرس کامل"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">تلفن</label>
                <input
                  type="text"
                  name="phone"
                  className="w-full border rounded-md px-3 py-2 text-sm"
                  placeholder="021-xxxxxxxx"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">وبسایت</label>
              <input
                type="url"
                name="website"
                className="w-full border rounded-md px-3 py-2 text-sm"
                placeholder="https://example.com"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">اینستاگرام</label>
                <input
                  type="text"
                  name="instagram"
                  className="w-full border rounded-md px-3 py-2 text-sm"
                  placeholder="@username یا لینک کامل"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">لینکدین</label>
                <input
                  type="text"
                  name="linkedin"
                  className="w-full border rounded-md px-3 py-2 text-sm"
                  placeholder="لینک صفحه لینکدین"
                />
              </div>
            </div>

            <button
              type="submit"
              className="bg-blue-600 text-white px-5 py-2 rounded-md text-sm hover:bg-blue-700"
            >
              ثبت شرکت
            </button>
          </form>
        </section>

        {/* Companies List */}
        <Suspense
          fallback={
            <div className="bg-white border rounded-lg p-6 text-gray-500">
              در حال بارگذاری لیست شرکت‌ها...
            </div>
          }
        >
          <CompaniesList />
        </Suspense>
      </div>
    </main>
  );
}