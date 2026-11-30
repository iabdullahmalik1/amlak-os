import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { ask, answerTeam, type Answer } from "@/ai/engine";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { cn } from "@/lib/utils";

/* Amlak AI for the team: a copilot panel (Ctrl or Cmd + J) that answers from live operations data, and a
   morning brief at the top of the control centre. */

type M = { id: number; me: boolean; text: string; a?: Answer };

export function useCopilotKey(open: () => void) {
  React.useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") { e.preventDefault(); open(); } };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [open]);
}

export function Copilot({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = usePersona();
  const [msgs, setMsgs] = React.useState<M[]>([]);
  const [text, setText] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const n = React.useRef(0);
  const end = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs]);
  const send = async (q: string) => {
    if (!q.trim() || busy) return;
    setText(""); setBusy(true);
    const id = ++n.current;
    setMsgs((m) => [...m, { id: ++n.current, me: true, text: q }, { id, me: false, text: "" }]);
    await new Promise((r) => setTimeout(r, 380));
    const a = await ask(q, me.id, "team");
    const w = a.text.split(" ");
    for (let i = 1; i <= w.length; i += 3) { await new Promise((r) => setTimeout(r, 22)); setMsgs((m) => m.map((x) => (x.id === id ? { ...x, text: w.slice(0, i).join(" ") } : x))); }
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, text: a.text, a } : x)));
    setBusy(false);
  };
  const chips = msgs.length ? msgs[msgs.length - 1].a?.chips ?? [] : ["What is waiting for approval?", "How is the KYC queue?", "Which offers are closing?", "Any integration issues?", "How are the markets?", "Unread Care messages"];
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-[70] bg-black/30" />
          <motion.aside key="p" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }} className="fixed inset-y-0 end-0 z-[71] flex w-full max-w-[440px] flex-col border-s border-[var(--border)] bg-background shadow-3">
            <div className="relative overflow-hidden border-b border-[var(--border)] px-5 py-4">
              <div className="ai-gradient absolute -end-16 -top-20 size-56 rounded-full opacity-20 blur-3xl" />
              <div className="relative flex items-center gap-3"><span className="ai-gradient grid size-9 place-items-center rounded-full"><Icon name="sparkles" className="size-5 text-white" weight="fill" /></span><div className="flex-1"><div className="text-[16px] font-semibold">Amlak AI</div><div className="text-[12px] text-muted">Answers from live operations data · Ctrl J</div></div><button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full bg-surface-3" aria-label="Close"><Icon name="x" className="size-4" /></button></div>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 scrollbar-thin">
              {!msgs.length && <div className="text-[14px] text-muted">Ask about the queue, the markets or anything waiting on you.</div>}
              {msgs.map((m) => m.me ? (
                <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end"><div className="max-w-[85%] rounded-[16px] rounded-ee-[4px] bg-brand px-3.5 py-2 text-[14px] text-white">{m.text}</div></motion.div>
              ) : (
                <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                  <div className="text-[14px] leading-relaxed">{m.text || <span className="shimmer inline-block h-4 w-40 rounded bg-surface-3" />}</div>
                  {m.a?.actions && <div className="flex flex-wrap gap-2">{m.a.actions.map((a) => <button key={a.label} type="button" onClick={() => { go(a.to[0], a.to[1], a.query); onClose(); }} className="flex h-8 items-center gap-1 rounded-full bg-brand-soft px-3 text-[13px] font-semibold text-brand-ink">{a.label}<Icon name="arrow-up-right" className="size-3.5" /></button>)}</div>}
                </motion.div>
              ))}
              <div ref={end} />
            </div>
            <div className="border-t border-[var(--border)] p-3">
              {chips.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{chips.map((c) => <button key={c} type="button" onClick={() => send(c)} className="rounded-full bg-surface px-3 py-1.5 text-[12px] font-medium hairline">{c}</button>)}</div>}
              <div className="flex gap-2"><input autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(text)} placeholder="Ask Amlak AI" className="h-11 flex-1 rounded-[12px] bg-surface px-3.5 text-[14px] outline-none hairline" /><button type="button" onClick={() => send(text)} disabled={busy || !text.trim()} className="grid size-11 place-items-center rounded-[12px] bg-brand text-white disabled:opacity-40" aria-label="Send"><Icon name="arrow-up" className="size-5" weight="bold" /></button></div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/** Three things that need someone today, written from live data. */
export function AiBrief({ onAsk }: { onAsk: () => void }) {
  const approvals = useOS((s) => s.approvals.filter((a) => a.status === "pending").length);
  const kyc = useOS((s) => s.kyc.filter((k) => k.status === "submitted" || k.status === "review"));
  const high = kyc.filter((k) => k.risk === "high").length;
  const offers = useOS((s) => s.tokens.filter((t) => t.status === "Offer open"));
  const lines: [string, string, string][] = [
    ["inbox", `${approvals} approvals waiting`, answerTeam("approvals").text.split(". ")[1] ?? "Payouts and token terms need a second person."],
    ["scan-face", `${kyc.length} verifications to decide${high ? `, ${high} high risk` : ""}`, high ? "Route the possible PEP match to the MLRO before end of day." : "Every waiting file has passed screening."],
    ["coins", `${offers.length} offers open`, offers.map((t) => `${t.symbol} ${Math.round((t.sold / t.supply) * 100)}%`).join(" · ") || "No offers open"],
  ];
  return (
    <div className="relative mb-5 overflow-hidden rounded-[20px] border border-[var(--border)] bg-surface p-4 md:p-5">
      <div className="ai-gradient pointer-events-none absolute -end-24 -top-24 size-64 rounded-full opacity-15 blur-3xl" />
      <div className="relative mb-3 flex items-center gap-2"><Icon name="sparkles" className="size-4 text-brand-ink" weight="fill" /><span className="text-[13px] font-semibold">Today's brief</span><span className="text-[12px] text-muted">by Amlak AI, from live data</span><button type="button" onClick={onAsk} className="ms-auto rounded-full bg-surface-3 px-3 py-1 text-[12px] font-semibold">Ask a question · Ctrl J</button></div>
      <div className="relative grid gap-3 md:grid-cols-3">
        {lines.map(([i, t, s], k) => (
          <motion.div key={t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.08 }} className={cn("flex gap-3 rounded-[14px] bg-surface-2 p-3 hairline")}>
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand-ink"><Icon name={i} className="size-5" /></span>
            <span className="min-w-0"><span className="block text-[14px] font-semibold">{t}</span><span className="block text-[12px] text-muted">{s}</span></span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
