"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toPersianDigits } from "@/lib/utils";
import "./submit-page.css";

/** یکی از دفترهای فهرست انتخاب (همهٔ دفترهای seed نمایشی‌اند) */
export interface SubmitOffice {
  slug: string;
  name: string;
  description: string | null;
  address: string | null;
  isSample: boolean;
}

const TAGS = [
  { value: "work", label: "تجربه همکاری" },
  { value: "interview", label: "تجربه مصاحبه" },
  { value: "rumor", label: "شنیده‌ها" },
  { value: "other", label: "سایر" },
] as const;

const CRITERIA = [
  { key: "technical-level", label: "سطح فنی" },
  { key: "work-life-balance", label: "تعادل کار و زندگی" },
  { key: "rejection-transparency", label: "شفافیت دلایل رد" },
] as const;

const MIN_CHARS = 10;
const MAX_CHARS = 5000;

/** یکسان‌سازی حروف عربی/فارسی و نیم‌فاصله برای جست‌وجو */
function normalizeFa(s: string) {
  return String(s || "")
    .replace(/\u200c/g, " ")
    .replace(/[\u064A\u0649]/g, "\u06CC")
    .replace(/\u0643/g, "\u06A9")
    .trim();
}

/**
 * صفحهٔ «ارسال تجربهٔ ناشناس» — معادل parts/submit.html در نسخهٔ مستقل v5.
 * این نسخه نمایشی است: هیچ درخواستی به سرور نمی‌رود و پیام موفقیت صراحتاً
 * می‌گوید چیزی ثبت نشده (اتصال به بک‌اند در فاز ۲ و بدون تغییر این فرم).
 * اعتبارسنجی، شمارندهٔ نویسه، جست‌وجوی دفتر، امتیاز کلی و معیارها، و چک‌باکس
 * ناشناس — همه با دسترسی‌پذیری استاندارد و focus-visible.
 */
