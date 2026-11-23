import { decodeJwt } from "jose";
import { REFRESH_TTL } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * ابطال نشست‌ها (Session Revocation).
 *
 * refresh tokenها stateless هستند، پس نمی‌توان آن‌ها را در دیتابیس پاک کرد.
 * راه‌حل: برای هر کاربر یک «مهر ابطال» نگه می‌داریم؛ هر توکنی که پیش از آن
 * مهر صادر شده باشد هنگام refresh رد می‌شود.
 *
 * محدودیت پذیرفته‌شده: access token (۱۵ دقیقه) تا انقضای خودش معتبر می‌ماند.
 */

/**
 * زمان صدور یک توکن بر حسب ثانیه.
 * از claim `iat` استفاده می‌کند و در نبود آن از `exp - REFRESH_TTL`
 * (توکن‌های این پروژه با `setExpirationTime` نسبت به زمان حال ساخته می‌شوند).
 * توکن پیش از فراخوانی باید با `verifyToken` اعتبارسنجی شده باشد.
 */
export function getTokenIssuedAt(token: string): number | null {
  try {
    const payload = decodeJwt(token);
    if (typeof payload.iat === "number") return payload.iat;
    if (typeof payload.exp === "number") return payload.exp - REFRESH_TTL;
    return null;
  } catch {
    return null;
  }
}

/**
 * آیا این توکن پیش از مهر ابطال صادر شده است؟
 * ناتوانی در تشخیص زمان صدور ⇒ ابطال (fail-closed).
 */
export function isSessionRevoked(
  tokenIssuedAtSeconds: number | null,
  revokedAt: Date | null | undefined,
): boolean {
  if (!revokedAt) return false;
  if (tokenIssuedAtSeconds === null) return true;
  return tokenIssuedAtSeconds * 1000 < revokedAt.getTime();
}

/** ثبت یا به‌روزرسانی مهر ابطال نشست‌های کاربر (هنگام تغییر/بازنشانی رمز) */
export async function revokeUserSessions(userId: string): Promise<void> {
  const revokedAt = new Date();
  await prisma.sessionRevocation.upsert({
    where: { userId },
    create: { userId, revokedAt },
    update: { revokedAt },
  });
}

/** خواندن مهر ابطال کاربر؛ null یعنی نشستی ابطال نشده است */
export async function getUserRevokedAt(userId: string): Promise<Date | null> {
  const record = await prisma.sessionRevocation.findUnique({ where: { userId } });
  return record?.revokedAt ?? null;
}

/** بررسی کامل: آیا این refresh token باید رد شود؟ */
export async function isRefreshTokenRevoked(
  token: string,
  userId: string,
): Promise<boolean> {
  const revokedAt = await getUserRevokedAt(userId);
  if (!revokedAt) return false;
  return isSessionRevoked(getTokenIssuedAt(token), revokedAt);
}

/** ابطال یک refresh token در لیست سیاه (ثبت تکراری خطا نیست) */
export async function blacklistRefreshToken(
  token: string,
  userId: string,
): Promise<void> {
  try {
    await prisma.refreshTokenBlacklist.create({
      data: {
        userId,
        token,
        expiresAt: new Date(Date.now() + REFRESH_TTL * 1000),
      },
    });
  } catch (error) {
    // P2002 = ثبت تکراری؛ مثلاً دو تب که هم‌زمان refresh می‌کنند.
    if ((error as { code?: string }).code !== "P2002") throw error;
  }
}