"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

export interface LandingListItem {
  id: string;
  /** نشانی یکتای دفتر — مسیر صفحهٔ دفتر */
  slug?: string;
  name: string;
  /** تعداد تجربه‌ها — برای آمار و شمارنده */
  count?: number;
  /** امتیاز کلی از ۵ یا null */
  score?: number | null;
  /** دادهٔ نمایشی/تأییدنشده — برچسب «دادهٔ نمونه» */
  isSample?: boolean;
}

interface LandingListProps {
  items: LandingListItem[];
  /** ورود به صفحهٔ دفتر (کلیک روی آیتم فعال یا Enter) — با slug یا id */
  onOpen: (slug: string) => void;
  /** موقعیت فعال (شمارهٔ پله) — کنترل‌شده از والد */
  pos: number;
  /** اعلام تغییر پله به والد (برای شمارنده و آمار) */
  onPosChange: (pos: number) => void;
}

/** زمان فعلی — بیرون از کامپوننت تا قاعدهٔ خلوص React نقض نشود */
function nowMs() {
  return Date.now();
}

/** فاصلهٔ مجاز سوایپ برای یک پله (px) */
const SWIPE_STEP = 34;
/** اینرسی تاچ نادیده گرفته می‌شود تا وقتی فاصلهٔ رویدادها > ۱۴۰ms باشد */
const INERTIA_GAP = 140;
/** و حداقل ۴۲۰ms از آخرین پله گذشته باشد */
const STEP_COOLDOWN = 420;

/** الگوی کنتراست: opacity برای فاصلهٔ ۰ تا ۴ از مرکز؛ دورتر از ۴ پنهان */
const OPACITY_LADDER = [1, 0.4, 0.2, 0.1, 0.06];
/** فقط آیتم مرکز بزرگ است؛ بقیه اندازهٔ ثابت ۰٫۸۲ دارند */
const FAR_SCALE = 0.82;

/**
 * فهرست دفترها (HANDOFF §۴ «فهرست دفترها»):
 * - اسکرول آزاد ممنوع؛ هر چرخش چرخ یا هر سوایپ ≥ ۳۴px = یک پله.
 * - آیتم‌ها ارتفاع ثابت دارند و آیتم فعال همیشه در مرکز عمودی است.
 * - لوپ بی‌نهایت با سه کپی از فهرست و پرش بی‌صدا ±N پس از پایان ترنزیشن.
 */
