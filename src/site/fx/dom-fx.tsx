import * as React from "react";
import { motion, useScroll, useTransform, useVelocity, useSpring, useMotionValue, useMotionValueEvent, useAnimationFrame, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { asset, reduced } from "../kit";

/* Effects built from the page itself: the liquid cursor reveal, the 3D page flythrough, the product flip,
   the genie scroll, the clip-path reveal and the cylinder carousel. */

/* ------------------------------------------------------------------------------------------------------------ */
/** The top layer is the city as it looks. The pointer moves a soft lens across it that shows the layer Amlak sees
    underneath: the same street in night ink, with each building carrying its record. On touch screens the lens moves
    by itself. The lens mask is drawn at a quarter of the size and scaled up, which blurs it for free and keeps phones cool. */
const LAYER: { x: string; y: string; icon: string; k: string; v: string; m?: boolean }[] = [
  { x: "58%", y: "16%", icon: "shield-check", k: "Title verified", v: "Dubai REST, today", m: true },
  { x: "72%", y: "38%", icon: "coins", k: "Rent paid monthly", v: "Net yield 4.9% after costs" },
  { x: "14%", y: "20%", icon: "badge-check", k: "Listing permit valid", v: "Trakheesi 71234590", m: true },
  { x: "52%", y: "56%", icon: "chart-pie", k: "Shares from AED 500", v: "1,284 holders on the register" },
  { x: "80%", y: "64%", icon: "vault", k: "Held in escrow", v: "Released on handover" },
];

export function LiquidReveal({ video, poster, children, className }: { video: string; poster: string; fallback?: string; children: React.ReactNode; className?: string }) {
  const host = React.useRef<HTMLDivElement>(null);
  const cv = React.useRef<HTMLCanvasElement>(null);
  const vid = React.useRef<HTMLVideoElement>(null);
  React.useEffect(() => {
    const el = host.current!, c = cv.current!, v = vid.current!;
    const ctx = c.getContext("2d")!;
    const mask = document.createElement("canvas"), mx = mask.getContext("2d")!;
    const Q = 4;
    const pts: { x: number; y: number; r: number; life: number }[] = [];
    let w = 0, h = 0, raf = 0, on = true, auto = !matchMedia("(pointer: fine)").matches, lastMove = 0;
    let lens = { x: -999, y: -999, a: 0 };
    const size = () => {
      const r = el.getBoundingClientRect();
      w = c.width = Math.round(r.width); h = c.height = Math.round(r.height);
      mask.width = Math.ceil(w / Q); mask.height = Math.ceil(h / Q);
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(el);
    const add = (x: number, y: number, r: number) => { pts.push({ x, y, r, life: 1 }); if (pts.length > 90) pts.shift(); lens = { x, y, a: 1 }; };
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); add(e.clientX - r.left, e.clientY - r.top, Math.min(w, h) * 0.14); lastMove = performance.now(); auto = false; };
    el.addEventListener("pointermove", move);
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) frame(); }); io.observe(el);
    // Until the footage can play, the top layer shows its own still frame, so the hero is never empty.
    const still = new Image(); still.src = poster;
    const cover = () => {
      const src: CanvasImageSource = v.readyState >= 2 ? v : still;
      const vw = (v.readyState >= 2 ? v.videoWidth : still.naturalWidth) || 1280, vh = (v.readyState >= 2 ? v.videoHeight : still.naturalHeight) || 720, s = Math.max(w / vw, h / vh);
      ctx.drawImage(src, (w - vw * s) / 2, (h - vh * s) / 2, vw * s, vh * s);
    };
    let tick = 0;
    const frame = () => {
      if (!on) { raf = 0; return; }
      const t = performance.now();
      if ((auto || t - lastMove > 2800) && tick++ % 3 === 0) { const k = t / 1000; add(w * (0.62 + 0.24 * Math.sin(k * 0.55)), h * (0.42 + 0.18 * Math.sin(k * 0.9)), Math.min(w, h) * 0.13); }
      mx.clearRect(0, 0, mask.width, mask.height);
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i]; p.life -= 0.0105; p.r *= 1.006;
        if (p.life <= 0) { pts.splice(i, 1); continue; }
        const x = p.x / Q, y = p.y / Q, r = p.r / Q;
        const g = mx.createRadialGradient(x, y, 0, x, y, r);
        const a = Math.min(1, p.life * 1.4);
        g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.55, `rgba(255,255,255,${a * 0.85})`); g.addColorStop(1, "rgba(255,255,255,0)");
        mx.fillStyle = g; mx.beginPath(); mx.arc(x, y, r, 0, Math.PI * 2); mx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      if (v.readyState >= 2 || still.complete && still.naturalWidth) cover(); else { ctx.fillStyle = "#04130e"; ctx.fillRect(0, 0, w, h); }
      ctx.globalCompositeOperation = "destination-out";
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      ctx.drawImage(mask, 0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
      // A thin gold rim marks the edge of the lens, the way light catches the edge of glass.
      lens.a *= 0.965;
      if (lens.a > 0.02) {
        const R = Math.min(w, h) * 0.16;
        const g = ctx.createRadialGradient(lens.x, lens.y, R * 0.78, lens.x, lens.y, R * 1.05);
        g.addColorStop(0, "rgba(223,196,43,0)"); g.addColorStop(0.7, `rgba(223,196,43,${0.22 * lens.a})`); g.addColorStop(1, "rgba(223,196,43,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lens.x, lens.y, R * 1.05, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    if (reduced()) auto = false;
    frame();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); el.removeEventListener("pointermove", move); };
  }, [poster]);
  return (
    <div ref={host} className={cn("relative overflow-hidden", className)}>
      {/* Underneath: the same street at night, every building a record with a title, a permit and an income. */}
      <div className="absolute inset-0 bg-[#04130e]">
        <video poster={poster} autoPlay muted loop playsInline className="size-full object-cover opacity-70 [filter:grayscale(1)_contrast(1.15)_brightness(0.55)]"><source src={video} type="video/mp4" /></video>
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_70%_30%,rgb(12_101_58/0.55),rgb(4_19_14/0.9)_70%)] mix-blend-multiply" />
        <div className="absolute inset-0 opacity-60 [background-image:radial-gradient(rgb(223_196_43/0.35)_1px,transparent_1.2px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_65%_40%,#000_25%,transparent_75%)]" />
        <svg className="absolute inset-0 size-full" aria-hidden>
          {LAYER.map((a, i) => i > 0 && <line key={a.k} x1={LAYER[i - 1].x} y1={LAYER[i - 1].y} x2={a.x} y2={a.y} stroke="rgb(223 196 43 / 0.22)" strokeWidth="1" strokeDasharray="3 5" />)}
        </svg>
        {LAYER.map((a) => (
          <div key={a.k} className={cn("absolute -translate-x-1/2 -translate-y-1/2", !a.m && "hidden md:block")} style={{ left: a.x, top: a.y }}>
            <span className="absolute start-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#DFC42B] shadow-[0_0_0_6px_rgb(223_196_43/0.18),0_0_18px_rgb(223_196_43/0.8)]" />
            <div className="ms-5 mt-5 flex w-max items-center gap-2.5 rounded-[14px] border border-white/10 bg-[#04130e]/75 py-2 pe-3.5 ps-2.5 shadow-[0_12px_30px_-12px_rgb(0_0_0/0.7)] backdrop-blur-md">
              <span className="grid size-8 place-items-center rounded-[10px] bg-[linear-gradient(145deg,#0c653a,#063a24)] text-[#DFC42B]"><svg viewBox="0 0 24 24" className="size-[17px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="8" /><path d="M8.5 12.2l2.4 2.4 4.6-5" /></svg></span>
              <span className="leading-tight"><span className="block text-[13px] font-semibold text-white">{a.k}</span><span className="block text-[11.5px] text-white/60">{a.v}</span></span>
            </div>
          </div>
        ))}
      </div>
      <video ref={vid} poster={poster} autoPlay muted loop playsInline className="hidden"><source src={video} type="video/mp4" /></video>
      <canvas ref={cv} className="absolute inset-0 size-full" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(2_13_10/0.5)_0%,transparent_28%,transparent_55%,rgb(2_13_10/0.9)_100%)]" />
      <div className="relative">{children}</div>
    </div>
  );
}

