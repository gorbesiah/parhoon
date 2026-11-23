"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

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
    <main className="min-h-screen bg-gray-50 font-vazirmatn">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-2">ویرایش پروفایل</h1>
          <p className="text-gray-600">تنظیمات حساب کاربری خود را مدیریت کنید</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-6">اطلاعات پروفایل</h2>
            <form onSubmit={handleProfileSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  نام نمایشی
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="نام نمایشی"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  شماره موبایل
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="0912xxxxxxx"
                />
              </div>

              {profileStatus === "success" && (
                <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
                  {profileMessage}
                </div>
              )}

              {profileStatus === "error" && (
                <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {profileMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={profileStatus === "loading"}
                className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {profileStatus === "loading" ? "ذخیره..." : "ذخیره تغییرات"}
              </button>
            </form>
          </section>

          <section className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-6">تغییر رمز عبور</h2>
            <form onSubmit={handlePasswordSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  رمز عبور فعلی *
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  disabled={passwordStatus === "loading" || passwordStatus === "success"}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="رمز عبور فعلی"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  رمز عبور جدید *
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  disabled={passwordStatus === "loading" || passwordStatus === "success"}
                  minLength={6}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="حداقل ۶ کاراکتر"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  تایید رمز عبور جدید *
                </label>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                  disabled={passwordStatus === "loading" || passwordStatus === "success"}
                  minLength={6}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
                  placeholder="تکرار رمز عبور جدید"
                />
              </div>

              {passwordStatus === "success" && (
                <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
                  {passwordMessage}
                </div>
              )}

              {passwordStatus === "error" && (
                <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {passwordMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={passwordStatus === "loading" || passwordStatus === "success"}
                className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {passwordStatus === "loading" ? "تغییر رمز..." : passwordStatus === "success" ? "تغییر کرد - هدایت می‌شوید" : "تغییر رمز عبور"}
              </button>
            </form>
          </section>
        </div>

        <div className="mt-6 text-center">
          <a href="/profile" className="text-blue-600 hover:underline font-vazirmatn">
            ← بازگشت به پروفایل
          </a>
        </div>
      </div>
    </main>
  );
}