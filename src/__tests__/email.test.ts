import { describe, it, expect } from "vitest";
import {
  buildResetPasswordHtml,
  buildResetPasswordUrl,
  buildVerifyEmailHtml,
} from "@/lib/email";

describe("email template escaping", () => {
  it("escapes html in display name", () => {
    const html = buildResetPasswordHtml("http://localhost/reset?token=abc", '<img src=x onerror="alert(1)">');
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x");
  });

  it("escapes html in verify email template", () => {
    const html = buildVerifyEmailHtml("http://localhost/verify?token=abc", "<b>name</b>");
    expect(html).not.toContain("<b>name</b>");
    expect(html).toContain("&lt;b&gt;name&lt;/b&gt;");
  });

  it("builds an encoded reset link", () => {
    expect(buildResetPasswordUrl("a b")).toContain("/reset-password?token=a%20b");
    expect(buildResetPasswordUrl("x")).toContain("/reset-password?token=x");
  });
});
