"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { assertCsrfTokenOr, assertSameOrigin } from "@/lib/csrf";
import { createConversationSchema, sendMessageSchema } from "@/lib/validations";
import { actorRateLimitKey, rateLimit } from "@/lib/rate-limit";
import { redirect } from "next/navigation";

/**
 * ایجاد گفتگوی تازه از سمت کاربر (پیام به ادمین).
 *
 * این مسیر از پروفایل کاربر عادی قابل دسترسی است، پس محدودیت نقش ندارد؛
 * اما محافظت same-origin، اعتبارسنجی Schema و محدودیت نرخ بر پایهٔ کاربر را دارد.
 */
export async function createConversation(formData: FormData) {
  await assertSameOrigin();

  const userId = await getSession();
  if (!userId) {
    redirect("/login?callbackUrl=/admin/conversations/new");
  }
  assertCsrfTokenOr(formData, userId, () =>
    redirect("/admin/conversations/new?error=csrf"),
  );

  if (!rateLimit(actorRateLimitKey("createConversation", userId), { limit: 5 }).ok) {
    redirect("/profile?error=rate-limited");
  }

  const parsed = createConversationSchema.safeParse({
    title: (formData.get("title") as string | null) || null,
    userId,
  });
  if (!parsed.success) {
    redirect("/admin/conversations/new?error=invalid");
  }

  const content = String(formData.get("content") ?? "").trim();
  if (!content) {
    redirect("/admin/conversations/new?error=invalid");
  }
  const contentParsed = sendMessageSchema.shape.content.safeParse(content);
  if (!contentParsed.success) {
    redirect("/admin/conversations/new?error=invalid");
  }

  const conversation = await prisma.conversation.create({
    data: {
      title: parsed.data.title?.trim() || null,
      participants: {
        create: { userId },
      },
    },
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: userId,
      content: contentParsed.data,
    },
  });

  redirect(`/admin/conversations/${conversation.id}`);
}
