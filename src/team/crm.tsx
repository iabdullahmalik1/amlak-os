import * as React from "react";
import { nextBestAction } from "@/ai/insights";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS } from "@/os/store";
import { CARE_ID } from "@/os/chat";
import type { Business, Person } from "@/os/types";
import { careChat, DEAL_STAGES, findCare, isCustomer, lastTouch, OPEN_STAGES, ownerFor, RMS, scoreOf, useCrm, type ActivityKind, type Deal, type DealStage, type Score, type TaskKind } from "@/os/crm";
import { cn, ago, dateShort, time } from "@/lib/utils";
import { go } from "@/lib/router";
import { sound } from "@/lib/sound";
import { publish } from "@/lib/relay";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, Field, Input, Select, Toggle, inputCls, type Tone } from "@/ui/kit";
import { Composer, Thread } from "@/chat/thread";
import { CallButtons } from "@/chat/call";
import { aedK, Bar, Drawer, ModuleHeader, Panel, Pairs, Tabs, useTab } from "./ui";

/*
  Amlak CRM. One record per customer across the portal, financing, tokens and funds:
  contacts with a transparent score, a pipeline you can drag, tasks, segments you can message,
  routing rules, and a customer 360 with the conversation, calls and every platform event in one timeline.
*/

const BIZ: Record<Business, [string, string, Tone]> = {
  os: ["Amlak OS", "layers", "neutral"], portal: ["Portal", "house", "brand"], financing: ["Financing", "landmark", "info"],
  tokenization: ["Tokenization", "coins", "gold"], investment: ["Vaults", "layers", "success"], liquidity: ["Capital", "candlestick-chart", "neutral"],
};
const GRADE_TONE: Record<Score["grade"], string> = { A: "bg-success-soft text-success", B: "bg-brand-soft text-brand-ink", C: "bg-warning-soft text-warning", D: "bg-surface-3 text-muted" };
const KIND_ICON: Record<ActivityKind | TaskKind, string> = { note: "sticky-note", call: "phone-call", email: "mail", meeting: "calendar-check", whatsapp: "message-circle", "follow-up": "repeat", document: "file-text" };
const stageLabel = (s: DealStage) => DEAL_STAGES.find((x) => x.key === s)?.label ?? s;
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
const overdue = (iso: string) => new Date(iso).getTime() < Date.now() && !isToday(iso);
const me = () => useOS.getState().as ?? "p_rashid";
const NONE: string[] = [];

function useCrmReady() {
  React.useEffect(() => { useCrm.getState().init(); }, []);
  return useCrm((s) => s.ready);
}

function useCustomers() {
  const people = useOS((s) => s.people);
  return React.useMemo(() => people.filter(isCustomer), [people]);
}

function ScorePill({ s, className }: { s: Score; className?: string }) {
  return <span className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 text-[12px] font-semibold tabular", GRADE_TONE[s.grade], className)}><span className="font-bold">{s.grade}</span>{s.score}</span>;
}

function OwnerChip({ id, size = 22 }: { id?: string; size?: number }) {
  const p = useOS((s) => s.people.find((x) => x.id === id));
  if (!p) return <span className="text-[12px] text-subtle">Unassigned</span>;
  return <span className="inline-flex min-w-0 items-center gap-1.5"><Avatar person={p} size={size} /><span className="truncate text-[13px]">{p.name.split(" ")[0]}</span></span>;
}

