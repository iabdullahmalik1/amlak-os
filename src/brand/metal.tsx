/* Brand v10 pieces for marketing surfaces: the app icon, a realistic phone, the official store badges, a metallic
   card with grain, and the shimmer used on metal. Colours come from the metallic tokens in styles.css
   (--metal-green, --metal-gold, --metal-dawn), built on Amlak Green #0c653a and Amlak Gold #dfc42b. */
import * as React from "react";
import { cn } from "@/lib/utils";
import { asset } from "@/os/media";
import { AmlakTile } from "./brand";

/** The Amlak app icon: the full tile, keyline included, centred on a deep green squircle drawn in the platform's
    continuous-corner shape (22.37% of the side). The tile is never cropped, so no corner of the arch or the wordmark
    is cut by the mask, and it is never recoloured. */
export function AppIcon({ size = 60, className, glow }: { size?: number; className?: string; glow?: boolean }) {
  const t = size * 0.7;
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center overflow-hidden", glow && "shadow-[0_18px_40px_-12px_rgb(12_101_58/0.65)]", className)} style={{ width: size, height: size, borderRadius: size * 0.2237, background: "radial-gradient(120% 90% at 30% 0%, #1d8a53 0%, #0c653a 42%, #063d24 100%)" }} aria-label="Amlak app icon" role="img">
      <span aria-hidden className="absolute inset-0" style={{ borderRadius: "inherit", background: "linear-gradient(160deg, rgb(255 255 255 / 0.18), transparent 38%)" }} />
      <AmlakTile size={t} className="relative drop-shadow-[0_2px_3px_rgb(0_0_0/0.25)]" />
      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ borderRadius: "inherit", boxShadow: "inset 0 0 0 0.5px rgb(0 0 0 / 0.25), inset 0 1px 0 rgb(255 255 255 / 0.22)" }} />
    </span>
  );
}

type Finish = "gold" | "graphite" | "natural";
const FRAME: Record<Finish, string> = {
  // Brushed titanium: several soft bands so the edge catches light like metal.
  gold: "linear-gradient(140deg, #6f5c3d 0%, #cdb68e 12%, #f1e3c4 20%, #a68d64 34%, #e2cfa9 52%, #8a7451 68%, #d8c29b 84%, #77623f 100%)",
  graphite: "linear-gradient(140deg, #1d1f21 0%, #5b5f63 14%, #8e9296 22%, #3b3e41 38%, #6e7276 56%, #2a2c2e 72%, #5d6165 88%, #1c1e20 100%)",
  natural: "linear-gradient(140deg, #6e6c69 0%, #c9c6c1 14%, #efece7 22%, #9c9893 38%, #d8d4ce 56%, #85817c 72%, #c3bfb9 88%, #67645f 100%)",
};