/** Progress of a tall section through the screen, 0 at its top and 1 at its end. */
export function useSectionProgress(ref: React.RefObject<HTMLElement | null>) {
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return scrollYProgress;
}

/* ------------------------------------------------------------------------------------------------------------ */
/** Screens of the Amlak team console laid out like pages on a desk: the front one fills the view, then the
    stack tips back and flies into depth as you scroll. */
export function Flythrough({ pages }: { pages: { src: string; label: string }[] }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const p = useSectionProgress(ref);
  // Phones get a shorter run and a larger stack, so the screen never sits empty while scrolling.
  const narrow = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
  const tilt = useTransform(p, [0, 0.35, 1], narrow ? [0, 42, 48] : [0, 58, 64]);
  const scale = useTransform(p, [0, 0.35, 1], narrow ? [1, 0.9, 0.82] : [1, 0.62, 0.48]);
  const lift = useTransform(p, [0, 0.35, 1], ["0%", "6%", "-4%"]);
  return (
    <div ref={ref} className={narrow ? "relative h-[190vh]" : "relative h-[320vh]"}>
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden [perspective:1400px]">
        <motion.div style={{ rotateX: tilt, scale, y: lift }} className="relative aspect-[16/10] w-[min(1100px,94vw)] [transform-style:preserve-3d] md:w-[min(1100px,88vw)]">
          {pages.map((pg, i) => <FlyPage key={pg.src} pg={pg} i={i} n={pages.length} p={p} />)}
        </motion.div>
      </div>
    </div>
  );
}

