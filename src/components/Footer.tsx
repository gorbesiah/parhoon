import Link from "next/link";
import { toPersianDigits } from "@/lib/utils";

const links = [
  { href: "/", label: "خانه" },
  { href: "/ranking", label: "شرکت‌ها" },
  { href: "/reviews", label: "تجربه‌ها" },
  { href: "/about", label: "درباره ما" },
  { href: "/legal", label: "قوانین و حریم خصوصی" },
];

export default function Footer() {
  return (
    <footer className="site-noise relative border-t border-line bg-inkbg text-on-dark">
      <div className="page-container py-[26px]">
        <div className="flex flex-col gap-[18px] md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <span className="brandmark" aria-hidden="true" />
            <span className="text-[15px] font-black">چینه</span>
          </div>
          <p className="max-w-[420px] text-[12px] leading-[1.9] text-on-dark/70">
            ناشناس بمان. تجربه‌ات را ثبت کن. هویت نویسنده هرگز در فضای عمومی
            نمایش داده نمی‌شود.
          </p>
          <nav className="flex items-center gap-5 text-[12px] font-bold">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-accent"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-[16px] border-t border-on-dark/15 pt-[12px] text-[11px] text-on-dark/50">
          © {toPersianDigits(1405)} چینه — همهٔ تجربه‌ها متعلق به نویسندگانشان است.
        </div>
      </div>
    </footer>
  );
}
