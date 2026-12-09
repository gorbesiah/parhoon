"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import LandingList, { type LandingListItem } from "./LandingList";
import LandingMenu from "./LandingMenu";
import LandingStats, { LandingCounter } from "./LandingStats";
import "./landing.css";

interface LandingFrameProps {
  items: LandingListItem[];
  /** ورود به صفحهٔ دفتر (کلیک روی آیتم فعال یا Enter) */
  onOpen: (slug: string) => void;
  /** آیا لودینگ تمام شده (فریم ظاهر می‌شود) */
  entered: boolean;
}

/**
 * فریم اصلی لندینگ (HANDOFF §۴ «فریم و ستون‌ها»):
 * چهار ستون نابرابر از راست — منو ۱۷٪ | آمار ۱۴٪ | فهرست ۵۱٪ | تیتر ۱۸٪.
 * حجم‌ها داخل فریم (ماسک‌شده)، نویز با mix-blend-mode overlay، خطوط عمودی نازک.
 */
export default function LandingFrame({ items, onOpen, entered }: LandingFrameProps) {
  const [mobile, setMobile] = useState(false);
  const total = items.length;
  // شروع در میانهٔ کپی دوم (پایداری لوپ) — مقدار اولیه بدون effect
  const [pos, setPos] = useState(() => (items.length > 0 ? items.length : 0));
  // stagger فقط هنگام ورود؛ بعد از آن تأخیرها صفر می‌شود
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // پس از پایان stagger ورود، تأخیرها صفر می‌شوند (بدون setState هم‌زمان در effect)
  useEffect(() => {
    if (!entered) return;
    const t = setTimeout(() => setSettled(true), 900);
    return () => clearTimeout(t);
  }, [entered]);

  /** ایندکس واقعی (۰ تا N-1) */
  const activeIndex = total > 0 ? ((pos % total) + total) % total : 0;
  const active = items[activeIndex];

  /** آمار پویا: با هر پله دیدگاه و امتیاز عوض می‌شود */
  const stats = useMemo(() => {
    if (!active) return { views: 0, score: null as number | null };
    return {
      views: active.count ?? 0,
      score: active.score ?? null,
    };
  }, [active]);

  return (
    <main
      className={`lnd-root${entered ? " lnd-entered" : ""}${settled ? " lnd-settled" : ""}`}
      aria-label="چینه — فهرست دفترها"
    >
      {/* لایهٔ ۱: حجم‌های پس‌زمینه — داخل فریم */}
      <div className="lnd-vols" aria-hidden="true">
        <i className="lnd-vol-1" />
        <i className="lnd-vol-2" />
        <i className="lnd-vol-3" />
        <i className="lnd-vol-4" />
        <i className="lnd-vol-5" />
      </div>

      {/* لایهٔ ۲: نویز */}
      <div className="lnd-noise" aria-hidden="true" />

      {/* لایهٔ ۳: خطوط عمودی ستون‌ها */}
      <div className="lnd-cols" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>

      {/* ستون منو (راست) — در موبایل به نوار بالا تبدیل می‌شود */}
      <LandingMenu pathname="/" mobile={mobile} />

      {/* ستون آمار */}
      <LandingStats
        views={stats.views}
        score={stats.score}
        note={active?.isSample ? "دادهٔ نمونه" : "تجربهٔ تأییدشده"}
      />

      {/* ستون فهرست + نشانگر + شمارنده */}
      <LandingList items={items} onOpen={onOpen} pos={pos} onPosChange={setPos} />
      <div className="lnd-pin" aria-hidden="true" />
      <LandingCounter current={activeIndex + 1} total={total} />

      {/* ستون تیتر و توضیح */}
      <div className="lnd-info">
        <p className="lnd-tag">
          تجربهٔ ناشناس کارمندان دفترها؛ یک چرخش اسکرول، یک دفتر.
        </p>
        <Link href="/submit" className="lnd-plus" aria-label="ثبت تجربهٔ جدید">
          <span className="lnd-plus-g" aria-hidden="true">
            <i />
            <i />
          </span>
          <span className="lnd-plus-label">ثبت تجربه</span>
        </Link>
        <div className="lnd-big" aria-hidden="true">
          چینه
        </div>
      </div>
    </main>
  );
}
