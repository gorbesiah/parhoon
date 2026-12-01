import { describe, it, expect } from "vitest";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  createReviewSchema,
  createCompanySchema,
  changePasswordSchema,
  moderateReviewSchema,
  createConversationSchema,
  sendMessageSchema,
  updateProfileSchema,
} from "@/lib/validations";

/**
 * fixtureهای رمز برای تست‌های Schema.
 * این مقادیر رمز واقعی نیستند و فقط برای تست اعتبارسنجی استفاده می‌شوند؛
 * به‌صورت fixture صریح تعریف شده‌اند تا اسکنرهای secret آن‌ها را رمز واقعی تلقی نکنند.
 */
const TEST_PASSWORD = "test-only-placeholder-password";
const TEST_OTHER_PASSWORD = "test-only-placeholder-other-password";
const TEST_NEW_PASSWORD = "test-only-placeholder-new-password";
const TEST_SHORT_PASSWORD = "123";

describe("register schema", () => {
  it("accepts valid input", () => {
    const result = registerSchema.safeParse({
      email: "sara@example.com",
      password: TEST_PASSWORD,
      confirmPassword: TEST_PASSWORD,
      displayName: "سارا احمدی",
      phone: "09120000001",
    });
    expect(result.success).toBe(true);
  });

  it("rejects mismatched passwords", () => {
    const result = registerSchema.safeParse({
      email: "sara@example.com",
      password: TEST_PASSWORD,
      confirmPassword: TEST_OTHER_PASSWORD,
    });
    expect(result.success).toBe(false);
  });

  it("rejects short password", () => {
    const result = registerSchema.safeParse({
      email: "sara@example.com",
      password: TEST_SHORT_PASSWORD,
      confirmPassword: TEST_SHORT_PASSWORD,
    });
    expect(result.success).toBe(false);
  });
});

describe("login schema", () => {
  it("accepts valid credentials", () => {
    const result = loginSchema.safeParse({
      email: "sara@example.com",
      password: TEST_PASSWORD,
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing password", () => {
    const result = loginSchema.safeParse({
      email: "sara@example.com",
      password: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("forgot password schema", () => {
  it("accepts valid email", () => {
    const result = forgotPasswordSchema.safeParse({ email: "sara@example.com" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email", () => {
    const result = forgotPasswordSchema.safeParse({ email: "not-an-email" });
    expect(result.success).toBe(false);
  });
});

describe("reset password schema", () => {
  it("accepts valid input", () => {
    const result = resetPasswordSchema.safeParse({
      token: "abc-123",
      password: TEST_NEW_PASSWORD,
    });
    expect(result.success).toBe(true);
  });

  it("rejects short password", () => {
    const result = resetPasswordSchema.safeParse({
      token: "abc-123",
      password: TEST_SHORT_PASSWORD,
    });
    expect(result.success).toBe(false);
  });
});

describe("verify email schema", () => {
  it("accepts a token", () => {
    const result = verifyEmailSchema.safeParse({ token: "abc-123" });
    expect(result.success).toBe(true);
  });

  it("rejects empty token", () => {
    const result = verifyEmailSchema.safeParse({ token: "" });
    expect(result.success).toBe(false);
  });
});

describe("create review schema", () => {
  it("accepts a valid work review with a single overall rating", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "محیط کار خوب بود و 동료ها خوب بودند.",
      tag: "work",
      isAnonymous: false,
      overallRating: 4,
    });
    expect(result.success).toBe(true);
  });

  it("accepts a valid interview review with a single overall rating", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "مصاحبه منظم و حرفه‌ای بود.",
      tag: "interview",
      overallRating: 5,
    });
    expect(result.success).toBe(true);
  });

  it("accepts a rumor review without any rating", () => {
    // معیارهای تفصیلی حذف شدند؛ فقط امتیاز کلی وجود دارد و برای rumor/other اختیاری است
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "متن کافی طولانی برای بررسی است",
      tag: "rumor",
    });
    expect(result.success).toBe(true);
  });

  it("rejects short content", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "قصیر",
      tag: "work",
    });
    expect(result.success).toBe(false);
  });

  it("rejects overall rating out of range", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "متن کافی طولانی برای بررسی است",
      overallRating: 7,
      tag: "work",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid tag", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "متن کافی طولانی برای بررسی است",
      tag: "invalid",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a seed_demo company id", () => {
    const result = createReviewSchema.safeParse({
      companyId: "seed_demo_company_1",
      content: "محیط کار خوب بود و همکاران خوب بودند.",
      tag: "work",
      overallRating: 4,
    });
    expect(result.success).toBe(true);
  });

  it("rejects a malformed company id", () => {
    const result = createReviewSchema.safeParse({
      companyId: "not-a-cuid",
      content: "محیط کار خوب بود و همکاران خوب بودند.",
      tag: "work",
    });
    expect(result.success).toBe(false);
  });
});

describe("create company schema", () => {
  it("accepts valid company input", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت تست",
      description: "یک شرکت تست",
      website: "https://example.com",
    });
    expect(result.success).toBe(true);
  });

  it("rejects short name", () => {
    const result = createCompanySchema.safeParse({ name: "ا" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid website", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت تست",
      website: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("rejects javascript: and data: websites", () => {
    for (const dangerous of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
    ]) {
      const result = createCompanySchema.safeParse({
        name: "شرکت تست",
        website: dangerous,
      });
      expect(result.success, `website should reject ${dangerous}`).toBe(false);
    }
  });
});

describe("change password schema", () => {
  it("accepts valid input", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: TEST_PASSWORD,
      newPassword: TEST_NEW_PASSWORD,
      confirmNewPassword: TEST_NEW_PASSWORD,
    });
    expect(result.success).toBe(true);
  });

  it("rejects mismatched new passwords", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: TEST_PASSWORD,
      newPassword: TEST_NEW_PASSWORD,
      confirmNewPassword: TEST_OTHER_PASSWORD,
    });
    expect(result.success).toBe(false);
  });
});

describe("moderate review schema", () => {
  it("accepts approve action", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "approve",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid action", () => {
    const result = moderateReviewSchema.safeParse({
      reviewId: "clx123abc",
      action: "delete",
    });
    expect(result.success).toBe(false);
  });
});

describe("create conversation schema", () => {
  it("accepts valid input", () => {
    const result = createConversationSchema.safeParse({
      title: "پشتیبانی",
      userId: "clx123abc",
    });
    expect(result.success).toBe(true);
  });
});

describe("send message schema", () => {
  it("accepts valid message", () => {
    const result = sendMessageSchema.safeParse({
      conversationId: "clx123abc",
      content: "سلام، سوالی دارم.",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty content", () => {
    const result = sendMessageSchema.safeParse({
      conversationId: "clx123abc",
      content: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("update profile schema", () => {
  it("accepts valid input", () => {
    const result = updateProfileSchema.safeParse({
      displayName: "سارا احمدی",
      phone: "09120000001",
    });
    expect(result.success).toBe(true);
  });

  it("rejects short display name", () => {
    const result = updateProfileSchema.safeParse({ displayName: "ا" });
    expect(result.success).toBe(false);
  });
});
