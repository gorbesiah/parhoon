import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-paper flex items-center justify-center font-vazirmatn">
      <div className="page-container-content flex justify-center">
        <div className="text-center">
          <h1 className="text-6xl font-extrabold text-muted mb-4">۴۰۴</h1>
          <h2 className="text-2xl font-bold text-ink mb-4">صفحه یافت نشد</h2>
          <p className="text-muted mb-8 max-w-md mx-auto">
            متأسفیم، صفحه‌ای که به دنبال آن هستید وجود ندارد یا منتقل شده است.
          </p>
          <Button asChild className="px-6 py-3 hover:bg-accent">
            <Link href="/">بازگشت به خانه</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
