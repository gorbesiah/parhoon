import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
  revalidatePath: vi.fn(),
  // user
  userFindUnique: vi.fn(),
  userFindMany: vi.fn(),
  userCount: vi.fn(),
  userUpdate: vi.fn(),
  // audit
  adminActionLogCreate: vi.fn(),
  adminActionLogFindMany: vi.fn(),
  // auth
  verifyPassword: vi.fn(),
  setSessionCookies: vi.fn(),
  // توکن double-submit برای لایهٔ CSRF فرم ورود
  csrfCookieToken: "csrf-cookie-token-for-tests",
}));

vi.mock("@/lib/prisma", () => {
  const prismaMock = {
    user: {
      findUnique: mocks.userFindUnique,
      findMany: mocks.userFindMany,
      count: mocks.userCount,
      update: mocks.userUpdate,
    },
    adminActionLog: {
      create: mocks.adminActionLogCreate,
      findMany: mocks.adminActionLogFindMany,
    },
  };
  (prismaMock as Record<string, unknown>).$transaction = vi.fn(
    async (fn: (tx: typeof prismaMock) => Promise<unknown>) => fn(prismaMock),
  );
  return { prisma: prismaMock };
});

vi.mock("@/lib/session", () => ({
  getSession: mocks.getSession,
  setSessionCookies: mocks.setSessionCookies,
  destroySession: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

// ماژول auth برای تست login
vi.mock("@/lib/auth", () => ({
  hashPassword: vi.fn(async () => "hashed"),
  verifyPassword: mocks.verifyPassword,
  createAccessToken: vi.fn(async () => "access-token"),
  createRefreshToken: vi.fn(async () => "refresh-token"),
  verifyToken: vi.fn(async () => null),
}));

vi.mock("@/lib/email", () => ({
  sendEmail: vi.fn(),
  buildVerifyEmailUrl: vi.fn(() => "https://example.test/verify"),
  buildVerifyEmailHtml: vi.fn(() => "<p>verify</p>"),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn(() => ({ ok: true, remaining: 9 })),
  getClientIp: vi.fn(() => "127.0.0.1"),
  authRateLimitKey: vi.fn(() => "k"),
  loginRateLimitKey: vi.fn(() => "k"),
  RATE_LIMIT_MESSAGE: "درخواست بیش از حد",
}));

vi.mock("@/lib/session-revocation", () => ({
  blacklistRefreshToken: vi.fn(),
  isRefreshTokenRevoked: vi.fn(async () => false),
  revokeUserSessions: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) =>
      name === "csrf_token" ? { value: mocks.csrfCookieToken } : undefined,
  })),
  headers: vi.fn(async () => new Headers()),
}));

import {
  changeRole,
  toggleActive,
  listUsers,
  getUserDetail,
} from "@/actions/admin-users";
import { login } from "@/actions/auth";
import { CSRF_FORM_FIELD, createCsrfToken } from "@/lib/csrf";

const ACTOR_ID = "cu111111111111111111111111";
const TARGET_ID = "cu222222222222222222222222";

function asRole(role: string) {
  mocks.getSession.mockResolvedValue(ACTOR_ID);
  mocks.userFindUnique.mockImplementation(async ({ where }: { where: { id: string } }) => {
    if (where.id === ACTOR_ID) return { id: ACTOR_ID, role };
    return null;
  });
}

function withTarget(
  target: Record<string, unknown> | null,
  actorRole = "admin",
) {
  mocks.userFindUnique.mockImplementation(async ({ where }: { where: { id: string } }) => {
    if (where.id === ACTOR_ID) return { id: ACTOR_ID, role: actorRole };
    return target;
  });
}

function userForm(overrides: Record<string, string> = {}): FormData {
  const data = new FormData();
  data.set("userId", TARGET_ID);
  data.set(CSRF_FORM_FIELD, createCsrfToken(ACTOR_ID));
  Object.entries(overrides).forEach(([k, v]) => data.set(k, v));
  return data;
}

function loginForm(email: string, password: string): FormData {
  const data = new FormData();
  data.set("email", email);
  data.set("password", password);
  // لایهٔ دوم ضد CSRF: توکن فرم باید با کوکی هم‌نشان یکی باشد
  data.set(CSRF_FORM_FIELD, mocks.csrfCookieToken);
  return data;
}

