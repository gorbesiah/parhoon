import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
  getSession: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { review: { findUnique: mocks.findUnique, create: mocks.create } },
}));
vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { createReply } from "@/actions/review";

function formData(parentId: string, content = "این یک پاسخ معتبر و کامل است."): FormData {
  const data = new FormData();
  data.set("parentId", parentId);
  data.set("content", content);
  return data;
}

describe("createReply", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to login when there is no session", async () => {
    mocks.getSession.mockResolvedValue(null);
    mocks.findUnique.mockResolvedValue({
      id: "parent-1",
      companyId: "company-1",
      parentId: null,
      status: "approved",
    });

    await expect(createReply(formData("parent-1"))).rejects.toThrow(/REDIRECT:\/login/);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("creates a pending reply on a top-level review", async () => {
    mocks.getSession.mockResolvedValue("user-1");
    mocks.findUnique.mockResolvedValue({
      id: "parent-1",
      companyId: "company-1",
      parentId: null,
      status: "approved",
    });
    mocks.create.mockResolvedValue({ id: "reply-1" });

    const result = await createReply(formData("parent-1"));

    expect(result).toEqual({ success: true, replyId: "reply-1" });
    expect(mocks.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: "pending",
        parentId: "parent-1",
        companyId: "company-1",
        overallRating: null,
        userId: "user-1",
      }),
    });
  });

  it("rejects replies to replies", async () => {
    mocks.getSession.mockResolvedValue("user-1");
    mocks.findUnique.mockResolvedValue({
      id: "reply-1",
      companyId: "company-1",
      parentId: "parent-1",
      status: "approved",
    });

    const result = await createReply(formData("reply-1"));

    expect(result?.success).toBe(false);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects short content", async () => {
    mocks.getSession.mockResolvedValue("user-1");

    const result = await createReply(formData("parent-1", "کوتاه"));

    expect(result?.success).toBe(false);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
