"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createReply } from "@/actions/review";
import { getCsrfToken } from "@/lib/csrf-client";
import { CSRF_FORM_FIELD } from "@/lib/csrf-constants";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ReplyFormProps {
  parentId: string;
}

export default function ReplyForm({ parentId }: ReplyFormProps) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  async function handleSubmit(formData: FormData) {
    setStatus("loading");
    setMessage("");

    // لایهٔ دوم ضد CSRF: توکن نشست‌محور پیش از ارسال گرفته می‌شود
    const csrfToken = await getCsrfToken();
    if (!csrfToken) {
      setStatus("error");
      setMessage("برای ثبت پاسخ باید وارد حساب کاربری خود شوید.");
      return;
    }
    formData.set(CSRF_FORM_FIELD, csrfToken);

    const result = await createReply(formData);

    if (result?.success) {
      const successMessage = "پاسخ شما ثبت شد و پس از تأیید نمایش داده می‌شود.";
      setStatus("success");
      setMessage(successMessage);
      toast.success(successMessage);
      router.refresh();
      return;
    }

    const firstError =
      result && "errors" in result
        ? Object.values(result.errors ?? {}).flat().find(Boolean)
        : null;
    setStatus("error");
    setMessage(firstError || "ثبت پاسخ ناموفق بود. ورودی‌ها را بررسی کنید.");
  }

  return (
    <form action={handleSubmit} className="mt-3 space-y-3 border-t border-line pt-3">
      <input type="hidden" name="parentId" value={parentId} />
      <div className="space-y-1.5">
        <Label htmlFor={`reply-${parentId}`} className="text-xs text-muted">
          پاسخ شما
        </Label>
        <Textarea
          id={`reply-${parentId}`}
          name="content"
          required
          minLength={10}
          rows={3}
          placeholder="تجربه یا توضیح تکمیلی خود را بنویسید (حداقل ۱۰ کاراکتر)"
          className="text-sm"
        />
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id={`reply-anonymous-${parentId}`} name="isAnonymous" />
        <Label htmlFor={`reply-anonymous-${parentId}`} className="font-normal text-xs">
          به صورت ناشناس ارسال شود
        </Label>
      </div>

      <div aria-live="polite">
        {status === "error" && message && (
          <div className="rounded-[2px] border border-accent/30 bg-accent/10 p-3 text-sm text-accent-deep">
            {message}
          </div>
        )}
        {status === "success" && message && (
          <div className="rounded-[2px] border border-g-400/30 bg-g-400/15 p-3 text-sm text-g-800">
            {message}
          </div>
        )}
      </div>

      <Button type="submit" disabled={status === "loading"} className="hover:bg-accent">
        {status === "loading" ? "در حال ارسال..." : "ارسال پاسخ"}
      </Button>
    </form>
  );
}
