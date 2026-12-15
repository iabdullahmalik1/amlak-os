import * as React from "react";
import { motion, useMotionValue, useSpring, useInView } from "motion/react";
import { cn } from "@/lib/utils";

/* Small pieces the public site is built from: split-text reveals, magnetic buttons, the cursor, section labels. */

export const GREEN = "#0C653A";
export const GOLD = "#DFC42B";
export const DEEP = "#001E20";
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`;
export const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Words rise into place one after another when the line enters the screen. */
export function SplitText({ text, className, delay = 0, as: As = "h2", stagger = 0.045 }: { text: string; className?: string; delay?: number; as?: "h1" | "h2" | "p" | "div"; stagger?: number }) {
  const ref = React.useRef<HTMLHeadingElement>(null);
  const seen = useInView(ref, { once: true, margin: "-10% 0px" });
  return (
    <As ref={ref as React.RefObject<never>} className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span className="inline-block" initial={{ y: "110%", rotate: 4 }} animate={seen ? { y: "0%", rotate: 0 } : undefined} transition={{ duration: 0.9, delay: delay + i * stagger, ease: [0.16, 1, 0.3, 1] }}>
            {w}{" "}
          </motion.span>
        </span>
      ))}
    </As>
  );
}

/** A call to action with Apple's hover behaviour: a soft light follows the pointer across the surface (the visionOS hover
    effect), the button lifts a little on hover and settles under the finger on press, on a spring. The native pointer
    stays, as on apple.com. */
export function Magnetic({ children, className, href, onClick, tone = "gold" }: { children: React.ReactNode; className?: string; href?: string; onClick?: () => void; strength?: number; tone?: "gold" | "glass" | "green" }) {
  const ref = React.useRef<HTMLAnchorElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`); el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const cls = tone === "gold" ? "bg-[linear-gradient(180deg,#f2dc58,#d6ba20)] text-[#1d1700] shadow-[0_1px_0_rgb(255_255_255/0.5)_inset,0_18px_40px_-16px_rgb(223_196_43/0.8)]" : tone === "green" ? "bg-[#0C653A] text-white shadow-[0_18px_40px_-16px_rgb(12_101_58/0.9)]" : "bg-white/[0.08] text-white ring-1 ring-inset ring-white/15 backdrop-blur-xl";
  return (
    <motion.a ref={ref} href={href} onClick={onClick} onPointerMove={move}
      whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} transition={{ type: "spring", stiffness: 420, damping: 26, mass: 0.6 }}
      className={cn("apple-hover group relative inline-flex h-14 items-center justify-center gap-2 overflow-hidden rounded-full px-7 text-[16px] font-semibold tracking-[-0.01em] [-webkit-tap-highlight-color:transparent]", cls, className)}>
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: "radial-gradient(120px circle at var(--mx, 50%) var(--my, 50%), rgb(255 255 255 / 0.38), transparent 70%)" }} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </motion.a>
  );
}

/** Kept so older imports still compile. The site now uses the native pointer, as Apple's own sites do. */
export function Cursor() { return null; }

/** Section label. Kept for older imports; new sections use Kicker from ./scenes. */
export function Eyebrow({ children, light }: { n?: string; children: React.ReactNode; light?: boolean }) {
  return <span className={cn("inline-flex h-8 items-center rounded-full px-3 text-[13px] font-semibold", light ? "bg-[#0C653A]/10 text-[#0C653A]" : "bg-white/[0.07] text-white/85 ring-1 ring-white/10")}>{children}</span>;
}
