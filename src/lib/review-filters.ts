import type { Prisma } from "@prisma/client";

/** برچسب‌های یکدست چهار تگ (تصمیم محصول — مقادیر داخلی تغییر نمی‌کنند) */
export const TAG_FILTER_OPTIONS = [
  { key: "", label: "همه تگ‌ها" },
  { key: "interview", label: "تجربه مصاحبه" },
  { key: "work", label: "تجربه همکاری" },
  { key: "rumor", label: "شنیده‌ها" },
  { key: "other", label: "سایر" },
] as const;

export const SORT_OPTIONS = [
  { key: "newest", label: "تازه‌ترین" },
  { key: "liked", label: "پسندیده‌ترین" },
  { key: "discussed", label: "پر بحث‌ترین" },
] as const;

export type ReviewSortKey = (typeof SORT_OPTIONS)[number]["key"];

/** where مشترک بخش «تجربه‌ها» لندینگ و صفحهٔ reviews — فقط نظرات approved */
export function getReviewWhere(params: { company?: string; tag?: string }) {
  const where: Record<string, unknown> = { status: "approved", parentId: null };
  if (params.company) {
    where.companyId = params.company;
  }
  if (params.tag) {
    where.tag = params.tag;
  }
  return where;
}

/**
 * مرتب‌سازی مشترک:
 * - تازه‌ترین: createdAt desc (پیش‌فرض)
 * - پسندیده‌ترین: تعداد لایک desc سپس createdAt desc
 * - پر بحث‌ترین: تعداد replies desc سپس لایک desc
 */
export function getReviewOrderBy(sort?: string): Prisma.ReviewOrderByWithRelationInput[] {
  switch (sort) {
    case "liked":
      return [
        { likes: { _count: "desc" } },
        { createdAt: "desc" },
      ];
    case "discussed":
      return [
        { replies: { _count: "desc" } },
        { likes: { _count: "desc" } },
      ];
    default:
      return [{ createdAt: "desc" }];
  }
}
