import { z } from "zod";

const emailSchema = z.string().email("ایمیل معتبر نیست");
const passwordSchema = z
  .string()
  .min(6, "رمز عبور باید حداقل ۶ کاراکتر باشد")
  .max(128, "رمز عبور بیش از حد بلند است");

export const registerSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    displayName: z
      .string()
      .trim()
      .min(2, "نام نمایشی باید حداقل ۲ کاراکتر باشد")
      .optional()
      .nullable(),
    phone: z.string().trim().min(4, "شماره موبایل معتبر نیست").optional().nullable(),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "تایید رمز عبور با رمز عبور مطابقت ندارد",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "رمز عبور الزامی است"),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "توکن الزامی است"),
  password: passwordSchema,
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1, "توکن الزامی است"),
});

export const createReviewSchema = z.object({
  companyId: z.string().cuid("شناسه شرکت نامعتبر است"),
  content: z.string().trim().min(10, "متن نظر باید حداقل ۱۰ کاراکتر باشد"),
  tag: z.enum(["work", "interview", "rumor", "other"]),
  isAnonymous: z.boolean().optional().default(false),
  // امتیاز ریز/معیارها حذف شد؛ کاربر فقط یک امتیاز کلی ۱ تا ۵ می‌دهد
  // (برای work/interview الزامی است — در action بررسی می‌شود)
  overallRating: z.number().int().min(1).max(5).optional().nullable(),
});

export const createReplySchema = z.object({
  parentId: z.string().trim().min(1, "شناسه نظر نامعتبر است"),
  content: z.string().trim().min(10, "متن پاسخ باید حداقل ۱۰ کاراکتر باشد").max(2000, "متن پاسخ بیش از حد بلند است"),
  isAnonymous: z.boolean().optional().default(false),
});

export const createCompanySchema = z.object({
  name: z.string().trim().min(2, "نام شرکت باید حداقل ۲ کاراکتر باشد"),
  nameEn: z.string().trim().optional().nullable(),
  description: z.string().trim().optional().nullable(),
  address: z.string().trim().optional().nullable(),
  phone: z.string().trim().optional().nullable(),
  website: z.string().trim().url("وبسایت معتبر نیست").optional().nullable(),
  instagram: z.string().trim().optional().nullable(),
  linkedin: z.string().trim().optional().nullable(),
  logoUrl: z.string().trim().url("لینک لوگو معتبر نیست").optional().nullable(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "رمز فعلی الزامی است"),
    newPassword: passwordSchema,
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "تایید رمز جدید با رمز جدید مطابقت ندارد",
    path: ["confirmNewPassword"],
  });

export const moderateReviewSchema = z.object({
  reviewId: z.string().cuid("شناسه نظر نامعتبر است"),
  action: z.enum(["approve", "reject", "revision_requested"]),
  reason: z.string().trim().optional(),
}).refine((data) => {
  if (data.action === "reject" || data.action === "revision_requested") {
    return data.reason && data.reason.trim().length > 0;
  }
  return true;
}, {
  message: "دلیل رد یا درخواست اصلاح الزامی است",
  path: ["reason"],
});

export const createConversationSchema = z.object({
  title: z.string().trim().optional().nullable(),
  userId: z.string().cuid("شناسه کاربر نامعتبر است"),
});

export const sendMessageSchema = z.object({
  conversationId: z.string().cuid("شناسه گفتگو نامعتبر است"),
  content: z.string().trim().min(1, "متن پیام الزامی است"),
  replyToId: z.string().cuid().optional().nullable(),
});

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "نام نمایشی باید حداقل ۲ کاراکتر باشد")
    .optional(),
  phone: z.string().trim().min(4, "شماره موبایل معتبر نیست").optional().nullable(),
});

// ---- پنل مدیریت شرکت‌ها و نظرات ----

export const REVIEW_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "revision_requested",
  "deleted",
] as const;

export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

