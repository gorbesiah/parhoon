"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import UserNav from "./UserNav";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getUserData() {
  const userId = await getSession();
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: { displayName: true, email: true, role: true },
  });
}

export default function Header() {
  const [user, setUser] = useState<{
    displayName?: string | null;
    email: string;
    role: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const data = await getUserData();
      if (!mounted) return;
      setUser(data);
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("chineh-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const shouldDark = saved === "dark" || (!saved && prefersDark);
    if (shouldDark) {
      document.body.classList.add("dark");
      setDark(true);
    }
  }, []);

  function toggleTheme() {
    const next = !dark;
    document.body.classList.toggle("dark", next);
    setDark(next);
    localStorage.setItem("chineh-theme", next ? "dark" : "light");
  }

  if (loading) {
    return (
      <header className="border-b border-line sticky top-0 z-50 bg-paper">
        <div className="max-w-[1320px] mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="brandmark" aria-hidden="true" />
            <span className="text-ink font-black text-[27px] tracking-[-2px] font-vazirmatn">
              چینه
            </span>
          </div>
          <div className="h-6 w-px bg-line mx-4" />
          <div className="flex items-center gap-3">
            <button
              className="theme-toggle"
              aria-label="تغییر حالت رنگی"
              onClick={toggleTheme}
            >
              ◐
            </button>
            <button className="top-action">ثبت تجربه +</button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="border-b border-line sticky top-0 z-50 bg-paper">
      <div className="max-w-[1320px] mx-auto px-4 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="brandmark" aria-hidden="true" />
          <Link
            href="/"
            className="text-ink font-black text-[27px] tracking-[-2px] font-vazirmatn"
          >
            چینه
          </Link>
        </div>
        <nav className="flex items-center gap-8 text-[13px] font-semibold font-vazirmatn">
          <Link
            href="/"
            className="text-muted opacity-72 hover:opacity-100 transition-colors"
          >
            خانه
          </Link>
          <Link
            href="/ranking"
            className="text-muted opacity-72 hover:opacity-100 transition-colors"
          >
            شرکت‌ها
          </Link>
          <Link
            href="/reviews"
            className="text-muted opacity-72 hover:opacity-100 transition-colors"
          >
            تجربه‌ها
          </Link>
          <UserNav user={user} />
        </nav>
        <div className="header-actions flex items-center gap-3">
          <button
            className="theme-toggle"
            aria-label="تغییر حالت رنگی"
            onClick={toggleTheme}
          >
            {dark ? "☼" : "◐"}
          </button>
          <button className="top-action">ثبت تجربه +</button>
        </div>
      </div>
    </header>
  );
}
