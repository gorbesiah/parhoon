/**
 * بازبینی بصری خودکار — کنتراست، سرریز افقی، اهداف لمسی، خطاهای کنسول
 * اجرا: node scripts/visual-audit.mjs [baseUrl]
 */
import { mkdir, readdir } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * playwright ممکن است فقط در cache نَپکس نصب باشد؛ مسیرهای رایج را امتحان می‌کنیم.
 */
async function loadPlaywright() {
  const candidates = ["playwright"];
  const npxRoot = path.join(homedir(), ".npm", "_npx");
  try {
    for (const dir of await readdir(npxRoot)) {
      candidates.push(
        path.join(npxRoot, dir, "node_modules", "playwright", "index.mjs"),
        path.join(npxRoot, dir, "node_modules", "playwright", "index.js"),
      );
    }
  } catch {
    /* npx cache موجود نیست */
  }
  const errors = [];
  for (const c of candidates) {
    try {
      const mod = await import(c.startsWith("/") ? pathToFileURL(c).href : c);
      if (mod.chromium) return mod;
      errors.push(`${c}: chromium export ندارد`);
    } catch (err) {
      errors.push(`${c}: ${err.message}`);
    }
  }
  throw new Error(`playwright پیدا نشد:\n${errors.join("\n")}`);
}

const { chromium } = await loadPlaywright();

const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const OUT = "/tmp/opencode/visual-audit";

const argOf = (name) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split("=")[1] : null;
};
const VP_FILTER = argOf("vp");
const PAGE_FILTER = argOf("page");
const DO_SCREENSHOT = !argOf("noscreenshot");

const VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 780 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1280", width: 1280, height: 800 },
  { name: "desktop-1852", width: 1852, height: 928 },
];

const PAGES = [
  { path: "/", name: "landing" },
  { path: "/ranking", name: "ranking" },
  { path: "/reviews", name: "reviews" },
  { path: "/about", name: "about" },
  { path: "/legal", name: "legal" },
  { path: "/login", name: "login" },
  { path: "/company/1", name: "company" },
  { path: "/profile", name: "profile" },
  { path: "/admin", name: "admin" },
];

const CONTRAST_FN = () => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const toRGBA = (col) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = col;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const lum = (rgb) => {
    const c = rgb.map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const comp = (fg, bg) => {
    const a = fg[3];
    return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));
  };
  const bgOf = (el) => {
    let e = el;
    while (e) {
      const c = toRGBA(getComputedStyle(e).backgroundColor);
      if (c[3] > 0.85) return c.slice(0, 3);
      e = e.parentElement;
    }
    return [255, 255, 255];
  };
  const cr = (el) => {
    const cs = getComputedStyle(el);
    const b = bgOf(el);
    const f = comp(toRGBA(cs.color), b);
    const l1 = lum(f);
    const l2 = lum(b);
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return +((hi + 0.05) / (lo + 0.05)).toFixed(2);
  };

  const results = [];
  const seen = new Set();
  document
    .querySelectorAll("p,span,a,button,h1,h2,h3,li,label,input,td,th,div")
    .forEach((el) => {
      const t = (el.textContent || "").trim();
      if (!t || t.length > 70 || el.children.length > 0) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity < 0.5) return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const key = `${cs.color}|${cs.fontSize}|${cs.fontWeight}|${cs.opacity}`;
      if (seen.has(key)) return;
      seen.add(key);
      const size = parseFloat(cs.fontSize);
      const weight = parseInt(cs.fontWeight) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const need = large ? 3 : 4.5;
      const c = cr(el);
      const color2 = getComputedStyle(el).color;
      results.push({
        t: t.slice(0, 30),
        color: cs.color,
        color2,
        anims: typeof el.getAnimations === "function" ? el.getAnimations().length : -1,
        size,
        cr: c,
        need,
        pass: c >= need,
        cls: String(el.className).slice(0, 80),
        bg: bgOf(el).join(","),
        elVar: cs.getPropertyValue("--accent-deep").trim(),
        rootVar: getComputedStyle(document.documentElement)
          .getPropertyValue("--accent-deep")
          .trim(),
      });
    });
  return results;
};

const TAP_FN = () => {
  const bad = [];
  document
    .querySelectorAll("a,button,input,select,textarea,[role=button]")
    .forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      // استثنای «لینک درون‌متنی» (WCAG 2.5.8): لینکی که بخشی از جمله است
      if (el.tagName === "A") {
        const parentText = (el.parentElement?.textContent ?? "").trim();
        const ownText = (el.textContent ?? "").trim();
        if (parentText.length > ownText.length + 2) return;
      }
      if (r.height < 44 || r.width < 44) {
        bad.push({
          t: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24),
          h: Math.round(r.height),
          w: Math.round(r.width),
          cls: String(el.className).slice(0, 80),
        });
      }
    });
  return bad;
};

