import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { ask, type Answer, type Card } from "@/ai/engine";
import { useMoney } from "@/lib/i18n";
import { go, useRoute } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Photo } from "@/ui/kit";
import { haptic } from "./ui";

/* Amlak AI in the app: a conversation that answers from the customer's own data and the live market, with
   cards that open the home, token or fund, and voice input where the phone supports it. */

type Msg = { id: number; from: "me" | "ai"; text: string; a?: Answer; done?: boolean };

export function Assistant() {
  const me = usePersona();
  const route = useRoute();
  const [msgs, setMsgs] = React.useState<Msg[]>([]);
  const [text, setText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [listening, setListening] = React.useState(false);
  const end = React.useRef<HTMLDivElement>(null);
  const id = React.useRef(0);
  React.useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs]);
  const send = React.useCallback(async (q: string) => {
    if (!q.trim() || busy) return;
    haptic(8);
    setText("");
    setBusy(true);
    const mine: Msg = { id: ++id.current, from: "me", text: q.trim() };
    const ai: Msg = { id: ++id.current, from: "ai", text: "" };
    setMsgs((m) => [...m, mine, ai]);
    await new Promise((r) => setTimeout(r, 450));
    const a = await ask(q, me.id, "app");
    // Write the answer out word by word.
    const words = a.text.split(" ");
    for (let i = 1; i <= words.length; i += 2) {
      await new Promise((r) => setTimeout(r, 28));
      setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, text: words.slice(0, i).join(" ") } : x)));
    }
    setMsgs((m) => m.map((x) => (x.id === ai.id ? { ...x, text: a.text, a, done: true } : x)));
    setBusy(false);
  }, [busy, me.id]);
  React.useEffect(() => { const q = route.query.get("q"); if (q) send(q); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const voice = () => {
    const SR = (window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
    if (!SR) { setText("Voice input isn't available in this browser."); return; }
    const r = new SR(); r.lang = document.documentElement.lang === "ar" ? "ar-AE" : "en-AE"; r.interimResults = true;
    r.onresult = (e) => { const t = Array.from(e.results).map((x) => x[0].transcript).join(""); setText(t); if (e.results[e.results.length - 1].isFinal) { setListening(false); send(t); } };
    r.onend = () => setListening(false);
    setListening(true); r.start();
  };
  const last = msgs[msgs.length - 1];
  const chips = last?.a?.chips ?? (msgs.length ? [] : ["2 bed in Dubai Marina under 3.5M", "What can I borrow on AED 35,000 a month?", "Which token pays the most?", "How is my portfolio doing?", "How do tokens work?", "What fees do I pay when I buy?"]);
  return (
    <div className="relative flex h-full flex-col bg-background">
      <div className="absolute inset-x-0 top-0 h-[340px] overflow-hidden"><div className="ai-gradient absolute -top-40 start-1/2 size-[420px] -translate-x-1/2 rounded-full opacity-25 blur-[90px]" /></div>
      <div className="relative flex items-center gap-2 px-2" style={{ paddingTop: "calc(var(--status-h) + 2px)" }}>
        <button type="button" onClick={() => history.length > 1 ? history.back() : go("c.home")} className="grid size-10 place-items-center rounded-full text-brand-ink" aria-label="Back"><Icon name="chevron-left" className="size-6 rtl:rotate-180" /></button>
        <div className="flex flex-1 items-center justify-center gap-2 text-[17px] font-semibold"><Orb size={22} busy={busy} />Amlak AI</div>
        <button type="button" onClick={() => setMsgs([])} className="grid size-10 place-items-center rounded-full text-muted" aria-label="New chat"><Icon name="pencil" className="size-5" /></button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-4 scrollbar-none">
        {!msgs.length && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center pt-14 text-center">
            <Orb size={84} busy />
            <div className="mt-6 text-[26px] font-bold tracking-[-0.02em]">Hi {me.name.split(" ")[0]}, how can I help?</div>
            <div className="mt-2 max-w-[290px] text-[15px] text-muted">I answer from your account and the live market: homes, finance, tokens, funds and your wallet.</div>
          </motion.div>
        )}
        <div className="space-y-4 pt-3">
          {msgs.map((m) => m.from === "me" ? (
            <motion.div key={m.id} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex justify-end"><div className="max-w-[82%] rounded-[20px] rounded-ee-[6px] bg-brand px-4 py-2.5 text-[15px] text-white">{m.text}</div></motion.div>
          ) : (
            <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-muted"><Icon name="sparkles" className="size-3.5 text-brand-ink" weight="fill" />Amlak AI</div>
              {!m.text ? <div className="flex gap-1.5 py-2">{[0, 1, 2].map((i) => <motion.span key={i} className="size-2 rounded-full bg-brand" animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />)}</div>
                : <div className="text-[16px] leading-[1.55]">{m.text}{!m.done && <span className="ms-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-brand" />}</div>}
              {m.done && m.a?.cards && <div className="space-y-2">{m.a.cards.map((c, i) => <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}><AnswerCard c={c} /></motion.div>)}</div>}
              {m.done && m.a?.actions && <div className="flex flex-wrap gap-2">{m.a.actions.map((x) => <button key={x.label} type="button" onClick={() => go(x.to[0], x.to[1], x.query)} className="flex h-10 items-center gap-1.5 rounded-full bg-brand-soft px-4 text-[14px] font-semibold text-brand-ink">{x.label}<Icon name="arrow-up-right" className="size-4" /></button>)}</div>}
            </motion.div>
          ))}
        </div>
        <div ref={end} />
      </div>
      <div className="relative border-t border-[var(--border)] bg-background/90 px-3 pb-[30px] pt-2 backdrop-blur-xl">
        <AnimatePresence>{chips.length > 0 && !busy && <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fade-x mb-2 flex gap-2 overflow-x-auto scrollbar-none">{chips.map((c) => <button key={c} type="button" onClick={() => send(c)} className="h-9 shrink-0 rounded-full bg-surface px-3.5 text-[13px] font-medium edge">{c}</button>)}</motion.div>}</AnimatePresence>
        <div className="flex items-end gap-2">
          <div className="flex min-h-11 flex-1 items-center rounded-[22px] bg-surface-3 pe-1.5 ps-4">
            <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(text)} placeholder={listening ? "Listening…" : "Ask about homes, finance or your money"} className="h-11 flex-1 bg-transparent text-[16px] outline-none placeholder:text-subtle" />
            <button type="button" onClick={voice} className={cn("grid size-8 place-items-center rounded-full", listening ? "bg-danger text-white" : "text-muted")} aria-label="Speak"><Icon name="microphone" className="size-5" weight={listening ? "fill" : "regular"} /></button>
          </div>
          <button type="button" onClick={() => send(text)} disabled={!text.trim() || busy} className="grid size-11 place-items-center rounded-full bg-brand text-white disabled:opacity-30" aria-label="Send"><Icon name="arrow-up" className="size-5" weight="bold" /></button>
        </div>
      </div>
    </div>
  );
}

