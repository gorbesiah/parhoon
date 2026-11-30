"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

interface IntroScreenProps {
  onEnter: () => void;
}

/**
 * اینترو — Option B طبق Design Brief §9:
 * ورود تایپوگرافیک «چینه / CHINEH» بدون لوگو، با دکمهٔ ورود صریح و در دسترس.
 * prefers-reduced-motion: بدون انیمیشن و رسیدن فوری به دکمهٔ ورود.
 */
export default function IntroScreen({ onEnter }: IntroScreenProps) {
  const reduced = useReducedMotion();
  const [leaving, setLeaving] = useState(false);

  function enter() {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(onEnter, reduced ? 0 : 220);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        enter();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const words = ["چینه", "CHINEH"];

  return (
    <motion.div
      className="intro-screen fixed inset-0 z-[120] flex flex-col items-center justify-center gap-8 px-6"
      initial={false}
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
      aria-label="مقدمهٔ چینه"
    >
      <div className="flex flex-col items-center gap-3">
        {words.map((word, index) => (
          <span key={word} className="overflow-hidden py-1">
            <motion.span
              className={`block text-[clamp(40px,9vw,86px)] leading-[1.1] tracking-[-0.03em] ${
                index === 0 ? "font-vazirmatn font-black" : "text-[clamp(13px,2.4vw,18px)] tracking-[0.42em] text-white/60"
              }`}
              initial={reduced ? false : { y: "110%" }}
              animate={{ y: 0 }}
              transition={{
                duration: reduced ? 0 : 0.7,
                delay: reduced ? 0 : index * 0.12,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {word}
            </motion.span>
          </span>
        ))}
      </div>

      <motion.span
        aria-hidden="true"
        className="block h-[2px] w-[72px] bg-accent"
        initial={reduced ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : 0.3, ease: "easeOut" }}
      />

      <motion.p
        className="max-w-[34rem] text-center text-[13px] leading-[2] text-white/70"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduced ? 0 : 0.5, delay: reduced ? 0 : 0.42 }}
      >
        تجربهٔ واقعی کار در شرکت‌ها را از زبان کسانی بخوان که آنجا کار کرده‌اند.
      </motion.p>

      <motion.button
        type="button"
        onClick={enter}
        className="mt-2 inline-flex min-h-[48px] items-center justify-center border border-white/35 px-8 text-[13px] font-bold text-white transition-colors duration-200 hover:border-accent-solid hover:bg-accent-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.5 }}
      >
        ورود
      </motion.button>
    </motion.div>
  );
}
