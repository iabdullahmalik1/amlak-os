import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useOS } from "./store";
import { CARE_ID } from "./chat";
import type { Business, Lead, Person } from "./types";

/*
  Amlak CRM: one record per customer across every business.
  Contacts are the platform's people. Deals, notes, tasks, owners and tags live here,
  seeded from the platform's leads, cases and holdings and kept in this browser.
*/

export type DealStage = "new" | "qualified" | "meeting" | "proposal" | "closing" | "won" | "lost";
export const DEAL_STAGES: { key: DealStage; label: string; p: number; short?: string }[] = [
  { key: "new", label: "New", p: 0.1 },
  { key: "qualified", label: "Qualified", p: 0.25 },
  { key: "meeting", label: "Viewing or meeting", p: 0.4, short: "Viewing" },
  { key: "proposal", label: "Offer or proposal", p: 0.6, short: "Offer" },
  { key: "closing", label: "Closing", p: 0.85 },
  { key: "won", label: "Won", p: 1 },
  { key: "lost", label: "Lost", p: 0 },
];
export const OPEN_STAGES = DEAL_STAGES.filter((s) => s.key !== "won" && s.key !== "lost");

export interface Deal {
  id: string;
  personId: string;
  title: string;
  business: Business;
  value: number;
  stage: DealStage;
  ownerId: string;
  source: string;
  createdAt: string;
  updatedAt: string;
  leadId?: string;
  caseId?: string;
}
export type ActivityKind = "note" | "call" | "email" | "meeting" | "whatsapp";
export interface Activity { id: string; personId: string; by: string; at: string; kind: ActivityKind; text: string; dealId?: string; outcome?: string }
export type TaskKind = "call" | "email" | "meeting" | "follow-up" | "document";
export interface Task { id: string; personId: string; dealId?: string; title: string; kind: TaskKind; due: string; ownerId: string; done: boolean; doneAt?: string }
export interface Rule { id: string; title: string; detail: string; on: boolean; icon: string; runs: number }

export const RMS: Person[] = [
  { id: "p_rm_noura", name: "Noura Al Mansoori", orgId: "amlak", title: "Relationship Manager, investors", email: "noura.almansoori@amlakfinance.com", kyc: "verified", joined: "2025-09-01", segment: "Staff" },
  { id: "p_rm_karim", name: "Karim Saleh", orgId: "amlak", title: "Relationship Manager, home buyers", email: "karim.saleh@amlakfinance.com", kyc: "verified", joined: "2025-10-12", segment: "Staff" },
  { id: "p_rm_sara", name: "Sara Thomas", orgId: "amlak", title: "Relationship Manager, overseas clients", email: "sara.thomas@amlakfinance.com", kyc: "verified", joined: "2026-01-05", segment: "Staff" },
  { id: "p_rm_yousef", name: "Yousef Al Marri", orgId: "amlak", title: "Relationship Manager, owners and landlords", email: "yousef.almarri@amlakfinance.com", kyc: "verified", joined: "2026-02-16", segment: "Staff" },
];
export const OWNER_IDS = RMS.map((r) => r.id);

const LEAD_TO_DEAL: Record<Lead["stage"], DealStage> = { new: "new", contacted: "qualified", viewing: "meeting", offer: "proposal", won: "won", lost: "lost" };
const DEAL_TO_LEAD: Partial<Record<DealStage, Lead["stage"]>> = { new: "new", qualified: "contacted", meeting: "viewing", proposal: "offer", closing: "offer", won: "won", lost: "lost" };

const h = (s: string) => { let x = 0; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const hoursAgo = (n: number) => new Date(Date.now() - n * 36e5).toISOString();
const daysFrom = (n: number, hour = 10) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(hour, 0, 0, 0); return d.toISOString(); };

export function ownerFor(p: Person): string {
  if (p.residency === "overseas") return "p_rm_sara";
  if (p.segment === "Investor") return "p_rm_noura";
  if (p.segment === "Landlord") return "p_rm_yousef";
  if (p.segment === "Buyer" || p.segment === "Tenant") return "p_rm_karim";
  return OWNER_IDS[h(p.id) % OWNER_IDS.length];
}

export const isCustomer = (p: Person) => !!p.segment && p.segment !== "Staff" && p.segment !== "Professional" && p.id !== CARE_ID;

