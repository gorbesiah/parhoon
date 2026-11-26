export function getTagLabel(tag: string) {
  const tags: Record<string, string> = {
    interview: "تجربه مصاحبه",
    work: "تجربه همکاری",
    rumor: "شنیده‌ها",
    other: "سایر",
  };
  return tags[tag] || tag;
}

export function getRoleLabel(role: string) {
  const roles: Record<string, string> = {
    user: "کاربر",
    employer: "کارفرما",
    moderator: "ناظر",
    admin: "مدیر",
  };
  return roles[role] || role;
}

export function formatDate(date: Date | string | null) {
  if (!date) return null;
  const value = new Date(date);
  try {
    return value.toLocaleDateString("fa-IR");
  } catch {
    // Very old browsers may not know the Persian locale
    return value.toLocaleDateString();
  }
}

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/**
 * Converts every ASCII digit in the given value to its Persian equivalent.
 * Accepts numbers and strings so it can be used for counts, ratings and labels.
 */
export function toPersianDigits(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/**
 * Persian digits with optional zero padding, e.g. toPersianNumber(7, 2) -> "۰۷".
 */
export function toPersianNumber(value: number, padLength = 0): string {
  if (!Number.isFinite(value)) return "";
  const raw = String(Math.abs(value)).padStart(padLength, "0");
  const sign = value < 0 ? "-" : "";
  return sign + toPersianDigits(raw);
}