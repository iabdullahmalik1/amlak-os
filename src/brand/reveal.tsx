/* The Amlak brand reveal, the first screen of the site (full) and the app (short).
   Act one is real-time 3D (reveal3d.ts): a studio of light, a seed that opens into a chrome ring, and the app icon
   arriving as a solid chrome object with the tile on its glass face, settling square to the camera at the size the
   page will use. The page then takes over the same icon: on a phone home screen, in a browser tab, and in the lockup
   with radar rings and the name. If WebGL is not available the icon simply scales in. Skippable, once per session. */
import * as React from "react";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "@/ui/icon";
import { PoweredByDao } from "./brand";
import { AppIcon } from "./metal";

const EASE = [0.2, 0, 0, 1] as const;
const DECEL = [0.05, 0.7, 0.1, 1] as const;
const ICON = 120; // the icon's drawn size in stage pixels
const STAGE = { w: 720, h: 440 };
const LOCK = 86; // the icon's size in the lockup
const GAP = 16;

type Variant = "full" | "short";
/** Scene start times in ms. A scene missing from a variant is skipped. */
/** Length of the 3D act, then each later scene's start after it (ms), and the end. */
const PLAN: Record<Variant, { three: number; scenes: number[]; at: number[]; end: number }> = {
  full: { three: 4.8, scenes: [2, 3, 4], at: [0, 1700, 3300], end: 5600 },
  short: { three: 3.4, scenes: [2, 4], at: [0, 1500], end: 3200 },
};

/** Types text one character at a time with a caret. */
export function Typed({ text, delay = 0, speed = 60, className, caretClass = "bg-white" }: { text: string; delay?: number; speed?: number; className?: string; caretClass?: string }) {
  const [n, setN] = React.useState(0);
  const [done, setDone] = React.useState(false);
  React.useEffect(() => {
    let iv = 0;
    const t = window.setTimeout(() => {
      iv = window.setInterval(() => setN((k) => { if (k + 1 >= text.length) { window.clearInterval(iv); window.setTimeout(() => setDone(true), 650); } return Math.min(text.length, k + 1); }), speed);
    }, delay);
    return () => { window.clearTimeout(t); window.clearInterval(iv); };
  }, [text, delay, speed]);
  return (
    <span className={className}>
      {text.slice(0, n)}
      {!done && <span aria-hidden className={`ms-[1px] inline-block h-[1em] w-[1.5px] translate-y-[0.12em] animate-[caret_0.9s_steps(1)_infinite] ${caretClass}`} />}
    </span>
  );
}

/** The dark stage: a wireframe globe and a perspective floor grid, both in brand green at low opacity. */
export function WireStage({ intensity = 1 }: { intensity?: number }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[#010605]" />
      <div className="absolute inset-0" style={{ background: "radial-gradient(55% 45% at 50% 42%, rgb(12 101 58 / 0.22), transparent 70%), radial-gradient(35% 30% at 50% 100%, rgb(223 196 43 / 0.07), transparent 70%)" }} />
      {/* floor grid */}
      <div className="absolute inset-x-[-50%] bottom-[-10%] h-[70%] [perspective:520px]" style={{ opacity: 0.55 * intensity }}>
        <motion.div
          className="absolute inset-0 origin-bottom"
          style={{ transform: "rotateX(64deg)", backgroundImage: "linear-gradient(to right, rgb(120 220 170 / 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgb(120 220 170 / 0.16) 1px, transparent 1px)", backgroundSize: "64px 64px", maskImage: "radial-gradient(60% 80% at 50% 0%, #000 10%, transparent 75%)", WebkitMaskImage: "radial-gradient(60% 80% at 50% 0%, #000 10%, transparent 75%)" }}
          animate={reduce ? undefined : { backgroundPositionY: ["0px", "64px"] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }}
        />
      </div>
      {/* wireframe globe */}
      <motion.svg viewBox="-300 -300 600 600" className="absolute left-1/2 top-[44%] w-[min(120vw,980px)] -translate-x-1/2 -translate-y-1/2" style={{ opacity: 0.32 * intensity }}
        animate={reduce ? undefined : { rotate: [0, 12] }} transition={{ duration: 14, ease: "linear" }}>
        <g fill="none" stroke="rgb(140 230 185 / 0.16)" strokeWidth={0.8}>
          <circle r={260} />
          {[0.2, 0.45, 0.7, 0.9].map((k) => <ellipse key={`m${k}`} rx={260 * k} ry={260} />)}
          {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((k) => <ellipse key={`p${k}`} cy={260 * k} rx={260 * Math.sqrt(1 - k * k)} ry={22 * Math.sqrt(1 - k * k)} />)}
          <line x1={-300} x2={300} y1={0} y2={0} />
          <line y1={-300} y2={300} x1={0} x2={0} />
        </g>
      </motion.svg>
      <div className="absolute inset-0" style={{ background: "radial-gradient(80% 70% at 50% 45%, transparent 40%, #010605 100%)" }} />
    </div>
  );
}

