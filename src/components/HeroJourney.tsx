"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";

import { RatingBarDisplay } from "@/components/RatingBar";
import { toPersianDigits } from "@/lib/utils";
import { cn } from "@/lib/cn";

export interface HeroReview {
  id: string;
  content: string;
  tagLabel: string;
  rating: number | null;
  companyName: string;
}

export interface HeroCompany {
  id: string;
  name: string;
  nameEn?: string | null;
  logoUrl?: string | null;
  overallScore: number | null;
  interviewScore: number | null;
  workScore: number | null;
}

const DOT_COUNT = 8;
const DOT_COLORS = ["bg-accent", "bg-olive", "bg-earth"] as const;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** 0 تا 1 در بازهٔ [from, to] */
function ramp(progress: number, from: number, to: number) {
  return clamp01((progress - from) / (to - from));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/**
 * هندسهٔ صحنه در واحد vmin (۱ واحد = ۱vmin)، مرکز صحنه مبدأ است.
 * موقعیت‌های scatter (پراکنده در ابتدای اسکرول) و orderly (چیدمان نهایی
 * دور تایل) — خطوط SVG همان مختصات orderly را دنبال می‌کنند.
 */
function scatterPos(index: number): { x: number; y: number } {
  const angle = index * 137.5 * (Math.PI / 180); // زاویهٔ طلایی
  const radius = 10 + index * 2.6;
  return {
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius * 0.82,
  };
}

/** حلقهٔ نهایی ۸ نقطه دور تایل (نقشهٔ ستاره‌ای) */
function orderlyRing(
  index: number,
  total: number,
  radius: number,
): { x: number; y: number } {
  const angle = (-90 + (360 / total) * index) * (Math.PI / 180);
  return {
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
  };
}

/** نقاط پایانی کارت‌ها در چیدمان نهایی (بیرون حلقه) — دسکتاپ */
const CARD_ORDERLY_SPOTS = [
  { x: -40, y: -34 },
  { x: 40, y: -36 },
  { x: -43, y: 24 },
  { x: 43, y: 27 },
  { x: -46, y: -8 },
];

/** نقاط پایانی کارت‌ها در موبایل: دو کارت بالای تایل، یکی پایین */
const MOBILE_CARD_SPOTS = [
  { x: -30, y: -62 },
  { x: 30, y: -62 },
  { x: 0, y: 78 },
];

function cardScatterPos(index: number): { x: number; y: number } {
  const base = scatterPos(index + 2);
  return { x: base.x * 0.75 + 7, y: base.y - 9 };
}

const MORPH_RANGE: [number, number] = [0.55, 0.8];

function ringPoints(radius: number): Array<{ x: number; y: number }> {
  return Array.from({ length: DOT_COUNT }, (_, i) => orderlyRing(i, DOT_COUNT, radius));
}

function toPathD(
  points: Array<{ x: number; y: number }>,
  close = false,
): string {
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(" ");
  return close ? `${d} Z` : d;
}

function useIsMobile() {
  const [mobile, setMobile] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 640px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const onChange = () => setMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return mobile;
}

/* ------------------------------ اجزای مشترک ------------------------------ */

function DotBody({ index }: { index: number }) {
  return (
    <span
      className={cn(
        "block h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full",
        DOT_COLORS[index % DOT_COLORS.length],
      )}
    />
  );
}

function CardBody({ review, mobile }: { review: HeroReview; mobile: boolean }) {
  const text =
    review.content.length > 60 ? `${review.content.slice(0, 60)}…` : review.content;
  return (
    <div
      className={cn(
        "-translate-x-1/2 -translate-y-1/2 rounded-[2px] border border-line bg-white p-3 shadow-sm font-vazirmatn",
        mobile ? "w-[min(34vw,140px)]" : "w-[min(46vw,220px)]",
      )}
    >
      <p className="text-xs leading-6 text-ink">«{text}»</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-muted">
        <span className="truncate">{review.companyName}</span>
        <span className="shrink-0">{review.tagLabel}</span>
      </div>
      {review.rating !== null && (
        <div className="mt-1.5">
          <RatingBarDisplay value={review.rating} />
        </div>
      )}
    </div>
  );
}

function JourneyTile({
  company,
  mobile,
}: {
  company: HeroCompany;
  mobile: boolean;
}) {
  const score = (value: number | null) =>
    value === null ? "—" : `${toPersianDigits(value.toFixed(1))} از ۵`;
  return (
    <div
      className={cn(
        "snow-noise flex -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-[2px] border-2 border-ink bg-surface-2 font-vazirmatn",
        mobile
          ? "aspect-[1/2.2] w-[min(46vw,180px)] gap-3 p-3"
          : "aspect-[1/3] w-[min(30vmin,220px)] gap-4 p-5",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- لوگوی کاربری شرکت، خارج از دامنه */}
      <img
        src={company.logoUrl || "/uploads/companies/placeholder.svg"}
        alt={`لوگوی ${company.name}`}
        className={cn("object-contain opacity-80", mobile ? "h-14 w-14" : "h-20 w-20")}
      />
      <div className="text-center">
        <div className={cn("font-black text-ink", mobile ? "text-sm" : "text-base")}>
          {company.name}
        </div>
        {company.nameEn && (
          <div className="mt-1 text-[11px] text-muted">{company.nameEn}</div>
        )}
      </div>
      {company.overallScore !== null && (
        <RatingBarDisplay value={company.overallScore} decimalPlaces={1} />
      )}
      <div
        className={cn(
          "text-center leading-6 text-muted",
          mobile ? "text-[10px]" : "text-[11px]",
        )}
      >
        مصاحبه: {score(company.interviewScore)}
        <br />
        همکاری: {score(company.workScore)}
      </div>
    </div>
  );
}

/* --------------------------- عناصر متحرک صحنه --------------------------- */

interface PositionedProps {
  progress: MotionValue<number>;
  from: { x: number; y: number };
  to: { x: number; y: number };
  appearFrom: number;
  appearSpan: number;
  children: React.ReactNode;
  zClass?: string;
}

/**
 * عنصر معلق صحنه: ظهور تدریجی (opacity/scale) + جابه‌جایی scatter → orderly
 * فقط با transform/opacity (بدون layout thrash).
 */
function Positioned({
  progress,
  from,
  to,
  appearFrom,
  appearSpan,
  children,
  zClass = "z-10",
}: PositionedProps) {
  const appear = useTransform(
    progress,
    (v) => ramp(v, appearFrom, appearFrom + appearSpan),
  );
  const scale = useTransform(appear, (v) => 0.35 + 0.65 * v);
  const morph = useTransform(progress, (v) => ramp(v, MORPH_RANGE[0], MORPH_RANGE[1]));
  const x = useTransform(morph, (v) => `${lerp(from.x, to.x, v)}vmin`);
  const y = useTransform(morph, (v) => `${lerp(from.y, to.y, v)}vmin`);
  return (
    <motion.div
      className={cn("absolute left-1/2 top-1/2", zClass)}
      style={{ x, y, opacity: appear, scale }}
    >
      {children}
    </motion.div>
  );
}

function JourneyDot({
  progress,
  index,
  radius,
}: {
  progress: MotionValue<number>;
  index: number;
  radius: number;
}) {
  return (
    <Positioned
      progress={progress}
      from={scatterPos(index)}
      to={orderlyRing(index, DOT_COUNT, radius)}
      appearFrom={0.06 + index * 0.035}
      appearSpan={0.05}
      zClass="z-10"
    >
      <DotBody index={index} />
    </Positioned>
  );
}

function JourneyCard({
  progress,
  index,
  review,
  spot,
  mobile,
}: {
  progress: MotionValue<number>;
  index: number;
  review: HeroReview;
  spot: { x: number; y: number };
  mobile: boolean;
}) {
  return (
    <Positioned
      progress={progress}
      from={cardScatterPos(index)}
      to={spot}
      appearFrom={0.34 + index * 0.05}
      appearSpan={0.06}
      zClass="z-30"
    >
      <CardBody review={review} mobile={mobile} />
    </Positioned>
  );
}

/** خطوط ستاره‌ای بین نقاط orderly — با pathLength ترسیم می‌شوند */
function ConstellationLines({
  progress,
  radius,
}: {
  progress: MotionValue<number>;
  radius: number;
}) {
  const points = ringPoints(radius);
  const ringPath = toPathD(points, true);
  const chordsPath = toPathD([points[0], points[3], points[5], points[2]]);

  const ringLength = useTransform(progress, (v) => ramp(v, 0.58, 0.85));
  const chordsLength = useTransform(progress, (v) => ramp(v, 0.66, 0.9));

  return (
    <svg
      className="pointer-events-none absolute left-1/2 top-1/2 z-[5] h-[90vmin] w-[90vmin] -translate-x-1/2 -translate-y-1/2"
      viewBox="-45 -45 90 90"
      fill="none"
      aria-hidden="true"
    >
      <motion.path
        d={ringPath}
        pathLength={ringLength}
        stroke="var(--accent)"
        strokeOpacity={0.32}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      <motion.path
        d={chordsPath}
        pathLength={chordsLength}
        stroke="var(--accent)"
        strokeOpacity={0.22}
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** نشانگر موس مینیمال + فلش پایین؛ فقط ابتدای اسکرول (progress < 0.05) */
function ScrollHint({
  progress,
  animate,
}: {
  progress: MotionValue<number>;
  animate: boolean;
}) {
  const opacity = useTransform(progress, [0, 0.05], [1, 0]);
  return (
    <motion.div
      style={{ opacity }}
      className="pointer-events-none absolute inset-x-0 bottom-[7vh] z-40 flex flex-col items-center gap-3"
      aria-hidden="true"
    >
      <div className="flex h-[34px] w-[22px] justify-center rounded-full border-2 border-ink pt-[5px]">
        <motion.span
          className="h-2 w-1 rounded-full bg-accent"
          animate={animate ? { y: [0, 10, 0], opacity: [1, 0.4, 1] } : undefined}
          transition={{ repeat: Infinity, duration: 1.7, ease: "easeInOut" }}
        />
      </div>
      <motion.svg
        className="h-5 w-5 text-ink"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        animate={animate ? { y: [0, 5, 0] } : undefined}
        transition={{ repeat: Infinity, duration: 1.7, ease: "easeInOut" }}
      >
        <path d="M12 4v14m0 0l-6-6m6 6l6-6" strokeLinecap="round" strokeLinejoin="round" />
      </motion.svg>
    </motion.div>
  );
}

/* ------------------------------- کامپوننت ------------------------------- */

/**
 * hero journey — تجربهٔ اسکرولی ورود به سایت (سکشن ~300vh با محتوای sticky):
 * ۱) شروع: فقط نشانگر موس + فلش (تا progress < 0.05)
 * ۲) نقاط (dot) تدریجی ظاهر می‌شوند
 * ۳) کارت‌های کامنت کنار نقاط ظاهر می‌شوند
 * ۴) نقاط با خطوط ستاره‌ای (SVG pathLength) به هم می‌رسند
 * ۵) تایل شرکت وسط ظاهر می‌شود و صحنه از scatter به چیدمان orderly مورف می‌کند
 * در prefers-reduced-motion نسخهٔ استاتیک (چیدمان نهایی، بدون حرکت) رندر می‌شود.
 * موبایل (≤۶۴۰px): چیدمان ساده‌تر — ۳ کارت، حلقهٔ جمع‌وجورتر، تایل کوتاه‌تر.
 */
export default function HeroJourney({
  company,
  reviews,
}: {
  company: HeroCompany;
  reviews: HeroReview[];
}) {
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 26,
    mass: 0.35,
  });
  const tileOpacity = useTransform(progress, (v) => ramp(v, 0.62, 0.8));
  const tileScale = useTransform(progress, (v) => 0.88 + 0.12 * ramp(v, 0.62, 0.82));

  const ringRadius = mobile ? 26 : 29;
  const cardSpots = mobile ? MOBILE_CARD_SPOTS : CARD_ORDERLY_SPOTS;
  const visibleReviews = reviews.slice(0, mobile ? 3 : 5);

  if (reduced) {
    // نسخهٔ استاتیک: چیدمان نهایی بدون حرکت
    return (
      <section ref={sectionRef} className="relative h-[300vh] bg-paper site-noise">
        <div className="sticky top-0 h-screen overflow-hidden">
          <div
            className="absolute left-1/2 top-1/2 z-[5]"
            style={{ transform: "translate(-50%, -50%)" }}
          >
            <svg
              className="pointer-events-none h-[90vmin] w-[90vmin]"
              viewBox="-45 -45 90 90"
              fill="none"
              aria-hidden="true"
            >
              <path
                d={toPathD(ringPoints(ringRadius), true)}
                stroke="var(--accent)"
                strokeOpacity={0.32}
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
          {ringPoints(ringRadius).map((pos, i) => (
            <div
              key={i}
              className="absolute left-1/2 top-1/2 z-10"
              style={{ transform: `translate(${pos.x}vmin, ${pos.y}vmin)` }}
            >
              <DotBody index={i} />
            </div>
          ))}
          <div className="absolute left-1/2 top-1/2 z-20">
            <JourneyTile company={company} mobile={mobile} />
          </div>
          {visibleReviews.map((review, i) => {
            const pos = cardSpots[i % cardSpots.length];
            return (
              <div
                key={review.id}
                className="absolute left-1/2 top-1/2 z-30"
                style={{ transform: `translate(${pos.x}vmin, ${pos.y}vmin)` }}
              >
                <CardBody review={review} mobile={mobile} />
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="relative h-[300vh] bg-paper site-noise">
      <div className="sticky top-0 h-screen overflow-hidden">
        <ConstellationLines progress={progress} radius={ringRadius} />
        {Array.from({ length: DOT_COUNT }, (_, i) => (
          <JourneyDot key={i} progress={progress} index={i} radius={ringRadius} />
        ))}
        <motion.div className="absolute left-1/2 top-1/2 z-20" style={{ opacity: tileOpacity, scale: tileScale }}>
          <JourneyTile company={company} mobile={mobile} />
        </motion.div>
        {visibleReviews.map((review, i) => (
          <JourneyCard
            key={review.id}
            progress={progress}
            index={i}
            review={review}
            spot={cardSpots[i % cardSpots.length]}
            mobile={mobile}
          />
        ))}
        <ScrollHint progress={progress} animate />
      </div>
    </section>
  );
}
