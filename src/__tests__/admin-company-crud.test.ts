import { describe, it, expect } from "vitest";
import {
  createCompanySchema,
  updateCompanySchema,
  updateReviewSchema,
  deleteCompanySchema,
  deleteReviewSchema,
} from "@/lib/validations";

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

describe("createCompany schema — isSample flag", () => {
  it("defaults to false when the flag is absent", () => {
    const result = createCompanySchema.safeParse({ name: "شرکت تست" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isSample).toBe(false);
    }
  });

  it("keeps an explicit true", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت تست",
      isSample: true,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isSample).toBe(true);
    }
  });
});

describe("company link fields — handle/slug/URL forms", () => {
  it("normalizes an instagram handle to a full URL", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت تست",
      instagram: "@aria_tech",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.instagram).toBe("https://instagram.com/aria_tech");
    }
  });

  it("normalizes a linkedin slug to a company URL", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت تست",
      linkedin: "kavir-demo",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.linkedin).toBe("https://linkedin.com/company/kavir-demo");
    }
  });

  it("does not duplicate the linkedin company path", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت تست",
      linkedin: "linkedin.com/company/aria-tech",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.linkedin).toBe("https://linkedin.com/company/aria-tech");
    }
  });

  it("keeps a full linkedin URL as-is", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت تست",
      linkedin: "https://www.linkedin.com/company/aria-tech",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.linkedin).toBe("https://linkedin.com/company/aria-tech");
    }
  });

  it("treats an empty string as null", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت تست",
      website: "",
      instagram: "",
      linkedin: "",
      logoUrl: "",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.website).toBeNull();
      expect(result.data.instagram).toBeNull();
      expect(result.data.linkedin).toBeNull();
      expect(result.data.logoUrl).toBeNull();
    }
  });

  it("accepts an internal uploaded logo path", () => {
    const result = createCompanySchema.safeParse({
      name: "شرکت تست",
      logoUrl: "/uploads/companies/seed_demo_company_1.png",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.logoUrl).toBe("/uploads/companies/seed_demo_company_1.png");
    }
  });

  it("rejects javascript: and data: URLs", () => {
    for (const dangerous of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
    ]) {
      const website = createCompanySchema.safeParse({
        name: "شرکت تست",
        website: dangerous,
      });
      const logo = createCompanySchema.safeParse({
        name: "شرکت تست",
        logoUrl: dangerous,
      });
      const instagram = createCompanySchema.safeParse({
        name: "شرکت تست",
        instagram: dangerous,
      });
      const linkedin = createCompanySchema.safeParse({
        name: "شرکت تست",
        linkedin: dangerous,
      });
      expect(website.success, `website should reject ${dangerous}`).toBe(false);
      expect(logo.success, `logoUrl should reject ${dangerous}`).toBe(false);
      expect(instagram.success, `instagram should reject ${dangerous}`).toBe(false);
      expect(linkedin.success, `linkedin should reject ${dangerous}`).toBe(false);
    }
  });
});

describe("entity id validation — seed demo ids", () => {
  it("accepts seed_demo company ids in updateCompanySchema", () => {
    const result = updateCompanySchema.safeParse({
      companyId: "seed_demo_company_1",
      name: "شرکت خیال‌پردازان کویر",
    });
    expect(result.success).toBe(true);
  });

  it("accepts seed_demo company ids in deleteCompanySchema", () => {
    const result = deleteCompanySchema.safeParse({
      companyId: "seed_demo_company_1",
    });
    expect(result.success).toBe(true);
  });

  it("accepts seed_demo review ids in updateReviewSchema", () => {
    const result = updateReviewSchema.safeParse({
      reviewId: "seed_demo_review_1_2",
      content: "متن کافی طولانی برای بررسی است",
      tag: "work",
      overallRating: 4,
      status: "approved",
      companyId: "seed_demo_company_1",
    });
    expect(result.success).toBe(true);
  });

  it("accepts seed_demo review ids in deleteReviewSchema", () => {
    const result = deleteReviewSchema.safeParse({
      reviewId: "seed_demo_review_1_2",
      reason: "حذف دادهٔ نمایشی",
      hard: false,
    });
    expect(result.success).toBe(true);
  });

  it("still rejects malformed ids", () => {
    expect(
      deleteCompanySchema.safeParse({ companyId: "not-a-cuid" }).success,
    ).toBe(false);
    expect(
      deleteCompanySchema.safeParse({ companyId: "seed_demo_evil/path" }).success,
    ).toBe(false);
  });
});