/** A modern phone with a brushed titanium frame, an island cut-out and glass reflections. Width sets everything else. */
export function Phone({ width = 300, finish = "gold", children, className, statusBar = true, dark, style, glare = true }: { width?: number; finish?: Finish; children: React.ReactNode; className?: string; statusBar?: boolean; dark?: boolean; style?: React.CSSProperties; glare?: boolean }) {
  const h = width * 2.1667; // 19.5 by 9 screen plus frame
  const r = width * 0.155, f = Math.max(2.5, width * 0.022), b = Math.max(3, width * 0.028);
  return (
    <div className={cn("relative shrink-0", className)} style={{ width, height: h, ...style }}>
      {/* side buttons */}
      {[[0.2, 0.06, "l"], [0.28, 0.1, "l"], [0.4, 0.1, "l"], [0.31, 0.16, "r"]].map(([top, len, side], i) => (
        <span key={i} aria-hidden className="absolute rounded-[2px]" style={{ top: h * (top as number), height: h * (len as number), width: f * 1.1, [side === "l" ? "left" : "right"]: -f * 0.9, background: FRAME[finish], boxShadow: "inset 0 0 1px rgb(0 0 0 / 0.5)" }} />
      ))}
      <div className="absolute inset-0" style={{ borderRadius: r, background: FRAME[finish], padding: f, boxShadow: "0 50px 80px -30px rgb(0 0 0 / 0.55), 0 20px 30px -20px rgb(0 0 0 / 0.4), inset 0 0 0 0.5px rgb(255 255 255 / 0.35)" }}>
        <div className="relative size-full bg-black" style={{ borderRadius: r - f, padding: b }}>
          <div className={cn("relative size-full overflow-hidden", dark ? "bg-black text-white" : "bg-white text-[#062d1b]")} style={{ borderRadius: r - f - b * 0.6 }}>
            {children}
            {statusBar && <StatusBar width={width} light={dark} />}
            <span aria-hidden className="absolute start-1/2 z-20 -translate-x-1/2 rounded-full bg-black" style={{ top: width * 0.035, width: width * 0.31, height: width * 0.092 }} />
            {glare && <span aria-hidden className="pointer-events-none absolute inset-0 z-30" style={{ background: "linear-gradient(118deg, rgb(255 255 255 / 0.16) 0%, rgb(255 255 255 / 0.04) 28%, transparent 42%)" }} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBar({ width, light }: { width: number; light?: boolean }) {
  const s = width / 390;
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between font-semibold", light ? "text-white" : "text-[#0b0b0b]")} style={{ height: 54 * s, paddingInline: 32 * s, paddingTop: 6 * s, fontSize: 16 * s, letterSpacing: "-0.01em" }}>
      <span className="tabular">9:41</span>
      <span className="flex items-center" style={{ gap: 6 * s }}>
        <svg width={18 * s} height={12 * s} viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width={16 * s} height={12 * s} viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.6c2.2 0 4.2.9 5.7 2.3l1.2-1.2A9.6 9.6 0 0 0 8 1 9.6 9.6 0 0 0 1.1 3.7l1.2 1.2A8 8 0 0 1 8 2.6Zm0 3.2c1.3 0 2.5.5 3.4 1.4l1.2-1.2A6.4 6.4 0 0 0 8 4.2c-1.8 0-3.4.7-4.6 1.8l1.2 1.2A4.8 4.8 0 0 1 8 5.8Zm0 3.2c.5 0 .9.2 1.2.5L8 10.7 6.8 9.5c.3-.3.7-.5 1.2-.5Z" /></svg>
        <svg width={27 * s} height={13 * s} viewBox="0 0 27 13"><rect x="0.5" y="0.5" width="22" height="12" rx="3.6" fill="none" stroke="currentColor" opacity="0.4" /><rect x="2" y="2" width="19" height="9" rx="2.4" fill="currentColor" /><path d="M24.5 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="currentColor" opacity="0.4" /></svg>
      </span>
    </div>
  );
}

/** The official store badges (artwork from Apple's and Google's badge pages, unmodified). */
export function StoreBadges({ height = 44, className, appHref }: { height?: number; className?: string; appHref?: string }) {
  const href = appHref ?? `${import.meta.env.BASE_URL}app/`;
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <a href={href} className="inline-block rounded-[9px] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFC42B]" aria-label="Download on the App Store">
        <img src={asset("brand/badges/app-store.svg")} alt="Download on the App Store" height={height} style={{ height, width: height * 2.9916 }} draggable={false} />
      </a>
      <a href={href} className="inline-block rounded-[9px] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFC42B]" aria-label="Get it on Google Play">
        <img src={asset("brand/badges/google-play.png")} alt="Get it on Google Play" height={height} style={{ height, width: height * (564 / 168) }} draggable={false} />
      </a>
    </div>
  );
}

/** A card in one of the metallic finishes, with film grain and an optional light sweep on hover. */
export function MetalCard({ finish = "dawn", className, children, sheen, style }: { finish?: "dawn" | "green" | "gold" | "deep" | "canvas"; className?: string; children?: React.ReactNode; sheen?: boolean; style?: React.CSSProperties }) {
  return (
    <div className={cn("metal relative isolate overflow-hidden", `metal-${finish}`, sheen && "metal-sheen", className)} style={style}>
      {children}
      <span aria-hidden className="grain pointer-events-none absolute inset-0 -z-0" />
    </div>
  );
}

export type Shot = "home" | "property" | "share" | "explore" | "wallet" | "account" | "community" | "invest" | "tour" | "j-search" | "j-follow" | "j-rent" | "j-buy" | "j-share" | "j-sell";
/** The colour under the status bar for each screenshot, sampled from its top edge. */
const TOP: Record<Shot, [string, boolean]> = {
  home: ["#e4ece6", false], property: ["#17587f", true], share: ["#509ddd", true], explore: ["#fbfdfc", false], wallet: ["#e4ece6", false],
  account: ["#e4ece6", false], community: ["#e4ece6", false], invest: ["#e4ece6", false], tour: ["#4e5154", true],
  "j-search": ["#fbfdfc", false], "j-follow": ["#2f6f8f", true], "j-rent": ["#e4ece6", false], "j-buy": ["#2a4f6b", true], "j-share": ["#2f6f8f", true], "j-sell": ["#2a4f6b", true],
};

/** A real screenshot of the app inside the phone, below the status bar as iOS lays it out. Loaded eagerly (they are
    small) and retried once if the first request fails, so a cold dev server or a flaky network never leaves a hole. */
export function AppShot({ shot, width = 280, finish = "natural", className, style, alt }: { shot: Shot; width?: number; finish?: "gold" | "graphite" | "natural"; className?: string; style?: React.CSSProperties; alt: string }) {
  const [fill, dark] = TOP[shot];
  const s = width / 390;
  const url = asset(`site/shots/${shot}.webp`);
  const [src, setSrc] = React.useState(url);
  return (
    <Phone width={width} finish={finish} dark={dark} className={className} style={style}>
      <div className="absolute inset-0" style={{ background: fill }}>
        <img src={src} alt={alt} decoding="async" draggable={false} onError={() => setSrc((v) => (v === url ? `${url}?retry=1` : v))} className="absolute inset-x-0 w-full select-none" style={{ top: 44 * s }} />
      </div>
    </Phone>
  );
}
