/* First run only: three short screens before the welcome, each built on a 3D visual. Shown once per device, skippable,
   and never again after "Get started" or "Skip" (docs/DESIGN-AUDIT-V8.md, principle 3: short, and the person moves it on). */
import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "@/ui/icon";
import { cn } from "@/lib/utils";
import { AmlakTile } from "@/brand/brand";
import { FloatCard, MiniListing, PhoneStage, ShareTower } from "./three-d";

const KEY = "amlak-intro.seen";
export const introSeen = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } };
const markSeen = () => { try { localStorage.setItem(KEY, "1"); } catch { /* private mode */ } };

export function FirstRun({ onDone }: { onDone: () => void }) {
  const [i, setI] = React.useState(0);
  const done = () => { markSeen(); onDone(); };
  const slides = [
    {
      k: "homes", title: "Homes you can trust before you visit.", text: "Every listing is checked with the Dubai Land Department, and the check date is on the card.",
      visual: <PhoneStage floats={[<FloatCard key="a" icon="badge-check" title="Title checked" sub="2 days ago" />, <FloatCard key="b" icon="file-check" title="Permit valid" sub="Trakheesi 7114" tone="white" />]}><MiniListing img="c1" /></PhoneStage>,
    },
    {
      k: "share", title: "Own part of a rented home, from AED 500.", text: "Each home is split into shares. Your part of the rent arrives in your wallet every month.",
      visual: (
        <div className="relative mx-auto w-fit">
          <ShareTower />
          <div className="float-card absolute -end-16 top-[38%]"><FloatCard icon="pie-chart" title="Your shares" sub="6 of 100" tone="gold" /></div>
          <div className="float-card absolute -start-14 bottom-[16%]" style={{ animationDelay: "0.8s" }}><FloatCard icon="wallet" title="Rent this month" sub="+AED 41.25" /></div>
        </div>
      ),
    },
    {
      k: "account", title: "Verify once with UAE Pass.", text: "One account for searching, renting, buying and Property Share. You choose what partners can see.",
      visual: (
        <PhoneStage tilt={18} floats={[<FloatCard key="a" icon="scan-face" title="UAE Pass" sub="Identity verified" />, <FloatCard key="b" icon="shield-check" title="Shared as an answer" sub="Over 21: yes" tone="gold" />]}>
          <div className="absolute inset-x-2 top-8 rounded-[14px] p-3 text-white shadow-lg" style={{ background: "var(--grad-deep)" }}>
            <div className="flex items-center gap-1.5"><AmlakTile size={16} className="rounded-[4px]" /><span className="text-[9px] font-semibold">Amlak</span><span className="ms-auto rounded-full bg-white/15 px-1.5 text-[7px] font-bold">SILVER</span></div>
            <div className="mt-3 text-[11px] font-bold">Verified member</div>
            <div className="mt-2 font-mono text-[7.5px] tracking-[0.12em] text-white/70">AM 4763 8576</div>
          </div>
          <div className="absolute inset-x-2 top-[118px] space-y-1.5">{["UAE resident", "Income checked", "Bank verified"].map((x) => <div key={x} className="flex items-center gap-1.5 rounded-[8px] bg-white px-2 py-1.5 text-[8.5px] font-semibold text-[#062d1b] shadow-sm"><span className="grid size-3.5 place-items-center rounded-full bg-[#0c653a] text-white"><Icon name="check" className="size-2" /></span>{x}</div>)}</div>
        </PhoneStage>
      ),
    },
  ];
  const last = i === slides.length - 1;
  const s = slides[i];
  return (
    <div className="app-canvas relative flex h-full flex-col text-[#062d1b]" style={{ paddingTop: "var(--status-h)" }}>
      <div className="flex items-center justify-between px-5 pt-3">
        <span className="flex items-center gap-2"><AmlakTile size={28} className="rounded-[8px]" /><span className="text-[16px] font-semibold">Amlak</span></span>
        <button type="button" onClick={done} className="h-9 rounded-full px-3 text-[15px] font-semibold text-[#4e5852]">Skip</button>
      </div>
      <div className="relative flex flex-1 items-center justify-center overflow-hidden"
        onPointerDown={(e) => ((e.currentTarget as HTMLElement).dataset.x = String(e.clientX))}
        onPointerUp={(e) => { const x0 = Number((e.currentTarget as HTMLElement).dataset.x); const dx = e.clientX - x0; if (Math.abs(dx) > 40) setI((v) => Math.max(0, Math.min(slides.length - 1, v + (dx < 0 ? 1 : -1)))); }}>
        <AnimatePresence mode="wait">
          <motion.div key={s.k} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="w-full">{s.visual}</motion.div>
        </AnimatePresence>
      </div>
      <div className="px-6 pb-[34px]">
        <AnimatePresence mode="wait">
          <motion.div key={s.k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <h1 className="text-[29px] font-bold leading-[1.1] tracking-[-0.03em]">{s.title}</h1>
            <p className="mt-2.5 text-[16px] leading-relaxed text-[#4e5852]">{s.text}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex items-center gap-4">
          <div className="flex gap-1.5" role="tablist" aria-label="Pages">{slides.map((x, k) => <button key={x.k} type="button" role="tab" aria-selected={k === i} aria-label={`Page ${k + 1}`} onClick={() => setI(k)} className={cn("h-2 rounded-full transition-all duration-300", k === i ? "w-6 bg-[#0c653a]" : "w-2 bg-[#0c653a]/25")} />)}</div>
          <button type="button" onClick={() => (last ? done() : setI(i + 1))} className="ms-auto inline-flex h-[52px] items-center gap-2 rounded-[16px] bg-[#0c653a] px-6 text-[17px] font-semibold text-white shadow-[0_14px_30px_-12px_rgb(12_101_58/0.7)]">
            {last ? "Get started" : "Next"}<Icon name="arrow-right" className="size-5 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}
