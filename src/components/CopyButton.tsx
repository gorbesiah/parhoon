"use client";

import { toast } from "sonner";

interface CopyButtonProps {
  value: string;
  label?: string;
  successMessage?: string;
}

/* دکمهٔ کپی به کلیپ‌بورد با توست موفقیت — فقط در سمت کلاینت render می‌شود. */
export default function CopyButton({
  value,
  label = "کپی",
  successMessage = "آدرس کپی شد",
}: CopyButtonProps) {
  return (
    <button
      onClick={() => {
        void navigator.clipboard.writeText(value);
        toast.success(successMessage);
      }}
      className="min-h-[36px] min-w-[36px] rounded-[2px] border border-line bg-paper px-2 text-[11px] font-bold hover:bg-surface-2 transition-colors"
      aria-label={label}
    >
      {label}
    </button>
  );
}