type SpeechRec = { lang: string; interimResults: boolean; start: () => void; onresult: (e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void; onend: () => void };

export function Orb({ size = 24, busy }: { size?: number; busy?: boolean }) {
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <motion.span className="ai-gradient absolute inset-0 rounded-full" animate={busy ? { scale: [1, 1.12, 1], rotate: [0, 180, 360] } : { rotate: 360 }} transition={{ duration: busy ? 2.4 : 12, repeat: Infinity, ease: "linear" }} />
      <span className="absolute inset-[18%] rounded-full bg-white/25 blur-[2px]" />
      <Icon name="sparkles" className="relative text-white" weight="fill" style={{ width: size * 0.5, height: size * 0.5 }} />
    </span>
  );
}

function AnswerCard({ c }: { c: Card }) {
  const money = useMoney();
  const l = useOS((s) => (c.kind === "listing" ? s.listings.find((x) => x.id === c.listingId) : undefined));
  const p = useOS((s) => s.properties.find((x) => x.id === (c.kind === "listing" ? c.propertyId : c.kind === "token" ? s.tokens.find((t) => t.id === c.id)?.propertyId : "")));
  const t = useOS((s) => (c.kind === "token" ? s.tokens.find((x) => x.id === c.id) : undefined));
  const f = useOS((s) => (c.kind === "fund" ? s.funds.find((x) => x.id === c.id) : undefined));
  if (c.kind === "stat") return <div className="flex items-center justify-between rounded-[16px] bg-surface px-4 py-3 edge"><span><span className="block text-[13px] text-muted">{c.label}</span>{c.sub && <span className="block text-[12px] text-subtle">{c.sub}</span>}</span><span className="text-[18px] font-bold tabular">{c.value}</span></div>;
  if (c.kind === "fund" && f) return <button type="button" onClick={() => go("c.fund", f.id)} className="flex w-full items-center gap-3 rounded-[16px] bg-surface p-3 text-start edge"><span className="grid size-12 place-items-center rounded-[12px] bg-brand-soft text-brand-ink"><Icon name="chart-pie" className="size-6" /></span><span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{f.name}</span><span className="block text-[13px] text-muted">NAV {f.nav.toFixed(4)} · {f.ytd}% this year</span></span><Icon name="chevron-right" className="size-4 text-subtle" /></button>;
  if (!p) return null;
  return (
    <button type="button" onClick={() => (t ? go("c.asset", t.id) : go("c.property", p.id))} className="flex w-full items-center gap-3 rounded-[16px] bg-surface p-2.5 text-start edge">
      <Photo k={p.images[0]} className="size-16 shrink-0 rounded-[12px]" w={200} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{t ? `${t.symbol} · ${p.building}` : p.building}</span>
        <span className="block truncate text-[13px] text-muted">{t ? `Net ${t.netYield}% · ${t.status === "Offer open" ? `${Math.round((t.sold / t.supply) * 100)}% subscribed` : `AED ${t.lastPrice.toFixed(2)}`}` : `${p.beds ? `${p.beds} bed` : "Studio"} · ${p.community}`}</span>
        {l && <span className="block text-[15px] font-bold tabular">{money(l.price, { compact: true })}{l.purpose === "rent" ? " / yr" : ""}</span>}
      </span>
      <Icon name="chevron-right" className="size-4 text-subtle rtl:rotate-180" />
    </button>
  );
}