export default function SubmitExperienceForm({ offices }: { offices: SubmitOffice[] }) {
  const [query, setQuery] = useState("");
  const [office, setOffice] = useState("");
  const [tag, setTag] = useState("");
  const [rating, setRating] = useState("");
  const [criteria, setCriteria] = useState<Record<string, string>>({});
  const [content, setContent] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const officeQ = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const list = useMemo(() => {
    const q = normalizeFa(query);
    if (!q) return offices;
    return offices.filter(
      (o) =>
        normalizeFa(o.name).includes(q) ||
        normalizeFa(o.description ?? "").includes(q) ||
        normalizeFa(o.address ?? "").includes(q),
    );
  }, [offices, query]);

  const needRating = tag === "work" || tag === "interview";

  function showError(message: string, focus?: HTMLElement | null) {
    setDone(false);
    setError(message);
    if (focus) {
      focus.scrollIntoView({ block: "center" });
      focus.focus({ preventScroll: true });
    }
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!office) {
      showError("لطفاً دفتر را انتخاب کنید.", officeQ.current);
      return;
    }
    if (!tag) {
      showError("لطفاً نوع تجربه را انتخاب کنید.");
      return;
    }
    if (needRating && !rating) {
      showError("برای تجربه همکاری و مصاحبه، امتیاز از ۱ تا ۵ الزامی است.");
      return;
    }
    if (content.trim().length < MIN_CHARS) {
      showError(`متن تجربه باید حداقل ${toPersianDigits(MIN_CHARS)} کاراکتر باشد.`, contentRef.current);
      return;
    }
    setError(null);
    setDone(true);
    // مثل نسخهٔ مرجع (parts/submit.html): پس از ثبت نمایشی، فرم پاک می‌شود
    setOffice("");
    setTag("");
    setRating("");
    setCriteria({});
    setContent("");
    setAnonymous(false);
  }

  const chars = content.length;

  return (
    <div className="vs-root">
      <header>
        <h1 className="vs-h1">ارسال تجربهٔ ناشناس</h1>
        <p className="vs-intro">
          تجربه‌ای که اینجا ثبت می‌کنید پس از بررسی مودرین نمایش داده می‌شود؛ در صفحه‌های عمومی فقط نظرات
          تأییدشده دیده می‌شوند.
        </p>
        <p className="vs-note">یادآوری: حذف خودکار حساب کاربری هنوز فعال نیست.</p>
      </header>

      <section className="vs-sec" aria-labelledby="vs-rules">
        <h2 className="vs-h2" id="vs-rules">
          قوانین ثبت نظر
        </h2>
        <ul className="vs-list">
          <li>نظرات باید صادقانه و بر اساس تجربهٔ واقعی کاربر در محیط کار یا مصاحبه باشند.</li>
          <li>توهین و اشاعه‌پراکنی ممنوع است و قابل حذف توسط مودرین است.</li>
          <li>هر شخص فقط یک حساب کاربری می‌تواند داشته باشد.</li>
          <li>تیم مودرین حق بازمحاسبهٔ نظرات (تأیید، رد، درخواست اصلاح یا حذف) را دارد.</li>
        </ul>
      </section>

      <form className="vs-form" onSubmit={onSubmit} noValidate>
        <fieldset className="vs-fs">
          <legend className="vs-legend">
            دفتر <span className="vs-req" aria-hidden="true">*</span>
          </legend>
          <p className="vs-fs-note">همهٔ دفترهای زیر دادهٔ نمونه‌اند؛ نمایشی و تأییدنشده.</p>
          <div className="vs-search-row">
            <label className="vs-search-l" htmlFor="vs-office-q">
              جست‌وجوی دفتر (اختیاری)
            </label>
            <input
              className="vs-input vs-search"
              id="vs-office-q"
              type="search"
              placeholder="مثلاً: باران"
              autoComplete="off"
              ref={officeQ}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="vs-office-list custom-scroll" role="radiogroup" aria-label="انتخاب دفتر">
            {list.map((o) => (
              <label className="vs-office" key={o.slug}>
                <input
                  className="vs-sr"
                  type="radio"
                  name="vs-office"
                  value={o.slug}
                  checked={office === o.slug}
                  onChange={() => setOffice(o.slug)}
                />
                <span className="vs-office-b">
                  <span className="vs-office-top">
                    <span>{o.name}</span>
                    {o.isSample && <span className="vs-badge">نمونه</span>}
                  </span>
                  {o.description && <span className="vs-office-d">{o.description}</span>}
                  {o.address && <span className="vs-office-a">{o.address}</span>}
                </span>
              </label>
            ))}
          </div>
          {list.length === 0 && (
            <p className="vs-count">هیچ دفتر مشابهی یافت نشد.</p>
          )}
        </fieldset>

        <fieldset className="vs-fs">
          <legend className="vs-legend">
            نوع تجربه <span className="vs-req" aria-hidden="true">*</span>
          </legend>
          <div className="vs-tags" role="radiogroup" aria-label="نوع تجربه">
            {TAGS.map((t) => (
              <label className="vs-tag" key={t.value}>
                <input
                  className="vs-sr"
                  type="radio"
                  name="vs-tag"
                  value={t.value}
                  checked={tag === t.value}
                  onChange={() => {
                    setTag(t.value);
                    setError(null);
                  }}
                />
                <span className="vs-tag-b">{t.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="vs-field">
          <label className="vs-legend" htmlFor="vs-content">
            متن تجربه <span className="vs-req" aria-hidden="true">*</span>
          </label>
          <textarea
            className="vs-input vs-ta"
            id="vs-content"
            name="content"
            rows={5}
            maxLength={MAX_CHARS}
            placeholder={`تجربه خود را بنویسید (حداقل ${toPersianDigits(MIN_CHARS)} کاراکتر)`}
            ref={contentRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <p className={`vs-count${chars > 0 && chars < MIN_CHARS ? " is-low" : ""}`}>
            {chars === 0
              ? `${toPersianDigits(0)} نویسه — حداقل ${toPersianDigits(MIN_CHARS)}`
              : chars < MIN_CHARS
                ? `کم است: ${toPersianDigits(chars)} نویسه — حداقل ${toPersianDigits(MIN_CHARS)}`
                : `${toPersianDigits(chars)} نویسه`}
          </p>
        </div>

        <fieldset className="vs-fs">
          <legend className="vs-legend">
            امتیاز کلی (از ۱ تا ۵){" "}
            <span className={`vs-opt${needRating ? " is-req" : ""}`}>
              {needRating ? "برای این نوع تجربه الزامی است" : "اختیاری"}
            </span>
          </legend>
          <div className="vs-rating" role="radiogroup" aria-label="امتیاز کلی">
            {[1, 2, 3, 4, 5].map((n) => (
              <label className="vs-rate" key={n}>
                <input
                  className="vs-sr"
                  type="radio"
                  name="vs-overall"
                  value={n}
                  checked={rating === String(n)}
                  onChange={() => setRating(String(n))}
                />
                <span className="vs-rate-b">{toPersianDigits(n)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="vs-fs">
          <legend className="vs-legend">
            معیارهای امتیاز <span className="vs-opt">اختیاری</span>
          </legend>
          <div className="vs-crit">
            {CRITERIA.map((c) => (
              <div className="vs-crit-row" key={c.key}>
                <span className="vs-crit-l">{c.label}</span>
                <div className="vs-mini" role="radiogroup" aria-label={c.label}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n}>
                      <input
                        className="vs-sr"
                        type="radio"
                        name={`vs-crit-${c.key}`}
                        value={n}
                        checked={criteria[c.key] === String(n)}
                        onChange={() => setCriteria((prev) => ({ ...prev, [c.key]: String(n) }))}
                      />
                      <span className="vs-mini-b">{toPersianDigits(n)}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </fieldset>

        <div className="vs-anon">
          <input
            id="vs-anonymous"
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
          />
          <label className="vs-anon-b" htmlFor="vs-anonymous">
            به صورت ناشناس ارسال شود
          </label>
          <p className="vs-count">در این حالت هیچ نامی نمایش داده نمی‌شود و فقط متن تجربه دیده می‌شود.</p>
        </div>

        <p className="vs-warn">
          متن تجربه نباید اطلاعات قابل‌شناسایی (نام، ایمیل، شمارهٔ تماس یا جزئیات منحصر‌به‌فرد) داشته باشد.
        </p>

        <div
          className={`vs-msg${error || done ? " show" : ""}${error ? " is-err" : ""}${done ? " is-ok" : ""}`}
          role="status"
          aria-live="polite"
        >
          {error && <p>{error}</p>}
          {done && (
            <>
              <p>ثبت نمایشی انجام شد؛ این نسخه نمایشی است و هیچ نظری واقعاً ثبت یا ارسال نشده است.</p>
              <p className="vs-msg-sub">
                در نسخهٔ نهایی، نظر پس از بررسی و تأیید مودرین در صفحه‌های عمومی نمایش داده می‌شود.
              </p>
            </>
          )}
        </div>

        <button type="submit" className="vs-submit">
          ارسال نظر (در انتظار تأیید)
        </button>
        <p className="vs-count vs-proto">
          این نسخه نمایشی است؛ چیزی ارسال نمی‌شود و ثبت واقعی پس از اتصال به بک‌اند انجام می‌شود.
        </p>
      </form>

      <footer className="vs-foot">
        <Link href="/" className="vs-back">
          بازگشت به صفحهٔ اصلی
        </Link>
      </footer>
    </div>
  );
}