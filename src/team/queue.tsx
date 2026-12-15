/* The team's work queue: everything that needs a person, across every venture, in one list sorted by Amlak AI.
   Pattern from Linear's inbox and Superhuman: keyboard first (j and k to move, x to select, a to approve, ? for help),
   bulk actions on a selection, and a preview beside the list on wide screens. Every AI suggestion shows its reasons,
   and only a person approves; four eyes still apply to every item. */
import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona, useRole, tasksFor, activeStep } from "@/os/store";
import { JOURNEYS } from "@/os/journeys";
import { ROLES } from "@/os/roles";
import { CARE_ID } from "@/os/chat";
import type { Approval, Business } from "@/os/types";
import { aed, ago, cn, dateTime } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Button, Card, Empty, KV, Sheet } from "@/ui/kit";
import { BUSINESS_META, PartyMark, PartyName } from "@/ui/domain";
import { CONFIDENCE, triageApproval, triageCare, triageCase, triageConnector, triageKyc, triageListing, type Triage } from "@/ai/triage";

export type Kind = "approval" | "kyc" | "listing" | "care" | "journey" | "system";
export const KIND: Record<Kind, { label: string; icon: string; tone: string }> = {
  approval: { label: "Approvals", icon: "stamp", tone: "bg-gold-soft text-gold-ink" },
  kyc: { label: "Verifications", icon: "scan-face", tone: "bg-info-soft text-info" },
  listing: { label: "Listings", icon: "list-checks", tone: "bg-brand-soft text-brand-ink" },
  care: { label: "Customers", icon: "message-circle", tone: "bg-[color-mix(in_oklab,#1b8f7f_14%,transparent)] text-[#1b8f7f] dark:text-[#5fd3c0]" },
  journey: { label: "Journeys", icon: "route", tone: "bg-surface-3 text-foreground" },
  system: { label: "Systems", icon: "plug-zap", tone: "bg-danger-soft text-danger" },
};

export interface WorkItem {
  id: string;
  kind: Kind;
  title: string;
  sub: string;
  detail?: string;
  business: Business;
  at: string;
  amount?: number;
  who?: string;
  ai: Triage & { draft?: string };
  /** Present when this person may decide the item here. */
  approve?: () => void;
  decline?: () => void;
  /** Why the item cannot be decided here (four eyes, or it needs the full screen). */
  blocked?: string;
  open: () => void;
  facts: [string, React.ReactNode][];
  chatId?: string;
  approval?: Approval;
}

/* ------------------------------------------------ Local state: snooze and assign ------------------------------------------------ */

const SNOOZE = "amlak-queue.snoozed", ASSIGN = "amlak-queue.assign";
const readJSON = <T,>(store: Storage, k: string, d: T): T => { try { return JSON.parse(store.getItem(k) ?? "") as T; } catch { return d; } };
function useStored<T>(store: Storage, key: string, init: T) {
  const [v, setV] = React.useState<T>(() => readJSON(store, key, init));
  const set = React.useCallback((f: (x: T) => T) => setV((x) => { const n = f(x); try { store.setItem(key, JSON.stringify(n)); } catch { /* full or private */ } return n; }), [store, key]);
  return [v, set] as const;
}

/** Restores the slices an action changed, for the Undo button on its toast. */
function snapshot() {
  const s = useOS.getState();
  const keep = { approvals: s.approvals, kyc: s.kyc, people: s.people, listings: s.listings, cases: s.cases };
  return () => useOS.setState(keep);
}

/* ------------------------------------------------ Building the queue ------------------------------------------------ */

