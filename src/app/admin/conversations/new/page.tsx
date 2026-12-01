import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import Reveal from "@/components/motion/Reveal";
import { getSession } from "@/lib/session";
import { createConversation } from "@/actions/conversation";
import CsrfField from "@/components/admin-management/csrf-field";
import { ResultBanner } from "@/components/admin-management/result-banner";
import { redirect } from "next/navigation";

async function NewConversationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/admin/conversations/new");
  }
  const sp = await searchParams;

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <ResultBanner params={sp} />
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink mb-3 tracking-tight">
            پیام جدید به ادمین
          </h1>
          <p className="text-lg text-muted">
            موضوع پیام خود را انتخاب کنید و متن را بنویسید
          </p>
        </div>

        <Reveal>
        <section className="bg-surface border border-line rounded-[2px] p-6 shadow-sm">
          <form action={createConversation} className="space-y-5">
            <CsrfField />
            <div>
              <Label htmlFor="conversation-title" className="text-ink mb-1.5">
                موضوع (اختیاری)
              </Label>
              <Input
                id="conversation-title"
                type="text"
                name="title"
                placeholder="مثال: سوال درباره نظرات، گزارش تخلف، پیشنهاد..."
              />
            </div>

            <div>
              <Label htmlFor="conversation-content" className="text-ink mb-1.5">
                متن پیام *
              </Label>
              <Textarea
                id="conversation-content"
                name="content"
                required
                rows={6}
                placeholder="پیام خود را اینجا بنویسید..."
              />
            </div>

            <Button type="submit" className="w-full py-2.5 hover:bg-accent">
              ارسال پیام
            </Button>
          </form>
        </section>
        </Reveal>

        <div className="mt-6 text-center">
          <a href="/profile" className="text-accent-deep hover:underline font-vazirmatn">
            ← بازگشت به پروفایل
          </a>
        </div>
      </div>
    </main>
  );
}

export default NewConversationPage;
