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

describe("register schema", () => {
  it("accepts valid input", () => {
    const result = registerSchema.safeParse({
      email: "sara@example.com",
      password: "Parhoon123!",
      confirmPassword: "Parhoon123!",
      displayName: "سارا احمدی",
      phone: "09120000001",
    });
    expect(result.success).toBe(true);
  });

  it("rejects mismatched passwords", () => {
    const result = registerSchema.safeParse({
      email: "sara@example.com",
      password: "Parhoon123!",
      confirmPassword: "different!",
    });
    expect(result.success).toBe(false);
  });

  it("rejects short password", () => {
    const result = registerSchema.safeParse({
      email: "sara@example.com",
      password: "123",
      confirmPassword: "123",
    });
    expect(result.success).toBe(false);
  });
});

describe("login schema", () => {
  it("accepts valid credentials", () => {
    const result = loginSchema.safeParse({
      email: "sara@example.com",
      password: "Parhoon123!",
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
      password: "NewPass123!",
    });
    expect(result.success).toBe(true);
  });

  it("rejects short password", () => {
    const result = resetPasswordSchema.safeParse({
      token: "abc-123",
      password: "123",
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
  it("accepts a valid work review with criteria ratings", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "محیط کار خوب بود و 동료ها خوب بودند.",
      tag: "work",
      isAnonymous: false,
      criteriaRatings: {
        "technical-level": 4,
        "workflow-quality": 5,
      },
    });
    expect(result.success).toBe(true);
  });

  it("accepts a valid interview review with criteria ratings", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "مصاحبه منظم و حرفه‌ای بود.",
      tag: "interview",
      criteriaRatings: {
        "question-relevance": 4,
        "boundary-respect": 5,
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects a work review without criteria ratings", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "متن کافی طولانی برای بررسی است",
      tag: "work",
    });
    expect(result.success).toBe(false);
  });

  it("rejects short content", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "قصیر",
      tag: "work",
    });
    expect(result.success).toBe(false);
  });

  it("rejects rating out of range", () => {
    const result = createReviewSchema.safeParse({
      companyId: "clx123abc",
      content: "متن کافی طولانی برای بررسی است",
      rating: 7,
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
});

describe("change password schema", () => {
  it("accepts valid input", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "OldPass123!",
      newPassword: "NewPass123!",
      confirmNewPassword: "NewPass123!",
    });
    expect(result.success).toBe(true);
  });

  it("rejects mismatched new passwords", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "OldPass123!",
      newPassword: "NewPass123!",
      confirmNewPassword: "Different!",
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
