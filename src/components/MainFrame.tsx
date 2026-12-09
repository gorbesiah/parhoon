"use client";

import { type ReactNode } from "react";

interface MainFrameProps {
  children: ReactNode;
}

/**
 * فریم اصلی با افکت frosted glass، نویز و خطوط عمودی
 * این فریم بیس تمام طراحی صفحات است
 */
export default function MainFrame({ children }: MainFrameProps) {
  return (
    <div className="main-frame-container">
      {/* فریم اصلی شیشه‌ای — همهٔ لایه‌ها داخل فریم و با overflow ماسک می‌شوند */}
      <div className="frosted-frame">
        {/* حجم‌های متحرک — داخل فریم، رنگ/بلور از توکن‌های HANDOFF (--va/--vb/--vr) */}
        <div className="frosted-vols" aria-hidden="true">
          <FloatingShape
            className="absolute left-[10%] top-[20%] h-[280px] w-[280px] rounded-full bg-[color:var(--vr)] opacity-20"
            duration={25}
          />
          <FloatingShape
            className="absolute right-[15%] top-[50%] h-[220px] w-[220px] rounded-[20%] bg-[color:var(--va)] opacity-15"
            duration={30}
          />
          <FloatingShape
            className="absolute bottom-[15%] left-[25%] h-[180px] w-[320px] rounded-[30%] bg-[color:var(--vr)] opacity-10"
            duration={35}
          />
          <FloatingShape
            className="absolute right-[30%] top-[15%] h-[200px] w-[200px] rounded-full bg-[color:var(--vb)] opacity-15"
            duration={28}
          />
        </div>

        {/* نویز overlay — mix-blend-mode و opacity در .frosted-noise */}
        <div
          className="frosted-noise"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E")`,
            backgroundRepeat: 'repeat',
          }}
        />

        {/* خطوط ستون — 1px var(--line) */}
        <div className="frosted-cols" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} />
          ))}
        </div>

        {/* محتوا */}
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
}

/**
 * شکل متحرک با انیمیشن آهسته
 */
function FloatingShape({
  className,
  duration,
}: {
  className: string;
  duration: number;
}) {
  return (
    <div
      className={className}
      style={{
        animation: `float ${duration}s ease-in-out infinite`,
      }}
    />
  );
}
