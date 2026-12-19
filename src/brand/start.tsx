import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { AmlakTile, PoweredByDao } from "./brand";

/** A slow network of points in Amlak gold and green: the living background behind the start screens. */
export function LivingBackground({ className, density = 70 }: { className?: string; density?: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  React.useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pts = Array.from({ length: density }, (_, i) => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.00018, vy: (Math.random() - 0.5) * 0.00018, gold: i % 5 === 0, r: 0.6 + Math.random() * 1.4 }));
    const mouse = { x: -1, y: -1 };
    const size = () => { const r = c.getBoundingClientRect(); w = r.width; h = r.height; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        if (!reduce) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1; }
        if (mouse.x >= 0) { const dx = mouse.x - p.x * w, dy = mouse.y - p.y * h, d = Math.hypot(dx, dy); if (d < 160) { p.x += (dx / d) * 0.00012; p.y += (dy / d) * 0.00012; } }
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        const d = Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);
        if (d < 130) { ctx.strokeStyle = `rgba(79,209,142,${(1 - d / 130) * 0.16})`; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke(); }
      }
      for (const p of pts) { ctx.fillStyle = p.gold ? "rgba(223,196,43,0.85)" : "rgba(130,230,180,0.55)"; ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2); ctx.fill(); }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    size(); draw();
    const ro = new ResizeObserver(() => { size(); if (reduce) draw(); });
    ro.observe(c);
    const mv = (e: PointerEvent) => { const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    window.addEventListener("pointermove", mv);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("pointermove", mv); };
  }, [density, reduce]);
  return <canvas ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-0 size-full", className)} />;
}