export function useWorkItems(): WorkItem[] {
  const role = useRole();
  const me = usePersona();
  const approvals = useOS((s) => s.approvals);
  const kyc = useOS((s) => s.kyc);
  const people = useOS((s) => s.people);
  const cases = useOS((s) => s.cases);
  const listings = useOS((s) => s.listings);
  const properties = useOS((s) => s.properties);
  const chats = useOS((s) => s.chats);
  const messages = useOS((s) => s.messages);
  const connectors = useOS((s) => s.connectors);
  return React.useMemo(() => {
    const S = useOS.getState();
    const name = (id?: string) => people.find((p) => p.id === id)?.name ?? "Customer";
    const out: WorkItem[] = [];
    // Items this person raised wait for a colleague, so they live under "Raised by me" on Approvals, not here.
    for (const a of approvals.filter((x) => x.status === "pending" && x.makerId !== me.id)) {
      const own = false;
      const may = (role.all || a.checker.includes(role.key)) && !own;
      const checkers = a.checker.map((k) => ROLES.find((r) => r.key === k)?.label).join(" or ");
      out.push({
        id: `ap:${a.id}`, kind: "approval", title: a.title, sub: `${a.kind} · ${a.ref}`, detail: a.detail, business: a.business, at: a.createdAt, amount: a.amount, who: a.makerId, approval: a,
        ai: triageApproval(a), open: () => {},
        approve: may ? () => S.decide(a.id, "approved", me.id) : undefined,
        decline: may ? () => S.decide(a.id, "rejected", me.id) : undefined,
        blocked: own ? "You raised this item, so a colleague signs it. Four eyes apply to everyone." : may ? undefined : `Waiting for ${checkers}.`,
        facts: [["Raised by", <span key="m" className="inline-flex items-center gap-1.5"><PartyMark id={a.makerId} size={18} /><PartyName id={a.makerId} /></span>], ["Second signature", checkers], ...(a.amount ? [["Amount", aed(a.amount)] as [string, string]] : [])],
      });
    }
    for (const f of kyc.filter((x) => x.status === "submitted" || x.status === "review")) {
      const p = people.find((x) => x.id === f.personId);
      out.push({
        id: `kyc:${f.personId}`, kind: "kyc", title: `Verify ${p?.name ?? "a new customer"}`, sub: `${f.country ?? ""} · ${f.idType ?? (f.digitalId ? "UAE Pass" : "documents")}`, business: "os", at: f.submittedAt ?? new Date().toISOString(), who: f.personId,
        ai: triageKyc(f), open: () => go("o.kyc", undefined, { open: f.personId }),
        approve: () => S.decideKyc(f.personId, "approved", me.id, "Approved from the work queue"),
        decline: () => S.decideKyc(f.personId, "info", me.id, "a clearer copy of your address proof"),
        facts: [["Screening", f.screening === "match" ? "Possible match" : f.screening === "clear" ? "Clear" : "Pending"], ["Risk", f.risk ?? "Not rated"], ["Document check", f.docScore ? `${f.docScore}%` : f.digitalId ? "UAE Pass" : "Not yet"], ["Planned amount", f.plannedAmount ?? "Not given"]],
      });
    }
    for (const c of cases.filter((x) => x.journey === "list" && x.status === "active")) {
      const l = listings.find((x) => x.id === c.data?.listingId);
      const p = properties.find((x) => x.id === c.propertyId);
      out.push({
        id: `ls:${c.id}`, kind: "listing", title: `Listing review: ${p?.building ?? c.title}`, sub: `${l?.purpose === "rent" ? "For rent" : "For sale"} · ${c.amount ? aed(c.amount) : ""}`, detail: l?.flag ?? "Manual review requested by the agent.", business: "portal", at: c.updatedAt, amount: c.amount, who: c.parties.agent,
        ai: triageListing(l?.flag, c), open: () => go("o.portal"),
        approve: () => S.advance(c.id, "review", me.id, "Checked by the portal team"),
        decline: () => useOS.setState((s) => ({ listings: s.listings.map((x) => (x.id === l?.id ? { ...x, status: "rejected" } : x)), cases: s.cases.map((x) => (x.id === c.id ? { ...x, status: "stopped" } : x)) })),
        facts: [["Agent", <PartyName key="a" id={c.parties.agent} />], ["Community", p?.community ?? ""], ["Flag", l?.flag ?? "None"]],
      });
    }
    for (const ch of chats.filter((x) => x.kind === "support" && x.members.includes(CARE_ID))) {
      const ms = messages.filter((m) => m.chatId === ch.id);
      const unread = ms.filter((m) => !m.readBy.includes(CARE_ID)).length;
      if (!unread) continue;
      const last = ms.reduce<(typeof ms)[number] | undefined>((a, m) => (!a || m.at > a.at ? m : a), undefined);
      const who = ch.members.find((m) => m !== CARE_ID);
      out.push({
        id: `care:${ch.id}`, kind: "care", title: `${name(who)} is waiting for a reply`, sub: `Amlak Care · ${unread} unread`, detail: last?.text, business: "os", at: last?.at ?? ch.createdAt, who, chatId: ch.id,
        ai: triageCare(last, unread), open: () => go("o.care", ch.id),
        blocked: "Reply from the preview, or open the conversation.",
        facts: [["Customer", name(who)], ["Unread", String(unread)], ["Last message", last ? ago(last.at) : ""]],
      });
    }
    for (const c of tasksFor(role, cases, people).filter((x) => x.journey !== "list")) {
      const st = activeStep(c);
      out.push({
        id: `case:${c.id}`, kind: "journey", title: c.title, sub: `${JOURNEYS[c.journey].name} · ${c.ref}`, business: JOURNEYS[c.journey].business, at: c.updatedAt, amount: c.amount, who: c.parties.customer,
        ai: triageCase(c, st?.def.label), open: () => go("case", c.id), blocked: "Journey steps are completed on the journey itself.",
        facts: [["Step", st?.def.label ?? ""], ["Customer", <PartyName key="c" id={c.parties.customer} />], ...(c.amount ? [["Amount", aed(c.amount)] as [string, string]] : [])],
      });
    }
    for (const k of connectors.filter((x) => x.status === "degraded")) {
      out.push({
        id: `sys:${k.id}`, kind: "system", title: `${k.name} is slow`, sub: `${k.purpose}`, business: "os", at: new Date(Date.now() - 42 * 6e4).toISOString(),
        ai: triageConnector(k), open: () => go("o.partners"), blocked: "Check the connection on Integrations.",
        facts: [["Response time", `${k.latency.toLocaleString("en-US")} ms`], ["Success rate", `${k.success}%`], ["Used by", k.usedBy.map((b) => BUSINESS_META[b].label).join(", ")]],
      });
    }
    return out.sort((a, b) => b.ai.urgency - a.ai.urgency);
  }, [approvals, kyc, people, cases, listings, properties, chats, messages, connectors, role, me.id]);
}