function seed() {
  const os = useOS.getState();
  const people = os.people.filter(isCustomer);
  const owners: Record<string, string> = {};
  people.forEach((p) => { owners[p.id] = ownerFor(p); });
  const deals: Deal[] = [];
  os.leads.forEach((l, i) => {
    const listing = os.listings.find((x) => x.id === l.listingId);
    const prop = os.properties.find((x) => x.id === listing?.propertyId);
    if (!listing || !os.people.some((p) => p.id === l.personId)) return;
    deals.push({
      id: `dl-${l.id}`, personId: l.personId, title: prop ? `${prop.title}, ${prop.community}` : "Property enquiry", business: "portal",
      value: listing.price, stage: LEAD_TO_DEAL[l.stage], ownerId: owners[l.personId] ?? "p_rm_karim", source: l.source, createdAt: l.createdAt, updatedAt: hoursAgo(2 + (i % 40)), leadId: l.id,
    });
  });
  os.cases.filter((c) => c.finance && c.parties.customer).forEach((c, i) => {
    const pid = c.parties.customer!;
    const stepDone = c.steps.filter((s) => s.status === "done").length / Math.max(1, c.steps.length);
    deals.push({
      id: `dc-${c.id}`, personId: pid, title: `${c.finance!.product}, ${c.title.replace(/^Home finance for /, "")}`, business: "financing",
      value: c.finance!.amount, stage: c.status === "done" ? "won" : stepDone > 0.7 ? "closing" : stepDone > 0.4 ? "proposal" : "qualified",
      ownerId: owners[pid] ?? "p_rm_karim", source: "Amlak app", createdAt: c.createdAt, updatedAt: c.updatedAt ?? hoursAgo(6 + i), caseId: c.id,
    });
  });
  const tokens = os.tokens.filter((t) => t.status === "Offer open" || t.status === "Live");
  people.filter((p) => p.segment === "Investor").forEach((p, i) => {
    const t = tokens[i % Math.max(1, tokens.length)];
    const stages: DealStage[] = ["new", "qualified", "meeting", "proposal", "closing", "won", "qualified", "meeting"];
    deals.push({
      id: `di-${p.id}`, personId: p.id, title: t ? `${t.name} allocation` : "Sukuk fund subscription", business: t && i % 3 ? "tokenization" : "investment",
      value: [25000, 50000, 120000, 250000, 500000, 75000, 180000][i % 7], stage: stages[i % stages.length], ownerId: owners[p.id], source: ["Amlak app", "Referral", "Event", "Website"][i % 4],
      createdAt: hoursAgo(24 * (3 + (i % 20))), updatedAt: hoursAgo(3 + (i * 7) % 90),
    });
  });
  people.filter((p) => p.segment === "Landlord").forEach((p, i) => {
    deals.push({
      id: `dt-${p.id}`, personId: p.id, title: i % 2 ? "Tokenize a villa, Arabian Ranches" : "Managed rental with monthly rent", business: i % 2 ? "tokenization" : "portal",
      value: i % 2 ? 4200000 : 165000, stage: (["meeting", "proposal", "qualified"] as DealStage[])[i % 3], ownerId: owners[p.id], source: "Referral", createdAt: hoursAgo(24 * (5 + i)), updatedAt: hoursAgo(20 + i * 5),
    });
  });

  const NOTES = [
    ["call", "Spoke for 12 minutes. Prefers a three bedroom near a school. Budget confirmed by bank statement.", "Interested"],
    ["email", "Sent the term sheet and the Sharia certificate. Asked about the payout dates.", undefined],
    ["meeting", "Met at the Downtown office. Reviewed the ijara schedule and early settlement terms.", "Next step agreed"],
    ["note", "Prefers WhatsApp and calls after 6 pm. Speaks Arabic and English.", undefined],
    ["whatsapp", "Shared the floor plan and the service charge history for the building.", undefined],
    ["call", "No answer. Left a voicemail and sent a message in the app.", "No answer"],
  ] as const;
  const activities: Activity[] = [];
  const tasks: Task[] = [];
  people.forEach((p, i) => {
    const n = 1 + (h(p.id) % 3);
    for (let k = 0; k < n; k++) {
      const [kind, text, outcome] = NOTES[(i + k * 2) % NOTES.length];
      activities.push({ id: `ac-${p.id}-${k}`, personId: p.id, by: owners[p.id], at: hoursAgo(5 + ((i * 13 + k * 29) % 300)), kind, text, outcome });
    }
    if (i % 2 === 0 || p.segment === "Investor") {
      const kinds: TaskKind[] = ["call", "follow-up", "email", "meeting", "document"];
      const kind = kinds[i % kinds.length];
      const title = { call: "Call back about the offer", "follow-up": "Follow up after the viewing", email: "Send the finance pre-approval", meeting: "Book a meeting at the office", document: "Collect the salary certificate" }[kind];
      tasks.push({ id: `tk-${p.id}`, personId: p.id, title, kind, due: daysFrom((i % 7) - 2, 9 + (i % 8)), ownerId: owners[p.id], done: false });
    }
  });
  return { owners, deals, activities, tasks };
}

