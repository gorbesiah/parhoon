"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import IntroScreen from "@/components/IntroScreen";

const STORAGE_KEY = "chineh-intro-seen";
/** مسافت اسکرولی که طی آن تیتر هیرو کاملاً محو و بالا می‌رود (px) */
const TITLE_FADE_RANGE = 520;
/** تیتر دوخطی لندینگ — در اینترو و هیرو مشترک است */
const HERO_TITLE = ["تجربهٔ واقعی کار،", "از زبان کسانی که آنجا کار کرده‌اند"];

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
 * پوستهٔ لندینگ v3 (گرید/جیومتریک):
 *  - اینترو کوتاه (فقط عنوان) که خودش بسته می‌شود.
 *  - هیرو تمام‌صفحه با نقش شبکه، دایره/مربع سیاه و تیتر دوخطی.
 *  - با اسکرول native، تیتر محو و بالا می‌رود و بخش نوار عمودی شرکت‌ها وارد می‌شود.
 *  - prefers-reduced-motion: همه‌چیز فوری.
 */
export default function LandingShell({ children }: LandingShellProps) {
  const [dismissed, setDismissed] = useState(false);
  /**
   * وضعیت mount: اینترو فقط روی کلاینت رندر می‌شود (سرور: false) تا HTML
   * هیدریشن‌شده با کلاینت یکسان بماند و mismatch ندهد.
   * در فاز هیدریشن از getServerSnapshot استفاده می‌شود، بعد به کلاینت می‌رود.
   */
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const seen = useSyncExternalStore(noopSubscribe, readSeen, () => true);
  const showIntro = mounted && !dismissed && !seen;
  const reduced = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);

  const enter = useCallback(() => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // بی‌اهمیت
    }
  }, []);

  // اسکرول لینک‌شده: با اسکرول native، تیتر هیرو به‌آرامی محو و بالا می‌رود.
  // (اسکرول native دست‌نخورده می‌ماند؛ فقط مقدار خوانده و اعمال می‌شود.)
  const [scrollY, setScrollY] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrollY(window.scrollY);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const progress = Math.min(1, Math.max(0, scrollY / TITLE_FADE_RANGE));
  const titleOpacity = reduced ? 1 : 1 - progress;
  const titleY = reduced ? 0 : -120 * progress;

  return (
    <>
      <AnimatePresence>
        {showIntro && <IntroScreen key="intro" onEnter={enter} title={HERO_TITLE} />}
      </AnimatePresence>

      <div className="landing-page">
        <section ref={heroRef} className="landing-hero" aria-labelledby="landing-title">
          <span className="landing-shape landing-shape--circle" aria-hidden="true" />
          <span className="landing-shape landing-shape--square" aria-hidden="true" />

          <motion.h1
            id="landing-title"
            className="landing-title"
            /* استایل همیشه رندر می‌شود (حتی در reduced-motion) تا HTML سرور و
               کلاینت یکسان بماند و هیدریشن mismatch ندهد */
            style={{
              opacity: reduced ? 1 : titleOpacity,
              transform: reduced ? "translateY(0px)" : `translateY(${titleY}px)`,
            }}
          >
            <span className="block">{HERO_TITLE[0]}</span>
            <span className="block">{HERO_TITLE[1]}</span>
            <span className="landing-title-rule" aria-hidden="true" />
          </motion.h1>

          <div className="landing-hero-footer">
            <a
              className="landing-footer-link"
              href="https://t.me/chineh_app"
              target="_blank"
              rel="noreferrer noopener"
            >
              تلگرام
            </a>
            <a
              className="landing-footer-link"
              href="mailto:hello@chineh.example"
              title="نشانی نمونه"
            >
              ایمیل
            </a>
          </div>
        </section>

        {children}
      </div>
    </>
  );
}
