import * as React from "react";
import { cn } from "@/lib/utils";

/* The living backdrop behind every console screen: green-black canvas, a slow gold and green glow, a faint grid,
   and gold glints that twinkle. Opacity and transform only, so it stays on the compositor; reduced motion freezes it. */

const GLINT = "M0 -4.4 C0.5 -1.1 1.1 -0.5 4.4 0 C1.1 0.5 0.5 1.1 0 4.4 C-0.5 1.1 -1.1 0.5 -4.4 0 C-1.1 -0.5 -0.5 -1.1 0 -4.4Z";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
type G = { x: number; y: number; size: number; dur: number; delay: number; lo: number; hi: number };
function make(count: number, seed: number): G[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => {
    const big = r() > 0.86;
    return { x: r() * 100, y: Math.pow(r(), 1.35) * 100, size: big ? 7 + r() * 5 : 3 + r() * 3, dur: 5 + r() * 7, delay: -r() * 12, lo: 0.05 + r() * 0.12, hi: big ? 0.55 + r() * 0.3 : 0.3 + r() * 0.35 };
  });
}
const FIELD = make(56, 11);

export function Glints({ count, className }: { count?: number; className?: string }) {
  const field = React.useMemo(() => (count ? make(count, 11) : FIELD), [count]);
  return (
    <div aria-hidden className={cn("glints", className)}>
      {field.map((g, i) => (
        <svg key={i} viewBox="-4.8 -4.8 9.6 9.6" width={g.size} height={g.size} fill="currentColor"
          style={{ left: `${g.x}%`, top: `${g.y}%`, ["--tw-dur" as string]: `${g.dur}s`, ["--tw-delay" as string]: `${g.delay}s`, ["--tw-lo" as string]: g.lo, ["--tw-hi" as string]: g.hi }}>
          <path d={GLINT} />
        </svg>
      ))}
    </div>
  );
}

export function GlintMark({ size = 12, className }: { size?: number; className?: string }) {
  return <svg aria-hidden viewBox="-4.8 -4.8 9.6 9.6" width={size} height={size} fill="currentColor" className={className}><path d={GLINT} /></svg>;
}

export function Backdrop({ className, glints = true }: { className?: string; glints?: boolean }) {
  return <div aria-hidden className={cn("app-backdrop", className)}>{glints && <Glints />}</div>;
}