const RULES: Rule[] = [
  { id: "route", title: "Route new enquiries by segment and residency", detail: "Overseas clients go to the overseas desk, investors to the investment desk, buyers and tenants to the home desk.", on: true, icon: "split", runs: 1284 },
  { id: "round", title: "Share leads evenly between managers on shift", detail: "Round robin within each desk, skipping anyone marked away.", on: true, icon: "refresh-cw", runs: 962 },
  { id: "speed", title: "Alert the owner when a new lead waits five minutes", detail: "Push and email alert, then the desk lead after fifteen minutes.", on: true, icon: "timer", runs: 311 },
  { id: "viewing", title: "Create a follow-up task the day after a viewing", detail: "Due at 10 am with the viewing notes attached.", on: true, icon: "calendar-check", runs: 207 },
  { id: "idle", title: "Flag deals with no activity for fourteen days", detail: "Marked as stalled and shown to the desk lead in the weekly review.", on: true, icon: "hourglass", runs: 58 },
  { id: "kyc", title: "Tell the owner when a client's verification is approved", detail: "So the manager can call within the hour while interest is high.", on: false, icon: "badge-check", runs: 0 },
  { id: "renewal", title: "Open a renewal deal 90 days before a tenancy ends", detail: "Assigned to the tenant's manager with the current rent and payment history.", on: false, icon: "repeat", runs: 0 },
];

interface CrmState {
  ready: boolean;
  owners: Record<string, string>;
  tags: Record<string, string[]>;
  deals: Deal[];
  activities: Activity[];
  tasks: Task[];
  rules: Rule[];
  init: () => void;
  setOwner: (personId: string, ownerId: string) => void;
  addTag: (personId: string, tag: string) => void;
  removeTag: (personId: string, tag: string) => void;
  moveDeal: (id: string, stage: DealStage) => void;
  addDeal: (d: Omit<Deal, "id" | "createdAt" | "updatedAt">) => Deal;
  log: (a: Omit<Activity, "id" | "at">) => void;
  addTask: (t: Omit<Task, "id" | "done">) => void;
  toggleTask: (id: string) => void;
  setRule: (id: string, on: boolean) => void;
  reset: () => void;
}

