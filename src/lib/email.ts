export interface SendEmailOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

const isProduction = process.env.NODE_ENV === "production";

export async function sendEmail(options: SendEmailOptions) {
  const { to, subject, text, html } = options;

  if (!isProduction) {
    // Development: log email to console instead of sending.
    // Replace this block with an SMTP/transactional-email provider in production.
    console.log("================================================");
    console.log(`[DEV EMAIL] To: ${to}`);
    console.log(`[DEV EMAIL] Subject: ${subject}`);
    if (text) console.log(`[DEV EMAIL] Text:\n${text}`);
    if (html) console.log(`[DEV EMAIL] HTML:\n${html}`);
    console.log("================================================");
    return { success: true, dev: true, messageId: `dev-${Date.now()}` };
  }

  // Production: integrate with your email provider (Resend, SendGrid, AWS SES, etc.)
  // Example (Resend):
  // const { Resend } = require("resend");
  // const resend = new Resend(process.env.RESEND_API_KEY);
  // return await resend.emails.send({ from: "noreply@parhoon.test", to, subject, text, html });

  throw new Error("Email provider not configured for production");
}

export function buildVerifyEmailUrl(token: string) {
  const base = process.env.NEXTAUTH_URL || process.env.APP_URL || "http://localhost:3000";
  return `${base}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
}

export function buildResetPasswordUrl(token: string) {
  const base = process.env.NEXTAUTH_URL || process.env.APP_URL || "http://localhost:3000";
  return `${base}/reset-password?token=${encodeURIComponent(token)}`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildVerifyEmailHtml(url: string, displayName?: string) {
  const safeName = displayName ? ` ${escapeHtml(displayName)}` : "";
  return `
    <div dir="rtl" style="font-family: Vazirmatn, Tahoma, sans-serif; line-height: 1.6; color: #222;">
      <h2 style="color: #1f2933;">سلام${safeName}</h2>
      <p>برای تایید آدرس ایمیل خود در پرهون، روی دکمه زیر کلیک کنید:</p>
      <p style="margin: 24px 0;">
        <a href="${url}" style="background:#2563eb;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;">
          تایید ایمیل
        </a>
      </p>
      <p>یا لینک زیر را در مرورگر باز کنید:</p>
      <p style="word-break: break-all; color: #2563eb;">${url}</p>
      <p>این لینک تا ۲۴ ساعت معتبر است.</p>
      <hr style="margin: 24px 0; border: none; border-top: 1px solid #e5e7eb;" />
      <p style="color: #6b7280; font-size: 14px;">اگر شما درخواستی نداده‌اید، این ایمیل را نادیده بگیرید.</p>
    </div>
  `;
}

export function buildResetPasswordHtml(url: string, displayName?: string) {
  const safeName = displayName ? ` ${escapeHtml(displayName)}` : "";
  return `
    <div dir="rtl" style="font-family: Vazirmatn, Tahoma, sans-serif; line-height: 1.6; color: #222;">
      <h2 style="color: #1f2933;">سلام${safeName}</h2>
      <p>درخواست بازنشانی رمز عبور برای حساب پرهون شما دریافت شد.</p>
      <p style="margin: 24px 0;">
        <a href="${url}" style="background:#dc2626;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;">
          بازنشانی رمز عبور
        </a>
      </p>
      <p>یا لینک زیر را در مرورگر باز کنید:</p>
      <p style="word-break: break-all; color: #dc2626;">${url}</p>
      <p>این لینک تا ۱ ساعت معتبر است.</p>
      <hr style="margin: 24px 0; border: none; border-top: 1px solid #e5e7eb;" />
      <p style="color: #6b7280; font-size: 14px;">اگر شما درخواستی نداده‌اید، این ایمیل را نادیده بگیرید.</p>
    </div>
  `;
}
