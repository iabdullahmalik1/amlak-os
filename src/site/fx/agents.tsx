import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "@/ui/icon";
import { cn } from "@/lib/utils";

/* Agentic build: Amlak's AI agents put a purchase together in front of you, each with its own cursor, and
   anyone else with this page open in another tab shows up as a live cursor too. */

type Agent = { id: string; name: string; color: string };
const AGENTS: Agent[] = [
  { id: "val", name: "Valuation agent", color: "#4fd18e" },
  { id: "kyc", name: "Verification agent", color: "#DFC42B" },
  { id: "fin", name: "Finance agent", color: "#7cc4ff" },
];
const STEPS: { agent: string; at: [number, number]; title: string; detail: string; icon: string }[] = [
  { agent: "val", at: [18, 22], title: "Value checked", detail: "Compared with recent sales in the building by a RICS valuer", icon: "ruler" },
  { agent: "kyc", at: [62, 18], title: "Buyer verified", detail: "UAE Pass, face match and sanctions screening in one sitting", icon: "scan-face" },
  { agent: "val", at: [24, 52], title: "Title clear", detail: "Dubai REST: owner matches, no mortgage or caveat", icon: "badge-check" },
  { agent: "fin", at: [66, 48], title: "Three bank offers", detail: "Islamic banks compete on one application, side by side", icon: "landmark" },
  { agent: "fin", at: [40, 76], title: "Escrow opened", detail: "Deposit held at Zand until the transfer day", icon: "vault" },
  { agent: "kyc", at: [72, 78], title: "Transfer booked", detail: "Conveyance.ae, Thursday 11:00, fees shown in full", icon: "calendar-check" },
];

type Peer = { id: string; x: number; y: number; at: number; color: string };

export function AgenticBuild() {
  const box = React.useRef<HTMLDivElement>(null);
  const [n, setN] = React.useState(0);
  const [peers, setPeers] = React.useState<Record<string, Peer>>({});
  const me = React.useMemo(() => ({ id: Math.random().toString(36).slice(2, 8), color: ["#ff8a65", "#ba68c8", "#4dd0e1", "#f06292"][Math.floor(Math.random() * 4)] }), []);
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  React.useEffect(() => {
    if (!seen) return;
    const t = setInterval(() => setN((x) => (x >= STEPS.length + 2 ? 0 : x + 1)), 1500);
    return () => clearInterval(t);
  }, [seen]);
  // Other visitors: every tab with this page open shares its pointer on a local channel.
  React.useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel("amlak-site-cursors");
    ch.onmessage = (e) => { const p = e.data as Peer; setPeers((s) => ({ ...s, [p.id]: p })); };
    let last = 0;
    const move = (e: PointerEvent) => {
      const r = box.current?.getBoundingClientRect(); if (!r || performance.now() - last < 40) return; last = performance.now();
      ch.postMessage({ id: me.id, x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, at: Date.now(), color: me.color });
    };
    addEventListener("pointermove", move);
    const gc = setInterval(() => setPeers((s) => Object.fromEntries(Object.entries(s).filter(([, p]) => Date.now() - p.at < 4000))), 1000);
    return () => { ch.close(); removeEventListener("pointermove", move); clearInterval(gc); };
  }, [me]);
  const done = Math.min(n, STEPS.length);
  return (
    <div ref={box} className="relative h-[560px] overflow-hidden rounded-[28px] border border-white/10 bg-[#04130f] md:h-[620px]">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] bg-[size:22px_22px]" />
      <div className="absolute start-5 top-5 flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5 text-[12px] font-semibold text-white/80 backdrop-blur"><span className="size-2 animate-pulse rounded-full bg-[#4fd18e]" />Marina Gate 1, unit 2404 · purchase in progress</div>
      <div className="absolute end-5 top-5 hidden gap-1.5 md:flex">{AGENTS.map((a) => <span key={a.id} className="flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/75"><span className="size-2 rounded-full" style={{ background: a.color }} />{a.name}</span>)}</div>
      <AnimatePresence>
        {STEPS.slice(0, done).map((s) => {
          const a = AGENTS.find((x) => x.id === s.agent)!;
          return (
            <motion.div key={s.title} initial={{ opacity: 0, scale: 0.85, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="absolute w-[min(300px,42%)] -translate-x-1/2 rounded-[16px] border bg-[#0a1f19]/95 p-3.5 text-white shadow-[0_20px_60px_-20px_rgb(0_0_0/0.9)] backdrop-blur" style={{ left: `${s.at[0]}%`, top: `${s.at[1]}%`, borderColor: `${a.color}55` }}>
              <div className="flex items-center gap-2.5"><span className="grid size-8 place-items-center rounded-[10px]" style={{ background: `${a.color}22`, color: a.color }}><Icon name={s.icon} className="size-[18px]" /></span><span className="flex-1 text-[14px] font-semibold">{s.title}</span><Icon name="circle-check" className="size-5 text-[#4fd18e]" weight="fill" /></div>
              <div className="mt-1.5 text-[12px] leading-snug text-white/60">{s.detail}</div>
            </motion.div>
          );
        })}
      </AnimatePresence>
      {AGENTS.map((a, i) => {
        const next = STEPS.slice(done).find((s) => s.agent === a.id) ?? STEPS[(i * 2) % STEPS.length];
        return (
          <motion.div key={a.id} className="pointer-events-none absolute z-10" animate={{ left: `${next.at[0] + (i - 1) * 3}%`, top: `${next.at[1] - 6}%` }} transition={{ type: "spring", stiffness: 40, damping: 12 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" style={{ filter: `drop-shadow(0 2px 6px ${a.color}88)` }}><path d="M3 2l7 19 2.6-7.9L20 11z" fill={a.color} stroke="#04130f" strokeWidth="1.5" /></svg>
            <span className="ms-4 inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#04130f]" style={{ background: a.color }}><Icon name="sparkles" className="size-3" weight="fill" />{a.name}</span>
          </motion.div>
        );
      })}
      {Object.values(peers).map((p) => (
        <motion.div key={p.id} className="pointer-events-none absolute z-20" animate={{ left: `${p.x}%`, top: `${p.y}%` }} transition={{ type: "spring", stiffness: 300, damping: 30 }}>
          <svg width="20" height="20" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.9L20 11z" fill={p.color} stroke="#fff" strokeWidth="1.5" /></svg>
          <span className="ms-3 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: p.color }}>Visitor in another tab</span>
        </motion.div>
      ))}
      <div className={cn("absolute inset-x-5 bottom-5 flex items-center gap-3 rounded-[18px] border border-white/10 bg-white/[0.05] p-2 ps-4 backdrop-blur-xl")}>
        <Icon name="sparkles" className="size-5 text-[#DFC42B]" weight="fill" />
        <span className="flex-1 truncate text-[14px] text-white/70">{done >= STEPS.length ? "Ready to sign. Every check passed, and every fee is shown before you agree." : `Working: ${STEPS[done]?.title.toLowerCase()}…`}</span>
        <a href={`${import.meta.env.BASE_URL}app/#/c.assistant`} className="rounded-[12px] bg-[#DFC42B] px-4 py-2.5 text-[14px] font-semibold text-[#1d1700]">Ask Amlak AI</a>
      </div>
    </div>
  );
}
