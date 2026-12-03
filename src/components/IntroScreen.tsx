"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

interface IntroScreenProps {
  onEnter: () => void;
  /** خطوط تیتر بزرگ (همان تیتر هیرو) */
  title: string[];
}

/**
 * اینترو — فقط عنوان (بدون دکمه، بدون زیرعنوان، بدون المان اضافه).
 * خودش بعد از مدت کوتاهی می‌بندد؛ با اسکرول/کلیک/کلید هم زودتر می‌رود.
 * prefers-reduced-motion: بدون انیمیشن و بسته‌شدن فوری.
 */
export default function IntroScreen({ onEnter, title }: IntroScreenProps) {
  const reduced = useReducedMotion();
  const [leaving, setLeaving] = useState(false);

  function enter() {
    setLeaving(true);
    window.setTimeout(onEnter, reduced ? 0 : 220);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLeaving(true);
      window.setTimeout(onEnter, reduced ? 0 : 220);
    }, reduced ? 0 : 900);

    function onKey(event: KeyboardEvent) {
      if (event.key === "Enter" || event.key === " " || event.key === "Escape") {
        event.preventDefault();
        enter();
      }
    }
    function onPointer() {
      enter();
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, onEnter]);

  return (
    <motion.div
      className="landing-intro fixed inset-0 z-[120] flex items-center justify-center"
      initial={false}
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
      aria-label="مقدمهٔ چینه"
    >
      <motion.div
        className="landing-intro-title"
        initial={reduced ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        {title.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
        <span className="landing-title-rule" aria-hidden="true" />
      </motion.div>
    </motion.div>
  );
}
