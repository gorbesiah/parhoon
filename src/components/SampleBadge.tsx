/**
 * برچسب «نمونه» — برای شرکت‌هایی که داده‌شان تأییدنشده یا نمایشی است.
 *
 * Design Brief §13: دادهٔ نمونه باید صریحاً «نمونه» برچسب بخورد و نباید
 * به‌عنوان واقعیت نمایش داده شود.
 */
export default function SampleBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-[2px] border border-line bg-surface-2 px-1.5 py-[2px] text-[10px] font-bold leading-none text-muted ${className}`}
    >
      نمونه
    </span>
  );
}