/** Where the icon sits in each scene, in stage pixels from the centre. */
function iconPose(scene: number, reveal: boolean, lockX = -100): { x: number; y: number; scale: number; rotateY: number; rotateX: number; opacity: number } {
  switch (scene) {
    case 0: return { x: 0, y: 0, scale: 1.4, rotateY: 0, rotateX: 0, opacity: 0 };
    case 1: return { x: 0, y: 0, scale: 1.4, rotateY: 0, rotateX: 0, opacity: 1 };
    case 2: return { x: -168, y: -10, scale: 64 / ICON, rotateY: 0, rotateX: 0, opacity: 1 };
    case 3: return { x: -206, y: -126, scale: 18 / ICON, rotateY: 0, rotateX: 0, opacity: 1 };
    default: return { x: reveal ? lockX : 0, y: -14, scale: LOCK / ICON, rotateY: 0, rotateX: 0, opacity: 1 };
  }
}

/** The brand reveal. `full` runs on the site and the platform views; `short` on the app and the team console. */
export function BrandReveal({ variant = "full", title = "Amlak", tagline = "Property, finance and investment, on one operating system.", onDone }: { variant?: Variant; title?: string; tagline?: string; onDone: () => void }) {
  const reduce = useReducedMotion();
  const plan = PLAN[variant];
  // Scene 0 is the 3D act (the page icon hidden), 1 the hand-over, then 2 phone, 3 browser, 4 lockup.
  const [scene, setScene] = React.useState(reduce ? 4 : 0);
  const [reveal, setReveal] = React.useState(!!reduce);
  const [scale, setScale] = React.useState(1);
  const [three, setThree] = React.useState<"loading" | "running" | "done" | "off">(reduce ? "off" : "loading");
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const done = React.useRef(false);
  // The parent's callback changes on every render; keep the latest in a ref so the timeline is scheduled once.
  const cb = React.useRef(onDone);
  cb.current = onDone;
  const finish = React.useCallback(() => { if (!done.current) { done.current = true; cb.current(); } }, []);
  // Phones get a narrower stage, so the icon, the home screen and the lockup stay large; the browser scene is drawn
  // narrower to match.
  const narrow = typeof window !== "undefined" && window.innerWidth < 640;
  const fit = React.useCallback(() => Math.min(1, (window.innerWidth - 24) / (window.innerWidth < 640 ? 440 : STAGE.w), (window.innerHeight - 120) / STAGE.h), []);

  React.useEffect(() => {
    const f = () => setScale(fit());
    f(); window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, [fit]);

  React.useEffect(() => {
    if (reduce) { const t = window.setTimeout(finish, 900); return () => window.clearTimeout(t); }
    let alive = true, dispose: (() => void) | undefined;
    const timers: number[] = [];
    const after = () => {
      if (!alive) return;
      setScene(1); setThree("done");
      plan.scenes.forEach((sc, i) => timers.push(window.setTimeout(() => setScene(sc), 260 + plan.at[i])));
      const lockAt = 260 + plan.at[plan.scenes.indexOf(4)];
      timers.push(window.setTimeout(() => setReveal(true), lockAt + (variant === "full" ? 700 : 420)));
      timers.push(window.setTimeout(finish, 260 + plan.end));
    };
    (async () => {
      try {
        const el = canvas.current;
        if (!el || !document.createElement("canvas").getContext("webgl2")) throw new Error("no webgl");
        const { createReveal3D } = await import("./reveal3d");
        if (!alive) return;
        const r = await createReveal3D(el, plan.three, ICON * 1.4 * fit(), { x: 0, y: 0 });
        dispose = r.dispose;
        if (!alive) { r.dispose(); return; }
        setThree("running");
        await r.start();
        after();
        timers.push(window.setTimeout(() => { dispose?.(); dispose = undefined; }, 700));
      } catch (err) {
        // No WebGL: the page icon scales in on its own.
        if (import.meta.env.DEV || location.search.includes("debug")) console.warn("reveal 3D unavailable", err);
        setThree("off"); setScene(1);
        timers.push(window.setTimeout(after, 1400));
      }
    })();
    return () => { alive = false; timers.forEach((t) => window.clearTimeout(t)); dispose?.(); };
  }, [plan, reduce, finish, variant, fit]);

  React.useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [finish]);

  // Measure the wordmark so the icon and the name sit centred together.
  const wmRef = React.useRef<HTMLSpanElement>(null);
  const [wm, setWm] = React.useState(title.length * 33);
  React.useLayoutEffect(() => { if (scene === 4 && wmRef.current) setWm(wmRef.current.offsetWidth); }, [scene, title]);
  const lockX = -(LOCK + GAP + wm) / 2 + LOCK / 2;
  // In the phone and browser scenes the icon flies to a slot drawn by that scene; its layout position is read once it mounts.
  const centre = React.useRef<HTMLDivElement>(null);
  const [slot, setSlot] = React.useState<{ x: number; y: number; s: number } | null>(null);
  React.useLayoutEffect(() => {
    setSlot(null);
    if (scene !== 2 && scene !== 3) return;
    const el = centre.current?.querySelector<HTMLElement>(`[data-slot="${scene}"]`);
    if (!el || !centre.current) return;
    let x = el.offsetWidth / 2, y = el.offsetHeight / 2, n: HTMLElement | null = el;
    while (n && n !== centre.current) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent as HTMLElement | null; }
    setSlot({ x, y, s: el.offsetWidth });
  }, [scene]);
  const base = iconPose(scene, reveal, lockX);
  const pose = slot ? { ...base, x: slot.x, y: slot.y, scale: slot.s / ICON } : base;
  const letters = Array.from(title);

  return (
    <motion.div role="dialog" aria-label={`${title} is opening`} className="fixed inset-0 z-[160] overflow-hidden text-white" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.55, ease: EASE }} onClick={finish}>
      <WireStage intensity={three === "running" || three === "loading" ? 0 : scene >= 2 && scene < 4 ? 0.55 : 1} />
      <motion.canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" initial={{ opacity: 0 }} animate={{ opacity: three === "running" ? 1 : 0 }} transition={{ duration: three === "running" ? 0.5 : 0.35 }} />

      <div className="absolute left-1/2 top-1/2" style={{ width: STAGE.w, height: STAGE.h, marginLeft: -STAGE.w / 2, marginTop: -STAGE.h / 2, transform: `scale(${scale})` }}>
        <div ref={centre} className="absolute left-1/2 top-1/2">
          {/* Scene 2: a phone home screen, seen at its top corner. */}
          <AnimatePresence>
            {scene === 2 && (
              <motion.div key="phone" className="absolute" style={{ left: narrow ? -200 : -340, top: narrow ? -250 : -235, width: narrow ? 420 : 780, height: 560, maskImage: "radial-gradient(130% 120% at 0% 0%, #000 52%, transparent 86%)", WebkitMaskImage: "radial-gradient(130% 120% at 0% 0%, #000 52%, transparent 86%)" }} initial={{ opacity: 0, x: 90, y: 70 }} animate={{ opacity: 1, x: 0, y: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.75, ease: DECEL }}>
                <div className="absolute left-0 top-0 h-[1500px] w-[740px] rounded-[104px] p-[10px]" style={{ background: "linear-gradient(150deg, #34383b 0%, #9da2a6 7%, #e4e7ea 11%, #565a5e 22%, #8b9094 40%, #2b2e30 60%)", boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.18)" }}>
                  <div className="relative size-full overflow-hidden rounded-[95px] bg-black p-[8px]">
                    <div className="relative size-full overflow-hidden rounded-[88px]" style={{ background: "radial-gradient(70% 40% at 25% 12%, #17563b 0%, #0a2419 45%, #030a07 100%)" }}>
                      <div className="absolute left-[64px] top-[30px] text-[17px] font-semibold tabular text-white">9:41</div>
                      <div className="absolute left-1/2 top-[18px] h-[36px] w-[132px] -translate-x-1/2 rounded-full bg-black" />
                      <div className="absolute left-[52px] top-[112px] flex w-[92px] flex-col items-center gap-2">
                        <span data-slot="2" className="block size-[72px]" />
                        <span className="h-4 text-[13px] font-medium text-white/90"><Typed text="Amlak" delay={520} speed={85} /></span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scene 3: a browser tab and address bar. */}
          <AnimatePresence>
            {scene === 3 && (
              <motion.div key="browser" className="absolute" style={{ left: narrow ? -205 : -300, top: narrow ? -140 : -160 }} initial={{ opacity: 0, y: 26, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.65, ease: DECEL }}>
                <div className={cn("overflow-hidden rounded-[18px] bg-[#1d2322] ring-1 ring-white/[0.14]", narrow ? "w-[410px]" : "w-[600px]")} style={{ boxShadow: "0 40px 90px -30px rgb(0 0 0 / 0.9), 0 0 120px -30px rgb(31 164 99 / 0.35)" }}>
                  <div className="flex h-[54px] items-end gap-2 bg-[#121716] px-3">
                    <div className="mb-[10px] flex gap-1.5 pe-2">{["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="size-3 rounded-full" style={{ background: c }} />)}</div>
                    <div className={cn("relative flex h-[40px] items-center gap-2.5 rounded-t-[12px] bg-[#1d2322] px-3 text-[14px] font-medium text-white/90", narrow ? "w-[180px]" : "w-[230px]")}>
                      <span data-slot="3" className="block size-[18px] shrink-0" />
                      <Typed text={title} delay={350} speed={75} />
                      <Icon name="x" className="ms-auto size-3.5 text-white/40" />
                    </div>
                    <div className="mb-[10px] grid size-7 place-items-center rounded-full text-white/40"><Icon name="plus" className="size-4" /></div>
                  </div>
                  <div className="flex h-[52px] items-center gap-3 px-4 text-white/50">
                    <Icon name="arrow-left" className="size-[18px]" /><Icon name="arrow-right" className="size-[18px] opacity-50" /><Icon name="rotate-cw" className="size-[17px]" />
                    <div className="flex h-[34px] flex-1 items-center gap-2 rounded-full bg-white/[0.06] px-4 text-[14px] text-white/80"><Icon name="lock" className="size-3.5 text-white/50" /><Typed text="amlakfinance.com" delay={900} speed={45} /></div>
                  </div>
                  <div className="h-[170px] border-t border-white/[0.07] bg-[linear-gradient(180deg,#171c1b,#101413)] p-6">
                    <div className="h-3 w-40 rounded-full bg-white/[0.07]" /><div className="mt-3 h-3 w-64 rounded-full bg-white/[0.05]" />
                    <div className="mt-6 grid grid-cols-3 gap-3">{[0, 1, 2].map((i) => <div key={i} className="h-[64px] rounded-[12px] bg-white/[0.04]" />)}</div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scene 4: radar rings behind the lockup. */}
          <AnimatePresence>
            {scene === 4 && (
              <motion.div key="radar" className="absolute" style={{ left: pose.x, top: pose.y }} initial={{ opacity: 0 }} animate={{ opacity: 1, left: pose.x }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: EASE }}>
                {[0, 1, 2].map((i) => (
                  <motion.span key={i} aria-hidden className="absolute -left-[110px] -top-[110px] size-[220px] rounded-full border border-[#4fd18e]/40" initial={{ scale: 0.35, opacity: 0 }} animate={{ scale: [0.35, 1.5], opacity: [0, 0.7, 0] }} transition={{ duration: 2.4, delay: i * 0.6, repeat: Infinity, ease: "easeOut" }} />
                ))}
                <span aria-hidden className="absolute -left-[80px] -top-[80px] size-[160px] rounded-full bg-[#1fa463]/25 blur-2xl" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* The icon: one element through every scene. */}
          <motion.div className="absolute" style={{ left: -ICON / 2, top: -ICON / 2 }}
            initial={iconPose(reduce ? 4 : 0, !!reduce, lockX)}
            animate={three === "off" && scene === 1 ? { ...pose, scale: [0.6, 1.4], opacity: [0, 1] } : pose}
            transition={scene === 1 ? { duration: three === "off" ? 1 : 0.01, ease: [0.16, 1, 0.3, 1] } : { duration: 0.95, ease: [0.65, 0, 0.35, 1] }}>
            <AppIcon size={ICON} glow={scene === 4} />
          </motion.div>

          {/* Scene 4: the wordmark. */}
          {scene === 4 && (
            <div className="absolute flex items-baseline" style={{ left: lockX + LOCK / 2 + GAP, top: -14 - 36 }}>
              <span className="sr-only">{title}</span>
              <span ref={wmRef} aria-hidden className="flex overflow-hidden pb-2 text-[60px] font-semibold leading-none tracking-[-0.04em]">
                {letters.map((ch, i) => (
                  <motion.span key={i} className="inline-block whitespace-pre" initial={{ y: "105%", opacity: 0 }} animate={reveal ? { y: "0%", opacity: 1 } : undefined} transition={{ duration: 0.6, delay: 0.12 + i * 0.045, ease: DECEL }}>{ch}</motion.span>
                ))}
              </span>
            </div>
          )}
          {scene === 4 && tagline && (
            <motion.p className="absolute w-[520px] -translate-x-1/2 text-center text-[16px] leading-relaxed text-white/60" style={{ top: 64 }} initial={{ opacity: 0, y: 8 }} animate={reveal ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 0.6, delay: 0.5, ease: DECEL }}>{tagline}</motion.p>
          )}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-6 flex items-center justify-between px-6">
        <PoweredByDao height={24} />
        <button type="button" onClick={(e) => { e.stopPropagation(); finish(); }} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/[0.07] px-4 text-[13px] font-semibold text-white/80 ring-1 ring-white/10 backdrop-blur-md transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFC42B]">
          Skip<Icon name="chevrons-right" className="size-4" />
        </button>
      </div>
    </motion.div>
  );
}
