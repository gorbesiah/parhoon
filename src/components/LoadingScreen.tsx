"use client";

import { useState } from "react";
import { motion } from "motion/react";

interface LoadingScreenProps {
  onEnter: () => void;
}

/**
 * صفحه لودینگ جذاب با دکمه ورود
 * متناسب با ظاهر گرافیکی پروژه
 */
export default function LoadingScreen({ onEnter }: LoadingScreenProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  // شبیه‌سازی لود شدن
  useState(() => {
    const timer = setTimeout(() => setIsLoaded(true), 1200);
    return () => clearTimeout(timer);
  });

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-[color:var(--bg)]"
      initial={false}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* نویز بک‌گراند */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' /%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' /%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-12">
        {/* لوگو / برند */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center gap-4"
        >
          <div className="font-vazirmatn text-[48px] font-black text-[color:var(--ink)] md:text-[64px]">
            چینه
          </div>
          <div className="h-[3px] w-16 bg-[color:var(--red)]" />
        </motion.div>

        {/* دکمه ورود */}
        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{
            opacity: isLoaded ? 1 : 0.3,
            scale: isLoaded ? 1 : 0.95
          }}
          whileHover={isLoaded ? { scale: 1.05 } : {}}
          whileTap={isLoaded ? { scale: 0.98 } : {}}
          transition={{ duration: 0.3 }}
          onClick={onEnter}
          disabled={!isLoaded}
          className="relative overflow-hidden rounded-none border-2 border-[color:var(--ink)] bg-transparent px-12 py-4 font-vazirmatn text-[16px] font-bold text-[color:var(--ink)] transition-colors hover:bg-[color:var(--ink)] hover:text-[color:var(--bg)] disabled:cursor-not-allowed disabled:opacity-30"
        >
          <span className="relative z-10">
            {isLoaded ? "ورود" : "در حال بارگذاری..."}
          </span>
        </motion.button>

        {/* اندیکیتور لود */}
        {!isLoaded && (
          <motion.div
            className="flex gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="h-2 w-2 rounded-full bg-[color:var(--red)]"
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.4, 1, 0.4],
                }}
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  delay: i * 0.2,
                }}
              />
            ))}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
