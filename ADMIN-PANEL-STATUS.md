# CHINEH / Parhoon — وضعیت پنل مدیریت شرکت‌ها و نظرات

تاریخ توقف موقت: 2026-11-27 (به درخواست کاربر، پروژه موقتاً متوقف شد)
مسیر پروژه: `/home/sadeq/Desktop/parhoon` — شاخه `main` — HEAD پایه: `943aa68`
هیچ commit / push / deploy انجام نشده است.

## وضعیت فعلی (پس از ازسرگیری و بازبینی مجدد — 2026-11-27)
- `npx tsc --noEmit` → بدون خطا
- `npm test` → 13 فایل / 159 تست پاس
- `npm run build` → exit 0
- `npx eslint src/app/admin src/actions/admin-management.ts src/lib/admin-access.ts src/components/admin-management src/__tests__/admin-management.test.ts` → بدون خطا
- بررسی بصری دستی با ورود admin (دسکتاپ ۱۵۲۰ و موبایل ۳۷۵): صفحات شرکت‌ها/جزئیات/نظرات/جزئیات نظر بدون خطای کنسول و بدون سرریز افقی
- ممیزی امنیتی مستقل + بازبینی diff توسط ایجنت‌های تخصصی انجام و یافته‌ها اعمال شد

## اصلاحات اعمال‌شده در دورهٔ بازبینی مجدد
- ساخت شرکت فقط برای `admin` (ناظر فقط مشاهده + moderate)؛ لینک «افزودن شرکت» برای ناظر پنهان شد
- همهٔ تغییرات داده + ثبت audit در `prisma.$transaction` انجام می‌شود (اتمیک)
- حذف سخت نظر: بررسی وابستگی + حذف + audit در یک تراکنش (رفع race)
- `AdminActionLog` برای عملیات نظر (ویرایش/moderate/حذف نرم/حذف سخت) هم ثبت می‌شود
- پس از حذف نرم نظر، آمار (`CompanyRating`) بلافاصله بازمحاسبه می‌شود
- اعتبارسنجی `reviewId` قبل از کوئری و بررسی وجود شرکت مقصد (پیشگیری از خطای FK/500)
- بنر خطا اصلاح شد: اکنون کد خطا (`?error=invalid` و …) واقعاً به کاربر نمایش داده می‌شود


## قابلیت‌های پیاده‌سازی‌شده
- صفحات: `src/app/admin/companies` (لیست/جست‌وجو/فیلتر/صفحه‌بندی، `new`، `[id]`) و `src/app/admin/reviews` (لیست/فیلتر، `[id]`)
- Server Actions: `src/actions/admin-management.ts`
  - شرکت: ایجاد، ویرایش (فقط admin)، فعال/غیرفعال، حذف نرم
  - نظر: ویرایش/Moderate، تأیید/رد/درخواست اصلاح، بازیابی، حذف نرم، حذف سخت فقط در نبود وابستگی
- RBAC مشترک: `src/lib/admin-access.ts` → `requireStaff("moderator" | "admin")`
  - `moderator`: مشاهده + moderate (فقط وضعیت)
  - `admin`: ویرایش کامل، حذف، فعال/سازی
- Validation: `src/lib/validations.ts` (Zod 4) — دلیل برای reject/revision_requested اجباری
- Audit: مدل `AdminActionLog` + migration `prisma/migrations/20261127090000_add_admin_action_log`
  (به‌صورت افزایشی ساخته و با `prisma db execute` + `migrate resolve --applied` اعمال شد؛
   `prisma migrate dev` به‌دلیل دست‌کاری قبلی migration قدیمی `add_overall_rating` درخواست ریست DB می‌داد و ریست ممنوع است)

## سیاست‌های امنیتی اعمال‌شده
- حذف فیزیکی شرکت حذف شد → فقط `isActive=false` (بازیابی‌پذیر)
- `ModerationLog` هم برای تغییر وضعیت و هم تغییر محتوا/امتیاز/شرکت ثبت می‌شود
- ناظر در صورت ارسال فیلدهای محتوایی با مقدار متفاوت → `forbidden`
- حذف hard نظر فقط وقتی هیچ reply/like/log/rating ندارد
- هویت کاربران ناشناس در پنل پنهان می‌ماند

## فایل‌های جدید/تغییریافته (بدون commit)
```
M  prisma/dev.db                (runtime؛ نباید commit شود)
M  prisma/schema.prisma         (+ AdminActionLog)
M  src/app/admin/page.tsx       (لینک‌های جدید)
M  src/lib/validations.ts
?? prisma/migrations/20261127090000_add_admin_action_log/
?? src/actions/admin-management.ts
?? src/lib/admin-access.ts
?? src/app/admin/companies/
?? src/app/admin/reviews/
?? src/components/admin-management/
?? src/__tests__/admin-management.test.ts
?? src/__tests__/admin-company-crud.test.ts
?? src/__tests__/admin-moderation.test.ts
?? src/__tests__/rbac-matrix.test.ts
```

## کارهای باقی‌مانده
1. rate-limit روی actionهای مدیریتی (اختیاری؛ rate-limit حافظه‌ای موجود مناسب production نیست).
2. صفحه‌بندی برای مجموعه‌های بزرگ در جزئیات (`companyRatings`، `replies`، `moderationLogs`).
3. یافته‌های pre-existing خارج از این تسک: اتصال blacklist توکن refresh، matcher مربوط به `/company/[id]`، rate-limit حافظه‌ای.
4. `prisma/dev.db` را از commit نگه دارید؛ در صورت تمایل به push ابتده از کاربر تأیید بگیرید.
5. تست integration واقعی روی Prisma (تست‌های action کاملاً mock هستند).
