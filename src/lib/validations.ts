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

const criteriaRatingSchema = z.record(
  z.string(),
  z.number().int().min(1).max(5)
  // null treated as Not Applicable, required for work/interview tags
);

/**
 * overallRating schema: required 1-5 integer for work/interview,
 * optional (null allowed) for rumor/other.
 */
const overallRatingSchema = z
  .object({
    overallRating: z.number().int().min(1).max(5).optional(),
  })
  .refine((data) => data.overallRating !== undefined, {
    message: "overallRating الزامی است",
    path: ["overallRating"],
  });

export const createReviewSchema = z.object({
  companyId: z.string().cuid("شناسه شرکت نامعتبر است"),
  content: z.string().trim().min(10, "متن نظر باید حداقل ۱۰ کاراکتر باشد"),
  tag: z.enum(["work", "interview", "rumor", "other"]),
  isAnonymous: z.boolean().optional().default(false),
  criteriaRatings: criteriaRatingSchema,
  overallRating: z.number().int().min(1).max(5).optional(),
  // rating and experienceDate removed - single mandatory rating 1-5 handled via criteria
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

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ModerateReviewInput = z.infer<typeof moderateReviewSchema>;
export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
