/* The tester's side of the testing lab: the consent sheet, the task card that follows the tester through the product,
   the one-question rating after each task, comments pinned to a point on the screen, and the closing questionnaire. */

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOS } from "@/os/store";
import { roleByKey } from "@/os/roles";
import { currentRoute, onRoute, useRoute } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { AmlakTile } from "@/brand/brand";
import { admit, flush, getTester, isFrame, leave, pendingInvite, startLab, track, type Entry, type Invite, type Tester } from "./core";
import { scenarioFor, snap, SUS, susScore, type Snap } from "./tasks";

interface Progress { idx: number; running: boolean; started: number; base?: Snap; done: Record<string, "done" | "skipped">; finished?: boolean }
const PKEY = "amlak-lab.progress";
const readP = (): Progress => { try { return JSON.parse(localStorage.getItem(PKEY) ?? "") as Progress; } catch { return { idx: 0, running: false, started: 0, done: {} }; } };
const writeP = (p: Progress) => { try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch { /* */ } };

const panel = "rounded-[20px] border border-white/10 bg-[#06130d]/95 text-white shadow-[0_24px_70px_-18px_rgb(0_0_0/0.7)] backdrop-blur-2xl";
const btn = "inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-[14px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/50";
const gold = `${btn} bg-[#DFC42B] text-[#0a2617] hover:bg-[#ead567]`;
const ghost = `${btn} bg-white/[0.08] text-white hover:bg-white/[0.14]`;

export function LabRoot({ entry, lift = 20 }: { entry: Entry; lift?: number }) {
  const [tester, setTester] = React.useState<Tester | null>(() => (isFrame() ? null : getTester()));
  const [invite] = React.useState<Invite | null>(() => (isFrame() ? null : pendingInvite()));
  React.useEffect(() => { if (tester) startLab(entry); }, [tester, entry]);
  if (isFrame()) return null;
  if (!tester && invite) return <Consent invite={invite} onAgree={(t) => { setTester(t); startLab(entry); }} />;
  if (!tester) return null;
  return <TaskCardUnlessLab tester={tester} lift={lift} onLeave={() => { leave(); localStorage.removeItem(PKEY); setTester(null); }} />;
}

/** The team reading results in the Testing lab does not need a tester's card over them. */
function TaskCardUnlessLab(p: { tester: Tester; lift: number; onLeave: () => void }) {
  return useRoute().screen === "o.lab" ? null : <TaskCard {...p} />;
}

/* ------------------------------------------------------------- Consent ------------------------------------------------------------- */