describe("جست‌وجو و فهرست کاربران", () => {
  beforeEach(() => vi.clearAllMocks());

  it("بدون session به لاگین redirect می‌شود و کوئری اجرا نمی‌شود", async () => {
    mocks.getSession.mockResolvedValue(null);
    await expect(listUsers({ q: "ali" })).rejects.toThrow(/REDIRECT:\/login/);
    expect(mocks.userFindMany).not.toHaveBeenCalled();
  });

  it("جست‌وجو روی نام، ایمیل، موبایل، نام ناشناس و شناسهٔ عمومی انجام می‌شود", async () => {
    asRole("admin");
    mocks.userFindMany.mockResolvedValue([]);
    mocks.userCount.mockResolvedValue(0);

    await listUsers({ q: "ali" });

    expect(mocks.userFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { displayName: { contains: "ali" } },
            { email: { contains: "ali" } },
            { phone: { contains: "ali" } },
            { anonymousName: { contains: "ali" } },
            { publicId: { contains: "ali" } },
          ],
        },
      }),
    );
    expect(mocks.userCount).toHaveBeenCalledWith({
      where: {
        OR: [
          { displayName: { contains: "ali" } },
          { email: { contains: "ali" } },
          { phone: { contains: "ali" } },
          { anonymousName: { contains: "ali" } },
          { publicId: { contains: "ali" } },
        ],
      },
    });
  });

  it("فیلتر نقش روی کوئری اعمال می‌شود", async () => {
    asRole("admin");
    mocks.userFindMany.mockResolvedValue([]);
    mocks.userCount.mockResolvedValue(0);

    await listUsers({ role: "moderator" });

    expect(mocks.userFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { role: "moderator" } }),
    );
  });

  it("نتیجهٔ فهرست، فیلد رمز عبور را در بر نمی‌گیرد", async () => {
    asRole("admin");
    mocks.userFindMany.mockResolvedValue([
      {
        id: TARGET_ID,
        email: "a@example.test",
        phone: null,
        displayName: "کاربر",
        anonymousName: null,
        publicId: "pub-1",
        role: "user",
        isActive: true,
        isAnonymous: false,
        emailVerified: true,
        createdAt: new Date(),
        _count: { reviews: 2 },
      },
    ]);
    mocks.userCount.mockResolvedValue(1);

    const result = await listUsers({});

    expect(JSON.stringify(result)).not.toContain("passwordHash");
    const select = mocks.userFindMany.mock.calls[0][0].select;
    expect(select).not.toHaveProperty("passwordHash");
  });

  it("هویت کاربر ناشناس در فهرست پوشیده می‌شود", async () => {
    asRole("admin");
    mocks.userFindMany.mockResolvedValue([
      {
        id: TARGET_ID,
        email: "anon@example.test",
        phone: "09120000000",
        displayName: "اسم واقعی",
        anonymousName: "کاربر ناشناس",
        publicId: "pub-1",
        role: "user",
        isActive: true,
        isAnonymous: true,
        emailVerified: false,
        createdAt: new Date(),
        _count: { reviews: 0 },
      },
    ]);
    mocks.userCount.mockResolvedValue(1);

    const result = await listUsers({});

    expect(result.items[0].displayName).toBeNull();
    expect(result.items[0].email).not.toBe("anon@example.test");
    expect(result.items[0].phone).not.toBe("09120000000");
  });
});

describe("RBAC — فقط admin اجازهٔ تغییر نقش/فعالیت را دارد", () => {
  beforeEach(() => vi.clearAllMocks());

  it("moderator نمی‌تواند نقش را تغییر دهد", async () => {
    withTarget({ id: TARGET_ID, role: "user", isActive: true }, "moderator");

    await expect(changeRole(userForm({ role: "moderator" }))).rejects.toThrow(/REDIRECT:\/$/);
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });

  it("moderator نمی‌تواند حساب را غیرفعال کند", async () => {
    withTarget({ id: TARGET_ID, role: "user", isActive: true }, "moderator");

    await expect(toggleActive(userForm())).rejects.toThrow(/REDIRECT:\/$/);
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });

  it("admin می‌تواند نقش کاربر را به ناظر تغییر دهد و audit ثبت می‌شود", async () => {
    asRole("admin");
    withTarget({ id: TARGET_ID, role: "user", isActive: true });

    await expect(changeRole(userForm({ role: "moderator" }))).rejects.toThrow(
      /role-changed=1/,
    );

    expect(mocks.userUpdate).toHaveBeenCalledWith({
      where: { id: TARGET_ID },
      data: { role: "moderator" },
    });
    expect(mocks.adminActionLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: ACTOR_ID,
          targetType: "user",
          targetId: TARGET_ID,
          action: "change-role",
          meta: JSON.stringify({ from: "user", to: "moderator" }),
        }),
      }),
    );
  });

  it("نقش admin یا employer قابل تغییر نیست", async () => {
    asRole("admin");
    withTarget({ id: TARGET_ID, role: "employer", isActive: true });

    await expect(changeRole(userForm({ role: "user" }))).rejects.toThrow(
      /error=invalid-role/,
    );
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });

  it("تغییر نقش به نقش نامعتبر رد می‌شود", async () => {
    asRole("admin");
    withTarget({ id: TARGET_ID, role: "user", isActive: true });

    await expect(changeRole(userForm({ role: "admin" }))).rejects.toThrow(/error=invalid/);
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });
});

