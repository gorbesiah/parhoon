"use client";

import { type ReactNode, useCallback, useState, useSyncExternalStore } from "react";
import { AnimatePresence } from "motion/react";
import IntroScreen from "@/components/IntroScreen";

const STORAGE_KEY = "chineh-intro-seen";

function noopSubscribe() {
  return () => {};
}

function readSeen(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    // حافظه در دسترس نیست؛ اینترو را تکرار نکن
    return true;
  }
}

interface LandingShellProps {
  children: ReactNode;
}

/**
 * پوستهٔ لندینگ: اینترو تایپوگرافیک فقط در اولین بازدید هر نشست نمایش داده می‌شود.
 * محتوای اصلی همیشه در HTML رندر می‌شود (قابل ایندکس و بدون جاوااسکریپت هم قابل خواندن).
 */
export default function LandingShell({ children }: LandingShellProps) {
  const [dismissed, setDismissed] = useState(false);
  const seen = useSyncExternalStore(noopSubscribe, readSeen, () => true);
  const showIntro = !dismissed && !seen;

  const enter = useCallback(() => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // بی‌اهمیت
    }
  }, []);

  return (
    <>
      <AnimatePresence>{showIntro && <IntroScreen key="intro" onEnter={enter} />}</AnimatePresence>
      {children}
    </>
  );
}
