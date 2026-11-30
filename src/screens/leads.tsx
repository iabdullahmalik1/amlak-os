import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona, useRole } from "@/os/store";
import type { Lead, LeadStage, Listing, Person, Property } from "@/os/types";
import { aed, cn, num } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, Photo, Segmented } from "@/ui/kit";
import type { ScreenProps } from "./shared";

/* A lead inbox in three panes: who wrote, the conversation, and what is known about them. */

type Msg = { id: string; from: "lead" | "agent" | "system"; text: string; at: string; icon?: string };

const STAGES: { key: LeadStage; label: string }[] = [
  { key: "new", label: "New" }, { key: "contacted", label: "Contacted" }, { key: "viewing", label: "Viewing" }, { key: "offer", label: "Offer" }, { key: "won", label: "Won" },
];
const ORDER: LeadStage[] = ["new", "contacted", "viewing", "offer", "won"];
const TONE: Record<LeadStage, "info" | "warning" | "gold" | "brand" | "success" | "neutral"> = { new: "info", contacted: "warning", viewing: "gold", offer: "brand", won: "success", lost: "neutral" };

const plus = (iso: string, mins: number) => new Date(new Date(iso).getTime() + mins * 60000).toISOString();
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const day = (iso: string) => {
  const d = new Date(iso);
  const diff = Math.floor((Date.now() - d.getTime()) / 864e5);
  if (diff <= 0 && new Date().getDate() === d.getDate()) return "Today";
  if (diff <= 1) return "Yesterday";
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};
const short = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m`;
  if (s < 86400) return hhmm(iso);
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

/** The conversation each lead has had so far, rebuilt from the lead's own record. */
function thread(l: Lead, person: Person | undefined, building: string, beds: number, price: number, agent: string): Msg[] {
  const first = person?.name.split(" ")[0] ?? "";
  const m: Msg[] = [];
  const bed = beds ? `${beds} bed` : "studio";
  m.push({ id: "m1", from: "lead", at: l.createdAt, text: l.source === "Referral" ? `Hi ${agent}, ${["Omar", "Priya", "Daniel"][l.id.length % 3]} gave me your number. I'm looking at the ${bed} in ${building}. Is it still available?` : `Hello, is the ${bed} in ${building} still available? I'd like to see it this week.` });
  if (l.budgetProof) m.push({ id: "s1", from: "system", at: plus(l.createdAt, 1), icon: "shield-check", text: `Budget proof shared: ${aed(Math.round((price * 1.08) / 50000) * 50000, { compact: true })} to ${aed(Math.round((price * 1.22) / 50000) * 50000, { compact: true })}, from bank data` });
  if (l.respondedMins !== undefined) {
    m.push({ id: "m2", from: "agent", at: plus(l.createdAt, l.respondedMins), text: `Hi ${first}, yes it is. I can show it tomorrow at 4:30pm or Thursday at 6pm. Which works better for you?` });
    m.push({ id: "m3", from: "lead", at: plus(l.createdAt, l.respondedMins + 22), text: ORDER.indexOf(l.stage) >= 2 ? "Thursday at 6 is perfect." : "Let me check with my wife and come back to you." });
  }
  if (l.financeReady) m.push({ id: "s2", from: "system", at: plus(l.createdAt, (l.respondedMins ?? 5) + 40), icon: "landmark", text: "Pre-approved through Amlak. 3 bank offers ready." });
  if (ORDER.indexOf(l.stage) >= 2) m.push({ id: "s3", from: "system", at: plus(l.createdAt, (l.respondedMins ?? 5) + 25), icon: "calendar-check", text: `Viewing booked${l.viewingAt ? ` for ${new Date(l.viewingAt).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}, ${hhmm(l.viewingAt)}` : ""}` });
  if (ORDER.indexOf(l.stage) >= 3) {
    m.push({ id: "m4", from: "lead", at: plus(l.createdAt, 60 * 26), text: `We loved it. Would the owner consider ${aed(Math.round((price * 0.96) / 5000) * 5000)}?` });
    m.push({ id: "m5", from: "agent", at: plus(l.createdAt, 60 * 26 + 18), text: "I'll put it to the owner today and call you this evening." });
    m.push({ id: "s4", from: "system", at: plus(l.createdAt, 60 * 26 + 30), icon: "file-signature", text: `Offer of ${aed(Math.round((price * 0.96) / 5000) * 5000)} sent to the owner` });
  }
  if (l.stage === "won") m.push({ id: "s5", from: "system", at: plus(l.createdAt, 60 * 50), icon: "badge-check", text: "Form F signed by both parties" });
  return m.sort((a, b) => a.at.localeCompare(b.at));
}

const QUICK = [
  ["Viewing slots", "I can show it tomorrow at 4:30pm, Thursday at 6pm or Saturday at 11am. Which suits you?"],
  ["Floor plan", "Here is the floor plan and the service charge statement for the unit."],
  ["Ask for budget", "To book a viewing with the owner, could you share a budget proof in the Amlak app? It takes a minute and shows only a range."],
  ["Finance intro", "If you'd like, I can introduce you to Amlak's financing team. You'll see offers from several banks side by side."],
] as const;

export function LeadsInbox({ param }: ScreenProps) {
  const role = useRole();
  const me = usePersona();
  const people = useOS((s) => s.people);
  const allLeads = useOS((s) => s.leads);
  const listings = useOS((s) => s.listings);
  const properties = useOS((s) => s.properties);
  const agentIds = React.useMemo(() => (role.key === "agency" ? people.filter((p) => p.orgId === me.orgId).map((p) => p.id) : [me.id]), [role.key, people, me]);
  const leads = React.useMemo(() => allLeads.filter((l) => agentIds.includes(l.agentId)), [allLeads, agentIds]);
  const [view, setView] = React.useState<"inbox" | "board">("inbox");
  const [filter, setFilter] = React.useState<"all" | "new" | "viewing" | "offer">("all");
  const [q, setQ] = React.useState("");
  const [sent, setSent] = React.useState<Record<string, Msg[]>>({});
  const [openId, setOpenId] = React.useState<string | undefined>(param);

  const rows = React.useMemo(() => leads.map((l) => {
    const person = people.find((p) => p.id === l.personId);
    const listing = listings.find((x) => x.id === l.listingId);
    const property = properties.find((p) => p.id === listing?.propertyId);
    const msgs = [...thread(l, person, property?.building ?? "", property?.beds ?? 0, listing?.price ?? 0, me.name.split(" ")[0]), ...(sent[l.id] ?? [])];
    const last = msgs[msgs.length - 1];
    return { l, person, listing, property, msgs, last, unread: last.from === "lead" || l.stage === "new" };
  }).sort((a, b) => b.last.at.localeCompare(a.last.at)), [leads, people, listings, properties, sent, me.name]);

  const shown = rows.filter((r) => (filter === "all" || (filter === "new" ? r.l.stage === "new" || r.l.stage === "contacted" : r.l.stage === filter)) && (!q || `${r.person?.name} ${r.property?.building}`.toLowerCase().includes(q.toLowerCase())));
  const sel = rows.find((r) => r.l.id === openId) ?? (openId === undefined ? shown[0] : undefined);
  const send = (id: string, text: string) => setSent((s) => ({ ...s, [id]: [...(s[id] ?? []), { id: `x${Date.now()}`, from: "agent", text, at: new Date().toISOString() }] }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-[28px] font-bold tracking-[-0.025em]">Leads</h1>
        <span className="rounded-full bg-surface-3 px-2.5 py-0.5 text-[13px] font-semibold tabular text-muted">{rows.filter((r) => r.unread).length} unread</span>
        <Segmented className="ms-auto" value={view} onChange={setView} options={[{ value: "inbox", label: "Inbox", icon: "inbox" }, { value: "board", label: "Pipeline", icon: "layout-grid" }]} />
      </div>
      {view === "board" ? <Board rows={rows} onOpen={(id) => { setOpenId(id); setView("inbox"); }} /> : (
        <div className="grid h-[calc(100dvh-236px)] min-h-[560px] overflow-hidden rounded-[18px] bg-surface hairline lg:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[340px_minmax(0,1fr)_340px]">
          {/* List */}
          <div className={cn("flex min-h-0 flex-col border-e border-[var(--border)]", sel && "max-lg:hidden")}>
            <div className="space-y-2.5 border-b border-[var(--border)] p-3">
              <label className="flex h-9 items-center gap-2 rounded-[10px] bg-surface-3 px-3 text-[14px]"><Icon name="search" className="size-4 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or building" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtle" /></label>
              <div className="flex gap-1.5">{(["all", "new", "viewing", "offer"] as const).map((f) => <button key={f} type="button" onClick={() => setFilter(f)} className={cn("h-7 rounded-full px-3 text-[12px] font-semibold capitalize transition-colors", filter === f ? "bg-foreground text-background" : "bg-surface-3 text-muted hover:text-foreground")}>{f}</button>)}</div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
              {shown.map((r) => (
                <button key={r.l.id} type="button" onClick={() => setOpenId(r.l.id)} className={cn("relative flex w-full gap-3 border-b border-[var(--border)] px-3 py-3 text-start transition-colors", sel?.l.id === r.l.id ? "bg-brand-soft/50" : "hover:bg-surface-2")}>
                  {sel?.l.id === r.l.id && <motion.span layoutId="lead-sel" className="absolute inset-y-0 start-0 w-[3px] bg-brand" />}
                  <span className="relative"><Avatar person={r.person} size={40} />{r.l.budgetProof && <span className="absolute -bottom-0.5 -end-0.5 grid size-4 place-items-center rounded-full bg-brand text-white ring-2 ring-surface"><Icon name="check" className="size-2.5" strokeWidth={3} /></span>}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2"><span className={cn("min-w-0 flex-1 truncate text-[14px]", r.unread ? "font-bold" : "font-semibold")}>{r.person?.name}</span><span className="shrink-0 text-[11px] text-subtle tabular">{short(r.last.at)}</span></span>
                    <span className="block truncate text-[12px] font-medium text-muted">{r.property?.building} · {aed(r.listing?.price ?? 0, { compact: true })}</span>
                    <span className="mt-0.5 flex items-center gap-1.5"><span className={cn("min-w-0 flex-1 truncate text-[13px]", r.unread ? "text-foreground" : "text-subtle")}>{r.last.from === "agent" ? "You: " : ""}{r.last.text}</span>{r.unread && <span className="size-2 shrink-0 rounded-full bg-brand" />}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          {/* Conversation */}
          {sel ? <Conversation key={sel.l.id} r={sel} onBack={() => setOpenId("")} onSend={(t) => send(sel.l.id, t)} /> : <div className="hidden place-items-center text-[14px] text-muted lg:grid">Select a lead</div>}
          {/* Profile */}
          {sel && <Profile r={sel} className="hidden 2xl:flex" />}
        </div>
      )}
    </div>
  );
}

type Row = { l: Lead; person?: Person; listing?: Listing; property?: Property; msgs: Msg[]; last: Msg; unread: boolean };

function Conversation({ r, onBack, onSend }: { r: Row; onBack: () => void; onSend: (t: string) => void }) {
  const [text, setText] = React.useState("");
  const [profile, setProfile] = React.useState(false);
  const end = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [r.msgs.length]);
  const submit = () => { if (!text.trim()) return; onSend(text.trim()); setText(""); };
  let lastDay = "";
  return (
    <div className="relative flex min-h-0 min-w-0 flex-col">
      <div className="flex h-[60px] shrink-0 items-center gap-3 border-b border-[var(--border)] px-4">
        <button type="button" onClick={onBack} className="grid size-8 place-items-center rounded-full hover:bg-surface-3 lg:hidden" aria-label="Back"><Icon name="chevron-left" className="size-5" /></button>
        <Avatar person={r.person} size={36} />
        <div className="min-w-0 flex-1"><div className="truncate text-[15px] font-semibold">{r.person?.name}</div><div className="truncate text-[12px] text-muted">{r.person?.residency === "overseas" ? r.person.city : "Dubai"} · {r.l.source}</div></div>
        <Badge tone={TONE[r.l.stage]}>{r.l.stage}</Badge>
        <button type="button" onClick={() => toast("Calling through Amlak, both numbers masked")} className="grid size-9 place-items-center rounded-full hover:bg-surface-3" aria-label="Call"><Icon name="phone" className="size-[18px]" /></button>
        <button type="button" onClick={() => setProfile(!profile)} className="grid size-9 place-items-center rounded-full hover:bg-surface-3 2xl:hidden" aria-label="Details"><Icon name="panel-left" className="size-[18px] rotate-180" /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 scrollbar-thin" style={{ backgroundImage: "radial-gradient(color-mix(in oklab, var(--foreground) 4%, transparent) 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
        <div className="mx-auto max-w-[680px] space-y-2">
          {r.msgs.map((m) => {
            const d = day(m.at);
            const sep = d !== lastDay; lastDay = d;
            return (
              <React.Fragment key={m.id}>
                {sep && <div className="py-2 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">{d}</div>}
                {m.from === "system" ? (
                  <div className="flex justify-center"><span className="inline-flex items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1 text-[12px] font-medium text-muted"><Icon name={m.icon ?? "info"} className="size-3.5 text-brand-ink" />{m.text}</span></div>
                ) : (
                  <motion.div initial={m.id.startsWith("x") ? { opacity: 0, y: 8, scale: 0.98 } : false} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn("flex", m.from === "agent" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[78%] rounded-[18px] px-3.5 py-2 text-[14px] leading-[1.45]", m.from === "agent" ? "rounded-ee-[6px] bg-brand text-white" : "rounded-es-[6px] bg-surface-3")}>
                      {m.text}
                      <span className={cn("ms-2 inline-block translate-y-0.5 text-[10px] tabular", m.from === "agent" ? "text-white/70" : "text-subtle")}>{hhmm(m.at)}{m.from === "agent" && <Icon name="check" className="ms-0.5 inline size-3" />}</span>
                    </div>
                  </motion.div>
                )}
              </React.Fragment>
            );
          })}
          <div ref={end} />
        </div>
      </div>
      <div className="shrink-0 border-t border-[var(--border)] p-3">
        <div className="mb-2 flex gap-1.5 overflow-x-auto scrollbar-none">{QUICK.map(([k, v]) => <button key={k} type="button" onClick={() => setText(v)} className="h-7 shrink-0 rounded-full bg-surface-3 px-3 text-[12px] font-semibold text-muted transition-colors hover:text-foreground">{k}</button>)}</div>
        <div className="flex items-end gap-2">
          <button type="button" className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-3" aria-label="Attach" onClick={() => toast("Attach photos, floor plan or brochure")}><Icon name="plus" className="size-5" /></button>
          <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }} rows={1} placeholder={`Message ${r.person?.name.split(" ")[0]}`} className="max-h-28 min-h-10 flex-1 resize-none rounded-[20px] bg-surface-3 px-4 py-2.5 text-[14px] outline-none placeholder:text-subtle" />
          <button type="button" onClick={submit} disabled={!text.trim()} className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white transition-opacity disabled:opacity-30" aria-label="Send"><Icon name="send" className="size-[18px]" /></button>
        </div>
      </div>
      <AnimatePresence>
        {profile && (
          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }} className="absolute inset-y-0 end-0 z-10 w-[340px] max-w-full border-s border-[var(--border)] bg-surface shadow-3 2xl:hidden">
            <button type="button" onClick={() => setProfile(false)} className="absolute end-3 top-3 z-10 grid size-8 place-items-center rounded-full bg-surface-3" aria-label="Close"><Icon name="x" className="size-4" /></button>
            <Profile r={r} className="flex h-full" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Profile({ r, className }: { r: Row; className?: string }) {
  const me = usePersona();
  const setStage = useOS((s) => s.setLeadStage);
  const createCase = useOS((s) => s.createCase);
  const [booking, setBooking] = React.useState(false);
  const [slot, setSlot] = React.useState<string | null>(null);
  const idx = ORDER.indexOf(r.l.stage);
  const p = r.property;
  const price = r.listing?.price ?? 0;
  const slots = React.useMemo(() => {
    const out: { d: Date; label: string }[] = [];
    for (let i = 1; i <= 3; i++) for (const h of [11, 16.5, 18]) {
      const d = new Date(); d.setDate(d.getDate() + i); d.setHours(Math.floor(h), h % 1 ? 30 : 0, 0, 0);
      out.push({ d, label: `${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })}, ${hhmm(d.toISOString())}` });
    }
    return out;
  }, []);
  return (
    <div className={cn("min-h-0 flex-col overflow-y-auto border-s border-[var(--border)] scrollbar-thin", className)}>
      <div className="flex flex-col items-center px-5 pb-4 pt-6 text-center">
        <Avatar person={r.person} size={64} />
        <div className="mt-2 text-[17px] font-semibold">{r.person?.name}</div>
        <div className="mt-1 flex items-center gap-1 text-[12px] text-muted"><Icon name="badge-check" className="size-3.5 text-brand-ink" />{r.person?.uaePass ? "UAE Pass" : "Passport and face match"} · {r.person?.nationality}</div>
      </div>
      <div className="px-4">
        <div className="flex gap-1">{STAGES.map((s, i) => <button key={s.key} type="button" title={s.label} onClick={() => { setStage(r.l.id, s.key); toast.success(`Moved to ${s.label}`); }} className="group flex-1"><span className={cn("block h-1.5 rounded-full transition-colors", i <= idx ? "bg-brand" : "bg-surface-3 group-hover:bg-gray-6")} /><span className={cn("mt-1 block text-[10px] font-semibold", i === idx ? "text-foreground" : "text-subtle")}>{s.label}</span></button>)}</div>
      </div>
      <div className="mt-4 space-y-3 px-4 pb-5">
        {p && (
          <button type="button" onClick={() => go("property", p.id)} className="flex w-full items-center gap-3 rounded-[14px] bg-surface-2 p-2.5 text-start hairline">
            <Photo k={p.images[0]} className="size-14 shrink-0 rounded-[10px]" w={200} />
            <span className="min-w-0"><span className="block truncate text-[14px] font-semibold">{p.building}</span><span className="block text-[12px] text-muted">{p.beds ? `${p.beds} bed` : "Studio"} · {num(p.area)} sq ft</span><span className="block text-[13px] font-semibold tabular">{aed(price)}</span></span>
          </button>
        )}
        <div className="divide-y divide-[var(--border)] rounded-[14px] bg-surface-2 hairline">
          {[
            ["Budget", r.l.budgetProof ? <span className="font-semibold text-brand-ink">{aed(Math.round((price * 1.08) / 50000) * 50000, { compact: true })}+</span> : <span className="text-subtle">Not shared</span>],
            ["Finance", r.l.financeReady ? <span className="font-semibold">Pre-approved</span> : <span className="text-subtle">Not started</span>],
            ["First reply", r.l.respondedMins !== undefined ? <span className={cn("font-semibold tabular", r.l.respondedMins > 15 && "text-warning")}>{r.l.respondedMins} min</span> : <span className="font-semibold text-danger">Waiting</span>],
            ["Viewing", r.l.viewingAt ? new Date(r.l.viewingAt).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : <span className="text-subtle">Not booked</span>],
          ].map(([k, v]) => <div key={k as string} className="flex items-center justify-between px-3 py-2.5 text-[13px]"><span className="text-muted">{k}</span>{v}</div>)}
        </div>
        {booking ? (
          <div className="rounded-[14px] bg-surface-2 p-3 hairline">
            <div className="mb-2 text-[13px] font-semibold">Pick a slot</div>
            <div className="grid grid-cols-2 gap-1.5">{slots.map((s) => <button key={s.label} type="button" onClick={() => setSlot(s.d.toISOString())} className={cn("h-8 rounded-[8px] text-[12px] font-medium tabular", slot === s.d.toISOString() ? "bg-brand text-white" : "bg-surface-3 hover:bg-gray-5")}>{s.label}</button>)}</div>
            <div className="mt-2 flex gap-2"><Button size="sm" variant="outline" className="flex-1" onClick={() => setBooking(false)}>Cancel</Button><Button size="sm" className="flex-1" disabled={!slot} onClick={() => { useOS.setState((s) => ({ leads: s.leads.map((x) => (x.id === r.l.id ? { ...x, stage: "viewing", viewingAt: slot!, respondedMins: x.respondedMins ?? 4 } : x)) })); setBooking(false); toast.success("Viewing booked", { description: `${r.person?.name.split(" ")[0]} gets the time and directions in the Amlak app.` }); }}>Book</Button></div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="secondary" icon="calendar" onClick={() => setBooking(true)}>Viewing</Button>
            <Button size="sm" variant="secondary" icon="landmark" onClick={() => {
              if (!p || !r.person) return;
              const amount = Math.round(price * 0.8);
              const c = createCase("homefin", `Home finance for ${p.building}`, { customer: r.person.id, agent: me.id, valuer: "valustrat", trustee: "conveyance", takaful: "salama" }, { propertyId: p.id, amount, finance: { product: "Home finance Ijara", amount, price, tenorYears: 25, income: r.person.income ?? 40000, offers: [] } });
              toast.success("Sent to Amlak financing", { description: c.ref });
            }}>Finance</Button>
            <Button size="sm" variant="secondary" icon="file-signature" onClick={() => { setStage(r.l.id, "offer"); toast.success("Offer recorded"); }}>Offer</Button>
            <Button size="sm" variant="ghost" icon="circle-x" onClick={() => { setStage(r.l.id, "lost"); toast("Marked lost"); }}>Lost</Button>
          </div>
        )}
      </div>
    </div>
  );
}

function Board({ rows, onOpen }: { rows: Row[]; onOpen: (id: string) => void }) {
  return (
    <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-3 scrollbar-thin md:mx-0 md:px-0">
      {STAGES.map((st) => {
        const items = rows.filter((r) => r.l.stage === st.key);
        const value = items.reduce((a, r) => a + (r.listing?.price ?? 0), 0);
        return (
          <div key={st.key} className="w-[290px] shrink-0 rounded-[18px] bg-surface-2 p-2 hairline">
            <div className="flex items-center justify-between px-2 pb-2 pt-1"><span className="text-[13px] font-semibold">{st.label} <span className="text-muted">{items.length}</span></span><span className="text-[12px] font-semibold tabular text-muted">{aed(value, { compact: true })}</span></div>
            <div className="space-y-2">
              {items.map((r) => (
                <button key={r.l.id} type="button" onClick={() => onOpen(r.l.id)} className="w-full rounded-[14px] bg-surface p-3 text-start shadow-1 hairline transition hover:-translate-y-px hover:shadow-2">
                  <div className="flex items-center gap-2.5"><Avatar person={r.person} size={30} /><span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{r.person?.name}</span><span className="block truncate text-[12px] text-muted">{r.property?.building}</span></span></div>
                  <div className="mt-2 flex items-center gap-1.5">
                    {r.l.budgetProof && <Icon name="shield-check" className="size-4 text-brand-ink" />}
                    {r.l.financeReady && <Icon name="landmark" className="size-4 text-gold-ink" />}
                    <span className="ms-auto text-[12px] font-semibold tabular">{aed(r.listing?.price ?? 0, { compact: true })}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
