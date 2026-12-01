"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createReview } from "@/actions/review";
import { getCsrfToken } from "@/lib/csrf-client";
import { CSRF_FORM_FIELD } from "@/lib/csrf-constants";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RatingBarInput } from "@/components/RatingBar";

interface ReviewFormProps {
  companyId: string;
}

const TAG_OPTIONS = [
  { value: "work", label: "تجربه همکاری" },
  { value: "interview", label: "تجربه مصاحبه" },
  { value: "rumor", label: "شنیده‌ها" },
  { value: "other", label: "سایر" },
];

export default function ReviewForm({ companyId }: ReviewFormProps) {
  const router = useRouter();
  const [tag, setTag] = useState("");
  const [overallRating, setOverallRating] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const needsRating = tag === "work" || tag === "interview";
  const tagLabel = TAG_OPTIONS.find((option) => option.value === tag)?.label ?? "";

  async function handleSubmit(formData: FormData) {
    setMessage("");

    if (!tag) {
      setStatus("error");
      setMessage("لطفاً نوع تجربه را انتخاب کنید.");
      return;
    }

    if (needsRating && !overallRating) {
      setStatus("error");
      setMessage("برای تجربه همکاری و مصاحبه، امتیاز از ۱ تا ۵ الزامی است.");
      return;
    }

    setStatus("loading");

    // لایهٔ دوم ضد CSRF: توکن نشست‌محور پیش از ارسال گرفته می‌شود
    const csrfToken = await getCsrfToken();
    if (!csrfToken) {
      setStatus("error");
      setMessage("برای ثبت نظر باید وارد حساب کاربری خود شوید.");
      return;
    }
    formData.set(CSRF_FORM_FIELD, csrfToken);

    const result = await createReview(formData);

    if (result && result.success) {
      const successMessage = "نظر شما ثبت شد و پس از تأیید نمایش داده می‌شود.";
      setStatus("success");
      setMessage(successMessage);
      toast.success(successMessage);
      setTag("");
      setOverallRating("");
      router.refresh();
      return;
    }

    const firstError =
      result && "errors" in result
        ? Object.values(result.errors ?? {}).flat().find(Boolean)
        : null;
    setStatus("error");
    setMessage(firstError || "ثبت نظر ناموفق بود. ورودی‌ها را بررسی کنید.");
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <input type="hidden" name="companyId" value={companyId} />

      <div className="space-y-1.5">
        <Label htmlFor="review-tag">نوع تجربه *</Label>
        <Select
          name="tag"
          value={tag}
          required
          onValueChange={(value) => {
            setTag(value);
            setOverallRating("");
            setStatus("idle");
            setMessage("");
          }}
        >
          <SelectTrigger id="review-tag" className="w-full">
            <SelectValue placeholder="انتخاب نوع تجربه" />
          </SelectTrigger>
          <SelectContent>
            {TAG_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {needsRating && (
        <div className="space-y-1.5">
          <Label id="review-rating-label">امتیاز {tagLabel} *</Label>
          {/* مقدار برای server action از input مخفی می‌رود */}
          <input type="hidden" name="overallRating" value={overallRating} />
          <RatingBarInput
            value={overallRating === "" ? null : Number(overallRating)}
            onChange={(rating) => {
              setOverallRating(String(rating));
              setStatus("idle");
              setMessage("");
            }}
            label={`امتیاز ${tagLabel} از ۱ تا ۵`}
          />
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="review-content">متن نظر *</Label>
        <Textarea
          id="review-content"
          name="content"
          required
          rows={5}
          placeholder="تجربه خود را بنویسید (حداقل ۱۰ کاراکتر)"
        />
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id="review-anonymous" name="isAnonymous" />
        <Label htmlFor="review-anonymous" className="font-normal">
          به صورت ناشناس ارسال شود
        </Label>
      </div>

      <div aria-live="polite">
        {status === "error" && message && (
          <div className="text-sm text-accent-deep bg-accent/10 border border-accent/30 rounded-[2px] p-3">
            {message}
          </div>
        )}

        {status === "success" && message && (
          <div className="text-sm text-g-800 bg-g-400/15 border border-g-400/30 rounded-[2px] p-3">
            {message}
          </div>
        )}
      </div>

      <Button type="submit" disabled={status === "loading"} className="w-full hover:bg-accent">
        {status === "loading" ? "در حال ارسال..." : "ارسال نظر (در انتظار تأیید)"}
      </Button>
    </form>
  );
}
