import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import Reveal from "@/components/motion/Reveal";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

async function NewConversationPage() {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/admin/conversations/new");
  }

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink mb-3 tracking-tight">
            پیام جدید به ادمین
          </h1>
          <p className="text-lg text-muted">
            موضوع پیام خود را انتخاب کنید و متن را بنویسید
          </p>
        </div>

        <Reveal>
        <section className="bg-white border border-line rounded-[2px] p-6 shadow-sm">
          <form action={async (formData: FormData) => {
            "use server";
            const { getSession } = await import("@/lib/session");
            const { prisma } = await import("@/lib/prisma");
            const { redirect } = await import("next/navigation");

            const userId = await getSession();
            if (!userId) redirect("/login");

            const title = formData.get("title") as string;
            const content = formData.get("content") as string;

            if (!content || content.trim().length === 0) return;

            const conversation = await prisma.conversation.create({
              data: {
                title: title?.trim() || null,
                participants: {
                  create: { userId: userId! },
                },
              },
            });

            await prisma.message.create({
              data: {
                conversationId: conversation.id,
                senderId: userId!,
                content: content.trim(),
              },
            });

            redirect(`/admin/conversations/${conversation.id}`);
          }} className="space-y-5">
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