/** رشتهٔ خالی فرم → null؛ وگرنه coerce به عدد */
const coordField = (min: number, max: number, minMsg: string, maxMsg: string) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.coerce
      .number()
      .min(min, minMsg)
      .max(max, maxMsg)
      .nullable(),
  );

export const updateCompanySchema = z.object({
  companyId: z.string().cuid("شناسه شرکت نامعتبر است"),
  name: z.string().trim().min(2, "نام شرکت باید حداقل ۲ کاراکتر باشد").max(120, "نام شرکت بیش از حد بلند است"),
  nameEn: z.string().trim().max(120, "نام انگلیسی بیش از حد بلند است").optional().nullable(),
  description: z.string().trim().max(2000, "توضیحات بیش از حد بلند است").optional().nullable(),
  address: z.string().trim().max(300, "آدرس بیش از حد بلند است").optional().nullable(),
  phone: z.string().trim().max(40, "شماره تلفن معتبر نیست").optional().nullable(),
  website: z.string().trim().url("وبسایت معتبر نیست").optional().nullable(),
  instagram: z.string().trim().max(120, "لینک اینستاگرام معتبر نیست").optional().nullable(),
  linkedin: z.string().trim().url("لینک لینکدین معتبر نیست").optional().nullable(),
  logoUrl: z.string().trim().url("لینک لوگو معتبر نیست").optional().nullable(),
  latitude: coordField(-90, 90, "عرض جغرافیایی نامعتبر است", "عرض جغرافیایی نامعتبر است"),
  longitude: coordField(-180, 180, "طول جغرافیایی نامعتبر است", "طول جغرافیایی نامعتبر است"),
});

export const deleteCompanySchema = z.object({
  companyId: z.string().cuid("شناسه شرکت نامعتبر است"),
});

export const updateReviewSchema = z.object({
  reviewId: z.string().cuid("شناسه نظر نامعتبر است"),
  content: z.string().trim().min(10, "متن نظر باید حداقل ۱۰ کاراکتر باشد").max(5000, "متن نظر بیش از حد بلند است"),
  tag: z.enum(["work", "interview", "rumor", "other"]),
  overallRating: z.number().int().min(1, "امتیاز باید ۱ تا ۵ باشد").max(5, "امتیاز باید ۱ تا ۵ باشد").nullable(),
  status: z.enum(REVIEW_STATUSES),
  companyId: z.string().cuid("شناسه شرکت نامعتبر است"),
  rejectionReason: z.string().trim().max(500, "دلیل بیش از حد بلند است").optional().nullable(),
});

export const deleteReviewSchema = z.object({
  reviewId: z.string().cuid("شناسه نظر نامعتبر است"),
  reason: z.string().trim().min(5, "دلیل حذف الزامی است (حداقل ۵ کاراکتر)").max(500, "دلیل بیش از حد بلند است"),
  hard: z.boolean(),
});

// ---- پنل مدیریت کاربران ----

/** نقش‌هایی که admin می‌تواند به کاربر بدهد (فقط user ↔ moderator) */
export const ASSIGNABLE_USER_ROLES = ["user", "moderator"] as const;

export const changeUserRoleSchema = z.object({
  userId: z.string().cuid("شناسه کاربر نامعتبر است"),
  role: z.enum(ASSIGNABLE_USER_ROLES, {
    error: "نقش انتخابی معتبر نیست",
  }),
});

export const toggleUserActiveSchema = z.object({
  userId: z.string().cuid("شناسه کاربر نامعتبر است"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type CreateReplyInput = z.infer<typeof createReplySchema>;
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ModerateReviewInput = z.infer<typeof moderateReviewSchema>;
export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
export type DeleteCompanyInput = z.infer<typeof deleteCompanySchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
export type DeleteReviewInput = z.infer<typeof deleteReviewSchema>;
export type ChangeUserRoleInput = z.infer<typeof changeUserRoleSchema>;
export type ToggleUserActiveInput = z.infer<typeof toggleUserActiveSchema>;
