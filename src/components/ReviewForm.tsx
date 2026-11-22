"use client";

import { useState } from "react";
import { createReview } from "@/actions/review";

const workCriteria = [
  { key: "technical-level", label: "سطح فنی" },
  { key: "workflow-quality", label: "کیفیت گردش کار" },
  { key: "management-leadership", label: "مدیریت و رهبری" },
  { key: "workplace-environment", label: "محیط کار" },
  { key: "work-life-balance", label: "تعادل کار و زندگی" },
  { key: "shift-overtime", label: "مدیریت شیفت و اضافه‌کاری" },
  { key: "employee-benefits", label: "مزایای کارکنان" },
  { key: "professional-growth", label: "رشد حرفه‌ای" },
  { key: "compensation-payment", label: "پرداخت و مزایای مالی" },
];

const interviewCriteria = [
  { key: "question-relevance", label: "ارتباط سؤال‌ها با شرح شغل" },
  { key: "boundary-respect", label: "احترام به مرزهای شخصی" },
  { key: "scheduling", label: "زمان‌بندی مصاحبه" },
  { key: "result-communication", label: "اعلان به‌وقت نتایج" },
  { key: "rejection-transparency", label: "شفافیت دلایل رد" },
  { key: "office-access", label: "دسترسی به محل کار" },
  { key: "professional-behavior", label: "رفتار حرفه‌ای و محترمانه" },
  { key: "job-clarity", label: "شفافیت شرح شغل و شرایط استخدام" },
];

interface ReviewFormProps {
  companyId: string;
}

export default function ReviewForm({ companyId }: ReviewFormProps) {
  const [tag, setTag] = useState<"work" | "interview" | "rumor" | "other" | null>(null);
  const [criteriaRatings, setCriteriaRatings] = useState<Record<string, number | null>>({});
  const [rating, setRating] = useState<number | null>(null);

  const currentCriteria = tag === "work" ? workCriteria : tag === "interview" ? interviewCriteria : [];

  function handleCriteriaChange(criterionKey: string, value: number | null) {
    setCriteriaRatings((prev) => ({ ...prev, [criterionKey]: value }));
  }

  function handleRatingChange(value: number | null) {
    setRating(value);
  }

  function handleSubmit(formData: FormData) {
    // Note: the overall "rating" field was removed; criteria ratings are the score now
    for (const [key, value] of Object.entries(criteriaRatings)) {
      if (value !== null) {
        formData.append(`criteria_${key}`, value.toString());
      }
    }
    // The action will handle the rest
    createReview(formData);
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <input type="hidden" name="companyId" value={companyId} />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          امتیاز (از ۱ تا ۵) *
        </label>
        <select
          name="rating"
          required
          className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
          onChange={(e) => handleRatingChange(Number(e.target.value) || null)}
        >
          <option value="" disabled>
            انتخاب امتیاز
          </option>
          <option value="1">۱ - very poor</option>
          <option value="2">۲ - poor</option>
          <option value="3">۳ - average</option>
          <option value="4">۴ - good</option>
          <option value="5">۵ - excellent</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          تگ *
        </label>
        <select
          name="tag"
          value={tag ?? ""}
          onChange={(e) => {
            setTag(e.target.value as "work" | "interview" | "rumor" | "other");
            setCriteriaRatings({});
            setRating(null);
          }}
          required
          className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
          defaultValue=""
        >
          <option value="" disabled>
            انتخاب تگ
          </option>
          <option value="work">تجربه کاری</option>
          <option value="interview">تجربه مصاحبه</option>
          <option value="rumor">شنیده‌ها</option>
          <option value="other">سایر</option>
        </select>
      </div>

      {currentCriteria.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <h3 className="text-sm font-medium text-blue-800 mb-3 font-vazirmatn">
            امتیازهای تفصیلی * برای تگ {tag === "work" ? "تجربه کاری" : "تجربه مصاحبه"}
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            {currentCriteria.map((criterion) => (
              <div key={criterion.key} className="space-y-1">
                <label className="text-sm font-medium text-gray-700 font-vazirmatn">
                  {criterion.label}
                </label>
                <select
                  onChange={(e) => handleCriteriaChange(criterion.key, e.target.value ? Number(e.target.value) : null)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                >
                  <option value="">-- انتخاب نکردم --</option>
                  <option value="1">۱</option>
                  <option value="2">۲</option>
                  <option value="3">۳</option>
                  <option value="4">۴</option>
                  <option value="5">۵</option>
                </select>
              </div>
            ))}
          </div>
          {/* Required notice */}
          <p className="text-xs text-red-600 mt-2 font-vazirmatn">
            امتیازهای تفصیلی الزامی هستند
          </p>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">
          متن نظر *
        </label>
        <textarea
          name="content"
          required
          rows={5}
          className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
          placeholder="تجربه خود را بنویسید (حداقل ۱۰ کاراکتر)"
        />
      </div>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-700 font-vazirmatn cursor-pointer">
          <input
            type="checkbox"
            name="isAnonymous"
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          به صورت ناشناس ارسال شود
        </label>
      </div>

      <button
        type="submit"
        className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
      >
        ارسال نظر (در انتظار تأیید)
      </button>
    </form>
  );
}