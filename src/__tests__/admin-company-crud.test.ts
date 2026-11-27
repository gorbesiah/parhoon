import { describe, it, expect } from "vitest";
import { createCompanySchema } from "@/lib/validations";

/**
 * Baseline: schema validation alone.
 * CRUD integration (Prisma) requires DB setup; PR is flagged for future DB integration.
 */

describe("createCompany schema — happy paths", () => {
  it("accepts all optional fields", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت فناوری آریا",
      nameEn: "Aria Technology Co.",
      description: "یک شرکت بزرگ",
      address: "تهران، خیابان ولیعصر",
      phone: "021-12345678",
      website: "https://aria.tech",
      instagram: "@ariatech",
      linkedin: "company/aria-tech",
      logoUrl: "https://aria.tech/logo.png",
    });
    expect(result.success).toBe(true);
  });

  it("accepts minimal required input", () => {
    const result = createCompanySchema.safeParse({
      name: "تست",
    });
    expect(result.success).toBe(true);
  });

  it("accepts only Persian name", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت نمونه",
    });
    expect(result.success).toBe(true);
  });
});

describe("createCompany schema — rejection cases", () => {
  it("rejects empty name", () => {
    const result = createCompanySchema.safeParse({ name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects whitespace-only name", () => {
    const result = createCompanySchema.safeParse({ name: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects name shorter than 2 chars", () => {
    const result = createCompanySchema.safeParse({ name: "ا" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid website URL", () => {
    const result = createCompanySchema.safeParse({
      name: "تست",
      website: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid logo URL", () => {
    const result = createCompanySchema.safeParse({
      name: "تست",
      logoUrl: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing name entirely", () => {
    const result = createCompanySchema.safeParse({});
    expect(result.success).toBe(false);
  });
});

describe("createCompany schema — edge cases", () => {
  it("trims and accepts name with leading/trailing whitespace", () => {
    const result = createCompanySchema.safeParse({
      name: "  شرکت تست  ",
    });
    expect(result.success).toBe(true);
  });

  it("accepts long website and logo URLs", () => {
    const result = createCompanySchema.safeParse({
      name: "تست",
      website: "https://example.com/path/with/very/long/path/segment.html",
      logoUrl: "https://example.com/images/very-long-logo-filename.png?v=123",
    });
    expect(result.success).toBe(true);
  });

  it("accepts URL-encoded special chars in name", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت & Sons (تست)",
    });
    expect(result.success).toBe(true);
  });
});
