import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { toPersianDigits } from "@/lib/utils";

interface AdminPaginationProps {
  page: number;
  totalPages: number;
  /** مسیر + query string فعلی (بدون پارامتر page) */
  baseUrl: string;
}

function hrefFor(baseUrl: string, page: number) {
  const url = new URL(baseUrl, "http://localhost");
  url.searchParams.set("page", String(page));
  return url.pathname + url.search;
}

/** صفحه‌بندی سادهٔ پنل: قبلی / بعدی با حفظ فیلترهای فعال */
export function AdminPagination({ page, totalPages, baseUrl }: AdminPaginationProps) {
  if (totalPages <= 1) return null;

  const linkClass = buttonVariants({ variant: "outline", size: "sm" });

  return (
    <nav aria-label="صفحه‌بندی" className="flex items-center justify-center gap-3 pt-4">
      {page > 1 ? (
        <a href={hrefFor(baseUrl, page - 1)} className={linkClass}>
          قبلی
        </a>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-50")}>قبلی</span>
      )}
      <span className="text-sm text-muted font-vazirmatn">
        صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)}
      </span>
      {page < totalPages ? (
        <a href={hrefFor(baseUrl, page + 1)} className={linkClass}>
          بعدی
        </a>
      ) : (
        <span className={cn(linkClass, "pointer-events-none opacity-50")}>بعدی</span>
      )}
    </nav>
  );
}