/* ------------------------------------------------ The queue ------------------------------------------------ */

type Filter = "all" | Kind | "snoozed";
/** Shared with useGoKeys so "g then a" navigates instead of approving. */
let lastG = 0;

export function WorkQueue({ only, title = "Work queue", compact }: { only?: Kind; title?: string; compact?: boolean }) {
  const me = usePersona();
  const all = useWorkItems();
  const people = useOS((s) => s.people);
  const team = React.useMemo(() => people.filter((p) => p.orgId === "amlak" && p.id !== CARE_ID).slice(0, 6), [people]);
  const [snoozed, setSnoozed] = useStored<Record<string, number>>(sessionStorage, SNOOZE, {});
  const [assigned, setAssigned] = useStored<Record<string, string>>(localStorage, ASSIGN, {});
  const [filter, setFilter] = React.useState<Filter>(only ?? "all");
  const [sel, setSel] = React.useState<Set<string>>(new Set());
  const [cur, setCur] = React.useState(0);
  const [help, setHelp] = React.useState(false);
  const [sheet, setSheet] = React.useState<WorkItem | null>(null);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const live = all.filter((i) => !(snoozed[i.id] > Date.now()));
  const base = only ? live.filter((i) => i.kind === only) : live;
  const list = filter === "snoozed" ? all.filter((i) => snoozed[i.id] > Date.now() && (!only || i.kind === only)) : filter === "all" || filter === only ? base : base.filter((i) => i.kind === filter);
  const item = list[Math.min(cur, list.length - 1)];
  React.useEffect(() => { if (cur > list.length - 1) setCur(Math.max(0, list.length - 1)); }, [list.length, cur]);
  React.useEffect(() => { setSel((s) => new Set([...s].filter((id) => list.some((i) => i.id === id)))); }, [list.map((i) => i.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = sel.size ? list.filter((i) => sel.has(i.id)) : item ? [item] : [];
  const routine = base.filter((i) => i.approve && i.ai.verdict === "approve" && i.ai.confidence >= 0.85);
  const counts = (Object.keys(KIND) as Kind[]).map((k) => [k, base.filter((i) => i.kind === k).length] as const).filter(([, n]) => n);

  const listRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { listRef.current?.querySelector<HTMLElement>(`[data-row="${cur}"]`)?.scrollIntoView({ block: "nearest" }); }, [cur]);

  const act = (kind: "approve" | "decline", items: WorkItem[]) => {
    const ok = items.filter((i) => (kind === "approve" ? i.approve : i.decline));
    if (!ok.length) { toast(items.length === 1 ? items[0].blocked ?? "This item is decided on its own screen." : "None of these can be decided here."); return; }
    const undo = snapshot();
    ok.forEach((i) => (kind === "approve" ? i.approve!() : i.decline!()));
    setSel(new Set());
    const skipped = items.length - ok.length;
    const verb = kind === "approve" ? "Approved" : "Declined";
    toast.success(`${verb} ${ok.length} item${ok.length === 1 ? "" : "s"}`, { description: skipped ? `${skipped} skipped: they need another signatory or their own screen.` : ok.length === 1 ? ok[0].title : "Each decision is in the activity log with your name.", action: { label: "Undo", onClick: () => { undo(); toast("Undone"); } }, duration: 6000 });
  };
  const snooze = (items: WorkItem[]) => {
    const until = Date.now() + 864e5;
    setSnoozed((s) => ({ ...s, ...Object.fromEntries(items.map((i) => [i.id, until])) }));
    setSel(new Set());
    toast(`Snoozed ${items.length} until tomorrow`, { action: { label: "Undo", onClick: () => setSnoozed((s) => { const n = { ...s }; items.forEach((i) => delete n[i.id]); return n; }) } });
  };
  const assign = (items: WorkItem[], personId: string) => {
    setAssigned((s) => ({ ...s, ...Object.fromEntries(items.map((i) => [i.id, personId])) }));
    setSel(new Set()); setAssignOpen(false);
    toast.success(`Assigned ${items.length} to ${people.find((p) => p.id === personId)?.name.split(" ")[0]}`);
  };
  const open = (i?: WorkItem) => { if (!i) return; if (i.kind === "approval") setSheet(i); else i.open(); };
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  // Keyboard. Ignored while typing or while a dialog is open.
  const keys = React.useRef({ list, item, chosen, cur });
  keys.current = { list, item, chosen, cur };
  React.useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(t.tagName) || t.isContentEditable) return;
      if (document.querySelector('[role="dialog"]') && e.key !== "?") return;
      if (e.key === "g") { lastG = Date.now(); return; }
      if (Date.now() - lastG < 900) return;
      const k = keys.current;
      const map: Record<string, () => void> = {
        j: () => setCur((c) => Math.min(k.list.length - 1, c + 1)), ArrowDown: () => setCur((c) => Math.min(k.list.length - 1, c + 1)),
        k: () => setCur((c) => Math.max(0, c - 1)), ArrowUp: () => setCur((c) => Math.max(0, c - 1)),
        x: () => k.item && toggle(k.item.id), " ": () => k.item && toggle(k.item.id),
        A: () => setSel(new Set(k.list.map((i) => i.id))),
        a: () => act("approve", k.chosen), d: () => act("decline", k.chosen), s: () => k.chosen.length && snooze(k.chosen),
        Enter: () => open(k.item), o: () => open(k.item),
        Escape: () => setSel(new Set()), "?": () => setHelp((h) => !h),
        r: () => { const r = all.filter((i) => i.approve && i.ai.verdict === "approve" && i.ai.confidence >= 0.85).map((i) => i.id); if (r.length) { setSel(new Set(r)); toast(`Selected ${r.length} routine item${r.length === 1 ? "" : "s"}`, { description: "Press a to approve them, or Esc to clear." }); } },
      };
      const n = Number(e.key);
      if (!only && n >= 1 && n <= 7) { e.preventDefault(); setFilter((["all", ...counts.map(([kk]) => kk)] as Filter[])[n - 1] ?? "all"); setCur(0); return; }
      const f = map[e.key];
      if (f) { e.preventDefault(); f(); }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }); // re-bound each render so it sees current helpers

  const chip = (v: Filter, label: string, n?: number, icon?: string) => (
    <button key={v} type="button" onClick={() => { setFilter(v); setCur(0); }} aria-pressed={filter === v} className={cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors", filter === v ? "bg-foreground text-background" : "bg-surface-3 text-muted hover:text-foreground")}>
      {icon && <Icon name={icon} className="size-3.5" />}{label}{n !== undefined && <span className={cn("tabular", filter === v ? "opacity-70" : "text-subtle")}>{n}</span>}
    </button>
  );

  return (
    <div data-queue>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] px-4 py-3.5 md:px-5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.01em]">{title}<span className="rounded-full bg-surface-3 px-2 py-0.5 text-[12px] tabular text-muted">{base.length}</span></div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-muted"><Icon name="sparkles" className="size-3.5 text-brand-ink" weight="fill" />Sorted by Amlak AI: urgency, money at stake and time waiting.</div>
          </div>
          {routine.length > 0 && (
            <Button size="sm" variant="secondary" icon="wand-sparkles" onClick={() => { setSel(new Set(routine.map((i) => i.id))); setFilter(only ?? "all"); }} title="Select every routine item Amlak AI is confident about (r)">Select {routine.length} routine</Button>
          )}
          <button type="button" onClick={() => setHelp(true)} className="hidden h-8 items-center gap-1.5 rounded-full bg-surface-3 px-3 text-[12.5px] font-semibold text-muted hover:text-foreground md:inline-flex" title="Keyboard shortcuts (?)"><Icon name="command" className="size-3.5" />Shortcuts<kbd className="kbd">?</kbd></button>
        </div>
        {!only && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--border)] px-4 py-2.5 scrollbar-none md:px-5">
            {chip("all", "Everything", base.length)}
            {counts.map(([k, n]) => chip(k, KIND[k].label, n, KIND[k].icon))}
            {Object.values(snoozed).some((t) => t > Date.now()) && chip("snoozed", "Snoozed", Object.values(snoozed).filter((t) => t > Date.now()).length, "clock")}
          </div>
        )}
        <div className={cn("grid", !compact && "xl:grid-cols-[minmax(0,1fr)_400px]")}>
          <div ref={listRef} role="listbox" aria-label={title} aria-multiselectable className={cn("divide-y divide-[var(--border)] overflow-y-auto scrollbar-thin", compact ? "max-h-[520px]" : "max-h-[640px]")}>
            {list.length === 0 && <Empty icon="circle-check" title={filter === "snoozed" ? "Nothing snoozed" : "All clear"} text={filter === "snoozed" ? "Snoozed items come back tomorrow." : "Nothing needs you right now. New items arrive here as they are raised."} />}
            {list.map((i, k) => (
              <Row key={i.id} i={i} index={k} active={k === cur} checked={sel.has(i.id)} assignee={people.find((p) => p.id === assigned[i.id])}
                onFocus={() => setCur(k)} onToggle={() => toggle(i.id)} onOpen={() => { setCur(k); if (window.matchMedia("(min-width: 1280px)").matches && !compact) return; open(i); }}
                onApprove={i.approve ? () => act("approve", [i]) : undefined} />
            ))}
          </div>
          {!compact && <div className="hidden border-s border-[var(--border)] xl:block"><Preview i={item} onApprove={() => item && act("approve", [item])} onDecline={() => item && act("decline", [item])} onOpen={() => open(item)} onSnooze={() => item && snooze([item])} me={me.id} /></div>}
        </div>
      </Card>

      <AnimatePresence>
        {sel.size > 0 && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 36 }} className="fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
            <div role="toolbar" aria-label="Bulk actions" className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-[18px] bg-[#0b1f15] p-1.5 text-white shadow-[0_24px_60px_-18px_rgb(6_45_27/0.7)] ring-1 ring-white/10 scrollbar-none">
              <span className="px-3 text-[13.5px] font-semibold tabular">{sel.size} selected</span>
              <BulkBtn icon="check" label={`Approve${chosen.filter((i) => i.approve).length !== chosen.length ? ` ${chosen.filter((i) => i.approve).length}` : ""}`} k="a" primary onClick={() => act("approve", chosen)} disabled={!chosen.some((i) => i.approve)} />
              <BulkBtn icon="x" label="Decline" k="d" onClick={() => act("decline", chosen)} disabled={!chosen.some((i) => i.decline)} />
              <div className="relative">
                <BulkBtn icon="user-plus" label="Assign" onClick={() => setAssignOpen((o) => !o)} />
                {assignOpen && (
                  <div className="absolute bottom-12 start-0 w-60 overflow-hidden rounded-[14px] bg-surface p-1 text-foreground shadow-3 ring-1 ring-[var(--border)]">
                    {team.map((p) => <button key={p.id} type="button" onClick={() => assign(chosen, p.id)} className="flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-start text-[13.5px] hover:bg-surface-3"><Avatar person={p} size={26} /><span className="min-w-0 flex-1 truncate">{p.name}{p.id === me.id ? " (you)" : ""}</span></button>)}
                  </div>
                )}
              </div>
              <BulkBtn icon="clock" label="Snooze" k="s" onClick={() => snooze(chosen)} />
              <span className="mx-1 h-6 w-px bg-white/15" />
              <BulkBtn icon="x-circle" label="Clear" k="Esc" onClick={() => setSel(new Set())} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {sheet?.approval && <ApprovalSheet a={sheet.approval} open onOpenChange={(o) => !o && setSheet(null)} triage={sheet.ai} />}
      <ShortcutHelp open={help} onOpenChange={setHelp} />
    </div>
  );
}

