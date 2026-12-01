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
import { CSRF_FORM_FIELD, createCsrfToken } from "@/lib/csrf";

const USER_ID = "user-1";

function formData(
  parentId: string,
  content = "این یک پاسخ معتبر و کامل است.",
  csrfToken: string | null = createCsrfToken(USER_ID),
): FormData {
  const data = new FormData();
  data.set("parentId", parentId);
  data.set("content", content);
  if (csrfToken !== null) data.set(CSRF_FORM_FIELD, csrfToken);
  return data;
}

function mockParent(overrides: Record<string, unknown> = {}) {
  mocks.findUnique.mockResolvedValue({
    id: "parent-1",
    companyId: "company-1",
    parentId: null,
    status: "approved",
    ...overrides,
  });
}

describe("createReply", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to login when there is no session", async () => {
    mocks.getSession.mockResolvedValue(null);
    mockParent();

    await expect(createReply(formData("parent-1"))).rejects.toThrow(/REDIRECT:\/login/);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("creates a pending reply on a top-level review", async () => {
    mocks.getSession.mockResolvedValue(USER_ID);
    mockParent();
    mocks.create.mockResolvedValue({ id: "reply-1" });

    const result = await createReply(formData("parent-1"));

    expect(result).toEqual({ success: true, replyId: "reply-1" });
    expect(mocks.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: "pending",
        parentId: "parent-1",
        companyId: "company-1",
        overallRating: null,
        userId: USER_ID,
      }),
    });
  });

  it("rejects the reply when the CSRF token is missing", async () => {
    mocks.getSession.mockResolvedValue(USER_ID);
    mockParent();

    const result = await createReply(formData("parent-1", undefined, null));

    expect(result?.success).toBe(false);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects the reply when the CSRF token belongs to another user", async () => {
    mocks.getSession.mockResolvedValue(USER_ID);
    mockParent();

    const result = await createReply(
      formData("parent-1", undefined, createCsrfToken("another-user")),
    );

    expect(result?.success).toBe(false);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects replies to replies", async () => {
    mocks.getSession.mockResolvedValue(USER_ID);
    mockParent({ id: "reply-1", parentId: "parent-1" });

    const result = await createReply(formData("reply-1"));

    expect(result?.success).toBe(false);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects short content", async () => {
    mocks.getSession.mockResolvedValue(USER_ID);

    const result = await createReply(formData("parent-1", "کوتاه"));

    expect(result?.success).toBe(false);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
