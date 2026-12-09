"use client";

import { useEffect, useRef, type ReactNode } from "react";
import "./frame.css";

/**
 * پوستهٔ صفحات داخلی چینه (معادل .inner/.inner-center در shell-template.html):
 * - حاشیهٔ شیشه‌ای (frame + حجم‌های بلور + نویز) و مرکز ساده با گردی ۳۲px
 * - اسکرول فقط داخل پوسته؛ اسکرولر پیش‌فرض مرورگر پنهان است و اسکرولر
 *   اختصاصی (custom-scroll-track/thumb) جایگزین آن می‌شود
 * - ارتفاع ۱۰۰svh با رعایت env(safe-area-inset-*)
 * - توکن‌های HANDOFF در frame.css و فقط در محدودهٔ .ch-shell نگاشت شده‌اند
 */

interface InnerShellProps {
  /** برچسب معنایی ناحیهٔ اسکرول (aria-label) */
  label: string;
  children: ReactNode;
  /** فاز گذار دایره‌ای: open/close هنگام صفحهٔ دفتر؛ بدون مقدار = بدون گذار */
  circle?: "open" | "close" | undefined;
  /** فراخوانی وقتی گذار دایره‌ای تمام شد */
  onCircleEnd?: (phase: "open" | "close") => void;
}

/* حجم‌های پشت شیشه: همان ۵ شکل shell-template (مثلث قرمز، مربع، دایره، ...)
   موقعیت و فازها قطعی‌اند (نه تصادفی) تا SSR/هایدریشن برابر بمانند. */
interface VolSpec {
  bg: string;
  clip: string;
  radius: string;
  size: number; // vmax
  opacity: number;
  left: number; // %
  top: number; // %
  // مسیر پریودیک ۶۰ ثانیه‌ای (جمع دو سینوس؛ فریم ۰ = فریم آخر)
  ax: number;
  bx: number;
  ay: number;
  by: number;
  px: number;
  qx: number;
  py: number;
  qy: number;
  rot: number;
  pr: number;
  ps: number;
}

const VOLS: VolSpec[] = [
  { bg: "var(--vr)", clip: "polygon(0 0,100% 50%,0 100%)", radius: "0%", size: 22, opacity: 0.9, left: 12, top: 18, ax: 20, bx: 5, ay: 22, by: 6, px: 0.3, qx: 2.1, py: 1.2, qy: 4.4, rot: 30, pr: 0.8, ps: 3.6 },
  { bg: "var(--va)", clip: "none", radius: "8%", size: 26, opacity: 0.85, left: 55, top: 45, ax: 16, bx: 6, ay: 20, by: 5, px: 1.1, qx: 4.8, py: 2.7, qy: 0.9, rot: 45, pr: 2.2, ps: 1.4 },
  { bg: "var(--vb)", clip: "none", radius: "50%", size: 34, opacity: 0.8, left: 68, top: 8, ax: 24, bx: 4, ay: 18, by: 7, px: 3.9, qx: 1.6, py: 5.2, qy: 2.8, rot: 25, pr: 4.1, ps: 0.5 },
  { bg: "var(--va)", clip: "none", radius: "50%", size: 16, opacity: 0.5, left: 30, top: 62, ax: 18, bx: 7, ay: 16, by: 6, px: 5.5, qx: 3.3, py: 0.4, qy: 2.2, rot: 35, pr: 1.9, ps: 5.1 },
  { bg: "var(--vb)", clip: "polygon(50% 0,100% 100%,0 100%)", radius: "0%", size: 24, opacity: 0.6, left: 45, top: 30, ax: 22, bx: 5, ay: 20, by: 4, px: 2.4, qx: 5.9, py: 3.7, qy: 1.5, rot: 28, pr: 3.4, ps: 2.6 },
];

function buildPath(v: VolSpec): string[] {
  const T = Math.PI * 2;
  const f = (u: number): [number, number, number, number] => [
    v.ax * Math.sin(T * u + v.px) + v.bx * Math.sin(2 * T * u + v.qx),
    v.ay * Math.sin(T * u + v.py) + v.by * Math.sin(2 * T * u + v.qy),
    v.rot * Math.sin(T * u + v.pr),
    1 + 0.12 * Math.sin(2 * T * u + v.ps),
  ];
  const o = f(0);
  const keyframes: string[] = [];
  for (let n = 0; n <= 72; n++) {
    const p = f(n / 72);
    keyframes.push(
      `translate(${(p[0] - o[0]).toFixed(2)}vw,${(p[1] - o[1]).toFixed(2)}vh) rotate(${(p[2] - o[2]).toFixed(2)}deg) scale(${(p[3] / o[3]).toFixed(3)})`,
    );
  }
  return keyframes;
}