const OVERFLOW_FN = () => ({
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
  overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
});

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const report = [];

  for (const vp of VIEWPORTS) {
    if (VP_FILTER && vp.name !== VP_FILTER) continue;
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      locale: "fa-IR",
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text().slice(0, 1500));
    });
    page.on("pageerror", (e) => consoleErrors.push(`PAGEERROR: ${e.message}`.slice(0, 200)));

    for (const p of PAGES) {
      if (PAGE_FILTER && p.name !== PAGE_FILTER) continue;
      consoleErrors.length = 0;
      await page.goto(BASE + p.path, { waitUntil: "networkidle", timeout: 30000 });
      await page.waitForTimeout(1200);
      // اینترو را ببند (فقط اگر صفحهٔ اینترو واقعاً وجود دارد)
      const hasIntro = await page.evaluate(() => !!document.querySelector(".intro-screen"));
      if (hasIntro) {
        try {
          const enter = page.getByRole("button", { name: "ورود", exact: true });
          await enter.first().click({ timeout: 2000 });
          await page.waitForTimeout(600);
        } catch {
          /* اینترو ممکن است نباشد */
        }
      }
      const theme = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
      const url = page.url();

      for (const mode of ["light", "dark"]) {
        await page.evaluate((m) => {
          // انیمیشن‌ها و ترنزیشن‌ها را موقتاً خاموش می‌کنیم تا رنگ نهایی
          // (نه رنگِ وسطِ ترنزیشن) اندازه‌گیری شود؛ ترنزیشن‌های معلق در
          // محتوای بستهٔ <details> در مرورگر headless پیش‌روی نمی‌کنند.
          let s = document.getElementById("__audit_no_anim");
          if (!s) {
            s = document.createElement("style");
            s.id = "__audit_no_anim";
            document.head.appendChild(s);
          }
          s.textContent =
            "*,*::before,*::after{transition:none !important;animation:none !important;animation-duration:0s !important;transition-duration:0s !important;}";
          document.documentElement.setAttribute("data-theme", m);
          document.documentElement.classList.toggle("dark", m === "dark");
        }, mode);
        await page.waitForTimeout(1200);
        const contrast = await page.evaluate(CONTRAST_FN);
        const overflow = await page.evaluate(OVERFLOW_FN);
        const themeAtScan = await page.evaluate(
          () => document.documentElement.getAttribute("data-theme"),
        );
        const fails = contrast.filter((x) => !x.pass);
        const diag = await page.evaluate(() => {
          const a = [...document.querySelectorAll("a")].find(
            (x) => x.textContent.trim() === "وارد شوید",
          );
          if (!a) return null;
          const clone = document.createElement("a");
          clone.className = a.className;
          clone.textContent = "x";
          a.parentElement.appendChild(clone);
          const cloneColor = getComputedStyle(clone).color;
          clone.remove();
          // جست‌وجوی قاعده‌ای که رنگ را ثابت تعیین کرده
          const literals = [];
          for (const sheet of document.styleSheets) {
            let rules;
            try {
              rules = sheet.cssRules;
            } catch {
              continue;
            }
            for (const rule of rules) {
              if (rule.cssText && rule.cssText.includes("9a3412")) {
                literals.push(rule.cssText.slice(0, 200));
              }
            }
          }
          return {
            color: getComputedStyle(a).color,
            cloneColor,
            literals: literals.slice(0, 5),
          };
        });
        report.push({
          viewport: vp.name,
          page: p.name,
          theme: mode,
          themeAtScan,
          url,
          diag,
          contrastTotal: contrast.length,
          contrastFails: fails,
          overflow: overflow.overflow
            ? `${overflow.scrollWidth}>${overflow.clientWidth}`
            : false,
          tapIssues: mode === "light" && vp.width <= 768
            ? await page.evaluate(TAP_FN)
            : [],
          consoleErrors: [...consoleErrors],
        });
      }
      await page.screenshot({
        path: `${OUT}/${vp.name}-${p.name}.png`,
        fullPage: false,
      }).catch(() => {});
    }
    await ctx.close();
  }

  await browser.close();

  let problems = 0;
  for (const r of report) {
    const n = r.contrastFails.length + (r.overflow ? 1 : 0) + r.tapIssues.length + r.consoleErrors.length;
    problems += n;
    if (n > 0) {
      console.log(
        `\n[${r.viewport}] ${r.page} (${r.theme} / اسکن: ${r.themeAtScan} / ${r.url}) — ${n} مشکل`,
      );
      for (const f of r.contrastFails) {
        console.log(
          `   کنتراست ${f.cr} < ${f.need} — "${f.t}" ${f.color} ${f.size}px [bg ${f.bg}] .${f.cls} [elVar ${f.elVar} / rootVar ${f.rootVar}] [color2 ${f.color2} / anims ${f.anims}]`,
        );
      }
      if (r.overflow) console.log(`   سرریز افقی: ${r.overflow}`);
      for (const t of r.tapIssues) {
        console.log(`   هدف لمسی کوچک: "${t.t}" ${t.w}×${t.h} .${t.cls}`);
      }
      for (const e of r.consoleErrors) console.log(`   کنسول: ${e}`);
      if (r.diag) {
        console.log(
          `   DIAG: color=${r.diag.color} clone=${r.diag.cloneColor} literals=${JSON.stringify(r.diag.literals)}`,
        );
      }
    }
  }

  console.log(`\n=== خلاصه: ${report.length} ترکیب صفحه×تم×ویوپورت، ${problems} مشکل ===`);
  console.log(`تصاویر: ${OUT}`);
  process.exit(problems > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