describe("محافظت از خود و آخرین مدیر", () => {
  beforeEach(() => vi.clearAllMocks());

  it("admin نمی‌تواند نقش خودش را تغییر دهد", async () => {
    asRole("admin");
    withTarget({ id: ACTOR_ID, role: "admin", isActive: true });

    await expect(changeRole(userForm({ userId: ACTOR_ID, role: "user" }))).rejects.toThrow(
      /error=self-target/,
    );
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });

  it("admin نمی‌تواند حساب خودش را غیرفعال کند", async () => {
    asRole("admin");
    withTarget({ id: ACTOR_ID, role: "admin", isActive: true });

    await expect(toggleActive(userForm({ userId: ACTOR_ID }))).rejects.toThrow(
      /error=self-target/,
    );
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });

  it("غیرفعال‌کردن آخرین مدیر فعال مجاز نیست", async () => {
    asRole("admin");
    withTarget({ id: TARGET_ID, role: "admin", isActive: true });
    mocks.userCount.mockResolvedValue(1);

    await expect(toggleActive(userForm())).rejects.toThrow(/error=last-admin/);
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });

  it("غیرفعال‌کردن مدیر دوم مجاز است", async () => {
    asRole("admin");
    withTarget({ id: TARGET_ID, role: "admin", isActive: true });
    mocks.userCount.mockResolvedValue(2);

    await expect(toggleActive(userForm())).rejects.toThrow(/active-toggled=1/);
    expect(mocks.userUpdate).toHaveBeenCalledWith({
      where: { id: TARGET_ID },
      data: { isActive: false },
    });
    expect(mocks.adminActionLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          targetType: "user",
          targetId: TARGET_ID,
          action: "toggle-active",
          meta: JSON.stringify({ from: true, to: false }),
        }),
      }),
    );
  });

  it("فعال‌سازی دوبارهٔ حساب غیرفعال انجام می‌شود", async () => {
    asRole("admin");
    withTarget({ id: TARGET_ID, role: "user", isActive: false });

    await expect(toggleActive(userForm())).rejects.toThrow(/active-toggled=1/);
    expect(mocks.userUpdate).toHaveBeenCalledWith({
      where: { id: TARGET_ID },
      data: { isActive: true },
    });
  });

  it("کاربر ناموجود → notfound", async () => {
    asRole("admin");
    withTarget(null);

    await expect(toggleActive(userForm())).rejects.toThrow(/error=notfound/);
    expect(mocks.userUpdate).not.toHaveBeenCalled();
  });
});

describe("جزئیات کاربر", () => {
  beforeEach(() => vi.clearAllMocks());

  it("رمز عبور در خروجی جزئیات وجود ندارد", async () => {
    withTarget({
      id: TARGET_ID,
      email: "a@example.test",
      phone: null,
      displayName: "کاربر",
      anonymousName: null,
      publicId: "pub-1",
      role: "user",
      isActive: true,
      isAnonymous: false,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      _count: { reviews: 1, reviewLikes: 2, sentMessages: 3 },
      reviews: [],
    });
    mocks.adminActionLogFindMany.mockResolvedValue([]);

    const detail = await getUserDetail(TARGET_ID);

    expect(detail).not.toBeNull();
    expect(JSON.stringify(detail)).not.toContain("passwordHash");
    expect(detail?._count.reviews).toBe(1);
  });

  it("کاربر ناموجود → null", async () => {
    withTarget(null);

    await expect(getUserDetail(TARGET_ID)).resolves.toBeNull();
  });
});

describe("login — مسدودسازی حساب غیرفعال", () => {
  beforeEach(() => vi.clearAllMocks());

  it("حساب غیرفعال با پیام «حساب غیرفعال است» رد می‌شود (پیش از بررسی رمز)", async () => {
    mocks.userFindUnique.mockResolvedValue({
      id: TARGET_ID,
      email: "blocked@example.test",
      passwordHash: "hash",
      isActive: false,
      emailVerified: true,
    });
    mocks.verifyPassword.mockResolvedValue(true);

    const result = await login(loginForm("blocked@example.test", "Parhoon123!"));

    expect(result).toEqual({ success: false, error: "حساب غیرفعال است" });
    expect(mocks.verifyPassword).not.toHaveBeenCalled();
    expect(mocks.setSessionCookies).not.toHaveBeenCalled();
  });

  it("حساب فعال با رمز درست وارد می‌شود", async () => {
    mocks.userFindUnique.mockResolvedValue({
      id: TARGET_ID,
      email: "active@example.test",
      passwordHash: "hash",
      isActive: true,
      emailVerified: true,
    });
    mocks.verifyPassword.mockResolvedValue(true);

    const result = await login(loginForm("active@example.test", "Parhoon123!"));

    expect(result.success).toBe(true);
    expect(mocks.setSessionCookies).toHaveBeenCalled();
  });

  it("ورود بدون توکن CSRF معتبر رد می‌شود", async () => {
    mocks.userFindUnique.mockResolvedValue({
      id: TARGET_ID,
      email: "active@example.test",
      passwordHash: "hash",
      isActive: true,
      emailVerified: true,
    });
    mocks.verifyPassword.mockResolvedValue(true);

    const data = new FormData();
    data.set("email", "active@example.test");
    data.set("password", "Parhoon123!");

    const result = await login(data);

    expect(result.success).toBe(false);
    expect(mocks.verifyPassword).not.toHaveBeenCalled();
    expect(mocks.setSessionCookies).not.toHaveBeenCalled();
  });
});