function BulkBtn({ icon, label, k, onClick, primary, disabled }: { icon: string; label: string; k?: string; onClick: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cn("inline-flex h-10 shrink-0 items-center gap-2 rounded-[12px] px-3.5 text-[13.5px] font-semibold transition-colors disabled:opacity-35", primary ? "bg-amlak-gold text-[#1d1700] hover:brightness-105" : "hover:bg-white/10")}>
      <Icon name={icon} className="size-4" />{label}{k && <kbd className={cn("kbd", primary ? "!border-black/15 !bg-black/10 !text-[#1d1700]" : "!border-white/15 !bg-white/10 !text-white/80")}>{k}</kbd>}
    </button>
  );
}

const VERDICT_TONE: Record<string, string> = { approve: "bg-success-soft text-success", review: "bg-warning-soft text-warning", escalate: "bg-danger-soft text-danger", return: "bg-warning-soft text-warning", reply: "bg-brand-soft text-brand-ink", retry: "bg-danger-soft text-danger", next: "bg-surface-3 text-muted" };

function Row({ i, index, active, checked, assignee, onFocus, onToggle, onOpen, onApprove }: { i: WorkItem; index: number; active: boolean; checked: boolean; assignee?: { name: string; avatar?: string }; onFocus: () => void; onToggle: () => void; onOpen: () => void; onApprove?: () => void }) {
  const m = BUSINESS_META[i.business];
  const age = (Date.now() - new Date(i.at).getTime()) / 36e5;
  return (
    <div data-row={index} role="option" aria-selected={active} onClick={() => { onFocus(); onOpen(); }}
      className={cn("group relative flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors md:px-5", active ? "bg-[color-mix(in_oklab,var(--brand)_7%,transparent)]" : "hover:bg-surface-2", checked && "bg-[color-mix(in_oklab,var(--amlak-gold)_12%,transparent)]")}>
      {active && <span className="absolute inset-y-2 start-0 w-[3px] rounded-e-full bg-brand" />}
      <button type="button" role="checkbox" aria-checked={checked} aria-label={`Select ${i.title}`} onClick={(e) => { e.stopPropagation(); onToggle(); }} className={cn("grid size-5 shrink-0 place-items-center rounded-[6px] border-2 transition-colors", checked ? "border-brand bg-brand text-white" : "border-border-strong group-hover:border-brand")}>
        {checked && <Icon name="check" className="size-3" weight="bold" />}
      </button>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-[10px]", KIND[i.kind].tone)}><Icon name={KIND[i.kind].icon} className="size-[18px]" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2"><span className="truncate text-[14.5px] font-semibold">{i.title}</span>{i.amount ? <span className="hidden shrink-0 text-[12.5px] font-semibold tabular text-muted sm:inline">{aed(i.amount, { compact: true })}</span> : null}</span>
        <span className="mt-0.5 flex items-center gap-2 text-[12.5px] text-muted"><span className="truncate">{i.sub}</span><span className="hidden shrink-0 md:inline">·</span><span className="hidden shrink-0 md:inline">{m.label}</span></span>
      </span>
      <span className={cn("hidden h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[11.5px] font-semibold sm:inline-flex", VERDICT_TONE[i.ai.verdict])}><Icon name="sparkles" className="size-3" weight="fill" />{i.ai.label}</span>
      {assignee && <Avatar person={assignee} size={22} className="shrink-0" />}
      <span className={cn("w-[72px] shrink-0 whitespace-nowrap text-end text-[12px] tabular", age > 24 ? "font-semibold text-danger" : age > 8 ? "text-warning" : "text-subtle")}>{ago(i.at)}</span>
      {onApprove && <button type="button" onClick={(e) => { e.stopPropagation(); onApprove(); }} className="absolute end-20 hidden h-8 items-center gap-1 rounded-full bg-brand px-3 text-[12.5px] font-semibold text-white shadow-1 group-hover:inline-flex" aria-label={`Approve ${i.title}`}><Icon name="check" className="size-3.5" />Approve</button>}
    </div>
  );
}