export default function InnerShell({ label, children, circle, onCircleEnd }: InnerShellProps) {
  const centerRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const volsRef = useRef<HTMLDivElement>(null);

  /* اسکرول فقط داخل پوسته باشد: تا پوسته مونت است، اسکرول بدن قفل است
     (مثل html,body{overflow:hidden} در پوستهٔ v5) و با unmount برمی‌گردد */
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, []);

  /* اسکرولر اختصاصی: با هر اسکرول/تغییر اندازه، ارتفاع و جای دستگیره به‌روز می‌شود */
  useEffect(() => {
    const el = centerRef.current;
    const thumb = thumbRef.current;
    if (!el || !thumb) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = el.scrollHeight - el.clientHeight;
      const trackH = el.clientHeight - 28; // ۱۴px فاصله از هر دو انتها (inset-block ریل)
      if (max <= 4) {
        thumb.style.display = "none";
        return;
      }
      thumb.style.display = "";
      const h = Math.max(40, (el.clientHeight / el.scrollHeight) * trackH);
      const y = (el.scrollTop / max) * (trackH - h);
      thumb.style.height = `${h}px`;
      thumb.style.transform = `translateY(${y}px)`;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    el.addEventListener("scroll", schedule, { passive: true });
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    // وقتی محتوا عوض می‌شود (مثلاً حل شدن Suspense)، اندازهٔ خودِ scroller ثابت
    // می‌ماند؛ تغییر DOM محتوا را با MutationObserver می‌گیریم
    const mo = new MutationObserver(schedule);
    mo.observe(el, { childList: true, subtree: true });
    update();
    return () => {
      el.removeEventListener("scroll", schedule);
      ro.disconnect();
      mo.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  /* حجم‌ها: لوپ بستهٔ ۶۰ ثانیه‌ای؛ در prefers-reduced-motion ثابت می‌مانند */
  useEffect(() => {
    const host = volsRef.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nodes = Array.from(host.querySelectorAll<HTMLElement>("i"));
    const animations = nodes.map((node, i) =>
      node.animate(buildPath(VOLS[i]).map((t) => ({ transform: t })), {
        duration: 60000,
        iterations: Infinity,
        easing: "linear",
      }),
    );
    return () => animations.forEach((a) => a.cancel());
  }, []);

  /* کلیک روی ریل = پرش به همان نقطهٔ اسکرول */
  function onTrackClick(event: React.MouseEvent<HTMLDivElement>) {
    const el = centerRef.current;
    const track = event.currentTarget;
    if (!el) return;
    const rect = track.getBoundingClientRect();
    const ratio = (event.clientY - rect.top) / rect.height;
    el.scrollTop = Math.round(ratio * (el.scrollHeight - el.clientHeight));
  }

  return (
    <main
      className="ch-shell"
      aria-label={label}
      data-circle={circle || undefined}
      onAnimationEnd={
        circle && onCircleEnd
          ? (event) => {
              if (event.target === event.currentTarget && (circle === "open" || circle === "close")) {
                onCircleEnd(circle);
              }
            }
          : undefined
      }
    >
      <div className="ch-vols" aria-hidden="true" ref={volsRef}>
        {VOLS.map((v, i) => (
          <i
            key={i}
            style={{
              width: `${v.size}vmax`,
              height: `${v.size}vmax`,
              background: v.bg,
              clipPath: v.clip === "none" ? undefined : v.clip,
              borderRadius: v.radius,
              left: `${v.left}%`,
              top: `${v.top}%`,
              opacity: v.opacity,
            }}
          />
        ))}
      </div>
      <div className="ch-noise" aria-hidden="true" />
      <div ref={centerRef} className="ch-center custom-scroll" tabIndex={0} aria-label={label}>
        {children}
        <div className="custom-scroll-track" onClick={onTrackClick} aria-hidden="true">
          <div ref={thumbRef} className="custom-scroll-thumb" />
        </div>
      </div>
    </main>
  );
}