export default function LandingList({ items, onOpen, pos, onPosChange }: LandingListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const posRef = useRef(pos);
  const lastStepAt = useRef(0);
  const lastEventAt = useRef(0);
  const touchY = useRef<number | null>(null);

  const total = items.length;
  const looped = total > 0 ? [...items, ...items, ...items] : [];

  // همگام‌سازی ref با prop
  useEffect(() => {
    posRef.current = pos;
  }, [pos]);

  /**
   * هیچ متنی نباید از ستون خودش بیرون بزند: عرض طبیعی هر نام سنجیده و
   * در صورت لزوم کوچک می‌شود (همان رفتار fitItems در فایل طراحی).
   */
  const fitItems = useCallback(() => {
    const ul = listRef.current;
    if (!ul) return;
    const cs = getComputedStyle(ul);
    const avail =
      ul.clientWidth - parseFloat(cs.paddingRight) - parseFloat(cs.paddingLeft);
    if (!(avail > 0)) return;
    ul.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
      b.style.setProperty("--lnd-fit", "1");
      const prevWidth = b.style.width;
      const prevMax = b.style.maxWidth;
      b.style.width = "max-content";
      b.style.maxWidth = "none";
      const natural = b.scrollWidth;
      b.style.width = prevWidth;
      b.style.maxWidth = prevMax;
      const fit = natural > avail ? Math.max(0.42, avail / natural) : 1;
      b.style.setProperty("--lnd-fit", fit.toFixed(3));
    });
  }, []);

  // اندازه‌گیری پس از رندر، پس از بارگذاری فونت‌ها و هنگام تغییر اندازه
  useLayoutEffect(() => {
    fitItems();
    const t = window.setTimeout(fitItems, 300);
    if (document.fonts?.ready) {
      document.fonts.ready.then(fitItems).catch(() => undefined);
    }
    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(fitItems, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
  }, [fitItems, total]);

  const clampPos = useCallback(
    (value: number) => {
      if (total === 0) return 0;
      // موقعیت همیشه بین N و 2N-1 نگه داشته می‌شود
      if (value < total) return value + total;
      if (value >= total * 2) return value - total;
      return value;
    },
    [total],
  );

  /** یک پله جلو/عقب */
  const step = useCallback(
    (delta: number) => {
      const now = nowMs();
      // اینرسی تاچ نادیده گرفته می‌شود
      if (now - lastEventAt.current < INERTIA_GAP) return;
      // کوoldown بین پله‌ها
      if (now - lastStepAt.current < STEP_COOLDOWN) return;
      lastEventAt.current = now;
      lastStepAt.current = now;

      const next = clampPos(posRef.current + delta);
      posRef.current = next;
      onPosChange(next);
      haptic();
    },
    [clampPos, onPosChange],
  );

  /** پرش بی‌صدا: پس از پایان ترنزیشن، اگر از محدودهٔ مرکزی خارج شدیم جابه‌جا می‌شویم */
  useEffect(() => {
    const ul = listRef.current;
    if (!ul) return;
    const listEl = ul;
    function onTransitionEnd(e: TransitionEvent) {
      if (e.target !== listEl) return;
      const current = posRef.current;
      if (total === 0) return;
      let next = current;
      if (current < total) next = current + total;
      else if (current >= total * 2) next = current - total;
      if (next !== current) {
        listEl.classList.add("lnd-snap");
        posRef.current = next;
        onPosChange(next);
        // دو فریم بعد، کلاس snap برداشته شود تا ترنزیشن بعدی دوباره اجرا شود
        requestAnimationFrame(() => {
          requestAnimationFrame(() => listEl.classList.remove("lnd-snap"));
        });
      }
    }
    ul.addEventListener("transitionend", onTransitionEnd);
    return () => ul.removeEventListener("transitionend", onTransitionEnd);
  }, [total, onPosChange]);

  /** چرخ ماوس */
  useEffect(() => {
    const el = listRef.current?.parentElement;
    if (!el) return;
    function onWheel(e: WheelEvent) {
      if (total === 0) return;
      // اسکرول آزاد ممنوع است — فقط یک پله
      e.preventDefault();
      const dir = e.deltaY > 0 ? 1 : -1;
      step(dir);
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [step, total]);

  /** سوایپ عمودی */
  useEffect(() => {
    const el = listRef.current?.parentElement;
    if (!el) return;
    function onTouchStart(e: TouchEvent) {
      touchY.current = e.touches[0]?.clientY ?? null;
      lastEventAt.current = 0;
    }
    function onTouchMove(e: TouchEvent) {
      if (touchY.current === null) return;
      const y = e.touches[0]?.clientY ?? touchY.current;
      const dy = touchY.current - y;
      if (Math.abs(dy) >= SWIPE_STEP) {
        const dir = dy > 0 ? 1 : -1;
        touchY.current = y;
        step(dir);
      }
      e.preventDefault();
    }
    function onTouchEnd() {
      touchY.current = null;
    }
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [step]);

  /** کلیدهای ↑/↓ */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (total === 0) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowRight") {
        e.preventDefault();
        step(-1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, total]);

  function activeIndex() {
    if (total === 0) return 0;
    return ((posRef.current % total) + total) % total;
  }

  function handleItemClick(index: number) {
    const real = index % total;
    if (real === activeIndex()) {
      // کلیک روی آیتم فعال = ورود به دفتر
      onOpen(items[real].slug ?? items[real].id);
      return;
    }
    // کلیک روی آیتم غیرفعال = رفتن به آن
    const now = nowMs();
    lastEventAt.current = now;
    lastStepAt.current = now;
    const next = clampPos(real);
    posRef.current = next;
    onPosChange(next);
    haptic();
  }

  function handleKeyDown(e: React.KeyboardEvent, index: number) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const real = index % total;
      if (real === activeIndex()) onOpen(items[real].slug ?? items[real].id);
      else handleItemClick(index);
    }
  }

  return (
    <div className="lnd-sel">
      <ul
        ref={listRef}
        aria-label="فهرست دفترها"
        style={{ ["--lnd-pos" as string]: String(pos) }}
      >
        {looped.map((item, index) => {
          const real = index % total;
          // فاصله از مرکز: چون فهرست با translateY جابه‌جا می‌شود، آیتمِ
          // هم‌اندیسِ موقعیت فعال دقیقاً در مرکز است.
          const distance = Math.abs(index - pos);
          const isActive = distance === 0;
          const visible = distance <= OPACITY_LADDER.length - 1;
          const opacity = visible
            ? OPACITY_LADDER[distance]
            : 0;
          const scale = isActive ? 1 : FAR_SCALE;
          return (
            <li
              key={`${item.id}-${index}`}
              className={isActive ? "lnd-on" : undefined}
              aria-hidden={!visible || undefined}
              style={{
                ["--lnd-o" as string]: String(opacity),
                ["--lnd-sc" as string]: String(scale),
                ["--lnd-s" as string]: String(real),
              }}
              aria-current={isActive ? "true" : undefined}
            >
              <button
                type="button"
                tabIndex={isActive ? 0 : -1}
                onClick={() => handleItemClick(index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                aria-label={item.name}
              >
                {item.name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** بازخورد لمسی — فقط اندروید، بدون خطا در iOS */
function haptic() {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(8);
    }
  } catch {
    // بی‌اهمیت
  }
}
