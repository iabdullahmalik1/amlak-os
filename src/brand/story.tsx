/* The Amlak OS loading story, used when the platform views and the team console open.
   Direction: on a dark stage, a column of the automations Amlak runs drifts past; a cursor picks one; the card
   opens into its console window and the chart draws; the window folds back into the card with a gold focus ring;
   a customer asks a question and Amlak AI answers; a ticker of finished tasks closes on the lockup.
   Figures are sample data from the prototype. Every move is a transform or an opacity change. */
import * as React from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Icon } from "@/ui/icon";
import { avatar } from "@/os/media";
import { PoweredByDao } from "./brand";
import { AppIcon } from "./metal";
import { Typed, WireStage } from "./reveal";

const EASE = [0.2, 0, 0, 1] as const;
const DECEL = [0.05, 0.7, 0.1, 1] as const;
const STAGE = { w: 760, h: 500 };

type Variant = "full" | "short";
const PLAN: Record<Variant, { at: number[]; end: number }> = {
  // scenes: 0 cards, 1 window, 2 card in focus, 3 chat, 4 ticker and lockup
  full: { at: [0, 1850, 4050, 4800, 7700], end: 9500 },
  short: { at: [0, 1250, 3200], end: 4100 },
};

type Flow = { icon: string; title: string; when: string; tools: { icon: string; tone: string }[] };
const FLOWS: Flow[] = [
  { icon: "landmark", title: "Title check with DLD", when: "On every new listing", tools: [{ icon: "file-check", tone: "#2f7d5b" }, { icon: "shield-check", tone: "#0c653a" }] },
  { icon: "scan-face", title: "Verify with UAE Pass", when: "On sign-up", tools: [{ icon: "id-card", tone: "#3d6f8f" }, { icon: "check-check", tone: "#0c653a" }] },
  { icon: "wallet", title: "Rent payout to holders", when: "1st of every month at 9:00", tools: [{ icon: "banknote", tone: "#0c653a" }, { icon: "mail", tone: "#8a6d1a" }, { icon: "bell", tone: "#3d6f8f" }] },
  { icon: "trending-up", title: "Valuation refresh", when: "Every quarter", tools: [{ icon: "file-text", tone: "#5c5f8f" }, { icon: "chart-line", tone: "#2f7d5b" }] },
  { icon: "vault", title: "Escrow release", when: "On transfer day", tools: [{ icon: "landmark", tone: "#0c653a" }, { icon: "check-check", tone: "#2f7d5b" }] },
];
const PICK = 2;
const TASKS: [string, string][] = [["badge-check", "Title deed verified"], ["vault", "Escrow funded"], ["scan-face", "Identity confirmed"], ["banknote", "Rent paid to 3,412 holders"], ["file-signature", "Tenancy signed"], ["chart-line", "Valuation updated"]];

function FlowCard({ f, focus, pressed }: { f: Flow; focus?: boolean; pressed?: boolean }) {
  return (
    <motion.div animate={{ scale: pressed ? 0.97 : 1 }} transition={{ duration: 0.18 }}
      className="flex h-[68px] w-[440px] items-center gap-3.5 rounded-[18px] bg-[#0f1513] px-4 ring-1 ring-white/[0.08]"
      style={focus ? { boxShadow: "0 0 0 1.5px #DFC42B, 0 0 0 6px rgb(223 196 43 / 0.14), 0 30px 60px -24px rgb(0 0 0 / 0.8)" } : { boxShadow: "0 20px 40px -24px rgb(0 0 0 / 0.8)" }}>
      <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-white/[0.06] text-white/80"><Icon name={f.icon} className="size-[19px]" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-white/95">{f.title}</span>
        <span className="block truncate text-[12.5px] text-white/50">{f.when}</span>
      </span>
      <span className="flex gap-1.5">{f.tools.map((t, i) => <span key={i} className="grid size-8 place-items-center rounded-[9px] text-white" style={{ background: t.tone }}><Icon name={t.icon} className="size-4" /></span>)}</span>
    </motion.div>
  );
}

