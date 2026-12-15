import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { asset } from "@/os/media";
import { cn } from "@/lib/utils";

/** The Amlak tile, drawn from the reconstructed working vector (replace with Amlak's master for print). */
/* Paths of the Amlak tile, from the reconstructed working vector (replace with Amlak's master for print). Exported so
   the brand intro can build the arch in 3D from the same geometry. */
export const AMLAK_PATHS = {
  band: "M1.4,66.2V41.3c6.8-1.4,28.6-7.2,62.3,2v22.9H1.4z",
  shadow: "M1.4,41.6L1.4,41.6c3.1-0.8,22.8-5.3,55.6,10.6C26.1,33.9,4.6,40.5,1.4,41.6",
  archShade: "M26.1,25.7c0.3-0.6,0.9-0.4,1.1-0.8c0.3-0.8,0.3-2,0.7-2.8 c-0.6,0.4-1.5,0.8-1.9,1.4c-0.6,0.8-0.1,2-0.2,2.9L26.1,25.7z M39.7,27.1c6.6,1.3,14.5,8.2,24,11.4v-0.8 c-3.7-1.7-8.5-4.4-14.6-8.7c0,0-14.5-11-22.6,2.3l-0.8,1.5c-0.1,0-0.3-0.1-0.4-0.1C18.9,18.1,37.8,9.9,37.8,9.9 C45.4,6.8,50.3,4,53.5,1.5h-3.1c-3.2,1.9-7.6,4-13.4,6.3c0,0-19.1,6.9-13.5,24.2C11.8,28.7,4,30,4,30s7.7-0.7,20,3.5 c0.3,0.7,0.6,1.5,1,2.2c0,0,0.3-0.6,1-1.5c8.7,3.2,19.5,8.7,31.4,18.3c-11-10.6-21.7-16.3-30.6-19.4 C29.1,30.1,33.6,25.8,39.7,27.1",
  arch: "M25.7,26.4l0.1-0.8c0.2-0.7,0.8-0.6,1-0.9c0.3-0.8,0.3-2,0.7-2.7 c-0.6,0.4-1.5,0.8-1.9,1.4C25,24.1,25.8,25.5,25.7,26.4 M39.2,26.4c6.7,1.3,14.8,8.3,24.6,11.4v-0.7c-3.8-1.6-8.8-4.4-15.2-8.8 c0,0-14.5-10.8-22.6,2.2L25.1,32c-0.1,0-0.3-0.1-0.4-0.1C18.4,17.6,37.3,9.6,37.3,9.6c7.4-3,12.4-5.8,15.6-8.1h-3.2 c-3.2,1.8-7.5,3.9-13.3,6.1c0,0-19.1,6.7-13.5,23.8c-11.6-3.2-19.5-2-19.5-2s7.7-0.7,20,3.4c0.3,0.7,0.6,1.4,1,2.2 c0,0,0.3-0.6,1-1.5c8.7,3.1,19.5,8.5,31.4,18c-11-10.4-21.7-16-30.6-19C28.5,29.4,33,25.2,39.2,26.4",
  wordmark: "M8.4,54.1l-3.2,9.7h2.2l0.6-2h3.2l0.6,2h2.3L11,54.1H8.4z M8.6,60l1.1-3.4 l1,3.4H8.6z M22.1,59l-1.9-4.9h-2.6v9.7h2.1v-6.5l1.6,4.2h1.5l1.6-4.2v6.5h2.2v-9.7H24L22.1,59z M33.2,54.1h-2.2v9.7h6.2v-1.9h-4 V54.1z M42.9,54.1l-3.2,9.7H42l0.6-2h3.2l0.6,2h2.3l-3.2-9.7H42.9z M43.1,60l1.1-3.4l1.1,3.4H43.1z M56.5,58.6l3.4-4.5h-2.6 l-3.1,4.4v-4.4H52v9.7h2.2v-3.2l0.5-0.7l2.6,3.9h2.7L56.5,58.6z",
};

/** The Amlak tile, drawn from the reconstructed working vector. `bleed` crops the white keyline, for app icons
    where the platform mask draws the edge. */
export function AmlakTile({ size = 40, className, bleed }: { size?: number; className?: string; bleed?: boolean }) {
  const id = React.useId().replace(/:/g, "");
  return (
    <svg width={size} height={bleed ? size : size * (68 / 65)} viewBox={bleed ? "1.4 1.5 62.3 64.7" : "0 0 65 68"} preserveAspectRatio={bleed ? "xMidYMid slice" : undefined} className={cn("shrink-0", className)} role="img" aria-label="Amlak">
      <defs><clipPath id={`amlak-c-${id}`}><rect x="1.4" y="1.5" width="62.3" height="64.7" /></clipPath></defs>
      {!bleed && <rect x="0.8" y="0.9" fill="#FFFFFF" width="63.6" height="65.9" rx="3" />}
      <rect x="1.4" y="1.5" fill="#DFC42B" width="62.3" height="64.7" rx={bleed ? 0 : 2.6} />
      <g clipPath={`url(#amlak-c-${id})`}>
        <path fill="#005A50" d={AMLAK_PATHS.band} />
        <path fill="#001E20" d={AMLAK_PATHS.shadow} />
        <path fill="#005A50" d={AMLAK_PATHS.archShade} />
        <path fill="#FFFFFF" d={AMLAK_PATHS.arch} />
        <path fill="#FFFFFF" d={AMLAK_PATHS.wordmark} />
      </g>
    </svg>
  );
}