let n = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}`;

export const useCrm = create<CrmState>()(
  persist(
    (set, get) => ({
      ready: false, owners: {}, tags: {}, deals: [], activities: [], tasks: [], rules: RULES,
      init: () => {
        const os = useOS.getState();
        const missing = RMS.filter((r) => !os.people.some((p) => p.id === r.id));
        if (missing.length) useOS.setState((s) => ({ people: [...s.people, ...missing] }));
        if (get().ready) {
          // New customers since the last visit get an owner.
          const owners = { ...get().owners };
          let changed = false;
          useOS.getState().people.filter(isCustomer).forEach((p) => { if (!owners[p.id]) { owners[p.id] = ownerFor(p); changed = true; } });
          if (changed) set({ owners });
          return;
        }
        set({ ...seed(), tags: { p_omars: ["MG1 holder", "Prefers Arabic"], p_james: ["London", "Remote buyer"], p_aisha: ["First home", "Finance ready"] }, ready: true });
      },
      setOwner: (personId, ownerId) => set((s) => ({ owners: { ...s.owners, [personId]: ownerId }, deals: s.deals.map((d) => (d.personId === personId && d.stage !== "won" && d.stage !== "lost" ? { ...d, ownerId } : d)) })),
      addTag: (personId, tag) => set((s) => ({ tags: { ...s.tags, [personId]: [...new Set([...(s.tags[personId] ?? []), tag])] } })),
      removeTag: (personId, tag) => set((s) => ({ tags: { ...s.tags, [personId]: (s.tags[personId] ?? []).filter((t) => t !== tag) } })),
      moveDeal: (id, stage) => {
        const d = get().deals.find((x) => x.id === id);
        if (!d || d.stage === stage) return;
        set((s) => ({ deals: s.deals.map((x) => (x.id === id ? { ...x, stage, updatedAt: new Date().toISOString() } : x)) }));
        if (d.leadId && DEAL_TO_LEAD[stage]) useOS.getState().setLeadStage(d.leadId, DEAL_TO_LEAD[stage]!);
        get().log({ personId: d.personId, by: useOS.getState().as ?? "p_rashid", kind: "note", text: `Moved "${d.title}" to ${DEAL_STAGES.find((x) => x.key === stage)?.label}.`, dealId: id });
      },
      addDeal: (d) => {
        const deal: Deal = { ...d, id: uid("dn"), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        set((s) => ({ deals: [deal, ...s.deals] }));
        return deal;
      },
      log: (a) => set((s) => ({ activities: [{ ...a, id: uid("ac"), at: new Date().toISOString() }, ...s.activities] })),
      addTask: (t) => set((s) => ({ tasks: [{ ...t, id: uid("tk"), done: false }, ...s.tasks] })),
      toggleTask: (id) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done, doneAt: !t.done ? new Date().toISOString() : undefined } : t)) })),
      setRule: (id, on) => set((s) => ({ rules: s.rules.map((r) => (r.id === id ? { ...r, on } : r)) })),
      reset: () => { set({ ready: false }); get().init(); },
    }),
    { name: "amlak-crm.v1", version: 1, partialize: (s) => ({ ready: s.ready, owners: s.owners, tags: s.tags, deals: s.deals, activities: s.activities, tasks: s.tasks, rules: s.rules }) },
  ),
);

/* ------------------------------ Lead scoring ------------------------------ */

export interface Score { score: number; grade: "A" | "B" | "C" | "D"; factors: [string, number][] }

/** A transparent score from what the platform knows: identity, money, intent and engagement. */
export function scoreOf(personId: string): Score {
  const os = useOS.getState();
  const crm = useCrm.getState();
  const p = os.people.find((x) => x.id === personId);
  const f: [string, number][] = [];
  if (!p) return { score: 0, grade: "D", factors: [] };
  if (p.kyc === "verified") f.push(["Identity verified", 20]); else if (p.kyc === "review" || p.kyc === "pending") f.push(["Verification in progress", 8]);
  if (p.uaePass) f.push(["UAE Pass", 5]);
  if ((p.income ?? 0) >= 40000) f.push(["Income band above AED 40K a month", 12]); else if ((p.income ?? 0) >= 25000) f.push(["Income band above AED 25K a month", 7]);
  const leads = os.leads.filter((l) => l.personId === personId);
  if (leads.some((l) => l.financeReady)) f.push(["Finance pre-approved", 12]);
  if (leads.some((l) => l.budgetProof)) f.push(["Proof of funds shared", 8]);
  const hold = os.holdings.filter((x) => x.personId === personId).reduce((a, x) => a + x.cost, 0);
  if (hold > 0) f.push([`Holds AED ${Math.round(hold / 1000)}K on Amlak`, hold > 200000 ? 15 : 9]);
  const deals = crm.deals.filter((d) => d.personId === personId && d.stage !== "lost" && d.stage !== "won");
  const best = Math.max(0, ...deals.map((d) => OPEN_STAGES.findIndex((s) => s.key === d.stage)));
  if (deals.length) f.push([`Open deal at ${OPEN_STAGES[best].label.toLowerCase()}`, 4 + best * 4]);
  const chats = os.chats.filter((c) => c.members.includes(personId)).map((c) => c.id);
  const recent = os.messages.filter((m) => chats.includes(m.chatId) && m.from === personId && Date.now() - +new Date(m.at) < 14 * 864e5).length;
  if (recent) f.push([`${recent} message${recent > 1 ? "s" : ""} in the last two weeks`, Math.min(12, 4 + recent * 2)]);
  const acts = crm.activities.filter((a) => a.personId === personId && Date.now() - +new Date(a.at) < 7 * 864e5).length;
  if (acts) f.push(["Spoke with the team this week", 6]);
  if (p.risk === "high") f.push(["High risk rating", -15]);
  const score = Math.max(0, Math.min(100, f.reduce((a, [, v]) => a + v, 0)));
  return { score, grade: score >= 70 ? "A" : score >= 50 ? "B" : score >= 30 ? "C" : "D", factors: f };
}

export const lastTouch = (personId: string) => {
  const os = useOS.getState();
  const acts = useCrm.getState().activities.filter((a) => a.personId === personId).map((a) => a.at);
  const chats = os.chats.filter((c) => c.members.includes(personId)).map((c) => c.id);
  const msgs = os.messages.filter((m) => chats.includes(m.chatId)).map((m) => m.at);
  const now = new Date().toISOString();
  return [...acts, ...msgs].filter((x) => x <= now).sort().pop();
};

/** The Amlak Care conversation with a customer, if there is one. Safe to call while rendering. */
export function findCare(personId: string) {
  return useOS.getState().chats.find((c) => c.kind === "support" && c.members.includes(personId) && c.members.includes(CARE_ID));
}

/** Open (or find) the Amlak Care conversation with a customer. Call from an event or effect. */
export function careChat(personId: string) {
  const os = useOS.getState();
  const existing = os.chats.find((c) => c.kind === "support" && c.members.includes(personId) && c.members.includes(CARE_ID));
  return existing ?? os.openChat("support", [personId, CARE_ID], "Amlak Care");
}
