import type { NextConfig } from "next";

/**
 * هدرهای امنیتی پایه.
 *
 * CSP به‌صورت `unsafe-inline` برای `script-src` لازم است چون Next.js
 * اسکریپت‌های bootstrap و استایل‌های inlined تولید می‌کند؛
 * هدرهای سخت‌گیرانه‌تر (nonce-based) نیازمند middleware و تغییر معماری رندر است
 * و در این مرحله ریسک شکست صفحه را دارد.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      "upgrade-insecure-requests",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // نشانگر توسعهٔ Next گوشهٔ پایین‌چپ را می‌پوشاند (دکمهٔ «ورود» لودر)؛ خاموش در dev
  devIndicators: false,
  // اجازهٔ دسترسی به dev resources از 127.0.0.1 (و localhost) — بدون این، HMR قطع می‌شود
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
