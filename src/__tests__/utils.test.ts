import { describe, it, expect } from "vitest";
import { toPersianDigits, toPersianNumber } from "@/lib/utils";

describe("toPersianDigits", () => {
  it("converts ASCII digits to Persian digits", () => {
    expect(toPersianDigits(1405)).toBe("۱۴۰۵");
    expect(toPersianDigits("امتیاز 4.7")).toBe("امتیاز ۴.۷");
  });

  it("keeps zero and negative signs", () => {
    expect(toPersianDigits(0)).toBe("۰");
    expect(toPersianDigits(-12)).toBe("-۱۲");
  });

  it("returns an empty string for null and undefined", () => {
    expect(toPersianDigits(null)).toBe("");
    expect(toPersianDigits(undefined)).toBe("");
  });

  it("leaves non-digit text untouched", () => {
    expect(toPersianDigits("")).toBe("");
    expect(toPersianDigits("شرکت نسل")).toBe("شرکت نسل");
  });
});

describe("toPersianNumber", () => {
  it("pads with zeros when requested", () => {
    expect(toPersianNumber(7, 2)).toBe("۰۷");
    expect(toPersianNumber(12, 2)).toBe("۱۲");
  });

  it("keeps the sign of negative numbers", () => {
    expect(toPersianNumber(-3)).toBe("-۳");
  });

  it("returns an empty string for non finite values", () => {
    expect(toPersianNumber(NaN)).toBe("");
    expect(toPersianNumber(Infinity)).toBe("");
  });
});
