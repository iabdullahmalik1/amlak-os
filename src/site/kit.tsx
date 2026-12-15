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

/** A button that leans toward the pointer and springs back. */
export function Magnetic({ children, className, href, onClick, strength = 0.35, tone = "gold" }: { children: React.ReactNode; className?: string; href?: string; onClick?: () => void; strength?: number; tone?: "gold" | "glass" | "green" }) {
  const ref = React.useRef<HTMLAnchorElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 });
  const move = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * strength);
    y.set((e.clientY - r.top - r.height / 2) * strength);
  };
  const cls = tone === "gold" ? "bg-[linear-gradient(180deg,#f0d84f,#d4b81f)] text-[#1d1700] shadow-[0_18px_40px_-16px_rgb(223_196_43/0.8)]" : tone === "green" ? "bg-[#0C653A] text-white shadow-[0_18px_40px_-16px_rgb(12_101_58/0.9)]" : "border border-white/15 bg-white/[0.06] text-white backdrop-blur-xl";
  return (
    <motion.a ref={ref} href={href} onClick={onClick} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }} style={{ x, y }} data-cursor="hover"
      className={cn("relative inline-flex h-14 items-center justify-center gap-2 rounded-full px-7 text-[16px] font-semibold", cls, className)}>
      <motion.span style={{ x: useSpring(x, { stiffness: 300, damping: 20 }) }} className="inline-flex items-center gap-2">{children}</motion.span>
    </motion.a>
  );
}

/** A dot that follows the pointer exactly and a ring that trails it, growing over anything clickable. */
export function Cursor() {
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 }), ry = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });
  const [hover, setHover] = React.useState(false);
  const [down, setDown] = React.useState(false);
  const [fine, setFine] = React.useState(false);
  React.useEffect(() => {
    const mq = matchMedia("(pointer: fine)");
    setFine(mq.matches);
    const mv = (e: PointerEvent) => { x.set(e.clientX); y.set(e.clientY); setHover(!!(e.target as HTMLElement)?.closest("a, button, [data-cursor]")); };
    const dn = () => setDown(true), up = () => setDown(false);
    addEventListener("pointermove", mv); addEventListener("pointerdown", dn); addEventListener("pointerup", up);
    return () => { removeEventListener("pointermove", mv); removeEventListener("pointerdown", dn); removeEventListener("pointerup", up); };
  }, [x, y]);
  if (!fine) return null;
  return (
    <>
      <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[200] size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#DFC42B] mix-blend-difference" style={{ x, y }} />
      <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[199] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/50 mix-blend-difference" style={{ x: rx, y: ry }}
        animate={{ width: hover ? 64 : 36, height: hover ? 64 : 36, opacity: hover ? 1 : 0.6, scale: down ? 0.8 : 1 }} transition={{ type: "spring", stiffness: 300, damping: 24 }} />
    </>
  );
}

/** Section label. Kept for older imports; new sections use Kicker from ./scenes. */
export function Eyebrow({ children, light }: { n?: string; children: React.ReactNode; light?: boolean }) {
  return <span className={cn("inline-flex h-8 items-center rounded-full px-3 text-[13px] font-semibold", light ? "bg-[#0C653A]/10 text-[#0C653A]" : "bg-white/[0.07] text-white/85 ring-1 ring-white/10")}>{children}</span>;
}