/** The night-green backdrop shared by every Amlak start, sign-in and loading screen. */
export function NightBackdrop({ particles = true }: { particles?: boolean }) {
  return (
    <>
      <div aria-hidden className="absolute inset-0 bg-[#020c0b]" />
      <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(60% 50% at 50% 38%, rgb(12 101 58 / 0.34), transparent 70%), radial-gradient(40% 40% at 88% 96%, rgb(223 196 43 / 0.10), transparent 70%), radial-gradient(40% 40% at 6% 4%, rgb(0 90 80 / 0.30), transparent 70%)" }} />
      {particles && <LivingBackground />}
      <svg aria-hidden viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full opacity-[0.2]">
        <defs><linearGradient id="st-arch" x1="0" x2="1"><stop offset="0" stopColor="#DFC42B" stopOpacity="0" /><stop offset="0.5" stopColor="#DFC42B" /><stop offset="1" stopColor="#DFC42B" stopOpacity="0" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${-120 + i * 36} ${720 - i * 16} C ${300 + i * 30} ${170 + i * 46}, ${760 - i * 22} ${110 + i * 36}, 1330 ${520 - i * 28}`} fill="none" stroke="url(#st-arch)" strokeWidth={1.1} />)}
      </svg>
    </>
  );
}

type Door = { key: string; title: string; sub: string; icon: string; href?: string; onClick?: () => void; accent: "green" | "gold" | "white" };

/** First screen: the Amlak mark, then the three ways in. */
export function StartScreen({ onPlatform, instant }: { onPlatform: () => void; instant?: boolean }) {
  const reduce = useReducedMotion();
  const [ready, setReady] = React.useState(!!instant);
  React.useEffect(() => { if (instant) return; const t = setTimeout(() => setReady(true), reduce ? 50 : 1500); return () => clearTimeout(t); }, [reduce, instant]);
  const base = import.meta.env.BASE_URL;
  const doors: Door[] = [
    { key: "app", title: "Amlak app", sub: "Open an account, verify and invest", icon: "smartphone", href: `${base}app/`, accent: "green" },
    { key: "team", title: "Admin panel", sub: "Every venture, desk and control", icon: "shield-check", href: `${base}admin/`, accent: "gold" },
    { key: "views", title: "Platform views", sub: "Every stakeholder, live and in sync", icon: "layout-grid", onClick: onPlatform, accent: "white" },
  ];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} className="fixed inset-0 z-[100] overflow-hidden text-white">
      <NightBackdrop />
      <div className="relative flex h-full flex-col items-center justify-center px-6">
        <motion.div layout className="flex flex-col items-center text-center" transition={{ duration: 0.7, ease: [0.2, 0, 0, 1] }}>
          <motion.div initial={{ opacity: 0, y: 12, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, ease: [0.05, 0.7, 0.1, 1] }} className="relative">
            <motion.span aria-hidden className="absolute -inset-8 rounded-full bg-[#DFC42B]/20 blur-3xl" animate={reduce ? undefined : { opacity: [0.5, 0.9, 0.5] }} transition={{ duration: 4, repeat: Infinity }} />
            <span className="relative block rounded-[18px] shadow-[0_24px_70px_-12px_rgb(223_196_43/0.5)]"><AmlakTile size={84} /></span>
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6 }} className="mt-8 text-[48px] font-semibold leading-none tracking-[-0.035em] sm:text-[64px]">Amlak</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.6 }} className="mt-4 max-w-[520px] text-[17px] leading-relaxed text-white/65 sm:text-[19px]">
            Homes, financing, tokenized property, funds and markets, on one operating system.
          </motion.p>
          {!ready && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-10 h-[3px] w-40 overflow-hidden rounded-full bg-white/10">
              <motion.span className="block h-full rounded-full bg-[linear-gradient(90deg,#1fa463,#DFC42B)]" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: reduce ? 0 : 1.3, ease: [0.2, 0, 0, 1] }} />
            </motion.div>
          )}
        </motion.div>
        <AnimatePresence>
          {ready && (
            <motion.div initial="hide" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }} className="mt-12 grid w-full max-w-[920px] gap-3 sm:grid-cols-3">
              {doors.map((d) => {
                const inner = (
                  <>
                    <span className={cn("grid size-11 place-items-center rounded-[14px]", d.accent === "green" ? "bg-[#1fa463] text-white" : d.accent === "gold" ? "bg-[#DFC42B] text-[#1d1700]" : "bg-white text-[#032015]")}><Icon name={d.icon} className="size-[22px]" /></span>
                    <span className="mt-5 block text-[19px] font-semibold tracking-[-0.01em]">{d.title}</span>
                    <span className="mt-1 block text-[14px] text-white/55">{d.sub}</span>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white/80 transition-colors group-hover:text-white">Open<Icon name="arrow-right" className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
                  </>
                );
                const cls = "group block rounded-[22px] border border-white/[0.09] bg-white/[0.04] p-6 text-start backdrop-blur-xl transition-[background-color,border-color] duration-200 hover:border-white/20 hover:bg-white/[0.07]";
                return (
                  <motion.div key={d.key} variants={{ hide: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.05, 0.7, 0.1, 1] } } }}>
                    {d.href ? <a href={d.href} className={cls}>{inner}</a> : <button type="button" onClick={d.onClick} className={cn(cls, "w-full")}>{inner}</button>}
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="absolute inset-x-0 bottom-6 flex justify-center"><PoweredByDao height={26} /></div>
    </motion.div>
  );
}

/** A short branded loading screen for the app and the team console. */
export function OpeningScreen({ title, onDone }: { title: string; onDone: () => void }) {
  const reduce = useReducedMotion();
  React.useEffect(() => { const t = setTimeout(onDone, reduce ? 50 : 1100); return () => clearTimeout(t); }, [onDone, reduce]);
  return (
    <motion.div exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="fixed inset-0 z-[100] grid place-items-center overflow-hidden text-white">
      <NightBackdrop particles={false} />
      <div className="relative flex flex-col items-center">
        <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.05, 0.7, 0.1, 1] }} className="rounded-[16px] shadow-[0_20px_60px_-12px_rgb(223_196_43/0.5)]"><AmlakTile size={64} /></motion.span>
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-5 text-[22px] font-semibold tracking-[-0.02em]">{title}</motion.div>
        <div className="mt-6 h-[3px] w-28 overflow-hidden rounded-full bg-white/10"><motion.span className="block h-full rounded-full bg-[linear-gradient(90deg,#1fa463,#DFC42B)]" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: reduce ? 0 : 1, ease: [0.2, 0, 0, 1] }} /></div>
      </div>
      <div className="absolute inset-x-0 bottom-6 flex justify-center"><PoweredByDao height={24} /></div>
    </motion.div>
  );
}
