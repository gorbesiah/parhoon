"use client";

import { toast } from "sonner";

export default function CopyWalletButton({ value }: { value: string }) {
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("آدرس کیف پول در کلیپ‌بورد کپی شد");
    } catch {
      toast.error("کپی آدرس انجام نشد");
    }
  }

  return (
    <button
      onClick={handleCopy}
      type="button"
      className="rounded-[2px] border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-2 transition-colors font-vazirmatn"
    >
      کپی
    </button>
  );
}
