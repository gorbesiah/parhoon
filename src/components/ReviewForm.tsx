"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createReview } from "@/actions/review";

const experienceOptions = [
  { key: "interview", label: "تجربه مصاحبه", description: "سوال‌ها،organizasyon و نتیجه‌گیری مصاحبه" },
  { key: "work", label: "تجربه کاری", description: "گونه کار، محیط و همکاران" },
];

interface ReviewFormProps {
  companyId: string;
}

export default function ReviewForm({ companyId }: ReviewFormProps) {
  const router = useRouter();
  const [selectedExperience, setSelectedExperience] = useState<"interview" | "work" | null>(null);
  const [overallRating, setOverallRating] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  function handleRatingChange(value: number | null) {
    setOverallRating(value);
  }

  async function handleSubmit(formData: FormData) {
    setMessage("");

    // Validate: must select an experience type
    if (!selectedExperience) {
      setStatus("error");
      setMessage("لطفاً نوع تجربه را انتخاب کنید.");
      return;
    }

    // Validate: work/interview must have overall rating 1-5
    if ((selectedExperience === "work" || selectedExperience === "interview") && overallRating == null) {
      setStatus("error");
      setMessage("برای تجربه کار و مصاحبه، امتیاز از ۱ تا ۵ الزامی است.");
      return;
    }

    setStatus("loading");
    const result = await createReview(formData);

    if (result && result.success) {
      setStatus("success");
      setMessage("نظر شما ثبت شد و پس از تأیید نمایش داده می‌شود.");
      setOverallRating(null);
      setSelectedExperience(null);
      router.refresh();
      return;
    }

    const firstError =
      result && "errors" in result
        ? Object.values(result.errors ?? {}).flat().find(Boolean)
        : null;
    setStatus("error");
    setMessage(firstError || " ثبت نظر ناموفق بود. ورودی‌ها را بررسی کنید.");
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <input type="hidden" name="companyId" value={companyId} />

      <div>
        <label className="block text-sm font-medium text-ink mb-1.5">
          نوع تجربه *
        </label>
        <select
          name="tag"
          value={selectedExperience ?? ""}
          onChange={(e) => {
            const value = e.target.value as "work" | "interview" | "rumor" | "other";
            setSelectedExperience(value === "work" || value === "interview" ? value : null);
            setOverallRating(null);
            setStatus("idle");
            setMessage("");
          }}
          required
          className="w-full border border-line rounded-lg px-3 py-2.5 text-sm text-ink bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
        >
          <option value="" disabled>
            انتخاب نوع تجربه
          </option>
          <option value="work">تجربه کاری</option>
          <option value="interview">تجربه مصاحبه</option>
          <option value="rumor">شنیده‌ها</option>
          <option value="other">سایر</option>
        </select>
      </div>

      {(selectedExperience === "work" || selectedExperience === "interview") && overallRating !== null && (
        <div className="bg-surface-2 border border-line rounded-xl p-4">
          <h3 className="text-sm font-medium text-ink mb-3 font-vazirmatn">
            امتیاز geral {selectedExperience === "work" ? "تجربه کاری" : "تجربه مصاحبه"}
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2, 3, 4, 5].map((rating) => (
              <div key={rating} className="space-y-1">
                <label className="text-sm font-medium text-ink font-vazirmatn">
                  {rating}
                </label>
                <select
                  value={overallRating === rating ? rating.toString() : ""}
                  onChange={(e) => handleRatingChange(e.target.value ? Number(e.target.value) : null)}
                  className="w-full border border-line rounded-lg px-3 py-2 text-sm text-ink bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
                >
                  <option value="">-- انتخاب نکردم --</option>
                  <option value={rating}>{rating}</option>
                </select>
              </div>
            ))}
          </div>
          {/* Required notice */}
          <p className="text-xs text-red-600 mt-2 font-vazirmatn">
            امتیاز geral الزامی است
          </p>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-ink mb-1.5">
          متن نظر *
        </label>
        <textarea
          name="content"
          required
          rows={5}
          className="w-full border border-line rounded-lg px-3 py-2.5 text-sm text-ink bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
          placeholder="تجربه خود را بنویسید (حداقل ۱۰ کاراکتر)"
        />
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm text-ink font-vazirmatn cursor-pointer">
          <input
            type="checkbox"
            name="isAnonymous"
            className="w-4 h-4 text-accent border-line rounded focus:ring-accent"
          />
          به صورت ناشناس ارسال شود
        </label>
      </div>

      {status === "error" && message && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
          {message}
        </div>
      )}

      {status === "success" && message && (
        <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
          {message}
        </div>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full bg-accent text-white py-2.5 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        {status === "loading" ? "در حال ارسال..." : "ارسال نظر (در انتظار تأیید)"}
      </button>
    </form>
  );
}