export function Consent({ invite, onAgree }: { invite: Invite; onAgree: (t: Tester) => void }) {
  const [name, setName] = React.useState(invite.n ?? "");
  const [org, setOrg] = React.useState(invite.o ?? "");
  const role = roleByKey(invite.r);
  const ok = name.trim().length > 1;
  return (
    <div data-lab-ui className="fixed inset-0 z-[200] grid place-items-center bg-black/60 p-4 backdrop-blur-sm">
      <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn(panel, "w-full max-w-[440px] p-6")} role="dialog" aria-labelledby="lab-c-t">
        <div className="flex items-center gap-3"><AmlakTile size={36} className="rounded-[9px]" /><div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead567]">Amlak OS · Product test</div></div>
        <h2 id="lab-c-t" className="mt-4 text-[22px] font-bold tracking-[-0.02em]">Thank you for testing Amlak OS</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-white/75">You will test the <b className="text-white">{role.label}</b> view. A short card will give you a few tasks; there are no wrong answers, and we are testing the product, not you.</p>
        <div className="mt-4 space-y-2.5">
          <label className="block text-[12px] font-semibold text-white/70">Your name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 text-[15px] text-white outline-none focus:border-[#DFC42B]" /></label>
          <label className="block text-[12px] font-semibold text-white/70">Organisation<input value={org} onChange={(e) => setOrg(e.target.value)} autoComplete="organization" className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 text-[15px] text-white outline-none focus:border-[#DFC42B]" /></label>
        </div>
        <div className="mt-4 rounded-2xl bg-white/[0.05] p-3.5 text-[12.5px] leading-relaxed text-white/70">
          <div className="mb-1 font-semibold text-white">What we record while you test</div>
          The screens you open, where you tap, how long tasks take, your ratings and the comments you write. We never record what you type into fields, and every figure in the product is sample data. Your name and organisation are seen only by the Amlak OS product team, and you can stop at any time from the test card.
          <details className="mt-2 text-[12.5px] text-white/60"><summary className="cursor-pointer font-semibold text-white/75">اقرأ بالعربية</summary><p dir="rtl" lang="ar" className="mt-1.5 leading-relaxed">نسجل أثناء الاختبار الشاشات التي تفتحها، وأماكن النقر، والوقت الذي تستغرقه كل مهمة، وتقييماتك وتعليقاتك. لا نسجل أبداً ما تكتبه في الحقول، وكل الأرقام في المنتج بيانات تجريبية. يطّلع فريق منتج أملاك أو إس وحده على اسمك وجهتك، ويمكنك التوقف في أي وقت من بطاقة الاختبار. بالضغط على الموافقة فإنك توافق على المشاركة وفق هذه الشروط.</p></details>
        </div>
        <div className="mt-5 flex gap-2"><button type="button" disabled={!ok} onClick={() => onAgree(admit({ name: name.trim(), org: org.trim(), role: invite.r, email: invite.e, via: "invite", round: invite.c }))} className={cn(gold, "flex-1 disabled:opacity-40")}>I agree, start</button></div>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------- Task card ------------------------------------------------------------- */

function TaskCard({ tester, lift, onLeave }: { tester: Tester; lift: number; onLeave: () => void }) {
  const sc = scenarioFor(tester.role);
  const [p, setP] = React.useState<Progress>(readP);
  const [open, setOpen] = React.useState(() => !p.running && !p.finished);
  const [rate, setRate] = React.useState<{ id: string; status: "done" | "skipped" } | null>(null);
  const [pin, setPin] = React.useState<{ x?: number; y?: number; armed: boolean } | null>(null);
  const [sus, setSus] = React.useState(false);
  const save = (n: Progress) => { setP(n); writeP(n); };
  const task = sc.tasks[p.idx];

  const start = () => { save({ ...p, running: true, started: Date.now(), base: snap(useOS.getState()) }); track("task", { id: task.id, status: "start", scenario: sc.key }); setOpen(false); };
  const finish = React.useCallback((status: "done" | "skipped", reason?: string) => {
    const cur = readP(); const t = sc.tasks[cur.idx]; if (!t || !cur.running) return;
    track("task", { id: t.id, status, ms: Date.now() - cur.started, scenario: sc.key, ...(reason ? { reason } : {}) });
    const n = { ...cur, running: false, done: { ...cur.done, [t.id]: status }, idx: cur.idx + 1 };
    save(n); setRate({ id: t.id, status }); setOpen(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sc]);

  // A task finishes on its own when its screen opens or its change appears.
  React.useEffect(() => {
    if (!p.running || !task) return;
    const check = () => {
      const cur = readP(); if (!cur.running) return;
      const t = sc.tasks[cur.idx]; if (!t) return;
      if (t.screens?.includes(currentRoute().screen) && Date.now() - cur.started > 800) return finish("done");
      if (t.when && cur.base && t.when(snap(useOS.getState()), cur.base)) return finish("done");
    };
    const a = onRoute(check); const b = useOS.subscribe(check);
    return () => { a(); b(); };
  }, [p.running, p.idx, task, sc, finish]);

  // Pin a comment to a point: the next tap on the product is the point, and it does nothing else.
  React.useEffect(() => {
    if (!pin?.armed) return;
    const h = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("[data-lab-ui]")) return;
      e.preventDefault(); e.stopPropagation();
      setPin({ x: Math.round(e.clientX), y: Math.round(e.clientY), armed: false });
    };
    document.addEventListener("click", h, true);
    return () => document.removeEventListener("click", h, true);
  }, [pin?.armed]);

  const total = sc.tasks.length; const doneN = Object.keys(p.done).length;
  return (
    <>
      <div data-lab-ui className="fixed left-3 z-[150] sm:left-5" style={{ bottom: `calc(env(safe-area-inset-bottom) + ${lift}px)` }}>
        <AnimatePresence initial={false} mode="wait">
          {open ? (
            <motion.div key="open" initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} transition={{ duration: 0.2 }} className={cn(panel, "w-[min(360px,calc(100vw-24px))] p-4")}>
              <div className="flex items-center gap-2">
                <AmlakTile size={22} className="rounded-[6px]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ead567]">{sc.title} test</span>
                <span className="ms-auto text-[12px] tabular-nums text-white/60">{Math.min(doneN, total)} of {total}</span>
                <button type="button" aria-label="Hide the test card" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"><Icon name="chevron-down" className="size-4" /></button>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#DFC42B] transition-[width] duration-500" style={{ width: `${(doneN / total) * 100}%` }} /></div>
              {rate ? <Rating onDone={(v) => { track("rate", { id: rate.id, seq: v }); setRate(null); if (!sc.tasks[readP().idx]) setSus(true); }} status={rate.status} />
                : p.finished ? <Thanks onLeave={onLeave} />
                : task ? (
                  <div className="mt-3">
                    {!p.running && p.idx === 0 && <p className="mb-2 text-[13px] leading-relaxed text-white/65">{sc.intro}</p>}
                    <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">Task {p.idx + 1}</div>
                    <div className="mt-1 text-[16px] font-semibold leading-snug">{task.title}</div>
                    <div className="mt-1 text-[13px] text-white/60">{task.why}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {p.running ? (<>
                        <button type="button" className={gold} onClick={() => setOpen(false)}>Continue</button>
                        <Skip onSkip={(r) => finish("skipped", r)} />
                      </>) : <button type="button" className={gold} onClick={start}><Icon name="play" className="size-4" />Start task</button>}
                    </div>
                  </div>
                ) : <button type="button" className={cn(gold, "mt-3 w-full")} onClick={() => setSus(true)}>Answer the last questions</button>}
              <div className="mt-3 flex items-center gap-1 border-t border-white/10 pt-2.5">
                <button type="button" className="inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-semibold text-white/80 hover:bg-white/10" onClick={() => setPin({ armed: true })}><Icon name="message-square-plus" className="size-4" />Comment on this screen</button>
                <button type="button" className="ms-auto inline-flex h-8 items-center rounded-full px-2.5 text-[12px] text-white/50 hover:bg-white/10 hover:text-white" onClick={() => { if (confirmLeave()) onLeave(); }}>Stop testing</button>
              </div>
            </motion.div>
          ) : (
            <motion.button key="pill" type="button" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} onClick={() => setOpen(true)} className={cn(panel, "flex h-11 items-center gap-2 rounded-full pe-4 ps-2")} aria-label="Open the test card">
              <span className="relative grid size-7 place-items-center rounded-full bg-[#DFC42B] text-[11px] font-bold text-[#0a2617]">{Math.min(p.idx + 1, total)}{p.running && <span className="absolute -right-0.5 -top-0.5 size-2.5 animate-pulse rounded-full bg-[#ff5a52] ring-2 ring-[#06130d]" />}</span>
              <span className="max-w-[48vw] truncate text-[13px] font-semibold">{p.finished ? "Test complete" : task ? (p.running ? task.title : "Next task") : "Last questions"}</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      {pin && <PinComment pin={pin} onCancel={() => setPin(null)} onSend={(text) => { track("comment", { text: text.slice(0, 1000) }, pin.x != null ? { x: pin.x, y: pin.y } : {}); setPin(null); flush(); }} />}
      {sus && <SusSheet onDone={(answers, text) => { track("sus", { score: susScore(answers), a: answers.join(""), ...(text ? { text: text.slice(0, 1000) } : {}) }); flush(); save({ ...readP(), finished: true }); setSus(false); setOpen(true); }} />}
    </>
  );
}

const confirmLeave = () => window.confirm("Stop testing? What you have done so far is kept.");

function Skip({ onSkip }: { onSkip: (reason: string) => void }) {
  const [ask, setAsk] = React.useState(false);
  if (!ask) return <button type="button" className={ghost} onClick={() => setAsk(true)}>I'm stuck</button>;
  return (
    <div className="mt-1 flex w-full flex-wrap gap-1.5">
      {["I could not find it", "I did not understand it", "It did not work", "Not relevant to my job"].map((r) => <button key={r} type="button" onClick={() => onSkip(r)} className="rounded-full bg-white/[0.08] px-3 py-1.5 text-[12.5px] font-medium text-white/85 hover:bg-white/[0.16]">{r}</button>)}
    </div>
  );
}

function Rating({ onDone, status }: { onDone: (v: number) => void; status: "done" | "skipped" }) {
  return (
    <div className="mt-3">
      <div className="text-[15px] font-semibold">{status === "done" ? "Done. How easy was that?" : "Thank you. How easy was it, up to where you stopped?"}</div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7].map((v) => <button key={v} type="button" onClick={() => onDone(v)} className="h-10 rounded-xl bg-white/[0.08] text-[14px] font-semibold tabular-nums hover:bg-[#DFC42B] hover:text-[#0a2617]">{v}</button>)}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-white/50"><span>Very hard</span><span>Very easy</span></div>
    </div>
  );
}

