"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

interface Company {
  id: string;
  name: string;
}

interface CompanyLoopListProps {
  companies: Company[];
  onSelect: (companyId: string) => void;
}

/**
 * لیست loop شرکت‌ها با اسکرول و haptic feedback
 * در وسط صفحه قرار می‌گیرد
 */
export default function CompanyLoopList({ companies, onSelect }: CompanyLoopListProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const itemHeight = 100; // ارتفاع هر آیتم
  const reduced = useReducedMotion();

  // ایجاد لیست loop (تکرار شرکت‌ها برای loop بی‌نهایت)
  const loopedCompanies = [
    ...companies,
    ...companies,
    ...companies,
  ];

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isScrolling = false;
    let scrollTimeout: NodeJS.Timeout;

    const handleScroll = () => {
      isScrolling = true;
      clearTimeout(scrollTimeout);

      const scrollTop = container.scrollTop;
      const centerPosition = scrollTop + container.clientHeight / 2;
      const newIndex = Math.round(centerPosition / itemHeight);
      const actualIndex = newIndex % companies.length;

      if (actualIndex !== activeIndex) {
        setActiveIndex(actualIndex);

        // Haptic feedback (فقط در موبایل)
        if ('vibrate' in navigator) {
          navigator.vibrate(10);
        }
      }

      // بازگشت به وسط loop برای جلوگیری از رسیدن به انتها
      scrollTimeout = setTimeout(() => {
        isScrolling = false;
        const shouldReset = newIndex < companies.length || newIndex >= companies.length * 2;
        if (shouldReset) {
          const targetScroll = (companies.length + actualIndex) * itemHeight - container.clientHeight / 2;
          container.scrollTo({ top: targetScroll, behavior: 'instant' as ScrollBehavior });
        }
      }, 150);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });

    // تنظیم اولیه اسکرول به وسط
    setTimeout(() => {
      const initialScroll = companies.length * itemHeight - container.clientHeight / 2;
      container.scrollTo({ top: initialScroll, behavior: 'instant' as ScrollBehavior });
    }, 50);

    return () => {
      container.removeEventListener('scroll', handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, [companies.length, activeIndex, itemHeight]);

  const handleClick = (index: number) => {
    const actualIndex = index % companies.length;
    const company = companies[actualIndex];
    onSelect(company.id);
    setActiveIndex(actualIndex);

    // Haptic feedback
    if ('vibrate' in navigator) {
      navigator.vibrate([10, 20, 10]);
    }
  };

  return (
    <div className="company-loop-container">
      <div
        ref={containerRef}
        className="company-loop overflow-y-scroll scrollbar-hide"
        style={{
          scrollSnapType: 'y mandatory',
          scrollBehavior: reduced ? 'auto' : 'smooth',
        }}
      >
        {loopedCompanies.map((company, index) => {
          const actualIndex = index % companies.length;
          const isActive = actualIndex === activeIndex;

          return (
            <motion.div
              key={`${company.id}-${index}`}
              className="company-loop-item"
              data-active={isActive}
              onClick={() => handleClick(index)}
              style={{
                height: `${itemHeight}px`,
                scrollSnapAlign: 'center',
              }}
              initial={false}
              animate={{
                scale: isActive ? 1.15 : 1,
                opacity: isActive ? 1 : 0.35,
              }}
              transition={{
                duration: reduced ? 0 : 0.3,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {company.name}
            </motion.div>
          );
        })}
      </div>

      {/* اندیکیتور موقعیت */}
      <div className="absolute bottom-8 right-1/2 translate-x-1/2 flex gap-1.5">
        {companies.map((_, index) => (
          <div
            key={index}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === activeIndex
                ? 'w-8 bg-[color:var(--red)]'
                : 'w-1.5 bg-[color:var(--ink)] opacity-30'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