function download(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* --------------------------------- Module --------------------------------- */

type Tab = "overview" | "contacts" | "pipeline" | "tasks" | "segments" | "automation";

export function Crm({ param }: { param?: string }) {
  const ready = useCrmReady();
  if (!ready) return <div className="h-64 animate-pulse rounded-[18px] bg-surface-3" />;
  return param ? <Customer360 personId={param} /> : <CrmHome />;
}

function CrmHome() {
  const [tab, setTab] = useTab<Tab>("pipeline");
  const deals = useCrm((s) => s.deals);
  const tasks = useCrm((s) => s.tasks);
  const leads = useOS((s) => s.leads);
  const customers = useCustomers();
  const [create, setCreate] = React.useState<null | "contact" | "deal" | "task">(null);
  const open = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const weighted = open.reduce((a, d) => a + d.value * (DEAL_STAGES.find((s) => s.key === d.stage)?.p ?? 0), 0);
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const wonMonth = deals.filter((d) => d.stage === "won" && new Date(d.updatedAt) >= month).reduce((a, d) => a + d.value, 0);
  const due = tasks.filter((t) => !t.done && (isToday(t.due) || overdue(t.due))).length;
  const replies = leads.map((l) => l.respondedMins).filter((x): x is number => x !== undefined).sort((a, b) => a - b);
  const median = replies.length ? replies[Math.floor(replies.length / 2)] : 0;
  return (
    <div>
      <ModuleHeader icon="contact" title="CRM" sub="Every customer, deal and conversation across the portal, financing, tokens and funds."
        actions={<>
          <Button variant="outline" icon="list-checks" onClick={() => setCreate("task")}>New task</Button>
          <Button variant="outline" icon="target" onClick={() => setCreate("deal")}>New deal</Button>
          <Button icon="user-plus" onClick={() => setCreate("contact")}>New contact</Button>
        </>}
        kpis={[["Open pipeline", aedK(open.reduce((a, d) => a + d.value, 0)), `${open.length} deals`], ["Weighted", aedK(weighted), "by stage probability"], ["Won this month", aedK(wonMonth)], ["Tasks due", due, "today and overdue"], ["Speed to lead", `${median} min`, "median first reply"], ["Contacts", customers.length]]} />
      <Tabs value={tab} onChange={setTab} tabs={[["pipeline", "Pipeline", open.length], ["contacts", "Contacts", customers.length], ["tasks", "Tasks", due], ["segments", "Segments"], ["automation", "Routing and rules"], ["overview", "Reports"]]} />
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {tab === "overview" && <Overview />}
          {tab === "contacts" && <Contacts />}
          {tab === "pipeline" && <Pipeline />}
          {tab === "tasks" && <Tasks />}
          {tab === "segments" && <Segments />}
          {tab === "automation" && <Automation />}
        </motion.div>
      </AnimatePresence>
      <NewContact open={create === "contact"} onClose={() => setCreate(null)} />
      <NewDeal open={create === "deal"} onClose={() => setCreate(null)} />
      <NewTask open={create === "task"} onClose={() => setCreate(null)} />
    </div>
  );
}

/* -------------------------------- Overview -------------------------------- */

function Overview() {
  const deals = useCrm((s) => s.deals);
  const activities = useCrm((s) => s.activities);
  const customers = useCustomers();
  const people = useOS((s) => s.people);
  const counts = OPEN_STAGES.map((s) => ({ ...s, n: deals.filter((d) => d.stage === s.key).length, v: deals.filter((d) => d.stage === s.key).reduce((a, d) => a + d.value, 0) }));
  const won = deals.filter((d) => d.stage === "won");
  const reached = (i: number) => deals.filter((d) => d.stage === "won" || OPEN_STAGES.findIndex((s) => s.key === d.stage) >= i).length;
  const max = Math.max(1, ...counts.map((c) => c.n));
  const hot = React.useMemo(() => customers.map((p) => ({ p, s: scoreOf(p.id) })).sort((a, b) => b.s.score - a.s.score).slice(0, 6), [customers, deals]);
  const sources = Object.entries(deals.reduce<Record<string, number>>((a, d) => { a[d.source] = (a[d.source] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
  const total = deals.length || 1;
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        <Panel title="Pipeline by stage" action={<button type="button" onClick={() => go("o.crm", undefined, { tab: "pipeline" })} className="text-[13px] font-semibold text-brand-ink">Open board</button>}>
          <div className="space-y-3">
            {counts.map((c, i) => (
              <div key={c.key} className="grid grid-cols-[150px_1fr_auto] items-center gap-3 text-[13px]">
                <span className="truncate font-medium">{c.label}</span>
                <div className="h-7 overflow-hidden rounded-[8px] bg-surface-3"><motion.div initial={{ width: 0 }} animate={{ width: `${(c.n / max) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.05, ease: [0.2, 0, 0, 1] }} className="flex h-full items-center rounded-[8px] bg-brand px-2 text-[12px] font-semibold text-brand-fg">{c.n}</motion.div></div>
                <span className="w-[140px] text-end tabular text-muted">{aedK(c.v)}{i > 0 && <span className="ms-2 text-[11.5px] text-subtle">{Math.round((reached(i) / Math.max(1, reached(i - 1))) * 100)}%</span>}</span>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-[13px]"><span className="flex items-center gap-2 font-semibold"><Icon name="trophy" className="size-4 text-amlak-gold" />Won</span><span className="tabular">{won.length} deals · {aedK(won.reduce((a, d) => a + d.value, 0))}</span></div>
          </div>
        </Panel>
        <Panel title="Highest scoring contacts" action={<button type="button" onClick={() => go("o.crm", undefined, { tab: "contacts" })} className="text-[13px] font-semibold text-brand-ink">All contacts</button>} pad={false}>
          <div className="divide-y divide-[var(--border)]">
            {hot.map(({ p, s }) => (
              <div key={p.id} className="flex items-center gap-3 px-5 py-3">
                <button type="button" onClick={() => go("o.crm", p.id)} className="flex min-w-0 flex-1 items-center gap-3 text-start">
                  <Avatar person={p} size={38} />
                  <span className="min-w-0"><span className="block truncate text-[14px] font-semibold">{p.name}</span><span className="block truncate text-[12.5px] text-muted">{s.factors.slice(0, 2).map(([f]) => f).join(" · ")}</span></span>
                </button>
                <ScorePill s={s} />
                <CallButtons personId={p.id} chatId={findCare(p.id)?.id} />
              </div>
            ))}
          </div>
        </Panel>
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel title="Where deals come from">
            <div className="space-y-3">{sources.map(([k, v]) => <div key={k}><div className="mb-1 flex justify-between text-[13px]"><span className="font-medium">{k}</span><span className="tabular text-muted">{v} · {Math.round((v / total) * 100)}%</span></div><Bar value={v / total} /></div>)}</div>
          </Panel>
          <Leaderboard />
        </div>
      </div>
      <div className="space-y-5">
        <MyDay />
        <Panel title="Latest activity" pad={false}>
          <div className="max-h-[520px] divide-y divide-[var(--border)] overflow-y-auto scrollbar-thin">
            {activities.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 14).map((a) => {
              const p = people.find((x) => x.id === a.personId);
              return (
                <button key={a.id} type="button" onClick={() => go("o.crm", a.personId)} className="flex w-full gap-3 px-5 py-3 text-start hover:bg-surface-2">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name={KIND_ICON[a.kind]} className="size-4" /></span>
                  <span className="min-w-0 flex-1"><span className="flex justify-between gap-2"><span className="truncate text-[13.5px] font-semibold">{p?.name}</span><span className="shrink-0 text-[11.5px] text-subtle">{ago(a.at)}</span></span><span className="line-clamp-2 text-[12.5px] text-muted">{a.text}</span></span>
                </button>
              );
            })}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Leaderboard() {
  const deals = useCrm((s) => s.deals);
  const owners = useCrm((s) => s.owners);
  const rows = RMS.map((r) => {
    const mine = deals.filter((d) => d.ownerId === r.id);
    return { r, open: mine.filter((d) => d.stage !== "won" && d.stage !== "lost").length, won: mine.filter((d) => d.stage === "won").reduce((a, d) => a + d.value, 0), contacts: Object.values(owners).filter((o) => o === r.id).length };
  }).sort((a, b) => b.won - a.won);
  return (
    <Panel title="Relationship managers" pad={false}>
      <div className="divide-y divide-[var(--border)]">
        {rows.map(({ r, open, won, contacts }, i) => (
          <div key={r.id} className="flex items-center gap-3 px-5 py-3">
            <span className={cn("w-4 text-center text-[12px] font-bold", i === 0 ? "text-amlak-gold" : "text-subtle")}>{i + 1}</span>
            <Avatar person={r} size={32} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">{r.name}</span><span className="block truncate text-[12px] text-muted">{contacts} contacts · {open} open deals</span></span>
            <span className="text-[13px] font-semibold tabular">{aedK(won)}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function MyDay() {
  const tasks = useCrm((s) => s.tasks);
  const toggle = useCrm((s) => s.toggleTask);
  const people = useOS((s) => s.people);
  const list = tasks.filter((t) => !t.done && (isToday(t.due) || overdue(t.due))).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 8);
  return (
    <Panel title={<span className="flex items-center gap-2">Due today<span className="rounded-full bg-surface-3 px-2 text-[11px] font-bold tabular">{list.length}</span></span>} action={<button type="button" onClick={() => go("o.crm", undefined, { tab: "tasks" })} className="text-[13px] font-semibold text-brand-ink">All tasks</button>} pad={false}>
      {!list.length ? <div className="px-5 py-8 text-center text-[13px] text-muted">Nothing due. New tasks from rules and viewings appear here.</div> : (
        <div className="divide-y divide-[var(--border)]">
          {list.map((t) => {
            const p = people.find((x) => x.id === t.personId);
            return (
              <div key={t.id} className="flex items-center gap-3 px-5 py-2.5">
                <button type="button" onClick={() => { toggle(t.id); sound("success"); toast.success("Task done", { description: t.title }); }} className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-[var(--border-strong)] hover:border-brand" aria-label="Mark done" />
                <button type="button" onClick={() => go("o.crm", t.personId)} className="min-w-0 flex-1 text-start"><span className="block truncate text-[13.5px] font-medium">{t.title}</span><span className={cn("block truncate text-[12px]", overdue(t.due) ? "text-danger" : "text-muted")}>{p?.name} · {overdue(t.due) ? `overdue since ${dateShort(t.due)}` : time(t.due)}</span></button>
                <Icon name={KIND_ICON[t.kind]} className="size-4 shrink-0 text-subtle" />
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

/* -------------------------------- Contacts -------------------------------- */

type View = "all" | "hot" | "overseas" | "stale" | "review";

function Contacts() {
  const customers = useCustomers();
  const owners = useCrm((s) => s.owners);
  const deals = useCrm((s) => s.deals);
  const tasks = useCrm((s) => s.tasks);
  const tags = useCrm((s) => s.tags);
  const setOwner = useCrm((s) => s.setOwner);
  const [q, setQ] = React.useState("");
  const [view, setView] = React.useState<View>("all");
  const [seg, setSeg] = React.useState("all");
  const [own, setOwn] = React.useState("all");
  const [sel, setSel] = React.useState<string[]>([]);
  const [compose, setCompose] = React.useState<string[] | null>(null);
  const rows = React.useMemo(() => customers.map((p) => {
    const s = scoreOf(p.id);
    const open = deals.filter((d) => d.personId === p.id && d.stage !== "won" && d.stage !== "lost");
    const touch = lastTouch(p.id);
    const next = tasks.filter((t) => t.personId === p.id && !t.done).sort((a, b) => a.due.localeCompare(b.due))[0];
    return { p, s, open, touch, next };
  }), [customers, deals, tasks]);
  const shown = rows.filter(({ p, s, touch }) => {
    if (q && !`${p.name} ${p.email} ${p.city} ${p.nationality} ${(tags[p.id] ?? []).join(" ")}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (seg !== "all" && p.segment !== seg) return false;
    if (own !== "all" && owners[p.id] !== own) return false;
    if (view === "hot") return s.score >= 60;
    if (view === "overseas") return p.residency === "overseas";
    if (view === "stale") return !touch || Date.now() - +new Date(touch) > 10 * 864e5;
    if (view === "review") return p.kyc === "review" || p.kyc === "pending";
    return true;
  }).sort((a, b) => b.s.score - a.s.score);
  const all = shown.length > 0 && shown.every((r) => sel.includes(r.p.id));
  const views: [View, string][] = [["all", "All"], ["hot", "Hot, score 60+"], ["overseas", "Overseas"], ["stale", "No contact in 10 days"], ["review", "Verification pending"]];
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 md:max-w-[340px]"><Icon name="search" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-subtle" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, city or tag" className={cn(inputCls, "ps-9")} /></div>
        <Select value={seg} onChange={(e) => setSeg(e.target.value)} className="w-auto min-w-[150px]" aria-label="Segment"><option value="all">All segments</option>{["Buyer", "Tenant", "Landlord", "Investor"].map((s) => <option key={s} value={s}>{s}s</option>)}</Select>
        <Select value={own} onChange={(e) => setOwn(e.target.value)} className="w-auto min-w-[170px]" aria-label="Owner"><option value="all">All managers</option>{RMS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
        <Button variant="outline" icon="download" className="ms-auto" onClick={() => download("amlak-contacts.csv", [["Name", "Email", "Segment", "Residency", "City", "Score", "Owner", "Open deals"], ...shown.map(({ p, s, open }) => [p.name, p.email, p.segment ?? "", p.residency ?? "", p.city ?? "", s.score, RMS.find((r) => r.id === owners[p.id])?.name ?? "", open.length])])}>Export</Button>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">{views.map(([k, l]) => <button key={k} type="button" onClick={() => setView(k)} className={cn("h-8 rounded-full px-3 text-[13px] font-semibold transition-colors", view === k ? "bg-foreground text-background" : "bg-surface-3 text-muted hover:text-foreground")}>{l}</button>)}</div>
      <AnimatePresence>
        {sel.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mb-3 flex flex-wrap items-center gap-2 rounded-[14px] bg-brand-soft px-4 py-2.5 text-[13px]">
            <span className="font-semibold text-brand-ink">{sel.length} selected</span>
            <Select value="" onChange={(e) => { if (!e.target.value) return; sel.forEach((id) => setOwner(id, e.target.value)); toast.success(`Assigned ${sel.length} contacts`, { description: RMS.find((r) => r.id === e.target.value)?.name }); setSel([]); }} className="h-8 w-auto min-w-[170px] text-[13px]" aria-label="Assign to"><option value="">Assign to…</option>{RMS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
            <Button size="sm" icon="message-circle" onClick={() => setCompose(sel)}>Message</Button>
            <button type="button" onClick={() => setSel([])} className="ms-auto text-[13px] font-semibold text-muted hover:text-foreground">Clear</button>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="overflow-x-auto rounded-[16px] border border-[var(--border)] bg-surface shadow-1 scrollbar-thin">
        <table className="w-full min-w-[980px] text-[13.5px]">
          <thead><tr className="border-b border-[var(--border)] text-[12.5px] text-muted">
            <th className="w-10 px-4 py-3"><input type="checkbox" checked={all} onChange={() => setSel(all ? [] : shown.map((r) => r.p.id))} className="size-4 accent-[var(--brand)]" aria-label="Select all" /></th>
            {["Contact", "Segment", "Score", "Manager", "Open deals", "Last contact", "Next task", ""].map((h) => <th key={h} className="px-3 py-3 text-start font-medium">{h}</th>)}
          </tr></thead>
          <tbody>
            {shown.map(({ p, s, open, touch, next }) => (
              <tr key={p.id} onClick={() => go("o.crm", p.id)} className={cn("cursor-pointer border-b border-[var(--border)] transition-colors last:border-0 hover:bg-surface-2", sel.includes(p.id) && "bg-brand-soft/40")}>
                <td className="px-4" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={sel.includes(p.id)} onChange={() => setSel(sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id])} className="size-4 accent-[var(--brand)]" aria-label={`Select ${p.name}`} /></td>
                <td className="px-3 py-2.5"><div className="flex items-center gap-3"><Avatar person={p} size={34} /><div className="min-w-0"><div className="truncate font-semibold">{p.name}</div><div className="truncate text-[12px] text-muted">{p.residency === "overseas" ? `${p.city}, overseas` : p.city ?? "Dubai"} · {p.email}</div></div></div></td>
                <td className="px-3"><Badge tone={p.segment === "Investor" ? "gold" : p.segment === "Buyer" ? "brand" : "neutral"}>{p.segment}</Badge></td>
                <td className="px-3"><ScorePill s={s} /></td>
                <td className="px-3"><OwnerChip id={owners[p.id]} /></td>
                <td className="whitespace-nowrap px-3 tabular">{open.length ? <span><span className="font-semibold">{open.length}</span> <span className="text-muted">· {aedK(open.reduce((a, d) => a + d.value, 0))}</span></span> : <span className="text-subtle">None</span>}</td>
                <td className="whitespace-nowrap px-3 text-muted">{touch ? ago(touch) : "Never"}</td>
                <td className="max-w-[200px] px-3">{next ? <span className={cn("block truncate text-[12.5px]", overdue(next.due) ? "text-danger" : "text-foreground")}>{next.title}<span className="block text-[11.5px] text-muted">{dateShort(next.due)}</span></span> : <span className="text-subtle">None</span>}</td>
                <td className="px-3" onClick={(e) => e.stopPropagation()}><CallButtons personId={p.id} chatId={findCare(p.id)?.id} /></td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={9} className="px-4 py-14 text-center text-muted">No contacts match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <Broadcast ids={compose} onClose={() => { setCompose(null); setSel([]); }} />
    </div>
  );
}

/* -------------------------------- Pipeline -------------------------------- */

function Pipeline() {
  const deals = useCrm((s) => s.deals);
  const move = useCrm((s) => s.moveDeal);
  const people = useOS((s) => s.people);
  const [biz, setBiz] = React.useState<"all" | Business>("all");
  const [over, setOver] = React.useState<DealStage | null>(null);
  const [drag, setDrag] = React.useState<string | null>(null);
  const [peek, setPeek] = React.useState<string | null>(null);
  const shown = deals.filter((d) => biz === "all" || d.business === biz);
  const cols = [...OPEN_STAGES, DEAL_STAGES.find((s) => s.key === "won")!];
  const drop = (stage: DealStage) => {
    if (!drag) return;
    const d = deals.find((x) => x.id === drag);
    move(drag, stage); setDrag(null); setOver(null);
    if (d && d.stage !== stage) { sound(stage === "won" ? "coin" : "tick"); if (stage === "won") toast.success("Deal won", { description: `${d.title}, ${aedK(d.value)}` }); }
  };
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {(["all", "portal", "financing", "tokenization", "investment"] as const).map((b) => <button key={b} type="button" onClick={() => setBiz(b)} className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors", biz === b ? "bg-foreground text-background" : "bg-surface-3 text-muted hover:text-foreground")}>{b !== "all" && <Icon name={BIZ[b][1]} className="size-3.5" />}{b === "all" ? "All ventures" : BIZ[b][0]}</button>)}
        <span className="ms-auto text-[12.5px] text-muted">Open a card to preview it, or drag it to another stage. Portal deals update the agent's lead too.</span>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-thin">
        {cols.map((c) => {
          const list = shown.filter((d) => d.stage === c.key).sort((a, b) => b.value - a.value);
          return (
            <div key={c.key} onDragOver={(e) => { e.preventDefault(); setOver(c.key); }} onDragLeave={() => setOver((o) => (o === c.key ? null : o))} onDrop={() => drop(c.key)}
              className={cn("flex w-[272px] shrink-0 flex-col rounded-[16px] border bg-surface-2 transition-colors", over === c.key ? "border-brand bg-brand-soft/30" : "border-[var(--border)]")}>
              <div className="flex items-center gap-2 px-3.5 pb-2 pt-3">
                <span className={cn("size-2 rounded-full", c.key === "won" ? "bg-amlak-gold" : "bg-brand")} />
                <span className="text-[13.5px] font-semibold">{c.label}</span>
                <span className="rounded-full bg-surface-3 px-1.5 text-[11px] font-bold tabular">{list.length}</span>
                <span className="ms-auto text-[12px] tabular text-muted">{aedK(list.reduce((a, d) => a + d.value, 0))}</span>
              </div>
              <div className="min-h-[120px] flex-1 space-y-2 overflow-y-auto px-2.5 pb-3 scrollbar-none" style={{ maxHeight: "calc(100vh - 360px)" }}>
                {list.map((d) => <DealCard key={d.id} d={d} person={people.find((p) => p.id === d.personId)} dragging={drag === d.id} onDrag={setDrag} onPeek={setPeek} />)}
                {!list.length && <div className="grid h-24 place-items-center rounded-[12px] border border-dashed border-[var(--border-strong)] text-[12px] text-subtle">Drop here</div>}
              </div>
            </div>
          );
        })}
      </div>
      <DealPeek id={peek} onClose={() => setPeek(null)} />
    </div>
  );
}

/** A deal opened from the board: who, where it stands, what is due, what happened, and the next move, without leaving the board. */
function DealPeek({ id, onClose }: { id: string | null; onClose: () => void }) {
  const d = useCrm((s) => s.deals.find((x) => x.id === id));
  const allTasks = useCrm((s) => s.tasks);
  const allActs = useCrm((s) => s.activities);
  const tasks = React.useMemo(() => allTasks.filter((x) => x.personId === d?.personId && !x.done).slice(0, 3), [allTasks, d?.personId]);
  const acts = React.useMemo(() => allActs.filter((x) => x.personId === d?.personId).slice(0, 4), [allActs, d?.personId]);
  const move = useCrm((s) => s.moveDeal);
  const addTask = useCrm((s) => s.addTask);
  const person = useOS((s) => s.people.find((p) => p.id === d?.personId));
  if (!d) return <Drawer open={false} onOpenChange={onClose} title=""><div /></Drawer>;
  const stage = DEAL_STAGES.find((x) => x.key === d.stage);
  const days = Math.floor((Date.now() - +new Date(d.updatedAt)) / 864e5);
  return (
    <Drawer open onOpenChange={(o) => !o && onClose()} title={d.title} sub={`${BIZ[d.business][0]} · ${aedK(d.value)} · ${stage?.label}`}
      footer={<div className="flex gap-2"><Button variant="ghost" onClick={onClose}>Close</Button><span className="flex-1" /><Button variant="outline" icon="user" onClick={() => { onClose(); go("o.crm", d.personId); }}>Open contact</Button></div>}>
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-[14px] bg-surface-2 p-3">
          <Avatar person={person} size={44} />
          <div className="min-w-0 flex-1"><div className="font-semibold">{person?.name}</div><div className="truncate text-[12.5px] text-muted">{person?.email}</div></div>
          <button type="button" onClick={() => toast("Calling from the console", { description: person?.name })} aria-label="Call" className="grid size-9 place-items-center rounded-full bg-surface-3 hover:bg-surface"><Icon name="phone" className="size-4" /></button>
          <button type="button" onClick={() => { onClose(); go("o.care"); }} aria-label="Message" className="grid size-9 place-items-center rounded-full bg-surface-3 hover:bg-surface"><Icon name="message-circle" className="size-4" /></button>
        </div>
        <div>
          <div className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Stage</div>
          <div className="flex flex-wrap gap-1.5">{DEAL_STAGES.map((x) => <button key={x.key} type="button" onClick={() => { if (x.key !== d.stage) { move(d.id, x.key); sound(x.key === "won" ? "coin" : "tick"); } }} className={cn("h-8 rounded-full px-3 text-[12.5px] font-semibold transition-colors", x.key === d.stage ? "bg-foreground text-background" : "bg-surface-3 text-muted hover:text-foreground")}>{x.label}</button>)}</div>
          <div className="mt-2 text-[12.5px] text-muted">{days === 0 ? "Updated today" : days === 1 ? "Updated yesterday" : `Updated ${days} days ago`}{days >= 14 && d.stage !== "won" ? ", stalled" : ""} · {Math.round((stage?.p ?? 0) * 100)}% likely to close</div>
        </div>
        {(() => { const nba = nextBestAction(d, acts, tasks); return (
          <div className="relative overflow-hidden rounded-[16px] p-4 ring-1 ring-[color-mix(in_oklab,var(--brand)_22%,transparent)]" style={{ background: "linear-gradient(135deg, color-mix(in oklab, var(--brand) 7%, var(--surface)), var(--surface))" }}>
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-muted"><span className="ai-gradient grid size-6 place-items-center rounded-full"><Icon name="sparkles" className="size-3.5 text-white" weight="fill" /></span>Amlak AI, next best action</div>
            <div className="mt-2 text-[16px] font-semibold">{nba.title}</div>
            <div className="mt-0.5 text-[13px] text-muted">{nba.why}</div>
            {nba.task && <Button size="sm" variant="secondary" icon="plus" className="mt-3" onClick={() => { addTask({ personId: d.personId, dealId: d.id, title: nba.task!, kind: nba.kind, due: new Date(Date.now() + (nba.kind === "call" ? 36e5 : 864e5)).toISOString(), ownerId: d.ownerId }); toast.success("Task added", { description: nba.task }); }}>Add as a task</Button>}
          </div>
        ); })()}
        <div>
          <div className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Next tasks</div>
          {tasks.length ? <div className="space-y-1.5">{tasks.map((x) => <div key={x.id} className="flex items-center gap-2.5 rounded-[12px] bg-surface-2 px-3 py-2 text-[13px]"><Icon name={KIND_ICON[x.kind]} className="size-4 text-brand-ink" /><span className="flex-1">{x.title}</span><span className="text-[12px] text-muted">{new Date(x.due).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></div>)}</div> : <div className="text-[13px] text-muted">No open tasks.</div>}
        </div>
        <div>
          <div className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Recent</div>
          {acts.length ? <ol className="space-y-2.5 border-s border-[var(--border)] ps-4">{acts.map((a) => <li key={a.id} className="relative text-[13px]"><span className="absolute -start-[21px] top-1 grid size-2.5 place-items-center rounded-full bg-brand" /><div className="font-medium">{a.text}</div><div className="text-[12px] text-muted">{new Date(a.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {a.kind}</div></li>)}</ol> : <div className="text-[13px] text-muted">Nothing logged yet.</div>}
        </div>
      </div>
    </Drawer>
  );
}

function DealCard({ d, person, dragging, onDrag, onPeek }: { d: Deal; person?: Person; dragging: boolean; onDrag: (id: string | null) => void; onPeek: (id: string) => void }) {
  const move = useCrm((s) => s.moveDeal);
  const days = Math.floor((Date.now() - +new Date(d.updatedAt)) / 864e5);
  const stalled = days >= 14 && d.stage !== "won";
  return (
    <div draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; onDrag(d.id); }} onDragEnd={() => onDrag(null)}
      className={cn("group cursor-grab rounded-[12px] border border-[var(--border)] bg-surface p-3 shadow-1 transition-[opacity,transform] active:cursor-grabbing", dragging && "rotate-1 opacity-50")}>
      <div className="flex items-start gap-2">
        <button type="button" onClick={() => onPeek(d.id)} className="min-w-0 flex-1 text-start"><span className="line-clamp-2 text-[13px] font-semibold leading-snug">{d.title}</span></button>
        <Icon name="grip-vertical" className="size-4 shrink-0 text-subtle opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      <div className="mt-2 text-[16px] font-semibold tabular tracking-[-0.02em]">{aedK(d.value)}</div>
      <div className="mt-2 flex items-center gap-2">
        <Avatar person={person} size={22} />
        <span className="min-w-0 flex-1 truncate text-[12px] text-muted">{person?.name}</span>
        <Badge tone={BIZ[d.business][2]} className="shrink-0">{BIZ[d.business][0]}</Badge>
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-[var(--border)] pt-2 text-[11.5px]">
        <span className={cn("inline-flex items-center gap-1", stalled ? "font-semibold text-warning" : "text-subtle")}><Icon name={stalled ? "hourglass" : "clock"} className="size-3.5" />{stalled ? `Stalled ${days} days` : days ? `${days}d in stage` : "Today"}</span>
        <select value={d.stage} onChange={(e) => move(d.id, e.target.value as DealStage)} onClick={(e) => e.stopPropagation()} className="max-w-[110px] cursor-pointer bg-transparent text-end text-[11.5px] font-semibold text-brand-ink outline-none" aria-label="Move to stage">
          {DEAL_STAGES.map((s) => <option key={s.key} value={s.key}>{s.short ?? s.label}</option>)}
        </select>
      </div>
    </div>
  );
}

/* ---------------------------------- Tasks --------------------------------- */

function Tasks() {
  const tasks = useCrm((s) => s.tasks);
  const toggle = useCrm((s) => s.toggleTask);
  const people = useOS((s) => s.people);
  const groups: [string, typeof tasks, string][] = [
    ["Overdue", tasks.filter((t) => !t.done && overdue(t.due)), "text-danger"],
    ["Today", tasks.filter((t) => !t.done && isToday(t.due)), "text-foreground"],
    ["Upcoming", tasks.filter((t) => !t.done && !overdue(t.due) && !isToday(t.due)), "text-foreground"],
    ["Done", tasks.filter((t) => t.done).slice(0, 12), "text-muted"],
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {groups.map(([label, list, tone]) => (
        <Panel key={label} title={<span className={cn("flex items-center gap-2", tone)}>{label}<span className="rounded-full bg-surface-3 px-2 text-[11px] font-bold tabular text-foreground">{list.length}</span></span>} pad={false}>
          {!list.length ? <div className="px-5 py-8 text-center text-[13px] text-muted">{label === "Overdue" ? "Nothing overdue." : "No tasks."}</div> : (
            <div className="divide-y divide-[var(--border)]">
              {list.sort((a, b) => a.due.localeCompare(b.due)).map((t) => {
                const p = people.find((x) => x.id === t.personId);
                return (
                  <div key={t.id} className="flex items-center gap-3 px-5 py-2.5">
                    <button type="button" onClick={() => { toggle(t.id); sound(t.done ? "tick" : "success"); }} className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors", t.done ? "border-brand bg-brand text-brand-fg" : "border-[var(--border-strong)] hover:border-brand")} aria-label={t.done ? "Mark not done" : "Mark done"}>{t.done && <Icon name="check" className="size-3" strokeWidth={3} />}</button>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-3"><Icon name={KIND_ICON[t.kind]} className="size-4 text-muted" /></span>
                    <button type="button" onClick={() => go("o.crm", t.personId)} className="min-w-0 flex-1 text-start"><span className={cn("block truncate text-[13.5px] font-medium", t.done && "text-muted line-through")}>{t.title}</span><span className="block truncate text-[12px] text-muted">{p?.name} · {dateShort(t.due)}, {time(t.due)}</span></button>
                    <OwnerChip id={t.ownerId} size={20} />
                    {!t.done && t.kind === "call" && <CallButtons personId={t.personId} chatId={findCare(t.personId)?.id} voiceOnly />}
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      ))}
    </div>
  );
}

/* -------------------------------- Segments -------------------------------- */

function Segments() {
  const customers = useCustomers();
  const holdings = useOS((s) => s.holdings);
  const leads = useOS((s) => s.leads);
  const tenancies = useOS((s) => s.tenancies);
  const deals = useCrm((s) => s.deals);
  const [compose, setCompose] = React.useState<{ ids: string[]; title: string } | null>(null);
  const held = (id: string) => holdings.filter((h) => h.personId === id).reduce((a, h) => a + h.cost, 0);
  const SEG: { title: string; detail: string; icon: string; ids: string[]; message: string }[] = [
    { title: "Overseas investors ready to invest", detail: "Verified, living outside the UAE, nothing invested yet.", icon: "globe", ids: customers.filter((p) => p.residency === "overseas" && p.kyc === "verified" && !held(p.id)).map((p) => p.id), message: "Hello, your Amlak account is verified. The next property token offer opens this week; you can review the documents in the app before it opens." },
    { title: "Buyers with finance pre-approval", detail: "Home buyers whose finance is ready, with an open enquiry.", icon: "landmark", ids: [...new Set(leads.filter((l) => l.financeReady && l.stage !== "won" && l.stage !== "lost").map((l) => l.personId))], message: "Your finance pre-approval is ready to use. Would you like us to book viewings for this weekend?" },
    { title: "Investors holding over AED 100K", detail: "Clients for priority service and new offer previews.", icon: "trophy", ids: customers.filter((p) => held(p.id) > 100000).map((p) => p.id), message: "As a priority client you can preview the next Amlak offer 48 hours before it opens. Reply here and your manager will call you." },
    { title: "Tenancies up for renewal", detail: "Tenancies ending in the next 90 days.", icon: "repeat", ids: [...new Set(tenancies.filter((t) => t.status === "renewal" || (new Date(t.end).getTime() - Date.now()) / 864e5 < 90).map((t) => t.tenantId))], message: "Your tenancy ends soon. You can renew in the app and keep paying monthly, with the same Ejari number." },
    { title: "Verification waiting on the client", detail: "Started verification but have not finished it.", icon: "scan-face", ids: customers.filter((p) => p.kyc === "pending" || p.kyc === "review").map((p) => p.id), message: "Your verification is nearly done. It takes about three minutes to finish in the app, and our team is here if you need help." },
    { title: "Deals with no activity for 14 days", detail: "Open deals that need a call from the manager.", icon: "hourglass", ids: [...new Set(deals.filter((d) => d.stage !== "won" && d.stage !== "lost" && Date.now() - +new Date(d.updatedAt) > 14 * 864e5).map((d) => d.personId))], message: "Checking in on your enquiry. Is there anything we can help with or a time that suits you for a short call?" },
  ];
  const people = useOS((s) => s.people);
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {SEG.map((s) => (
        <div key={s.title} className="flex flex-col rounded-[16px] border border-[var(--border)] bg-surface p-5 shadow-1">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-brand-soft text-brand-ink"><Icon name={s.icon} className="size-5" /></span>
            <div className="min-w-0 flex-1"><div className="text-[14.5px] font-semibold leading-snug">{s.title}</div><div className="mt-0.5 text-[12.5px] text-muted">{s.detail}</div></div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-[28px] font-semibold tabular tracking-[-0.03em]">{s.ids.length}</span>
            <span className="flex -space-x-2">{s.ids.slice(0, 5).map((id) => <Avatar key={id} person={people.find((p) => p.id === id)} size={28} className="ring-2 ring-surface" />)}</span>
          </div>
          <div className="mt-auto flex gap-2 pt-4">
            <Button size="sm" icon="message-circle" disabled={!s.ids.length} onClick={() => setCompose({ ids: s.ids, title: s.message })}>Message all</Button>
            <Button size="sm" variant="outline" icon="download" disabled={!s.ids.length} onClick={() => download(`${s.title}.csv`, [["Name", "Email", "City"], ...s.ids.map((id) => { const p = people.find((x) => x.id === id); return [p?.name ?? id, p?.email ?? "", p?.city ?? ""]; })])}>Export</Button>
          </div>
        </div>
      ))}
      <Broadcast ids={compose?.ids ?? null} preset={compose?.title} onClose={() => setCompose(null)} />
    </div>
  );
}

/** Send one message to many customers. Each arrives in the customer's Amlak Care conversation in the app. */
function Broadcast({ ids, preset, onClose }: { ids: string[] | null; preset?: string; onClose: () => void }) {
  const [text, setText] = React.useState("");
  const people = useOS((s) => s.people);
  React.useEffect(() => { if (ids) setText(preset ?? ""); }, [ids, preset]);
  const send = () => {
    if (!ids || !text.trim()) return;
    ids.forEach((id) => {
      const chat = careChat(id);
      const first = people.find((p) => p.id === id)?.name.split(" ")[0] ?? "";
      const m = useOS.getState().sendMessage(chat.id, CARE_ID, `Hi ${first}, ${text.trim().charAt(0).toLowerCase()}${text.trim().slice(1)}`);
      void publish({ t: "msg", m, chat });
      useCrm.getState().log({ personId: id, by: me(), kind: "whatsapp", text: `Sent from a segment: ${text.trim().slice(0, 120)}` });
    });
    sound("send");
    toast.success(`Sent to ${ids.length} ${ids.length === 1 ? "customer" : "customers"}`, { description: "Each message is in the customer's Amlak Care conversation." });
    onClose();
  };
  return (
    <Drawer open={!!ids} onOpenChange={(o) => !o && onClose()} title="Message customers" sub={ids ? `${ids.length} recipients, delivered in the Amlak app` : undefined}
      footer={<div className="flex gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button className="flex-1" icon="send" disabled={!text.trim()} onClick={send}>Send to {ids?.length ?? 0}</Button></div>}>
      <div className="mb-4 flex flex-wrap gap-1.5">{(ids ?? []).slice(0, 12).map((id) => { const p = people.find((x) => x.id === id); return <span key={id} className="inline-flex items-center gap-1.5 rounded-full bg-surface-3 py-1 pe-2.5 ps-1 text-[12px] font-medium"><Avatar person={p} size={20} />{p?.name}</span>; })}{(ids?.length ?? 0) > 12 && <span className="rounded-full bg-surface-3 px-2.5 py-1 text-[12px] text-muted">and {(ids?.length ?? 0) - 12} more</span>}</div>
      <Field label="Message" hint="Each message starts with the customer's first name.">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className={cn(inputCls, "h-auto py-2.5 leading-relaxed")} />
      </Field>
      <div className="mt-4 rounded-[14px] bg-surface-2 p-4 text-[12.5px] text-muted hairline"><Icon name="shield-check" className="me-1.5 inline size-4 text-brand-ink" />Only customers who allow messages from Amlak receive this. Marketing messages follow the consent recorded in each customer's profile.</div>
    </Drawer>
  );
}

/* ------------------------------- Automation ------------------------------- */

function Automation() {
  const rules = useCrm((s) => s.rules);
  const setRule = useCrm((s) => s.setRule);
  const owners = useCrm((s) => s.owners);
  const deals = useCrm((s) => s.deals);
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <Panel title="Rules" pad={false}>
        <div className="divide-y divide-[var(--border)]">
          {rules.map((r) => (
            <div key={r.id} className="flex items-start gap-4 px-5 py-4">
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-[12px] transition-colors", r.on ? "bg-brand-soft text-brand-ink" : "bg-surface-3 text-subtle")}><Icon name={r.icon} className="size-5" /></span>
              <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{r.title}</div><div className="mt-0.5 text-[12.5px] text-muted">{r.detail}</div>{r.runs > 0 && <div className="mt-1.5 text-[11.5px] text-subtle">Ran {r.runs.toLocaleString("en-US")} times in the last 30 days</div>}</div>
              <Toggle on={r.on} onChange={(v) => { setRule(r.id, v); sound("toggle"); toast(v ? "Rule on" : "Rule off", { description: r.title }); }} label={r.title} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Desks and load">
        <div className="space-y-4">
          {RMS.map((r) => {
            const n = Object.values(owners).filter((o) => o === r.id).length;
            const open = deals.filter((d) => d.ownerId === r.id && d.stage !== "won" && d.stage !== "lost").length;
            return (
              <div key={r.id}>
                <div className="mb-1.5 flex items-center gap-2.5"><Avatar person={r} size={30} /><div className="min-w-0 flex-1"><div className="truncate text-[13.5px] font-semibold">{r.name}</div><div className="truncate text-[12px] text-muted">{r.title.replace("Relationship Manager, ", "")}</div></div><span className="text-[12px] tabular text-muted">{n} contacts</span></div>
                <Bar value={open / 30} tone={open > 24 ? "danger" : "brand"} />
                <div className="mt-1 text-[11.5px] text-subtle">{open} open deals of a 30 deal capacity</div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

/* ------------------------------ Customer 360 ------------------------------ */

interface Item { at: string; icon: string; tone: string; title: string; detail?: string; by?: string }

function useTimeline(personId: string): Item[] {
  const os = useOS();
  const activities = useCrm((s) => s.activities);
  const tasks = useCrm((s) => s.tasks);
  return React.useMemo(() => {
    const p = os.people.find((x) => x.id === personId);
    const out: Item[] = [];
    const brand = "bg-brand-soft text-brand-ink", gold = "bg-warning-soft text-warning", ok = "bg-success-soft text-success", info = "bg-info-soft text-info", grey = "bg-surface-3 text-muted";
    activities.filter((a) => a.personId === personId).forEach((a) => out.push({ at: a.at, icon: KIND_ICON[a.kind], tone: brand, title: { note: "Note", call: "Call logged", email: "Email", meeting: "Meeting", whatsapp: "Message" }[a.kind] + (a.outcome ? ` · ${a.outcome}` : ""), detail: a.text, by: a.by }));
    tasks.filter((t) => t.personId === personId && t.done && t.doneAt).forEach((t) => out.push({ at: t.doneAt!, icon: "circle-check", tone: ok, title: "Task done", detail: t.title, by: t.ownerId }));
    const chats = os.chats.filter((c) => c.members.includes(personId));
    os.messages.filter((m) => chats.some((c) => c.id === m.chatId) && m.kind !== "system").slice(-24).forEach((m) => {
      const from = os.people.find((x) => x.id === m.from);
      if (m.kind === "call") out.push({ at: m.at, icon: m.call?.missed ? "phone-missed" : m.call?.video ? "video" : "phone", tone: m.call?.missed ? "bg-danger-soft text-danger" : ok, title: m.call?.ai ? "Call with the AI assistant" : m.call?.missed ? "Missed call" : m.call?.video ? "Video call" : "Voice call", detail: m.call && m.call.secs ? `${Math.floor(m.call.secs / 60)}m ${m.call.secs % 60}s` : undefined, by: m.from });
      else out.push({ at: m.at, icon: m.kind === "voice" ? "audio-lines" : m.kind === "image" ? "image" : m.kind === "file" ? "file-text" : "message-circle", tone: m.from === personId ? info : grey, title: m.from === personId ? "Message from the customer" : `Message from ${from?.name.split(" ")[0] ?? "Amlak"}`, detail: m.kind === "voice" ? "Voice message" : m.kind === "image" ? "Photo" : m.text });
    });
    const k = os.kyc.find((x) => x.personId === personId);
    if (k?.submittedAt) out.push({ at: k.submittedAt, icon: "scan-face", tone: info, title: "Verification submitted" });
    if (k?.decidedAt) out.push({ at: k.decidedAt, icon: "badge-check", tone: k.status === "approved" ? ok : gold, title: k.status === "approved" ? "Verification approved" : `Verification: ${k.status}` });
    const acct = os.accounts.find((a) => a.personId === personId);
    if (acct) { out.push({ at: acct.createdAt, icon: "user-plus", tone: brand, title: "Opened an Amlak account", detail: acct.country }); out.push({ at: acct.lastSignIn, icon: "log-in", tone: grey, title: "Signed in to the app" }); }
    else if (p) out.push({ at: new Date(p.joined).toISOString(), icon: "user-plus", tone: brand, title: "Joined Amlak" });
    os.orders.filter((o) => o.personId === personId).forEach((o) => {
      const asset = os.tokens.find((t) => t.id === o.assetId)?.name ?? os.funds.find((f) => f.id === o.assetId)?.name ?? o.assetId;
      out.push({ at: o.at, icon: "coins", tone: gold, title: `${o.kind === "subscribe" ? "Subscribed to" : o.kind === "buy" ? "Bought" : o.kind === "sell" ? "Sold" : "Redeemed"} ${asset}`, detail: `${o.units.toLocaleString("en-US")} units, AED ${Math.round(o.amount).toLocaleString("en-US")}` });
    });
    os.leads.filter((l) => l.personId === personId).forEach((l) => {
      const prop = os.properties.find((x) => x.id === os.listings.find((y) => y.id === l.listingId)?.propertyId);
      out.push({ at: l.createdAt, icon: "house", tone: brand, title: "Enquired about a home", detail: prop ? `${prop.title}, ${prop.community}` : undefined });
      if (l.viewingAt) out.push({ at: l.viewingAt, icon: "calendar-check", tone: brand, title: "Viewing booked", detail: prop?.building });
    });
    os.cases.filter((c) => c.parties.customer === personId).forEach((c) => out.push({ at: c.createdAt, icon: "landmark", tone: info, title: c.title, detail: `${c.ref} · ${c.status === "done" ? "complete" : `${c.steps.filter((s) => s.status === "done").length} of ${c.steps.length} steps`}` }));
    os.tenancies.filter((t) => t.tenantId === personId || t.landlordId === personId).forEach((t) => out.push({ at: t.start, icon: "key-round", tone: ok, title: t.tenantId === personId ? "Tenancy started" : "Property let", detail: `AED ${t.rent.toLocaleString("en-US")} a year, ${t.plan}` }));
    os.tickets.filter((t) => t.personId === personId).forEach((t) => out.push({ at: t.at, icon: "wrench", tone: grey, title: `Maintenance: ${t.title}`, detail: t.status }));
    if (p) os.ledger.filter((l) => l.from.startsWith(p.name) || l.to.startsWith(p.name)).slice(0, 8).forEach((l) => out.push({ at: l.at, icon: "wallet", tone: ok, title: l.memo, detail: `AED ${Math.round(l.amount).toLocaleString("en-US")} · ${l.rail}` }));
    return out.filter((x) => x.at && !isNaN(+new Date(x.at))).sort((a, b) => b.at.localeCompare(a.at));
  }, [os, personId, activities, tasks]);
}

function Customer360({ personId }: { personId: string }) {
  const p = useOS((s) => s.people.find((x) => x.id === personId));
  const kyc = useOS((s) => s.kyc.find((k) => k.personId === personId));
  const wallet = useOS((s) => s.wallets[personId] ?? 0);
  const holdings = useOS((s) => s.holdings.filter((h) => h.personId === personId));
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const consents = useOS((s) => s.consents.filter((c) => c.personId === personId && c.status === "active"));
  const owner = useCrm((s) => s.owners[personId]);
  const allTags = useCrm((s) => s.tags);
  const allDeals = useCrm((s) => s.deals);
  const allTasks = useCrm((s) => s.tasks);
  const tags = allTags[personId] ?? NONE;
  const deals = React.useMemo(() => allDeals.filter((d) => d.personId === personId), [allDeals, personId]);
  const tasks = React.useMemo(() => allTasks.filter((t) => t.personId === personId && !t.done), [allTasks, personId]);
  const { setOwner, addTag, removeTag, toggleTask, moveDeal } = useCrm.getState();
  const timeline = useTimeline(personId);
  const [more, setMore] = React.useState(false);
  const [create, setCreate] = React.useState<null | "deal" | "task">(null);
  const [tag, setTag] = React.useState("");
  const chat = useOS((st) => st.chats.find((c) => c.kind === "support" && c.members.includes(personId) && c.members.includes(CARE_ID)));
  React.useEffect(() => { if (p && !chat) careChat(personId); }, [p, chat, personId]);
  // Touching deals and timeline keeps the score current.
  const s = React.useMemo(() => scoreOf(personId), [personId, deals, timeline.length]);
  if (!p) return <div className="py-20 text-center text-muted">This contact no longer exists. <button type="button" onClick={() => go("o.crm")} className="font-semibold text-brand-ink">Back to CRM</button></div>;
  const value = holdings.reduce((a, h) => a + h.units * (tokens.find((t) => t.id === h.assetId)?.price ?? funds.find((f) => f.id === h.assetId)?.nav ?? 0), 0);
  return (
    <div>
      <button type="button" onClick={() => go("o.crm", undefined, { tab: "contacts" })} className="mb-4 inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-foreground"><Icon name="chevron-left" className="size-4 rtl:rotate-180" />Contacts</button>
      <div className="mb-5 flex flex-wrap items-center gap-4 rounded-[18px] border border-[var(--border)] bg-surface p-5 shadow-1">
        <Avatar person={p} size={64} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-[24px] font-semibold tracking-[-0.03em]">{p.name}</h1><ScorePill s={s} /></div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
            <Badge tone={p.segment === "Investor" ? "gold" : "brand"}>{p.segment}</Badge>
            <Badge tone={p.kyc === "verified" ? "success" : "warning"} icon={p.kyc === "verified" ? "badge-check" : "clock"}>{p.kyc === "verified" ? "Verified" : "Verification pending"}</Badge>
            <span className="inline-flex items-center gap-1"><Icon name={p.residency === "overseas" ? "globe" : "map-pin"} className="size-3.5" />{p.residency === "overseas" ? `${p.city}, overseas` : p.city ?? "Dubai"}</span>
            {p.nationality && <span>· {p.nationality}</span>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CallButtons personId={p.id} chatId={chat?.id} className="rounded-full bg-surface-3 p-0.5" />
          <Button variant="outline" icon="mail" onClick={() => { useCrm.getState().log({ personId, by: me(), kind: "email", text: "Email drafted to the client." }); window.location.href = `mailto:${p.email}`; }}>Email</Button>
          <Button variant="outline" icon="list-checks" onClick={() => setCreate("task")}>Task</Button>
          <Button icon="target" onClick={() => setCreate("deal")}>New deal</Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[300px_1fr_380px]">
        {/* Left: who they are */}
        <div className="space-y-5">
          <Panel title="Score" action={<ScorePill s={s} />}>
            <div className="space-y-2">{s.factors.map(([f, v]) => <div key={f} className="flex items-center justify-between gap-3 text-[13px]"><span className="min-w-0 truncate">{f}</span><span className={cn("shrink-0 font-semibold tabular", v < 0 ? "text-danger" : "text-success")}>{v > 0 ? "+" : ""}{v}</span></div>)}</div>
            <div className="mt-3 text-[11.5px] text-subtle">Built from verification, income band, intent, holdings and recent contact. Each point is shown.</div>
          </Panel>
          <Panel title="Manager and tags">
            <Select value={owner ?? ""} onChange={(e) => { setOwner(personId, e.target.value); toast.success("Manager changed", { description: RMS.find((r) => r.id === e.target.value)?.name }); }} aria-label="Relationship manager">{RMS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tags.map((t) => <span key={t} className="inline-flex items-center gap-1 rounded-full bg-surface-3 py-1 pe-1.5 ps-2.5 text-[12px] font-medium">{t}<button type="button" onClick={() => removeTag(personId, t)} aria-label={`Remove ${t}`} className="grid size-4 place-items-center rounded-full hover:bg-surface"><Icon name="x" className="size-3" /></button></span>)}
              <form onSubmit={(e) => { e.preventDefault(); if (tag.trim()) { addTag(personId, tag.trim()); setTag(""); } }}><input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Add tag" className="h-7 w-24 rounded-full bg-transparent px-2.5 text-[12px] outline-none hairline focus:w-32" /></form>
            </div>
          </Panel>
          <Panel title="Details" pad={false}>
            <Pairs className="rounded-none border-0 bg-transparent" rows={[["Email", <a key="e" href={`mailto:${p.email}`} className="text-brand-ink">{p.email}</a>], ["Phone", p.phone ?? kyc?.phone ?? "Not shared"], ["Signed in with", p.uaePass ? "UAE Pass" : "Email code"], ["Income band", p.income ? `AED ${Math.round(p.income / 1000)}K a month` : "Not shared"], ["Risk rating", p.risk ?? "low"], ["Customer since", dateShort(p.joined)], ["Consents", consents.length ? `${consents.length} active` : "None"]]} />
          </Panel>
          <Panel title="With Amlak">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[12px] bg-surface-2 p-3 hairline"><div className="text-[11.5px] text-muted">Wallet</div><div className="mt-0.5 text-[17px] font-semibold tabular">{aedK(wallet)}</div></div>
              <div className="rounded-[12px] bg-surface-2 p-3 hairline"><div className="text-[11.5px] text-muted">Investments</div><div className="mt-0.5 text-[17px] font-semibold tabular">{aedK(value)}</div></div>
            </div>
            {holdings.length > 0 && <div className="mt-3 space-y-2">{holdings.map((h) => { const t = tokens.find((x) => x.id === h.assetId); const f = funds.find((x) => x.id === h.assetId); return <div key={h.assetId} className="flex items-center justify-between gap-2 text-[13px]"><span className="flex min-w-0 items-center gap-2"><Icon name={t ? "coins" : "chart-pie"} className="size-4 shrink-0 text-amlak-gold" /><span className="truncate">{t?.name ?? f?.name}</span></span><span className="shrink-0 tabular text-muted">{h.units.toLocaleString("en-US")} units</span></div>; })}</div>}
          </Panel>
        </div>

        {/* Middle: log and timeline */}
        <div className="min-w-0 space-y-5">
          <LogBox personId={personId} />
          <Panel title={<span className="flex items-center gap-2">Timeline<span className="rounded-full bg-surface-3 px-2 text-[11px] font-bold tabular">{timeline.length}</span></span>}>
            <ol className="relative space-y-4 before:absolute before:inset-y-1 before:start-[15px] before:w-px before:bg-[var(--border)]">
              {(more ? timeline : timeline.slice(0, 18)).map((it, i) => (
                <motion.li key={`${it.at}-${i}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.02 }} className="relative flex gap-3">
                  <span className={cn("relative z-[1] grid size-8 shrink-0 place-items-center rounded-full ring-4 ring-surface", it.tone)}><Icon name={it.icon} className="size-4" /></span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="text-[13.5px] font-semibold">{it.title}</span><span className="text-[11.5px] text-subtle">{dateShort(it.at)}, {time(it.at)}</span></div>
                    {it.detail && <div className="mt-0.5 line-clamp-3 text-[13px] text-muted">{it.detail}</div>}
                    {it.by && it.by !== personId && <div className="mt-1"><OwnerChip id={it.by} size={16} /></div>}
                  </div>
                </motion.li>
              ))}
            </ol>
            {timeline.length > 18 && <button type="button" onClick={() => setMore(!more)} className="mt-4 w-full rounded-[12px] bg-surface-3 py-2 text-[13px] font-semibold">{more ? "Show less" : `Show ${timeline.length - 18} more`}</button>}
          </Panel>
        </div>

        {/* Right: deals, tasks, conversation */}
        <div className="space-y-5">
          <Panel title="Deals" action={<button type="button" onClick={() => setCreate("deal")} className="text-[13px] font-semibold text-brand-ink">Add</button>} pad={false}>
            {!deals.length ? <div className="px-5 py-6 text-center text-[13px] text-muted">No deals yet.</div> : (
              <div className="divide-y divide-[var(--border)]">
                {deals.map((d) => {
                  const idx = DEAL_STAGES.findIndex((x) => x.key === d.stage);
                  return (
                    <div key={d.id} className="px-5 py-3">
                      <div className="flex items-start justify-between gap-2"><span className="text-[13.5px] font-semibold leading-snug">{d.title}</span><span className="shrink-0 text-[13px] font-semibold tabular">{aedK(d.value)}</span></div>
                      <div className="mt-2 flex gap-0.5">{OPEN_STAGES.map((st, i) => <span key={st.key} className={cn("h-1.5 flex-1 rounded-full", d.stage === "lost" ? "bg-danger/40" : d.stage === "won" || i <= idx ? "bg-brand" : "bg-surface-3")} />)}</div>
                      <div className="mt-1.5 flex items-center justify-between text-[12px]"><Badge tone={BIZ[d.business][2]}>{BIZ[d.business][0]}</Badge><select value={d.stage} onChange={(e) => { moveDeal(d.id, e.target.value as DealStage); sound(e.target.value === "won" ? "coin" : "tick"); }} className="cursor-pointer bg-transparent text-end font-semibold text-brand-ink outline-none" aria-label="Stage">{DEAL_STAGES.map((st) => <option key={st.key} value={st.key}>{st.label}</option>)}</select></div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
          <Panel title="Open tasks" action={<button type="button" onClick={() => setCreate("task")} className="text-[13px] font-semibold text-brand-ink">Add</button>} pad={false}>
            {!tasks.length ? <div className="px-5 py-6 text-center text-[13px] text-muted">No open tasks.</div> : (
              <div className="divide-y divide-[var(--border)]">{tasks.map((t) => <div key={t.id} className="flex items-center gap-3 px-5 py-2.5"><button type="button" onClick={() => { toggleTask(t.id); sound("success"); }} className="size-5 shrink-0 rounded-full border-2 border-[var(--border-strong)] hover:border-brand" aria-label="Mark done" /><span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{t.title}</span><span className={cn("block text-[12px]", overdue(t.due) ? "text-danger" : "text-muted")}>{dateShort(t.due)}, {time(t.due)}</span></span><Icon name={KIND_ICON[t.kind]} className="size-4 text-subtle" /></div>)}</div>
            )}
          </Panel>
          {chat && (
            <Panel title={<span className="flex items-center gap-2"><Icon name="message-circle" className="size-4 text-brand-ink" />Amlak Care conversation</span>} pad={false}>
              <div className="h-[340px] overflow-y-auto px-4 py-3 scrollbar-thin"><Thread chatId={chat.id} me={CARE_ID} compact /></div>
              <div className="border-t border-[var(--border)] p-3"><Composer chat={chat} me={CARE_ID} placeholder={`Message ${p.name.split(" ")[0]}`} /></div>
            </Panel>
          )}
        </div>
      </div>
      <NewDeal open={create === "deal"} onClose={() => setCreate(null)} personId={personId} />
      <NewTask open={create === "task"} onClose={() => setCreate(null)} personId={personId} />
    </div>
  );
}

function LogBox({ personId }: { personId: string }) {
  const [kind, setKind] = React.useState<ActivityKind>("note");
  const [text, setText] = React.useState("");
  const [outcome, setOutcome] = React.useState("Interested");
  const log = useCrm((s) => s.log);
  const KINDS: [ActivityKind, string][] = [["note", "Note"], ["call", "Call"], ["email", "Email"], ["meeting", "Meeting"], ["whatsapp", "Message"]];
  const save = () => {
    if (!text.trim()) return;
    log({ personId, by: me(), kind, text: text.trim(), outcome: kind === "call" ? outcome : undefined });
    setText(""); sound("success");
    toast.success("Logged on the timeline");
  };
  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-surface p-4 shadow-1">
      <div className="mb-3 flex flex-wrap gap-1">{KINDS.map(([k, l]) => <button key={k} type="button" onClick={() => setKind(k)} className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors", kind === k ? "bg-brand text-brand-fg" : "text-muted hover:bg-surface-3 hover:text-foreground")}><Icon name={KIND_ICON[k]} className="size-3.5" />{l}</button>)}</div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save(); }} rows={3} placeholder={kind === "call" ? "What was discussed on the call?" : kind === "meeting" ? "Who attended and what was agreed?" : "Write a note for the team"} className={cn(inputCls, "h-auto py-2.5 leading-relaxed")} />
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {kind === "call" && <Select value={outcome} onChange={(e) => setOutcome(e.target.value)} className="h-9 w-auto text-[13px]" aria-label="Outcome">{["Interested", "Next step agreed", "Call back later", "No answer", "Not interested"].map((o) => <option key={o}>{o}</option>)}</Select>}
        <span className="text-[11.5px] text-subtle">Ctrl Enter to save</span>
        <Button size="sm" className="ms-auto" icon="check" disabled={!text.trim()} onClick={save}>Save</Button>
      </div>
    </div>
  );
}

/* -------------------------------- Creating -------------------------------- */

const CITIES = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "London", "Manchester", "Riyadh", "Mumbai", "Karachi", "Lahore", "Cairo", "Paris", "Moscow", "Toronto", "Singapore"];
const UAE_CITIES = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"];

/** Read a pasted email signature, business card or contact into fields. */
export function parseContact(raw: string) {
  const lines = raw.split(/\n|\|/).map((l) => l.trim()).filter(Boolean);
  const email = raw.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] ?? "";
  const phone = raw.match(/(\+?\d[\d\s()-]{7,}\d)/)?.[0]?.replace(/\s+/g, " ").trim() ?? "";
  const name = lines.find((l) => !/[@\d]/.test(l) && /^[A-Za-z'’ .-]{3,40}$/.test(l) && l.split(" ").length >= 2 && l.split(" ").length <= 4) ?? (email ? email.split("@")[0].split(/[._]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") : "");
  const company = lines.find((l) => /\b(LLC|L\.L\.C|Ltd|Limited|Group|Holding|Properties|Capital|Bank|FZ|FZE|DMCC|Realty|Partners)\b/i.test(l)) ?? "";
  const city = CITIES.find((c) => raw.toLowerCase().includes(c.toLowerCase())) ?? "";
  const title = lines.find((l) => l !== name && l !== company && /\b(manager|director|head|founder|partner|ceo|cfo|officer|engineer|consultant|doctor|teacher|analyst)\b/i.test(l)) ?? "";
  const segment = /invest|portfolio|fund|capital/i.test(raw) ? "Investor" : /landlord|owner|owns/i.test(raw) ? "Landlord" : /rent|tenant|lease/i.test(raw) ? "Tenant" : "Buyer";
  return { name, email, phone, company, city, title, segment };
}

const SAMPLE_CARD = `Rania Khoury
Head of Treasury | Gulf Horizon Capital LLC
Office 1804, Burj Daman, DIFC, Dubai
+971 50 418 2290
rania.khoury@gulfhorizon.ae
Looking to invest in income property tokens`;

function NewContact({ open, onClose }: { open: boolean; onClose: () => void }) {
  const blank = { name: "", email: "", phone: "", city: "Dubai", title: "", company: "", segment: "Buyer", source: "Referral" };
  const [f, setF] = React.useState(blank);
  const [paste, setPaste] = React.useState("");
  const [filled, setFilled] = React.useState<string[]>([]);
  React.useEffect(() => { if (open) { setF(blank); setPaste(""); setFilled([]); } }, [open]);
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const overseas = !!f.city && !UAE_CITIES.includes(f.city);
  const routed = ownerFor({ id: "new", name: f.name, email: f.email, title: "", kyc: "none", joined: "", segment: f.segment as Person["segment"], residency: overseas ? "overseas" : "resident" });
  const fill = (raw: string) => {
    const r = parseContact(raw);
    const next = { ...f, ...Object.fromEntries(Object.entries(r).filter(([, v]) => v)) } as typeof blank;
    setF(next);
    setFilled(Object.entries(r).filter(([, v]) => v).map(([k]) => k));
    sound("success");
  };
  const save = () => {
    const id = `c${Date.now().toString(36)}`;
    const person: Person = { id, name: f.name.trim(), email: f.email.trim(), phone: f.phone || undefined, title: [f.title, f.company].filter(Boolean).join(", ") || `${f.segment}, ${f.city}`, city: f.city, residency: overseas ? "overseas" : "resident", kyc: "none", joined: new Date().toISOString().slice(0, 10), segment: f.segment as Person["segment"], risk: "low" };
    useOS.setState((s) => ({ people: [...s.people, person] }));
    useCrm.getState().setOwner(id, routed);
    useCrm.getState().log({ personId: id, by: me(), kind: "note", text: `Contact created from ${f.source.toLowerCase()}. Routed to ${RMS.find((r) => r.id === routed)?.name}.` });
    useCrm.getState().addTask({ personId: id, title: "First call within one hour", kind: "call", due: new Date(Date.now() + 36e5).toISOString(), ownerId: routed });
    toast.success(`${person.name} added`, { description: `Assigned to ${RMS.find((r) => r.id === routed)?.name}` });
    onClose();
    go("o.crm", id);
  };
  const ok = f.name.trim().length > 2 && /\S+@\S+\.\S+/.test(f.email);
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} title="New contact" sub="Paste a signature or business card to fill the form."
      footer={<div className="flex items-center gap-3"><span className="flex min-w-0 flex-1 items-center gap-2 text-[12.5px] text-muted"><Icon name="split" className="size-4 shrink-0 text-brand-ink" /><span className="truncate">Routes to <b className="text-foreground">{RMS.find((r) => r.id === routed)?.name}</b></span></span><Button variant="outline" onClick={onClose}>Cancel</Button><Button icon="user-plus" disabled={!ok} onClick={save}>Add contact</Button></div>}>
      <div className="rounded-[14px] border border-dashed border-[var(--border-strong)] bg-surface-2 p-3">
        <textarea value={paste} onChange={(e) => setPaste(e.target.value)} onPaste={(e) => { const t = e.clipboardData.getData("text"); setTimeout(() => fill(t), 0); }} rows={4} placeholder="Paste an email signature, business card text or a shared contact" className="w-full resize-none bg-transparent text-[13.5px] leading-relaxed outline-none placeholder:text-subtle" />
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" icon="wand-sparkles" disabled={!paste.trim()} onClick={() => fill(paste)}>Auto-fill</Button>
          <Button size="sm" variant="outline" icon="clipboard-paste" onClick={async () => { try { const t = await navigator.clipboard.readText(); setPaste(t); fill(t); } catch { toast("Paste into the box above", { description: "The browser did not allow reading the clipboard." }); } }}>From clipboard</Button>
          <Button size="sm" variant="ghost" icon="sparkles" onClick={() => { setPaste(SAMPLE_CARD); fill(SAMPLE_CARD); }}>Try a sample</Button>
        </div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Full name" className="sm:col-span-2"><Input value={f.name} onChange={set("name")} autoComplete="name" placeholder="As on the passport or Emirates ID" /></Field>
        <Field label="Email"><Input type="email" value={f.email} onChange={set("email")} autoComplete="email" inputMode="email" /></Field>
        <Field label="Mobile"><Input type="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" inputMode="tel" placeholder="+971" /></Field>
        <Field label="Job title"><Input value={f.title} onChange={set("title")} autoComplete="organization-title" /></Field>
        <Field label="Company"><Input value={f.company} onChange={set("company")} autoComplete="organization" /></Field>
        <Field label="City"><Select value={f.city} onChange={set("city")}>{CITIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Segment"><Select value={f.segment} onChange={set("segment")}>{["Buyer", "Tenant", "Landlord", "Investor"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
        <Field label="Source" className="sm:col-span-2"><Select value={f.source} onChange={set("source")}>{["Referral", "Event", "Website", "Walk in", "Developer", "Amlak app"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
      </div>
      {filled.length > 0 && <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[12px] text-muted"><Icon name="sparkles" className="size-3.5 text-brand-ink" />Filled {filled.join(", ")}. Check each field before saving.</div>}
    </Drawer>
  );
}

function NewDeal({ open, onClose, personId }: { open: boolean; onClose: () => void; personId?: string }) {
  const customers = useCustomers();
  const owners = useCrm((s) => s.owners);
  const [pid, setPid] = React.useState(personId ?? "");
  const [title, setTitle] = React.useState("");
  const [biz, setBiz] = React.useState<Business>("portal");
  const [value, setValue] = React.useState("");
  const [stage, setStage] = React.useState<DealStage>("new");
  React.useEffect(() => { if (open) { setPid(personId ?? customers[0]?.id ?? ""); setTitle(""); setValue(""); setStage("new"); } }, [open]);
  const save = () => {
    const d = useCrm.getState().addDeal({ personId: pid, title: title.trim(), business: biz, value: Number(value.replace(/[^\d.]/g, "")) || 0, stage, ownerId: owners[pid] ?? RMS[0].id, source: "Manual" });
    useCrm.getState().log({ personId: pid, by: me(), kind: "note", text: `Deal opened: ${d.title}, ${aedK(d.value)}.`, dealId: d.id });
    toast.success("Deal added", { description: d.title });
    onClose();
  };
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} title="New deal" width={480}
      footer={<div className="flex gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button className="flex-1" icon="target" disabled={!pid || !title.trim()} onClick={save}>Add deal</Button></div>}>
      <div className="space-y-4">
        {!personId && <Field label="Customer"><Select value={pid} onChange={(e) => setPid(e.target.value)}>{customers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>}
        <Field label="Business"><div className="grid grid-cols-2 gap-2">{(["portal", "financing", "tokenization", "investment"] as Business[]).map((b) => <button key={b} type="button" onClick={() => setBiz(b)} className={cn("flex h-11 items-center gap-2 rounded-[12px] px-3 text-[13.5px] font-semibold transition-colors", biz === b ? "bg-brand text-brand-fg" : "bg-surface-3 hover:bg-surface-2")}><Icon name={BIZ[b][1]} className="size-4" />{BIZ[b][0]}</button>)}</div></Field>
        <Field label="What is the deal"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={biz === "financing" ? "Home finance, Dubai Hills villa" : biz === "portal" ? "Two bedroom in Dubai Marina" : "Allocation in the next offer"} /></Field>
        <Field label="Value in AED"><Input value={value} onChange={(e) => setValue(e.target.value)} inputMode="numeric" placeholder="1,850,000" /></Field>
        <Field label="Stage"><Select value={stage} onChange={(e) => setStage(e.target.value as DealStage)}>{OPEN_STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</Select></Field>
      </div>
    </Drawer>
  );
}

function NewTask({ open, onClose, personId }: { open: boolean; onClose: () => void; personId?: string }) {
  const customers = useCustomers();
  const owners = useCrm((s) => s.owners);
  const [pid, setPid] = React.useState(personId ?? "");
  const [title, setTitle] = React.useState("");
  const [kind, setKind] = React.useState<TaskKind>("call");
  const [when, setWhen] = React.useState("tomorrow");
  React.useEffect(() => { if (open) { setPid(personId ?? customers[0]?.id ?? ""); setTitle(""); setKind("call"); setWhen("tomorrow"); } }, [open]);
  const due = () => { const d = new Date(); if (when === "hour") return new Date(Date.now() + 36e5).toISOString(); if (when === "tomorrow") d.setDate(d.getDate() + 1); if (when === "week") d.setDate(d.getDate() + 7); d.setHours(10, 0, 0, 0); return d.toISOString(); };
  const save = () => {
    useCrm.getState().addTask({ personId: pid, title: title.trim() || { call: "Call the client", email: "Send an email", meeting: "Book a meeting", "follow-up": "Follow up", document: "Collect documents" }[kind], kind, due: due(), ownerId: owners[pid] ?? RMS[0].id });
    toast.success("Task added");
    onClose();
  };
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} title="New task" width={460}
      footer={<div className="flex gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button className="flex-1" icon="check" disabled={!pid} onClick={save}>Add task</Button></div>}>
      <div className="space-y-4">
        {!personId && <Field label="Customer"><Select value={pid} onChange={(e) => setPid(e.target.value)}>{customers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>}
        <Field label="Type"><div className="flex flex-wrap gap-1.5">{(["call", "email", "meeting", "follow-up", "document"] as TaskKind[]).map((k) => <button key={k} type="button" onClick={() => setKind(k)} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold capitalize transition-colors", kind === k ? "bg-brand text-brand-fg" : "bg-surface-3")}><Icon name={KIND_ICON[k]} className="size-3.5" />{k.replace("-", " ")}</button>)}</div></Field>
        <Field label="Task"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Optional, a default title is used" /></Field>
        <Field label="Due"><Select value={when} onChange={(e) => setWhen(e.target.value)}><option value="hour">In one hour</option><option value="today">Today, 10 am</option><option value="tomorrow">Tomorrow, 10 am</option><option value="week">In a week</option></Select></Field>
      </div>
    </Drawer>
  );
}
