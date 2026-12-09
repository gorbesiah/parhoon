"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";

interface MenuItem {
  label: string;
  href: string;
}

const menuItems: MenuItem[] = [
  { label: "خانه", href: "/" },
  { label: "شرکت‌ها", href: "/ranking" },
  { label: "تجربه‌ها", href: "/reviews" },
  { label: "درباره ما", href: "/about" },
  { label: "قوانین", href: "/about#rules" },
];

export default function MainMenu() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* دکمه منو */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed right-6 top-6 z-50 flex items-center gap-2 rounded-none border border-[color:var(--ink)] bg-transparent px-4 py-2 font-vazirmatn text-sm font-bold text-[color:var(--ink)] transition-colors hover:bg-[color:var(--ink)] hover:text-[color:var(--bg)] md:right-8 md:top-8"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <div className="h-3 w-3 bg-[color:var(--ink)]" />
        <span className="text-xs tracking-wider">MENU</span>
      </motion.button>

      {/* منوی کامل */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-[150] bg-black/40 backdrop-blur-sm"
              onClick={() => setIsOpen(false)}
            />

            {/* منوی اصلی */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 z-[160] w-full max-w-md bg-[color:var(--bg)] shadow-2xl md:max-w-lg"
            >
              {/* نویز */}
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.02]"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' /%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' /%3E%3C/svg%3E")`,
                  backgroundRepeat: 'repeat',
                }}
              />

              <div className="relative flex h-full flex-col p-8 md:p-12">
                {/* دکمه بستن */}
                <button
                  onClick={() => setIsOpen(false)}
                  className="absolute right-8 top-8 flex h-10 w-10 items-center justify-center border border-[color:var(--ink)] text-2xl text-[color:var(--ink)] transition-colors hover:bg-[color:var(--ink)] hover:text-[color:var(--bg)]"
                >
                  ×
                </button>

                {/* برند */}
                <div className="mb-16 mt-12">
                  <div className="font-vazirmatn text-3xl font-black text-[color:var(--ink)]">
                    چینه
                  </div>
                  <div className="mt-2 h-[2px] w-12 bg-[color:var(--red)]" />
                </div>

                {/* آیتم‌های منو */}
                <nav className="flex-1">
                  <ul className="space-y-2">
                    {menuItems.map((item, index) => (
                      <motion.li
                        key={item.href}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          delay: 0.1 + index * 0.05,
                          duration: 0.4,
                        }}
                      >
                        <Link
                          href={item.href}
                          onClick={() => setIsOpen(false)}
                          className="group block border-b border-[color:var(--line)] py-4 font-vazirmatn text-2xl font-bold text-[color:var(--ink)] transition-colors hover:text-[color:var(--redtxt)] md:text-3xl"
                        >
                          <span className="inline-block transition-transform group-hover:translate-x-2">
                            {item.label}
                          </span>
                        </Link>
                      </motion.li>
                    ))}
                  </ul>
                </nav>

                {/* اطلاعات تماس */}
                <div className="mt-8 space-y-2 border-t border-[color:var(--line)] pt-6">
                  <a
                    href="https://t.me/chineh_app"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="block text-sm text-[color:var(--sub)] underline transition-colors hover:text-[color:var(--redtxt)]"
                  >
                    تلگرام
                  </a>
                  <a
                    href="mailto:hello@chineh.example"
                    className="block text-sm text-[color:var(--sub)] underline transition-colors hover:text-[color:var(--redtxt)]"
                  >
                    ایمیل
                  </a>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