/** Amlak tile with the product name beside it. */
export function AmlakLockup({ product = "Amlak OS", tone = "dark", size = 34, sub }: { product?: string; tone?: "dark" | "light"; size?: number; sub?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <AmlakTile size={size} />
      <span className="leading-none">
        <span className={cn("block text-[17px] font-bold tracking-[-0.02em]", tone === "light" ? "text-white" : "text-foreground")}>{product}</span>
        {sub && <span className={cn("mt-1 block text-[11px] font-medium", tone === "light" ? "text-white/55" : "text-muted")}>{sub}</span>}
      </span>
    </span>
  );
}

/** "Powered by DAO Proptech" with the DAO Proptech logo. */
export function PoweredByDao({ tone = "light", className, height = 30 }: { tone?: "light" | "dark"; className?: string; height?: number }) {
  // The lockup has three lines of type, so it is never drawn below 24px tall: smaller than that it cannot be read.
  const h = Math.max(24, height);
  return (
    <a href="https://daoproptech.com" target="_blank" rel="noreferrer" aria-label="Built by DAO Proptech Consultants" className={cn("inline-flex items-center gap-2.5", className)}>
      <span className={cn("text-[11px] font-semibold uppercase tracking-[0.1em]", tone === "light" ? "text-white/60" : "text-subtle")}>Built by</span>
      <img src={asset(tone === "light" ? "brand/dao-logo-w.png" : "brand/dao-logo.png")} alt="DAO Proptech Consultants" style={{ height: h }} className="w-auto" />
    </a>
  );
}

/** Loading screen: Amlak tile, a ring that fills, the six companies switching on, and the DAO Proptech credit. */
export function Splash({ label = "Opening Amlak OS", onDone, product = "Amlak OS" }: { label?: string; onDone?: () => void; product?: string }) {
  const reduce = useReducedMotion();
  const [step, setStep] = React.useState(0);
  const items = ["Identity", "Ledger", "Registry links", "Rules", "Payments", "Partners"];
  React.useEffect(() => {
    if (!onDone) return;
    const t = setInterval(() => setStep((s) => s + 1), reduce ? 60 : 260);
    const d = setTimeout(onDone, reduce ? 400 : 2300);
    return () => { clearInterval(t); clearTimeout(d); };
  }, [onDone, reduce]);
  return (
    <div className="absolute inset-0 z-40 grid place-items-center overflow-hidden bg-deep text-white">
      <div className="aurora" />
      <div className="grid-fade" />
      <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.05, 0.7, 0.1, 1] }} className="relative flex flex-col items-center px-6 text-center">
        <div className="relative grid size-[132px] place-items-center">
          <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90">
            <circle cx="60" cy="60" r="56" stroke="rgb(255 255 255 / 0.08)" strokeWidth="2" fill="none" />
            <motion.circle cx="60" cy="60" r="56" stroke="#DFC42B" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeDasharray="352" initial={{ strokeDashoffset: 352 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: reduce ? 0 : 2.1, ease: [0.2, 0, 0, 1] }} />
          </svg>
          <div className="rounded-[14px] shadow-[0_20px_60px_-10px_rgb(223_196_43/0.45)]"><AmlakTile size={72} /></div>
        </div>
        <div className="mt-7 text-[30px] font-bold tracking-[-0.03em]">{product}</div>
        <div className="mt-1.5 text-[14px] text-white/60">Homes, financing, tokens, funds and liquidity on one platform</div>
        <div className="mt-6 flex flex-wrap justify-center gap-1.5">
          {items.map((it, i) => (
            <span key={it} className={cn("rounded-full px-2.5 py-1 text-[12px] font-semibold transition-[background-color,color] duration-300", step > i ? "bg-[#DFC42B]/15 text-[#ead567] ring-1 ring-[#DFC42B]/30" : "bg-white/[0.04] text-white/35 ring-1 ring-white/10")}>{it}</span>
          ))}
        </div>
        <div className="mt-5 text-[13px] text-white/45">{label}…</div>
      </motion.div>
      <div className="absolute inset-x-0 bottom-7 flex justify-center"><PoweredByDao height={26} /></div>
    </div>
  );
}
