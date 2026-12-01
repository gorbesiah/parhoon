import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Reveal from "@/components/motion/Reveal";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { getConversationWithMessages } from "@/actions/admin";
import CsrfField from "@/components/admin-management/csrf-field";
import { ResultBanner } from "@/components/admin-management/result-banner";
import { prisma } from "@/lib/prisma";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function checkAdminAccess() {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/admin");
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || (user.role !== "admin" && user.role !== "moderator")) {
    redirect("/");
  }
}

async function ConversationDetail({ id }: { id: string }) {
  await checkAdminAccess();

  const conversation = await getConversationWithMessages(id);

  if (!conversation) {
    notFound();
  }

  const adminId = (await getSession())!;
  const participant = conversation.participants.find(p => p.user.role === "user");
  const user = participant?.user;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-ink font-vazirmatn">
            مکالمه با {user?.displayName || "کاربر"}
          </h2>
          <p className="text-muted text-sm font-vazirmatn">
            {user?.publicId}
          </p>
        </div>
        <a
          href="/admin"
          className="text-sm text-accent-deep hover:underline font-vazirmatn"
        >
          ← بازگشت به پنل مدیریت
        </a>
      </div>

      <Reveal>
      <div className="bg-surface border border-line rounded-[2px] p-6 max-h-[500px] overflow-y-auto space-y-4">
        {conversation.messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.senderId === adminId ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[70%] px-4 py-2 rounded-[2px] ${
                message.senderId === adminId
                  ? "bg-inkbg text-on-dark rounded-tl-[2px]"
                  : "bg-surface-2 text-ink rounded-tr-[2px]"
              }`}
            >
              <div className="text-sm font-vazirmatn">
                {message.content}
              </div>
              <div className={`text-xs mt-1 ${message.senderId === adminId ? "text-on-dark/60" : "text-muted"}`}>
                {message.sender?.displayName || "کاربر"} •
                {new Date(message.createdAt).toLocaleString("fa-IR")}
              </div>
            </div>
          </div>
        ))}
      </div>
      </Reveal>

      <Reveal>
      <form action={async (formData: FormData) => {
        "use server";
        const { replyToConversation } = await import("@/actions/admin");
        await replyToConversation(formData);
      }} className="bg-surface border border-line rounded-[2px] p-6">
        <input type="hidden" name="conversationId" value={id} />
        <CsrfField />
        <Label htmlFor="reply-content" className="text-ink mb-1.5 block">
          پاسخ شما *
        </Label>
        <div className="flex gap-3">
          <Textarea
            id="reply-content"
            name="content"
            required
            rows={3}
            className="flex-1"
            placeholder="پاسخ خود را بنویسید..."
          />
          <Button type="submit" className="px-6 py-2.5 self-end hover:bg-accent">
            ارسال پاسخ
          </Button>
        </div>
      </form>
      </Reveal>
    </div>
  );
}

export default async function ConversationPage({ params, searchParams }: Props) {
  await checkAdminAccess();
  const { id } = await params;
  const sp = await searchParams;

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <ResultBanner params={sp} />
        <Suspense fallback={<div className="text-muted">در حال بارگذاری مکالمه...</div>}>
          <ConversationDetail id={id} />
        </Suspense>
      </div>
    </main>
  );
}
