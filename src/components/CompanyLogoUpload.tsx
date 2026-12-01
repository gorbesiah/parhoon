"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface CompanyLogoUploadProps {
  companyId: string;
  currentLogo: string | null;
}

/**
 * آپلود حداقل لوگوی شرکت در پنل ادمین:
 * انتخاب فایل → POST /api/companies/[id]/logo (فقط admin، png/jpeg/webp، ≤2MB).
 */
export default function CompanyLogoUpload({
  companyId,
  currentLogo,
}: CompanyLogoUploadProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  async function handleFile(file: File | null) {
    if (!file || loading) return;
    setLoading(true);
    const form = new FormData();
    form.append("logo", file);
    try {
      // توکن CSRF (double-submit) از همان مسیر auth
      const csrfRes = await fetch("/api/auth/csrf", { credentials: "same-origin" });
      const csrfData = (await csrfRes.json().catch(() => ({}))) as { token?: string };
      if (!csrfData.token) {
        toast.error("دریافت توکن امنیتی ناموفق بود");
        return;
      }
      const res = await fetch(`/api/companies/${companyId}/logo`, {
        method: "POST",
        headers: { "x-csrf-token": csrfData.token },
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success("لوگو با موفقیت بارگذاری شد");
        router.refresh();
      } else {
        toast.error(data.error || "بارگذاری لوگو ناموفق بود");
      }
    } catch {
      toast.error("بارگذاری لوگو ناموفق بود");
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="mt-3 flex items-center gap-3">
      {currentLogo ? (
        // eslint-disable-next-line @next/next/no-img-element -- لوگوی آپلودشده کاربر، خارج از دامنه
        <img
          src={currentLogo}
          alt="لوگوی فعلی"
          className="h-10 w-10 rounded-[2px] border border-line bg-paper object-contain p-1"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-[2px] border border-dashed border-line bg-paper text-xs text-muted"
        >
          —
        </span>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        aria-label="انتخاب فایل لوگو"
        disabled={loading}
        onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        disabled={loading}
        onClick={() => inputRef.current?.click()}
        className="border border-line rounded-[2px] px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-2 disabled:opacity-50 font-vazirmatn"
      >
        {loading ? "در حال بارگذاری..." : "آپلود لوگو"}
      </button>
    </div>
  );
}