function Count({ to, prefix = "", suffix = "", start, dur = 1200 }: { to: number; prefix?: string; suffix?: string; start: boolean; dur?: number }) {
  const [v, setV] = React.useState(0);
  React.useEffect(() => {
    if (!start) return;
    const t0 = performance.now(); let raf = 0;
    const f = (t: number) => { const p = Math.min(1, (t - t0) / dur); setV(Math.round(to * (1 - Math.pow(2, -10 * p)))); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [start, to, dur]);
  return <span className="tabular">{prefix}{v.toLocaleString("en-US")}{suffix}</span>;
}

const CHART = "M0 120 C 40 112, 70 96, 110 98 S 180 70, 220 74 S 290 52, 330 56 S 400 30, 440 36 S 520 18, 560 14";

function ConsoleWindow() {
  return (
    <div className="w-[700px] overflow-hidden rounded-[22px] bg-[#0d1211] ring-1 ring-white/10" style={{ boxShadow: "0 50px 100px -30px rgb(0 0 0 / 0.85)" }}>
      <div className="flex h-11 items-center gap-2 border-b border-white/[0.06] px-4">
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />)}
        <span className="ms-3 flex items-center gap-2 text-[13px] font-semibold text-white/80"><AppIcon size={18} />Rent payouts</span>
        <span className="ms-auto text-[12px] text-white/40">Amlak team</span>
      </div>
      <div className="p-5">
        <div className="flex gap-1.5 text-[12.5px] font-semibold">{["Overview", "Holders", "Schedule"].map((t, i) => <span key={t} className={i === 0 ? "rounded-full bg-white px-3 py-1 text-[#062d1b]" : "rounded-full px-3 py-1 text-white/50"}>{t}</span>)}</div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[["Paid this month", <Count key="a" start to={1284600} prefix="AED " />], ["Holders paid", <Count key="b" start to={3412} />], ["Paid on time", <Count key="c" start to={100} suffix="%" dur={900} />]].map(([l, v], i) => (
            <div key={i} className="rounded-[14px] bg-white/[0.04] p-3.5 ring-1 ring-white/[0.05]">
              <div className="text-[12px] text-white/50">{l}</div>
              <div className="mt-1 text-[21px] font-semibold tracking-[-0.02em] text-white">{v}</div>
            </div>
          ))}
        </div>
        <div className="relative mt-4 rounded-[14px] bg-white/[0.03] p-4 ring-1 ring-white/[0.05]">
          <div className="flex items-center justify-between text-[12px] text-white/50"><span>Payouts, last twelve months</span><span className="font-semibold text-[#6fdca5]">On schedule</span></div>
          <svg viewBox="0 0 560 130" className="mt-2 h-[120px] w-full" preserveAspectRatio="none">
            <defs><linearGradient id="st-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1fa463" stopOpacity="0.35" /><stop offset="1" stopColor="#1fa463" stopOpacity="0" /></linearGradient></defs>
            {[30, 65, 100].map((y) => <line key={y} x1={0} x2={560} y1={y} y2={y} stroke="rgb(255 255 255 / 0.05)" />)}
            <motion.path d={`${CHART} L 560 130 L 0 130 Z`} fill="url(#st-area)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.8 }} />
            <motion.path d={CHART} fill="none" stroke="#3fcf86" strokeWidth={2.4} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 1.3, ease: EASE }} />
            <motion.circle cx={560} cy={14} r={4.5} fill="#DFC42B" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.6, type: "spring", stiffness: 500, damping: 20 }} />
          </svg>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[12.5px] text-white/50"><Icon name="clock" className="size-3.5" />Next run on 1 January at 9:00</div>
      </div>
    </div>
  );
}

