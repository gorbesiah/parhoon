"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createReview } from "@/actions/review";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toPersianDigits } from "@/lib/utils";

interface ReviewFormProps {
  companyId: string;
}

const TAG_OPTIONS = [
  { value: "work", label: "تجربه کاری" },
  { value: "interview", label: "تجربه مصاحبه" },
  { value: "rumor", label: "شنیده‌ها" },
  { value: "other", label: "سایر" },
];

const RATING_OPTIONS = [1, 2, 3, 4, 5];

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
      setMessage("برای تجربه کار و مصاحبه، امتیاز از ۱ تا ۵ الزامی است.");
      return;
    }

    setStatus("loading");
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
          <Label htmlFor="review-rating">امتیاز کلی {tagLabel} *</Label>
          <Select name="overallRating" value={overallRating} required onValueChange={setOverallRating}>
            <SelectTrigger id="review-rating" className="w-full">
              <SelectValue placeholder="انتخاب امتیاز از ۱ تا ۵" />
            </SelectTrigger>
            <SelectContent>
              {RATING_OPTIONS.map((rating) => (
                <SelectItem key={rating} value={String(rating)}>
                  {toPersianDigits(rating)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
          <div className="text-sm text-olive-deep bg-olive/15 border border-olive/30 rounded-[2px] p-3">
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