function Thanks({ onLeave }: { onLeave: () => void }) {
  return (
    <div className="mt-3">
      <div className="text-[16px] font-semibold">Thank you. The test is complete.</div>
      <p className="mt-1 text-[13px] leading-relaxed text-white/65">You can keep exploring; anything you open is still useful to us. Comments on any screen are welcome.</p>
      <button type="button" className={cn(ghost, "mt-3")} onClick={onLeave}>Finish and close</button>
    </div>
  );
}

function PinComment({ pin, onCancel, onSend }: { pin: { x?: number; y?: number; armed: boolean }; onCancel: () => void; onSend: (t: string) => void }) {
  const [text, setText] = React.useState("");
  if (pin.armed) return (
    <div data-lab-ui className="pointer-events-none fixed inset-0 z-[160] cursor-crosshair ring-4 ring-inset ring-[#DFC42B]/70">
      <div className="pointer-events-auto absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#06130d]/95 px-4 py-2 text-[13px] font-semibold text-white shadow-lg">Tap the part of the screen you want to comment on<button type="button" onClick={onCancel} className="ms-1 rounded-full bg-white/10 px-2.5 py-1 text-[12px]">Cancel</button></div>
    </div>
  );
  const left = Math.min(Math.max(12, (pin.x ?? 40) - 20), window.innerWidth - 332);
  const top = Math.min(Math.max(12, (pin.y ?? 80) + 18), window.innerHeight - 220);
  return (
    <div data-lab-ui className="fixed inset-0 z-[160]" onClick={onCancel}>
      {pin.x != null && <span className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#DFC42B] shadow-[0_0_0_6px_rgb(223_196_43/0.3)]" style={{ left: pin.x, top: pin.y }} />}
      <div onClick={(e) => e.stopPropagation()} className={cn(panel, "absolute w-[320px] p-3.5")} style={{ left, top }}>
        <div className="text-[13px] font-semibold">Your comment</div>
        <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="What is unclear, missing or wrong here?" className="mt-2 w-full resize-none rounded-xl border border-white/15 bg-white/[0.06] p-2.5 text-[14px] text-white outline-none placeholder:text-white/35 focus:border-[#DFC42B]" />
        <div className="mt-2 flex justify-end gap-2"><button type="button" className={ghost} onClick={onCancel}>Cancel</button><button type="button" disabled={!text.trim()} className={cn(gold, "disabled:opacity-40")} onClick={() => onSend(text.trim())}>Send</button></div>
      </div>
    </div>
  );
}

function SusSheet({ onDone }: { onDone: (answers: number[], text: string) => void }) {
  const [a, setA] = React.useState<number[]>(Array(10).fill(0));
  const [text, setText] = React.useState("");
  const all = a.every((v) => v > 0);
  return (
    <div data-lab-ui className="fixed inset-0 z-[200] grid place-items-center bg-black/60 p-3 backdrop-blur-sm">
      <div className={cn(panel, "max-h-[92dvh] w-full max-w-[560px] overflow-y-auto p-5")} role="dialog" aria-labelledby="lab-sus-t">
        <h2 id="lab-sus-t" className="text-[19px] font-bold tracking-[-0.02em]">Ten short questions</h2>
        <p className="mt-1 text-[13px] text-white/60">For each statement, choose from 1 (strongly disagree) to 5 (strongly agree).</p>
        <ol className="mt-4 space-y-3.5">
          {SUS.map((q, i) => (
            <li key={i}>
              <div className="text-[14px] leading-snug">{i + 1}. {q}</div>
              <div className="mt-1.5 grid grid-cols-5 gap-1.5">{[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-pressed={a[i] === v} onClick={() => setA((x) => x.map((y, j) => (j === i ? v : y)))} className={cn("h-9 rounded-lg text-[13px] font-semibold tabular-nums", a[i] === v ? "bg-[#DFC42B] text-[#0a2617]" : "bg-white/[0.08] hover:bg-white/[0.16]")}>{v}</button>)}</div>
            </li>
          ))}
        </ol>
        <label className="mt-4 block text-[14px]">What one thing would you change?<textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className="mt-1.5 w-full resize-none rounded-xl border border-white/15 bg-white/[0.06] p-2.5 text-[14px] text-white outline-none focus:border-[#DFC42B]" /></label>
        <button type="button" disabled={!all} onClick={() => onDone(a, text.trim())} className={cn(gold, "mt-4 w-full disabled:opacity-40")}>Send and finish</button>
      </div>
    </div>
  );
}
