# task-17: ارتقای گرافیک با shadcn/ui + Magic UI + Motion

تصویب‌شده توسط کاربر (24/11/2026). فقط بعد از تکمیل task-14 و task-15 شروع شود.

## استک
- **shadcn/ui**: init روی پروژه موجود + افزودن کامپوننت‌ها با CLI. وابستگی‌هایی که CLI نیاز دارد مجازند (cva, clsx, tailwind-merge, lucide-react, tw-animate-css, ...).
- **Magic UI**: فقط کامپوننت‌های انتخاب‌شده در بخش ۴ (کپی‌پیست، کد مال خودمان).
- **Motion (motion.dev)**: فقط برای میکروتعامل‌ها؛ فایل‌های موردنیاز `"use client"`.

## ۱) نگاشت توکن‌ها (مهم‌ترین بخش)
توکن‌های موجود در `src/app/globals.css` (paper/ink/clay/earth/olive/accent + dark) منبع حقیقت‌اند.
توکن‌های semantic شادکن را روی همین‌ها بنشان، نه روی رنگ‌های پیش‌فرضش:

| توکن shadcn | light | dark |
|---|---|---|
| --background | var(--paper) #f4f0e8 | #1d211d (موجود) |
| --foreground | var(--ink) #25231f | #eee8dc (موجود) |
| --card / --popover | var(--white) #fbf8f1 | #282a24 (همان var(--white) که در dark عوض می‌شود) |
| --primary | var(--ink) | #eee8dc (برعکس خودکار با var(--ink)) |
| --primary-foreground | var(--paper) | #1d211d |
| --secondary | var(--clay) #d9cbbb | نیاز به معادل تیره (پیشنهاد #3a372f؛ در dark block تعریف کن) |
| --muted | var(--surface-2) #e4dccf | #242720 (موجود) |
| --muted-foreground | var(--muted) #57544e | #c9c0b7 (موجود) |
| --accent (shadcn) | var(--clay) | همان معادل تیره secondary |
| --destructive | var(--accent) #d64b32 | var(--accent) |
| --destructive-foreground | #fbf8f1 | #fbf8f1 |
| --border / --input | var(--line) | var(--line) |
| --ring | var(--accent) | var(--accent) |
| --radius | 2px (گوشه‌های تیز ادیتوریل — rounded-xl حذف شود) | همان |
| --font-sans | Vazirmatn (موجود: --font-vazirmatn) | — |

توکن جدید: `--accent-strong: #b93b25` (terracotta تیره برای متن کوچک با کنتراست ≥4.5؛ task-14 هم به آن نیاز دارد).

## ۲) کامپوننت‌های shadcn برای افزودن
button, badge, card, input, label, textarea, select, tabs, avatar, separator, skeleton, scroll-area, dropdown-menu, dialog, sheet (منوی موبایل — جایگزین nav سرریز), tooltip, progress, slider, checkbox, switch, pagination (صفحهٔ رتبه‌بندی), sonner (toast), direction.

## ۳) یکسان‌سازی چیدمان (رفع ناهمخوانی گزارش‌شده)
- یک utility/کلاس container واحد: لندینگ 1320px، صفحات محتوایی max-w-5xl — ولی همگی با یک کلاس مشترک تعریف‌شده تا دوباره گم نشود.
- گوشه‌ها: همه 2px (rounded-xl کارت‌های سفید حذف؛ card روی var(--white) با border var(--line)).
- بافت grain موجود (feTurbulence data-URI) حفظ شود؛ جایگزین‌های Magic UI فقط در صورت کمبود.

## ۴) Magic UI — انتخاب‌های مجاز (حداکثر ۶ تا، مینیمال)
bento-grid (بخش کاشی‌ها)، marquee (نوار نظرات/شرکت‌ها)، number-ticker (اعداد امتیاز)، blur-fade یا text-reveal (hero)، shine-border یا border-beam (hover ظریف کاشی — opacity کم)، scroll-progress (اختیاری).
ممنوع: افکت‌های نئونی/بارانی (rainbow, meteors, confetti, particles پررنگ) — با برند خاکی/ادیتوریل نمی‌خواند.

## ۵) قوانین Motion
- مدت 150-300ms، easing ملایم (cubic-bezier(0.2,0.8,0.2,1) موجود در .orangetile).
- دکمه‌ها: hover transition + active scale(0.98).
- ظاهرشدن سکشن‌ها: یک‌بار، viewport-based، 200-400ms.
- `prefers-reduced-motion: reduce` → همهٔ انیمیشن‌ها خاموش.
- بدون layout shift؛ motion فقط در فایل‌های client.

## ۶) RTL
- فقط properties منطقی: ps-/pe-/ms-/me-/start-/end- (هیچ ml/mr/left/right ثابت).
- جهت anchor dropdown/dialog در RTL چک شود.
- ارقام: همه toPersianDigits.

## ۷) معیار قبولی
- npm test همه pass، npm run build exit 0، npx eslint خالی.
- همهٔ دکمه/فرم/کارت صفحات با کامپوننت‌های ui ساخته شده‌اند (blue-600 و رنگ‌های پیش‌فرض صفر).
- dark mode یکدست در همهٔ صفحات.
- a11y task-14 عقب‌نشینی نکند (label, aria-live, کنتراست).
- رندر نهایی توسط UI-UX-DESIGNER بازبینی می‌شود.
- بدون commit/push (PROJECT-LEAD commit می‌کند)، دست به prisma/dev.db و backend نزن.
