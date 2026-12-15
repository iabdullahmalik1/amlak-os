/* "How Property Share works": a five-step explainer the person opens themselves (from Home, Explore, an offer or
   Invest). Story format: progress at the top, tap the right side or swipe to go on, the left side to go back.
   Each step shows the idea as the app would show it, with one headline and one line of text. */
import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useT } from "@/lib/i18n";
import { back, go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { AmlakTile } from "@/brand/brand";
import { markLearnedShare } from "./blocks";
import { DeedStack, ShareTower } from "./three-d";
import { sound } from "@/lib/sound";
import type { ScreenProps } from "@/screens/shared";

const DUR = 9000;

export function Learn(_: ScreenProps) {
  const t = useT();
  const [i, setI] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [tick, setTick] = React.useState(0);
  const steps = [
    { k: "own", title: t("Own part of a rented home.", "امتلك جزءاً من منزل مؤجر."), text: t("Each home is split into shares from AED 500. You choose how many to buy.", "كل منزل مقسم إلى حصص بدءاً من 500 درهم. أنت تختار العدد."), visual: <ShareTower /> },
    { k: "rent", title: t("Your part of the rent, every month.", "نصيبك من الإيجار كل شهر."), text: t("The manager collects the rent, pays the costs and sends each holder their part.", "يحصل المدير الإيجار ويدفع التكاليف ويرسل لكل مالك نصيبه."), visual: <RentVisual /> },
    { k: "record", title: t("Every share is on record.", "كل حصة مسجلة."), text: t("The title is checked with the Dubai Land Department and your shares sit on a register in your name.", "يُتحقق من الملكية لدى دائرة الأراضي وتُسجل حصصك باسمك."), visual: <DeedStack /> },
    { k: "sell", title: t("Sell when you choose.", "بع متى شئت."), text: t("List your shares on the resale market. A licensed liquidity provider quotes to buy and to sell.", "اعرض حصصك في سوق إعادة البيع. مزود سيولة مرخص يقدم أسعار الشراء والبيع."), visual: <SellVisual /> },
    { k: "costs", title: t("Clear costs, plain risks.", "تكاليف واضحة ومخاطر صريحة."), text: t("Values can go down as well as up. Shares do not give residency or a visa.", "قد تنخفض القيم أو ترتفع. الحصص لا تمنح إقامة أو تأشيرة."), visual: <CostsVisual /> },
  ];
  const last = i === steps.length - 1;
  const next = React.useCallback(() => { setI((v) => Math.min(steps.length - 1, v + 1)); setTick((v) => v + 1); }, [steps.length]);
  const prev = () => { setI((v) => Math.max(0, v - 1)); setTick((v) => v + 1); };
  React.useEffect(() => { if (last) markLearnedShare(); }, [last]);
  React.useEffect(() => {
    if (paused || last) return;
    const id = setTimeout(next, DUR);
    return () => clearTimeout(id);
  }, [i, paused, last, next, tick]);
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") prev(); if (e.key === "Escape") back("c.home"); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [next]);
  const x0 = React.useRef<number | null>(null);
  const s = steps[i];
  return (
    <div className="dark relative h-full overflow-hidden bg-[#03130d] text-white" style={{ paddingTop: "var(--status-h)" }}>
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_60%_at_80%_0%,rgb(12_101_58/0.55),transparent_60%),radial-gradient(70%_50%_at_0%_100%,rgb(223_196_43/0.12),transparent_60%)]" />
      <div className="relative z-20 px-3 pt-2">
        <div className="flex gap-1" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={i + 1} aria-label={t("Step", "الخطوة")}>
          {steps.map((x, k) => (
            <span key={x.k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
              {k < i && <span className="block h-full w-full bg-white" />}
              {k === i && <motion.span key={`${i}-${tick}`} className="block h-full bg-white" initial={{ width: last ? "100%" : "0%" }} animate={{ width: "100%" }} transition={{ duration: last ? 0 : DUR / 1000, ease: "linear" }} style={paused ? { animationPlayState: "paused" } : undefined} />}
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2.5">
          <AmlakTile size={30} className="rounded-[8px]" />
          <span className="flex-1 text-[14px] font-semibold">Property Share <span className="font-normal text-white/60">· {i + 1} {t("of", "من")} {steps.length}</span></span>
          <button type="button" onClick={() => back("c.home")} aria-label={t("Close", "إغلاق")} className="grid size-10 place-items-center rounded-full bg-white/10 ring-1 ring-white/15"><Icon name="x" className="size-5" /></button>
        </div>
      </div>

      <div className="relative z-10 flex h-[calc(100%-70px)] flex-col"
        onPointerDown={(e) => { x0.current = e.clientX; setPaused(true); }}
        onPointerUp={(e) => {
          setPaused(false);
          const dx = x0.current === null ? 0 : e.clientX - x0.current; x0.current = null;
          if ((e.target as HTMLElement).closest("button")) return;
          if (Math.abs(dx) > 40) { if (dx < 0) next(); else prev(); return; }
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          if (e.clientX - r.left > r.width * 0.33) next(); else prev();
          sound("tap");
        }}>
        <div className="relative flex flex-1 items-center justify-center px-6">
          <AnimatePresence mode="wait">
            <motion.div key={s.k} initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="w-full max-w-[340px]">
              {s.visual}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="px-6 pb-[34px]">
          <AnimatePresence mode="wait">
            <motion.div key={s.k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, delay: 0.08 }}>
              <h1 className="text-[30px] font-bold leading-[1.08] tracking-[-0.03em]">{s.title}</h1>
              <p className="mt-2.5 text-[17px] leading-snug text-white/75">{s.text}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-6 flex gap-2">
            {last ? (
              <>
                <button type="button" onClick={() => { markLearnedShare(); go("c.explore", undefined, { purpose: "shares" }); }} className="inline-flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[16px] bg-[#dfc42b] text-[17px] font-semibold text-[#1d1700]">{t("See open offers", "العروض المتاحة")}<Icon name="arrow-right" className="size-5 rtl:rotate-180" /></button>
                <button type="button" onClick={() => { setI(0); setTick((v) => v + 1); }} aria-label={t("Watch again", "شاهد مرة أخرى")} className="grid size-[52px] place-items-center rounded-[16px] bg-white/10 ring-1 ring-white/15"><Icon name="rotate-ccw" className="size-5" /></button>
              </>
            ) : (
              <>
                <button type="button" onClick={next} className="inline-flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[16px] bg-white text-[17px] font-semibold text-[#062818]">{t("Next", "التالي")}<Icon name="arrow-right" className="size-5 rtl:rotate-180" /></button>
                <button type="button" onClick={() => { setI(steps.length - 1); setTick((v) => v + 1); }} className="inline-flex h-[52px] items-center justify-center rounded-[16px] px-4 text-[15px] font-semibold text-white/75">{t("Skip", "تخطي")}</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------ Visuals ------------------------------------------------ */

const glass = "rounded-[22px] bg-white/[0.07] ring-1 ring-white/12 backdrop-blur-xl";


/** Monthly payouts arriving in the wallet. */
function RentVisual() {
  const rows = [["Dec", "41.25"], ["Nov", "41.25"], ["Oct", "40.90"]];
  return (
    <div className="space-y-2.5">
      {rows.map(([m, v], k) => (
        <motion.div key={m} initial={{ opacity: 0, y: -24, scale: 0.96 }} animate={{ opacity: 1 - k * 0.22, y: 0, scale: 1 - k * 0.03 }} transition={{ delay: 0.2 + k * 0.25, type: "spring", stiffness: 260, damping: 26 }} className={cn(glass, "flex items-center gap-3 p-3.5")}>
          <AmlakTile size={40} className="rounded-[11px]" />
          <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">Rent received</span><span className="block text-[13px] text-white/65">{m} · Sobha Creek Vistas</span></span>
          <span className="text-[17px] font-bold text-[#7be3ad] tabular">+AED {v}</span>
        </motion.div>
      ))}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="flex items-center justify-center gap-2 pt-2 text-[13px] text-white/60"><Icon name="wallet" className="size-4" />Paid into your Amlak wallet</motion.div>
    </div>
  );
}


/** Selling, as the app shows it: sell now at the quoted price, or list at your own. */
function SellVisual() {
  const rows: [string, string, string, string][] = [["zap", "Sell now", "AED 104.32 a share", "Paid today by a licensed liquidity provider"], ["tag", "List at your price", "You set it", "Other owners can buy it; cancel any time"]];
  return (
    <div className="space-y-2.5">
      {rows.map(([ic, a, v, b], k) => (
        <motion.div key={a} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + k * 0.15 }} className={cn(glass, "flex items-start gap-3 p-4", k === 0 && "ring-2 ring-[#dfc42b]/70")}>
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-[12px]", k === 0 ? "bg-[#dfc42b] text-[#1d1700]" : "bg-white/10 text-white")}><Icon name={ic} className="size-5" /></span>
          <span className="min-w-0 flex-1"><span className="flex justify-between gap-2"><span className="text-[15px] font-semibold">{a}</span><span className="text-[13px] font-semibold text-white/80">{v}</span></span><span className="mt-0.5 block text-[13px] text-white/65">{b}</span></span>
        </motion.div>
      ))}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className={cn(glass, "flex items-center justify-between px-4 py-3 text-[14px]")}><span className="text-white/70">You receive for 40 shares</span><span className="font-bold tabular">AED 4,131.07</span></motion.div>
    </div>
  );
}

/** What it costs, and what to keep in mind. */
function CostsVisual() {
  const rows: [string, string][] = [["Buying in a new offer", "2%"], ["Selling on resale", "1%"], ["Holding, a year", "0.75%"], ["Rent payouts", "Free"]];
  return (
    <div className="space-y-3">
      <div className={cn(glass, "divide-y divide-white/10 overflow-hidden")}>
        {rows.map(([a, b], k) => <motion.div key={a} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + k * 0.1 }} className="flex items-center justify-between px-4 py-3 text-[15px]"><span className="text-white/80">{a}</span><span className="font-semibold tabular">{b}</span></motion.div>)}
      </div>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="flex items-start gap-3 rounded-[18px] bg-[#dfc42b]/12 p-3.5 ring-1 ring-[#dfc42b]/30">
        <Icon name="info" className="mt-0.5 size-5 shrink-0 text-[#dfc42b]" />
        <span className="text-[14px] leading-snug text-white/85">Rent and resale prices change. Invest only what you can leave in for a few years.</span>
      </motion.div>
    </div>
  );
}