function Words({ text, delay, step = 90, className }: { text: string; delay: number; step?: number; className?: string }) {
  const words = text.split(" ");
  return (
    <span className={className}>
      {words.map((w, i) => (
        <motion.span key={i} className="inline-block whitespace-pre" initial={{ opacity: 0, filter: "blur(4px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: (delay + i * step) / 1000, duration: 0.28 }}>{w}{i < words.length - 1 ? " " : ""}</motion.span>
      ))}
    </span>
  );
}

function Chat() {
  return (
    <div className="w-[560px] space-y-5">
      <motion.div className="flex gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: DECEL }}>
        <img src={avatar("aisha-khan")} alt="" className="size-10 shrink-0 rounded-full object-cover" />
        <div className="min-w-0">
          <div className="text-[14px]"><span className="font-semibold text-white">Aisha Khan</span><span className="ms-2 text-white/40">9:41 AM</span></div>
          <div className="mt-1 text-[17px] leading-snug text-white/90"><Words text="Is my rent share from Marina Gate in yet?" delay={250} /></div>
          <div className="mt-1 text-[17px] leading-snug text-white/90"><Words text="Could you check my payout and the next date?" delay={1150} /></div>
        </div>
      </motion.div>
      <motion.div className="flex gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9, duration: 0.45, ease: DECEL }}>
        <AppIcon size={40} />
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[14px]"><span className="font-semibold text-white">Amlak AI</span><span className="rounded-full bg-[#DFC42B]/15 px-1.5 py-[1px] text-[11px] font-semibold text-[#e9d65a]">Assistant</span><span className="text-white/40">9:41 AM</span></div>
          <div className="mt-1 text-[17px] leading-snug text-white/90"><Typed text="Yes. AED 21.33 reached your wallet at 9:00 today. The next payout is on 1 January." delay={2350} speed={26} caretClass="bg-[#DFC42B]" /></div>
        </div>
      </motion.div>
    </div>
  );
}

function Ticker() {
  const [i, setI] = React.useState(0);
  React.useEffect(() => { const t = window.setInterval(() => setI((k) => (k + 1) % TASKS.length), 520); return () => window.clearInterval(t); }, []);
  const [icon, label] = TASKS[i];
  return (
    <div className="relative h-[46px] w-[340px]">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={i} className="absolute inset-0 mx-auto flex w-fit items-center gap-2.5 rounded-full bg-[#0f1513] px-4 text-[14px] font-medium text-white/85 ring-1 ring-white/10"
          initial={{ y: 26, opacity: 0, filter: "blur(4px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} exit={{ y: -26, opacity: 0, filter: "blur(4px)" }} transition={{ duration: 0.32, ease: EASE }}>
          <span className="grid size-6 place-items-center rounded-full bg-[#1fa463]/20 text-[#6fdca5]"><Icon name={icon} className="size-3.5" /></span>{label}<Icon name="check" className="size-4 text-[#6fdca5]" />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** The loading story. `full` opens the platform views; `short` opens the team console. */
export function OsStory({ variant = "full", title = "Amlak OS", onDone }: { variant?: Variant; title?: string; onDone: () => void }) {
  const reduce = useReducedMotion();
  const plan = PLAN[variant];
  const [scene, setScene] = React.useState(0);
  const [pressed, setPressed] = React.useState(false);
  const [scale, setScale] = React.useState(1);
  const done = React.useRef(false);
  // The parent's callback changes on every render; keep the latest in a ref so the timeline is scheduled once.
  const cb = React.useRef(onDone);
  cb.current = onDone;
  const finish = React.useCallback(() => { if (!done.current) { done.current = true; cb.current(); } }, []);

  React.useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerWidth - 24) / STAGE.w, (window.innerHeight - 110) / STAGE.h));
    fit(); window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  React.useEffect(() => {
    if (reduce) { const t = window.setTimeout(finish, 600); return () => window.clearTimeout(t); }
    const press = variant === "full" ? 1450 : 900;
    const ts = plan.at.map((at, i) => window.setTimeout(() => setScene(i), at));
    ts.push(window.setTimeout(() => setPressed(true), press), window.setTimeout(() => setPressed(false), press + 200), window.setTimeout(finish, plan.end));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [plan, reduce, finish, variant]);
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [finish]);

  const cardY = (i: number) => (i - PICK) * 80;

  return (
    <motion.div role="dialog" aria-label={`${title} is opening`} className="fixed inset-0 z-[160] overflow-hidden text-white" exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.5, ease: EASE }} onClick={finish}>
      <WireStage intensity={0.6} />
      <div className="absolute left-1/2 top-1/2" style={{ width: STAGE.w, height: STAGE.h, marginLeft: -STAGE.w / 2, marginTop: -STAGE.h / 2 - 10, transform: `scale(${scale})` }}>
        <LayoutGroup>
          <div className="absolute inset-0 grid place-items-center">
            {/* Scene 0: the column of automations drifting up, and the cursor. */}
            <AnimatePresence>
              {scene === 0 && (
                <motion.div key="list" className="absolute left-1/2 top-1/2" initial={{ y: 70, opacity: 0 }} animate={{ y: -10, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }} transition={{ y: { duration: 2.4, ease: "linear" }, opacity: { duration: 0.5 } }}>
                  {FLOWS.map((f, i) => (
                    <div key={f.title} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ top: cardY(i), opacity: i === PICK ? 1 : 0.55 - Math.abs(i - PICK) * 0.12 }}>
                      {i === PICK ? <motion.div layoutId="story-card" className="overflow-hidden rounded-[18px]" transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }}><motion.div layout><FlowCard f={f} pressed={pressed} /></motion.div></motion.div> : <FlowCard f={f} />}
                    </div>
                  ))}
                  <motion.span aria-hidden className="absolute text-white drop-shadow-[0_2px_6px_rgb(0_0_0/0.6)]" initial={{ x: 260, y: 170, opacity: 0 }} animate={{ x: 120, y: 6, opacity: 1 }} transition={{ duration: variant === "full" ? 1.2 : 0.8, delay: 0.15, ease: [0.45, 0, 0.2, 1] }}>
                    <svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 2.5 20 11l-7 1.6L9.6 20z" fill="#fff" stroke="#0b0f0e" strokeWidth="1.3" strokeLinejoin="round" /></svg>
                  </motion.span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Scene 1: the card opens into its console window. */}
            {scene === 1 && (
              <motion.div layoutId="story-card" className="relative z-10 overflow-hidden rounded-[22px] bg-[#0d1211]" style={{ borderRadius: 22 }} transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }}>
                <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ opacity: { duration: 0.35, delay: 0.2 } }}><ConsoleWindow /></motion.div>
              </motion.div>
            )}

            {/* Scene 2: back to the card, in focus. */}
            <AnimatePresence>
              {scene === 2 && (
                <motion.div key="focus" layoutId="story-card" className="relative z-10 rounded-[18px] bg-[#0f1513]" style={{ borderRadius: 18 }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.3 } }} transition={{ duration: 0.65, ease: [0.65, 0, 0.35, 1] }}>
                  <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ opacity: { duration: 0.3, delay: 0.25 } }}><FlowCard f={FLOWS[PICK]} focus /></motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Scene 3: a customer asks and Amlak AI answers. */}
            <AnimatePresence>
              {scene === 3 && (
                <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
                  <Chat />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Scene 4: the ticker of finished work and the lockup. */}
            <AnimatePresence>
              {scene === 4 && (
                <motion.div key="lock" className="flex flex-col items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                  <motion.div className="flex items-center gap-4" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: DECEL }}>
                    <AppIcon size={64} glow />
                    <span className="text-[46px] font-semibold leading-none tracking-[-0.04em]">{title}</span>
                  </motion.div>
                  <motion.p className="mt-4 text-[15px] text-white/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>Every venture, every check and every payment, in one console.</motion.p>
                  <div className="mt-8"><Ticker /></div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </LayoutGroup>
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
