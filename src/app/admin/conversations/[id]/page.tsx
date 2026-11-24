import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { getConversationWithMessages } from "@/actions/admin";
import { prisma } from "@/lib/prisma";

type Props = {
  params: Promise<{ id: string }>;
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
          <h2 className="text-2xl font-bold text-gray-900 font-vazirmatn">
            مکالمه با {user?.displayName || "کاربر"}
          </h2>
          <p className="text-gray-600 text-sm font-vazirmatn">
            {user?.email}
          </p>
        </div>
        <a
          href="/admin"
          className="text-sm text-[#c03f28] hover:underline font-vazirmatn"
        >
          ← بازگشت به پنل مدیریت
        </a>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-6 max-h-[500px] overflow-y-auto space-y-4">
        {conversation.messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.senderId === adminId ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[70%] px-4 py-2 rounded-2xl ${
                message.senderId === adminId
                  ? "bg-[#25231f] text-white rounded-tr-sm"
                  : "bg-gray-100 text-gray-900 rounded-tl-sm"
              }`}
            >
              <div className="text-sm font-vazirmatn">
                {message.content}
              </div>
              <div className={`text-xs mt-1 ${message.senderId === adminId ? "text-[#bdbdb7]" : "text-gray-500"}`}>
                {message.sender?.displayName || "کاربر"} •
                {new Date(message.createdAt).toLocaleString("fa-IR")}
              </div>
            </div>
          </div>
        ))}
      </div>

      <form action={async (formData: FormData) => {
        "use server";
        const { replyToConversation } = await import("@/actions/admin");
        await replyToConversation(formData);
      }} className="bg-white border border-gray-200 rounded-xl p-6">
        <input type="hidden" name="conversationId" value={id} />
        <div className="flex gap-3">
          <textarea
            name="content"
            required
            rows={3}
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-accent focus:border-accent outline-none transition-colors"
            placeholder="پاسخ خود را بنویسید..."
          />
          <button
            type="submit"
            className="bg-[#25231f] text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-[#d64b32] transition-colors self-end"
          >
            ارسال پاسخ
          </button>
        </div>
      </form>
    </div>
  );
}

export default async function ConversationPage({ params }: Props) {
  await checkAdminAccess();
  const { id } = await params;

  return (
    <main className="min-h-screen bg-gray-50 font-vazirmatn">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <Suspense fallback={<div className="text-gray-500">در حال بارگذاری مکالمه...</div>}>
          <ConversationDetail id={id} />
        </Suspense>
      </div>
    </main>
  );
}