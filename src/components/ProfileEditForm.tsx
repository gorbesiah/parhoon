"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface ProfileEditFormProps {
  initialDisplayName: string;
  initialPhone: string;
}

export default function ProfileEditForm({
  initialDisplayName,
  initialPhone,
}: ProfileEditFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [phone, setPhone] = useState(initialPhone);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [profileStatus, setProfileStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [csrfToken, setCsrfToken] = useState<string | null>(null);

  // دریافت توکن CSRF هنگام mount (double-submit cookie)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/csrf", { credentials: "same-origin" });
        const data = await res.json();
        if (active && typeof data.token === "string") setCsrfToken(data.token);
      } catch {
        // در صورت خطا، توکن هنگام ارسال دوباره گرفته می‌شود
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function ensureCsrfToken(): Promise<string | null> {
    if (csrfToken) return csrfToken;
    try {
      const res = await fetch("/api/auth/csrf", { credentials: "same-origin" });
      const data = await res.json();
      if (typeof data.token === "string") {
        setCsrfToken(data.token);
        return data.token;
      }
    } catch {
      // خطا در ادامه مدیریت می‌شود
    }
    return null;
  }

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProfileStatus("loading");
    setProfileMessage("");

    const token = await ensureCsrfToken();
    if (!token) {
      setProfileStatus("error");
      setProfileMessage("دریافت توکن امنیتی ناموفق بود. لطفاً صفحه را تازه‌سازی کنید");
      return;
    }

    const formData = new FormData();
    formData.append("displayName", displayName);
    formData.append("phone", phone);

    try {
      const res = await fetch("/api/profile/update", {
        method: "POST",
        headers: { "x-csrf-token": token },
        credentials: "same-origin",
        body: formData,
      });

      const data = await res.json();

      if (data.success) {
        setProfileStatus("success");
        setProfileMessage(data.message || "پروفایل به‌روزرسانی شد");
      } else {
        setProfileStatus("error");
        setProfileMessage(data.error || "خطا در به‌روزرسانی");
      }
    } catch {
      setProfileStatus("error");
      setProfileMessage("خطا در ارتباط با سرور");
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      setPasswordStatus("error");
      setPasswordMessage("تایید رمز جدید مطابقت ندارد");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordStatus("error");
      setPasswordMessage("رمز عبور باید حداقل ۶ کاراکتر باشد");
      return;
    }

    setPasswordStatus("loading");
    setPasswordMessage("");

    const csrf = await ensureCsrfToken();
    if (!csrf) {
      setPasswordStatus("error");
      setPasswordMessage("دریافت توکن امنیتی ناموفق بود. لطفاً صفحه را تازه‌سازی کنید");
      return;
    }

    const formData = new FormData();
    formData.append("currentPassword", currentPassword);
    formData.append("newPassword", newPassword);
    formData.append("confirmNewPassword", confirmNewPassword);

    try {
      const res = await fetch("/api/profile/change-password", {
        method: "POST",
        headers: { "x-csrf-token": csrf },
        credentials: "same-origin",
        body: formData,
      });

      const data = await res.json();

      if (data.success) {
        setPasswordStatus("success");
        setPasswordMessage(data.message || "رمز عبور تغییر کرد");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmNewPassword("");
        setTimeout(() => router.push("/login"), 2000);
      } else {
        setPasswordStatus("error");
        setPasswordMessage(data.error || "خطا در تغییر رمز عبور");
      }
    } catch {
      setPasswordStatus("error");
      setPasswordMessage("خطا در ارتباط با سرور");
    }
  }

  return (
    <main className="min-h-screen bg-paper font-vazirmatn">
      <div className="page-container-content py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-ink mb-2">ویرایش پروفایل</h1>
          <p className="text-muted">تنظیمات حساب کاربری خود را مدیریت کنید</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <section className="bg-white border border-line rounded-[2px] p-6 shadow-sm">
            <h2 className="text-xl font-bold text-ink mb-6">اطلاعات پروفایل</h2>
            <form onSubmit={handleProfileSubmit} className="space-y-5">
              <div>
                <Label htmlFor="profile-displayName" className="text-ink mb-1.5">
                  نام نمایشی
                </Label>
                <Input
                  id="profile-displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="نام نمایشی"
                />
              </div>

              <div>
                <Label htmlFor="profile-phone" className="text-ink mb-1.5">
                  شماره موبایل
                </Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912xxxxxxx"
                />
              </div>

              <div aria-live="polite">
                {profileStatus === "success" && (
                  <div className="text-sm text-olive-deep bg-olive/15 border border-olive/30 rounded-[2px] p-3">
                    {profileMessage}
                  </div>
                )}

                {profileStatus === "error" && (
                  <div className="text-sm text-accent-deep bg-accent/10 border border-accent/30 rounded-[2px] p-3">
                    {profileMessage}
                  </div>
                )}
              </div>

              <Button
                type="submit"
                disabled={profileStatus === "loading"}
                className="w-full hover:bg-accent"
              >
                {profileStatus === "loading" ? "ذخیره..." : "ذخیره تغییرات"}
              </Button>
            </form>
          </section>

          <section className="bg-white border border-line rounded-[2px] p-6 shadow-sm">
            <h2 className="text-xl font-bold text-ink mb-6">تغییر رمز عبور</h2>
            <form onSubmit={handlePasswordSubmit} className="space-y-5">
              <div>
                <Label htmlFor="password-current" className="text-ink mb-1.5">
                  رمز عبور فعلی *
                </Label>
                <Input
                  id="password-current"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  disabled={passwordStatus === "loading" || passwordStatus === "success"}
                  placeholder="رمز عبور فعلی"
                />
              </div>

              <div>
                <Label htmlFor="password-new" className="text-ink mb-1.5">
                  رمز عبور جدید *
                </Label>
                <Input
                  id="password-new"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  disabled={passwordStatus === "loading" || passwordStatus === "success"}
                  minLength={6}
                  placeholder="حداقل ۶ کاراکتر"
                />
              </div>

              <div>
                <Label htmlFor="password-confirm" className="text-ink mb-1.5">
                  تایید رمز عبور جدید *
                </Label>
                <Input
                  id="password-confirm"
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                  disabled={passwordStatus === "loading" || passwordStatus === "success"}
                  minLength={6}
                  placeholder="تکرار رمز عبور جدید"
                />
              </div>

              <div aria-live="polite">
                {passwordStatus === "success" && (
                  <div className="text-sm text-olive-deep bg-olive/15 border border-olive/30 rounded-[2px] p-3">
                    {passwordMessage}
                  </div>
                )}

                {passwordStatus === "error" && (
                  <div className="text-sm text-accent-deep bg-accent/10 border border-accent/30 rounded-[2px] p-3">
                    {passwordMessage}
                  </div>
                )}
              </div>

              <Button
                type="submit"
                disabled={passwordStatus === "loading" || passwordStatus === "success"}
                className="w-full hover:bg-accent"
              >
                {passwordStatus === "loading" ? "تغییر رمز..." : passwordStatus === "success" ? "تغییر کرد - هدایت می‌شوید" : "تغییر رمز عبور"}
              </Button>
            </form>
          </section>
        </div>

        <div className="mt-6 text-center">
          <a href="/profile" className="text-accent-deep hover:underline font-vazirmatn">
            ← بازگشت به پروفایل
          </a>
        </div>
      </div>
    </main>
  );
}