function FlyPage({ pg, i, n, p }: { pg: { src: string; label: string }; i: number; n: number; p: MotionValue<number> }) {
  // Each page flies past in turn; the last one stays, so the section ends on a screen.
  const last = i === n - 1;
  const start = 0.32 + (i / n) * 0.55;
  const z = useTransform(p, [0, 0.3, start, Math.min(1, start + 0.22)], [-i * 6, -i * 70, -i * 70, last ? -i * 70 : 900]);
  const y = useTransform(p, [0, 0.3, start, Math.min(1, start + 0.22)], [0, i * 34, i * 34, last ? i * 34 : -260]);
  const o = useTransform(p, [start, Math.min(1, start + 0.22)], [1, last ? 1 : 0]);
  return (
    <motion.figure style={{ z, y, opacity: o, zIndex: n - i }} className="absolute inset-0 overflow-hidden rounded-[18px] border border-white/10 bg-[#04130f] shadow-[0_40px_120px_-30px_rgb(0_0_0/0.8)]">
      <img src={pg.src} alt="" loading="lazy" className="size-full object-cover object-top" />
      <figcaption className="absolute bottom-3 start-3 rounded-full bg-black/60 px-3 py-1 text-[12px] font-semibold text-white backdrop-blur">{pg.label}</figcaption>
    </motion.figure>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/** The Amlak card turns as you scroll; what it says changes mid-turn. */
export function ProductFlip({ steps }: { steps: { word: string; title: string; text: string }[] }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const p = useSectionProgress(ref);
  const rot = useTransform(p, [0, 1], [-18, 360 * 2 - 18]);
  const ry = useSpring(rot, { stiffness: 90, damping: 22 });
  const [k, setK] = React.useState(0);
  useMotionValueEvent(p, "change", (v) => setK(Math.min(steps.length - 1, Math.floor(v * steps.length))));
  return (
    <div ref={ref} className="relative h-[300vh]">
      <div className="sticky top-0 grid h-screen items-center gap-10 overflow-hidden px-6 md:grid-cols-2 md:px-16">
        <div className="absolute start-6 top-24 z-10 md:start-16 md:top-28"><span className="inline-flex h-8 items-center gap-2 rounded-full bg-white/[0.07] px-3 text-[13px] font-semibold text-white/85 ring-1 ring-white/10 backdrop-blur"><svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="#DFC42B" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12A9 9 0 1 1 12 3v9z" /><path d="M21 12a9 9 0 0 0-9-9v9z" /></svg>Property Share</span></div>
        <div className="relative z-10 h-[300px] max-w-[520px] md:h-[380px]">
          {steps.map((s, i) => (
            <motion.div key={s.word} initial={false} animate={{ opacity: i === k ? 1 : 0, y: i === k ? 0 : i < k ? -30 : 30 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className={cn("absolute inset-x-0 top-1/2 -translate-y-1/2", i === k ? "pointer-events-auto" : "pointer-events-none")}>
              <div className="inline-flex h-8 items-center gap-2 rounded-full bg-white/[0.07] px-3 text-[13px] font-semibold text-white/85 ring-1 ring-white/10">{steps.map((x, j) => <span key={x.word} className={cn("size-1.5 rounded-full transition-colors", j === i ? "bg-[#DFC42B]" : "bg-white/25")} />)}<span className="ms-1">{s.word}</span><span className="text-white/45">{i + 1} of {steps.length}</span></div>
              <h3 className="mt-3 text-[clamp(34px,5vw,64px)] font-bold leading-[1.02] tracking-[-0.035em] text-white">{s.title}</h3>
              <p className="mt-4 text-[17px] leading-relaxed text-white/65">{s.text}</p>
            </motion.div>
          ))}
        </div>
        <div className="flex justify-center [perspective:1600px]">
          <motion.div style={{ rotateY: ry, rotateX: 8 }} className="relative aspect-[1.586/1] w-[min(460px,80vw)] [transform-style:preserve-3d]">
            <CardFace word={steps[k]?.word ?? ""} />
            <div className="absolute inset-0 overflow-hidden rounded-[26px] border border-white/10 bg-[linear-gradient(135deg,#DFC42B,#a88f12)] p-7 text-[#1d1700] [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <div className="h-10 w-full rounded bg-[#1d1700]/80" />
              <div className="mt-6 text-[13px] font-semibold uppercase tracking-[0.2em] opacity-70">{steps[k]?.word}</div>
              <div className="mt-1 text-[28px] font-bold tracking-[-0.02em]">{steps[k]?.title.split(".")[0]}</div>
              <div className="absolute bottom-6 end-7 text-[13px] font-semibold opacity-70">Sharia compliant · DLD registered</div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function CardFace({ word }: { word: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[26px] border border-white/15 bg-[radial-gradient(120%_90%_at_10%_0%,#1fa463_0%,#0C653A_45%,#001E20_100%)] p-7 text-white shadow-[0_50px_120px_-30px_rgb(12_101_58/0.9)] [backface-visibility:hidden]">
      <svg aria-hidden viewBox="0 0 400 250" className="absolute inset-0 size-full opacity-25"><path d="M-20 200 C 80 60, 220 20, 420 120" fill="none" stroke="#DFC42B" strokeWidth="2" /><path d="M-20 230 C 100 100, 240 70, 420 160" fill="none" stroke="#DFC42B" strokeWidth="1" /></svg>
      <div className="relative flex items-start justify-between"><img src={asset("brand/amlak-tile.png")} alt="" className="size-12 rounded-[10px]" /><span className="text-[13px] font-semibold uppercase tracking-[0.2em] text-[#DFC42B]">{word}</span></div>
      <div className="absolute bottom-7 start-7 end-7 flex items-end justify-between">
        <div><div className="text-[12px] text-white/60">Amlak member · Gold</div><div className="mt-0.5 font-mono text-[18px] tracking-[0.18em]">AM 7932 2305</div></div>
        <div className="flex -space-x-2"><span className="size-8 rounded-full bg-[#DFC42B]/90" /><span className="size-8 rounded-full bg-white/70" /></div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/** Cards bend with the speed of the scroll, pinched at one end like a genie, and settle when it stops. */
export function GenieList({ items }: { items: { title: string; text: string; img: string; tag: string; href: string }[] }) {
  const { scrollY } = useScroll();
  const v = useVelocity(scrollY);
  const sv = useSpring(v, { stiffness: 140, damping: 24 });
  const skew = useTransform(sv, [-3000, 0, 3000], [7, 0, -7]);
  const pinch = useTransform(sv, (x) => Math.min(22, Math.abs(x) / 90));
  const clip = useTransform(pinch, (q) => `polygon(${q}% 0%, ${100 - q}% 0%, 100% 100%, 0% 100%)`);
  const sy = useTransform(sv, (x) => 1 + Math.min(0.18, Math.abs(x) / 9000));
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {items.map((it, i) => (
        <motion.a key={it.title} href={it.href} data-cursor="hover" style={{ skewY: skew, scaleY: sy, clipPath: clip }} className={cn("group relative block overflow-hidden rounded-[28px] bg-[#04130f]", i % 2 && "md:translate-y-24")}>
          <div className="relative aspect-[4/5] overflow-hidden">
            <img src={it.img} alt="" loading="lazy" className="size-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgb(0_30_32/0.92))]" />
            <span className="absolute start-5 top-5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-xl">{it.tag}</span>
            <div className="absolute inset-x-6 bottom-6 text-white"><div className="text-[28px] font-bold tracking-[-0.025em]">{it.title}</div><div className="mt-1.5 text-[15px] leading-relaxed text-white/70">{it.text}</div></div>
          </div>
        </motion.a>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/** A thin slit opens into a full-screen film as you scroll; words slide away from it. */
export function ClipReveal({ video, poster, fallback, left, right }: { video: string; poster: string; fallback?: string; left: string; right: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const p = useSectionProgress(ref);
  const inset = useTransform(p, [0, 0.6], ["inset(46% 42% 46% 42% round 999px)", "inset(0% 0% 0% 0% round 0px)"]);
  const lx = useTransform(p, [0, 0.6], ["0vw", "-40vw"]);
  const rx = useTransform(p, [0, 0.6], ["0vw", "40vw"]);
  const fade = useTransform(p, [0.4, 0.6], [1, 0]);
  const cap = useTransform(p, [0.62, 0.8], [0, 1]);
  return (
    <div ref={ref} className="relative h-[260vh]">
      <div className="sticky top-0 h-screen overflow-hidden">
        <motion.div style={{ clipPath: inset }} className="absolute inset-0">
          <video poster={poster} autoPlay muted loop playsInline className="size-full object-cover"><source src={video} type="video/mp4" /></video>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgb(2_13_10/0.85))]" />
        </motion.div>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-[10vw] text-[clamp(30px,8vw,128px)] font-bold tracking-[-0.045em] text-white md:gap-[18vw]">
          <motion.span style={{ x: lx, opacity: fade }}>{left}</motion.span>
          <motion.span style={{ x: rx, opacity: fade }}>{right}</motion.span>
        </div>
        <motion.div style={{ opacity: cap }} className="absolute inset-x-6 bottom-14 mx-auto max-w-[760px] text-center text-white md:bottom-20">
          <div className="text-[clamp(28px,4vw,52px)] font-bold leading-[1.05] tracking-[-0.035em]">Every home on Amlak arrives with its title checked, its value known and its paperwork already moving.</div>
        </motion.div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/** A ring of partner cards in 3D. It turns with the scroll and can be dragged, with momentum. */
export function Cylinder({ cards }: { cards: { name: string; what: string; logo?: string; group: string }[] }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const drag = useMotionValue(0);
  const vel = React.useRef(0);
  const dragging = React.useRef<{ x: number; at: number } | null>(null);
  const rot = useTransform([scrollYProgress, drag] as MotionValue<number>[], (v: number[]) => -v[0] * 220 + v[1]);
  useAnimationFrame(() => { if (!dragging.current && Math.abs(vel.current) > 0.01) { drag.set(drag.get() + vel.current); vel.current *= 0.95; } });
  const n = cards.length, W = 230, R = Math.round((W / 2) / Math.tan(Math.PI / n)) + 30;
  return (
    <div ref={ref} className="relative h-[560px] select-none overflow-hidden [perspective:1800px]"
      onPointerDown={(e) => { dragging.current = { x: e.clientX, at: performance.now() }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => { if (!dragging.current) return; const dx = e.clientX - dragging.current.x; drag.set(drag.get() + dx * 0.25); vel.current = dx * 0.25; dragging.current.x = e.clientX; }}
      onPointerUp={() => { dragging.current = null; }} onPointerCancel={() => { dragging.current = null; }} data-cursor="hover">
      <motion.div style={{ rotateY: rot, z: -R }} className="absolute left-1/2 top-1/2 -ml-[115px] -mt-[150px] h-[300px] w-[230px] [transform-style:preserve-3d]">
        {cards.map((c, i) => (
          <div key={c.name} className="absolute inset-0 flex flex-col justify-between rounded-[22px] border border-white/10 bg-[linear-gradient(160deg,#0b2a21,#04130f)] p-5 text-white shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)] [backface-visibility:hidden]" style={{ transform: `rotateY(${(360 / n) * i}deg) translateZ(${R}px)` }}>
            <div className="flex items-center justify-between"><span className="grid size-12 place-items-center overflow-hidden rounded-[12px] bg-white p-1.5">{c.logo ? <img src={c.logo} alt="" className="size-full object-contain" draggable={false} /> : <span className="text-[14px] font-bold text-[#0C653A]">{c.name.slice(0, 2)}</span>}</span><span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/70">{c.group}</span></div>
            <div><div className="text-[20px] font-bold tracking-[-0.02em]">{c.name}</div><div className="mt-1 text-[13px] leading-snug text-white/60">{c.what}</div></div>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
