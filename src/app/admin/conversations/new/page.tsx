import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

async function NewConversationPage() {
  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/admin/conversations/new");
  }

  return (
    <main className="min-h-screen bg-gray-50 font-vazirmatn">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-3 tracking-tight">
            پیام جدید به ادمین
          </h1>
          <p className="text-lg text-gray-600">
            موضوع پیام خود را انتخاب کنید و متن را بنویسید
          </p>
        </div>

        <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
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
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                موضوع (اختیاری)
              </label>
              <input
                type="text"
                name="title"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                placeholder="مثال: سوال درباره نظرات، گزارش تخلف، پیشنهاد..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                متن پیام *
              </label>
              <textarea
                name="content"
                required
                rows={6}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                placeholder="پیام خود را اینجا بنویسید..."
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              ارسال پیام
            </button>
          </form>
        </section>

        <div className="mt-6 text-center">
          <a href="/profile" className="text-blue-600 hover:underline font-vazirmatn">
            ← بازگشت به پروفایل
          </a>
        </div>
      </div>
    </main>
  );
}

export default NewConversationPage;