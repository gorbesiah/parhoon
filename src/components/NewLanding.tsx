"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LandingLoader from "./landing/LandingLoader";
import LandingFrame from "./landing/LandingFrame";
import type { LandingListItem } from "./landing/LandingList";

interface NewLandingProps {
  /** دفترها از دیتابیس واقعی — نام DB نمایش داده می‌شود */
  items: LandingListItem[];
}

const STORAGE_KEY = "chineh-loading-seen";
/** کلاسی که فقط در همین صفحه، اسکرول کل صفحه را قفل می‌کند */
const LOCK_CLASS = "landing-home";
/** نشانهٔ «لودر دیده شده» — نمایش لودر و انیمیشن ورود را خاموش می‌کند */
const SEEN_CLASS = "landing-seen";

export default function NewLanding({ items }: NewLandingProps) {
  const router = useRouter();
  const [entered, setEntered] = useState(false);

  // قفل اسکرول فقط تا وقتی این صفحه باز است؛ با رفتن به مسیرهای دیگر برداشته می‌شود.
  // بازدید دوم در همین نشست (ریلود یا بازگشت از مسیر دیگر) نباید لودر را تکرار کند.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add(LOCK_CLASS);
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
        root.classList.add(SEEN_CLASS);
      }
    } catch {
      root.classList.add(SEEN_CLASS);
    }
    return () => {
      root.classList.remove(LOCK_CLASS);
      root.classList.remove(SEEN_CLASS);
    };
  }, []);

  const handleEnter = useCallback(() => {
    // فریم هم‌زمان با خروج لودر ظاهر می‌شود
    setEntered(true);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // بی‌اهمیت
    }
    // پس از پایان اسلاید لودر، لودر از جریان رندر خارج می‌شود
    window.setTimeout(() => {
      document.documentElement.classList.add(SEEN_CLASS);
    }, 900);
  }, []);

  /** ورود به صفحهٔ دفتر */
  const handleOpen = useCallback(
    (slug: string) => {
      router.push(`/notebook/${slug}`);
    },
    [router],
  );

  return (
    <>
      {/* پیش از paint: اگر لودر قبلاً دیده شده، بدون پرش پنهانش کن. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(sessionStorage.getItem("${STORAGE_KEY}")==="1")document.documentElement.classList.add("${SEEN_CLASS}")}catch(e){}`,
        }}
      />
      <LandingLoader onEnter={handleEnter} />
      <LandingFrame items={items} onOpen={handleOpen} entered={entered} />
    </>
  );
}