function Preview({ i, onApprove, onDecline, onOpen, onSnooze, me }: { i?: WorkItem; onApprove: () => void; onDecline: () => void; onOpen: () => void; onSnooze: () => void; me: string }) {
  const [draft, setDraft] = React.useState("");
  React.useEffect(() => setDraft(i?.ai.draft ?? ""), [i?.id, i?.ai.draft]);
  if (!i) return <div className="grid h-full min-h-[320px] place-items-center p-6 text-center text-[13px] text-muted">Pick an item to see it here.</div>;
  const send = () => {
    if (!i.chatId || !draft.trim()) return;
    const S = useOS.getState();
    S.sendMessage(i.chatId, CARE_ID, draft.trim());
    S.markRead(i.chatId, CARE_ID);
    toast.success("Reply sent", { description: "Sent from Amlak Care with your name in the log." });
    void me;
  };
  return (
    <AnimatePresence mode="wait">
      <motion.div key={i.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="flex h-full max-h-[640px] flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 scrollbar-thin">
          <div>
            <div className="flex items-center gap-2 text-[12px] font-semibold text-muted"><span className={cn("grid size-6 place-items-center rounded-[7px]", KIND[i.kind].tone)}><Icon name={KIND[i.kind].icon} className="size-3.5" /></span>{KIND[i.kind].label.replace(/s$/, "")} · {BUSINESS_META[i.business].label}</div>
            <h3 className="mt-2 text-[18px] font-semibold leading-snug tracking-[-0.01em]">{i.title}</h3>
            <div className="mt-0.5 text-[13px] text-muted">{i.sub} · {dateTime(i.at)}</div>
          </div>
          {i.detail && <p className="text-[14px] leading-relaxed">{i.detail}</p>}
          <div className="relative overflow-hidden rounded-[16px] p-4 ring-1 ring-[color-mix(in_oklab,var(--brand)_22%,transparent)]" style={{ background: "linear-gradient(135deg, color-mix(in oklab, var(--brand) 7%, var(--surface)), var(--surface))" }}>
            <div className="flex items-center gap-2"><span className="ai-gradient grid size-6 place-items-center rounded-full"><Icon name="sparkles" className="size-3.5 text-white" weight="fill" /></span><span className="text-[13px] font-semibold">Amlak AI suggests</span><span className="ms-auto text-[11.5px] font-semibold text-muted">{CONFIDENCE(i.ai.confidence)} confidence</span></div>
            <div className={cn("mt-2.5 inline-flex h-7 items-center rounded-full px-2.5 text-[13px] font-semibold", VERDICT_TONE[i.ai.verdict])}>{i.ai.label}</div>
            <ul className="mt-2.5 space-y-1.5">{i.ai.reasons.map((r) => <li key={r} className="flex gap-2 text-[13px] leading-snug"><Icon name="check" className="mt-0.5 size-3.5 shrink-0 text-brand-ink" />{r}</li>)}</ul>
          </div>
          {i.kind === "care" && (
            <div>
              <label htmlFor="q-draft" className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-muted"><Icon name="wand-sparkles" className="size-3.5" />Draft reply, edit before sending</label>
              <textarea id="q-draft" value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} className="w-full resize-none rounded-[12px] bg-surface-2 p-3 text-[13.5px] leading-relaxed outline-none hairline focus:ring-2 focus:ring-[var(--ring)]" />
            </div>
          )}
          <Card className="px-4"><KV rows={i.facts} /></Card>
          {i.blocked && i.kind === "approval" && <div className="rounded-[12px] bg-surface-3 p-3 text-[12.5px] text-muted">{i.blocked}</div>}
        </div>
        <div className="grid gap-2 border-t border-[var(--border)] p-3">
          {i.kind === "care" ? (
            <div className="grid grid-cols-[1fr_auto] gap-2"><Button icon="send" onClick={send} disabled={!draft.trim()}>Send reply</Button><Button variant="outline" onClick={onOpen}>Open chat</Button></div>
          ) : i.approve ? (
            <div className="grid grid-cols-2 gap-2"><Button variant="danger" onClick={onDecline}>{i.kind === "listing" ? "Return" : i.kind === "kyc" ? "Ask for more" : "Decline"}<kbd className="kbd ms-1">d</kbd></Button><Button icon="check" onClick={onApprove}>{i.kind === "listing" ? "Publish" : "Approve"}<kbd className="kbd ms-1 !border-white/25 !bg-white/15 !text-white">a</kbd></Button></div>
          ) : (
            <Button icon="arrow-up-right" onClick={onOpen}>Open</Button>
          )}
          <div className="flex justify-between text-[12.5px]"><button type="button" onClick={onOpen} className="font-semibold text-brand-ink hover:underline">Open full record<kbd className="kbd ms-1.5">o</kbd></button><button type="button" onClick={onSnooze} className="font-semibold text-muted hover:text-foreground">Snooze until tomorrow<kbd className="kbd ms-1.5">s</kbd></button></div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ------------------------------------------------ Approval sheet and shortcut help ------------------------------------------------ */

export function ApprovalSheet({ a, open, onOpenChange, triage }: { a: Approval; open: boolean; onOpenChange: (o: boolean) => void; triage?: Triage }) {
  const me = usePersona();
  const role = useRole();
  const decide = useOS((s) => s.decide);
  const own = a.makerId === me.id;
  const allowed = (role.all || a.checker.includes(role.key)) && !own && a.status === "pending";
  const t = triage ?? (a.status === "pending" ? triageApproval(a) : undefined);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={a.title} sub={`${a.ref} · ${a.kind}`} footer={allowed ? <div className="grid grid-cols-2 gap-2"><Button variant="danger" onClick={() => { decide(a.id, "rejected", me.id); onOpenChange(false); toast("Declined", { description: a.title }); }}>Decline</Button><Button icon="check" onClick={() => { decide(a.id, "approved", me.id); onOpenChange(false); toast.success("Approved", { description: a.title }); }}>Approve</Button></div> : undefined}>
      <div className="space-y-4">
        <p className="text-[14px] leading-relaxed">{a.detail}</p>
        {t && (
          <div className="rounded-[16px] bg-surface-2 p-4 hairline">
            <div className="flex items-center gap-2 text-[13px] font-semibold"><Icon name="sparkles" className="size-4 text-brand-ink" weight="fill" />Amlak AI suggests: {t.label}<span className="ms-auto text-[11.5px] text-muted">{CONFIDENCE(t.confidence)} confidence</span></div>
            <ul className="mt-2 space-y-1">{t.reasons.map((r) => <li key={r} className="flex gap-2 text-[13px]"><Icon name="check" className="mt-0.5 size-3.5 shrink-0 text-brand-ink" />{r}</li>)}</ul>
          </div>
        )}
        <Card className="p-4"><KV rows={[["Business", BUSINESS_META[a.business].label], ["Raised by", <span key="m" className="inline-flex items-center gap-1.5"><PartyMark id={a.makerId} size={18} /><PartyName id={a.makerId} /></span>], ["Raised", dateTime(a.createdAt)], ["Second signature from", a.checker.map((k) => ROLES.find((r) => r.key === k)?.label).join(" or ")], ...(a.amount ? [["Amount", aed(a.amount)] as [string, string]] : []), ["Status", a.status === "pending" ? "Waiting" : a.status === "approved" ? `Approved ${a.decidedAt ? ago(a.decidedAt) : ""}` : "Declined"]]} /></Card>
        {own && <div className="rounded-[14px] bg-warning-soft p-3 text-[13px] text-warning">You raised this item, so a colleague must approve it. Four eyes apply to everyone, the administrator included.</div>}
        {!own && !allowed && a.status === "pending" && <div className="rounded-[14px] bg-surface-3 p-3 text-[13px] text-muted">Waiting for {a.checker.map((k) => ROLES.find((r) => r.key === k)?.label).join(" or ")}.</div>}
      </div>
    </Sheet>
  );
}

const SHORTCUTS: [string, [string, string][]][] = [
  ["Move", [["j or ↓", "Next item"], ["k or ↑", "Previous item"], ["1 to 7", "Switch filter"], ["Enter or o", "Open the item"]]],
  ["Select", [["x or Space", "Select or clear the item"], ["Shift A", "Select everything shown"], ["r", "Select routine items Amlak AI is confident about"], ["Esc", "Clear the selection"]]],
  ["Act", [["a", "Approve the item or the selection"], ["d", "Decline, return or ask for more"], ["s", "Snooze until tomorrow"]]],
  ["Anywhere in the console", [["Ctrl K", "Search and jump"], ["Ctrl J", "Ask Amlak AI"], ["g then h", "Control centre"], ["g then a", "Approvals"], ["g then v", "Verification"], ["g then c", "Amlak Care"], ["?", "Show this list"]]],
];

export function ShortcutHelp({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Keyboard shortcuts" sub="Work through the queue without the mouse.">
      <div className="space-y-5">
        {SHORTCUTS.map(([g, rows]) => (
          <div key={g}>
            <div className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">{g}</div>
            <div className="divide-y divide-[var(--border)] rounded-[14px] bg-surface-2 hairline">
              {rows.map(([k, v]) => <div key={k} className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-[13.5px]"><span>{v}</span><span className="flex shrink-0 gap-1">{k.split(" ").filter((x) => x !== "or" && x !== "then" && x !== "to").map((x) => <kbd key={x} className="kbd">{x}</kbd>)}</span></div>)}
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

/** "g then letter" navigation across the console, plus ? for help on any page. */
export function useGoKeys(onHelp: () => void) {
  React.useEffect(() => {
    let g = 0;
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(t.tagName) || t.isContentEditable || document.querySelector('[role="dialog"]')) return;
      if (e.key === "g") { g = Date.now(); lastG = g; return; }
      if (Date.now() - g < 900) {
        const to = ({ h: "o.home", a: "o.approvals", v: "o.kyc", c: "o.care", j: "o.journeys", i: "o.partners" } as Record<string, string>)[e.key];
        g = 0;
        if (to) { e.preventDefault(); go(to); }
        return;
      }
      if (e.key === "?" && !document.querySelector("[data-queue]")) { e.preventDefault(); onHelp(); }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [onHelp]);
}
