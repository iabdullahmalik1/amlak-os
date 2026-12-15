/* 3D visuals for the welcome and the Property Share explainer, drawn with CSS 3D transforms so they stay sharp at every
   size and cost no extra library. Each one shows an idea: a home made of 100 shares, the app on a phone, the records
   behind a share. Under reduced motion they render as still frames. */
import * as React from "react";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Photo } from "@/ui/kit";
import { AmlakTile } from "@/brand/brand";

/* ------------------------------------------------ A home of 100 shares ------------------------------------------------ */

const W = 5, D = 2, H = 10; // a 5 by 2 footprint over 10 floors: 100 blocks, one per share, shaped like a tower.
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;

/** A building of 100 blocks drawn in isometric projection, so every block shows its top and two sides at any size.
    Blocks the person owns are gold. Blocks drop into place one floor at a time; under reduced motion they are still. */
export function ShareTower({ owned = [69, 68, 67, 59, 58, 57], unit = 22, className, label }: { owned?: number[]; unit?: number; className?: string; label?: string }) {
  const mine = new Set(owned);
  const P = (x: number, y: number, z: number) => [(x - y) * C30 * unit, (x + y) * S30 * unit - z * unit * 1.02] as const;
  const poly = (pts: (readonly [number, number])[]) => pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
  const cubes: { i: number; x: number; y: number; z: number }[] = [];
  for (let z = 0; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) cubes.push({ i: z * W * D + y * W + x, x, y, z });
  cubes.sort((a, b) => a.z - b.z || a.x + a.y - (b.x + b.y) || a.x - b.x); // back to front, bottom to top
  const g = 0.07; // gap inside each block so the 100 parts read as separate shares
  const minX = P(0, D, 0)[0] - 8, maxX = P(W, 0, 0)[0] + 8, minY = P(0, 0, H)[1] - 8, maxY = P(W, D, 0)[1] + 18;
  return (
    <div className={cn("tower-float grid place-items-center", className)} role="img" aria-label={label ?? "A home split into 100 shares, six of them yours"}>
      <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} width={maxX - minX} height={maxY - minY} className="max-w-full overflow-visible">
        <defs>
          <radialGradient id="tw-shadow"><stop offset="0" stopColor="#062d1b" stopOpacity="0.35" /><stop offset="1" stopColor="#062d1b" stopOpacity="0" /></radialGradient>
          <filter id="tw-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <ellipse cx={(P(W, D, 0)[0] + P(0, 0, 0)[0]) / 2} cy={P(W, D, 0)[1] - 6} rx={W * unit * 1.25} ry={unit * 1.3} fill="url(#tw-shadow)" />
        {cubes.map((c) => {
          const own = mine.has(c.i);
          const x0 = c.x + g, x1 = c.x + 1 - g, y0 = c.y + g, y1 = c.y + 1 - g, z0 = c.z + g / 2, z1 = c.z + 1 - g / 2;
          const top = poly([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]);
          const right = poly([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)]);
          const left = poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)]);
          return (
            <g key={c.i} className="cube-drop" style={{ animationDelay: `${(c.z * 0.16 + (c.x + c.y) * 0.025).toFixed(2)}s` }} filter={own ? "url(#tw-glow)" : undefined}>
              <polygon points={top} fill={own ? "#f4e27a" : "#3f9a68"} />
              <polygon points={left} fill={own ? "#dfc42b" : "#0c653a"} />
              <polygon points={right} fill={own ? "#b39812" : "#084a2b"} />
              <polyline points={poly([P(x0, y1, z1), P(x1, y1, z1), P(x1, y0, z1)])} fill="none" stroke="#fff" strokeOpacity={own ? 0.7 : 0.22} strokeWidth="1" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ------------------------------------------------ A phone in space ------------------------------------------------ */

/** A tilted phone with the app on it, and cards floating in front of it at different depths. */
export function PhoneStage({ children, floats, className, tilt = -20 }: { children: React.ReactNode; floats?: React.ReactNode[]; className?: string; tilt?: number }) {
  return (
    <div className={cn("relative grid place-items-center", className)} style={{ perspective: 1200, height: 360 }}>
      <div className="phone-float relative" style={{ transformStyle: "preserve-3d", transform: `rotateY(${tilt}deg) rotateX(8deg) rotateZ(1.5deg)` }}>
        <div className="relative h-[330px] w-[164px] rounded-[30px] bg-[#0b0f0d] p-[6px] shadow-[0_40px_80px_-20px_rgb(6_45_27/0.55),inset_0_0_0_1.5px_rgb(255_255_255/0.18)]" style={{ transform: "translateZ(0px)" }}>
          <div className="relative size-full overflow-hidden rounded-[24px] bg-[#f5f7f3]">{children}<span className="absolute start-1/2 top-1.5 h-[14px] w-[52px] -translate-x-1/2 rounded-full bg-black" /></div>
        </div>
        {/* the phone's edge, so it reads as a solid object */}
        <div className="absolute inset-y-[14px] -end-[5px] w-[6px] rounded-full bg-[#1c2420]" style={{ transform: "rotateY(90deg) translateZ(2px)" }} />
        {floats?.map((f, k) => (
          <div key={k} className="float-card absolute" style={{ transform: `translateZ(${50 + k * 24}px)`, top: 44 + k * 110, [k % 2 ? "left" : "right"]: -78, animationDelay: `${k * 0.6}s` }}>{f}</div>
        ))}
      </div>
    </div>
  );
}

/** A small card for PhoneStage floats. */
export function FloatCard({ icon, title, sub, tone = "green" }: { icon: string; title: string; sub?: string; tone?: "green" | "gold" | "white" }) {
  return (
    <div className="flex w-max max-w-[210px] items-center gap-2.5 rounded-[16px] bg-white/95 p-2.5 text-[#062d1b] shadow-[0_24px_44px_-16px_rgb(6_45_27/0.45)] ring-1 ring-black/5 backdrop-blur">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-[10px]", tone === "gold" ? "bg-[#dfc42b] text-[#1d1700]" : tone === "white" ? "bg-[#eef3ee] text-[#0c653a]" : "bg-[#0c653a] text-white")}><Icon name={icon} className="size-4" /></span>
      <span className="min-w-0"><span className="block whitespace-nowrap text-[12.5px] font-semibold leading-tight">{title}</span>{sub && <span className="block whitespace-nowrap text-[11px] text-[#4e5852]">{sub}</span>}</span>
    </div>
  );
}

/** A mini listing on the phone screen. */
export function MiniListing({ img }: { img?: string }) {
  return (
    <div className="absolute inset-0 px-2 pt-6">
      <div className="flex h-6 items-center gap-1 rounded-[8px] bg-white px-2 text-[8px] text-[#7b847e] shadow-sm"><Icon name="search" className="size-2.5" />Dubai Marina, 2 bed</div>
      {[0, 1].map((k) => (
        <div key={k} className="mt-2 overflow-hidden rounded-[10px] bg-white shadow-sm">
          <Photo k={img ?? "c1"} className="h-[78px]" w={300} />
          <div className="p-1.5"><div className="text-[10px] font-bold">AED {k ? "1,780,000" : "2,250,000"}</div><div className="text-[7.5px] text-[#7b847e]">{k ? "Golf Suites" : "Marina Gate 1"} · {k ? "1" : "2"} bed</div></div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------ The records behind a share ------------------------------------------------ */

/** Title deed, register and custody, as three documents stacked in depth. */
export function DeedStack({ className }: { className?: string }) {
  const docs = [
    { t: "Custody", s: "Licensed custodian", i: "shield-check", c: "#e6f2ea" },
    { t: "Share register", s: "Your shares, your name", i: "users", c: "#fcf7da" },
    { t: "Title deed", s: "Dubai Land Department", i: "landmark", c: "#ffffff" },
  ];
  return (
    <div className={cn("relative grid place-items-center", className)} style={{ perspective: 1200, height: 320 }} role="img" aria-label="Title deed, share register and custody">
      <div className="deed-float relative" style={{ transformStyle: "preserve-3d", transform: "rotateX(40deg) rotateZ(-16deg)" }}>
        {docs.map((d, k) => (
          <div key={d.t} className="deed-in absolute rounded-[18px] p-4 text-[#062d1b] shadow-[0_30px_50px_-20px_rgb(6_45_27/0.5)] ring-1 ring-black/5" style={{ width: 220, height: 150, left: -110, top: -75, background: d.c, transform: `translateZ(${k * 42}px) translateY(${-k * 22}px)`, animationDelay: `${0.15 + k * 0.18}s` }}>
            <div className="flex items-center gap-2"><AmlakTile size={22} className="rounded-[6px]" /><span className="text-[12px] font-bold">{d.t}</span></div>
            <div className="mt-1 text-[10.5px] text-[#4e5852]">{d.s}</div>
            <div className="mt-3 space-y-1.5">{[80, 64, 72].map((w, j) => <span key={j} className="block h-1.5 rounded-full bg-[#062d1b]/10" style={{ width: `${w}%` }} />)}</div>
            <span className="absolute bottom-3 end-3 grid size-9 place-items-center rounded-full bg-[#0c653a] text-white shadow-md"><Icon name={d.i} className="size-4" /></span>
          </div>
        ))}
      </div>
    </div>
  );
}
