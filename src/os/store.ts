import { createWithEqualityFn } from "zustand/traditional";
import { shallow } from "zustand/shallow";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Actor, AppEvent, Approval, Case, CaseStep, Consent, ConnectorState, FinanceOffer, Fund, Holding, Invoice, JourneyId, Lead,
  LedgerEntry, Listing, Order, Org, PartyRole, Person, Pool, Project, Property, SupplierOrder, Tenancy, Ticket, TokenAsset,
} from "./types";
import { JOURNEYS } from "./journeys";
import * as S from "./seed";
import { ACTOR_ROLE, DEFAULT_ROLE, ROLES, roleByKey, type RoleDef } from "./roles";

export interface Data {
  orgs: Org[];
  people: Person[];
  properties: Property[];
  listings: Listing[];
  leads: Lead[];
  cases: Case[];
  tokens: TokenAsset[];
  funds: Fund[];
  pools: Pool[];
  holdings: Holding[];
  orders: Order[];
  tenancies: Tenancy[];
  tickets: Ticket[];
  projects: Project[];
  supplierOrders: SupplierOrder[];
  ledger: LedgerEntry[];
  consents: Consent[];
  approvals: Approval[];
  connectors: ConnectorState[];
  events: AppEvent[];
  invoices: Invoice[];
  wallets: Record<string, number>;
  saved: Record<string, string[]>;
}

const seedData = (): Data => structuredClone({
  orgs: S.ALL_ORGS, people: S.ALL_PEOPLE, properties: S.ALL_PROPERTIES, listings: S.LISTINGS, leads: S.LEADS, cases: S.CASES,
  tokens: S.TOKENS, funds: S.FUNDS, pools: S.POOLS, holdings: S.HOLDINGS, orders: S.ORDERS, tenancies: S.TENANCIES, tickets: S.TICKETS,
  projects: S.PROJECTS, supplierOrders: S.SUPPLIER_ORDERS, ledger: S.LEDGER, consents: S.CONSENTS, approvals: S.APPROVALS,
  connectors: S.CONNECTOR_STATES, events: S.EVENTS, invoices: S.INVOICES, wallets: S.WALLETS, saved: { p_aisha: ["ls007", "ls009", "ls024"], p_grace: ["ls012"] },
});

export type Theme = "light" | "dark" | "system";
export type Lang = "en" | "ar";
export type Device = "ios" | "android";

interface Session {
  role: string;
  theme: Theme;
  lang: Lang;
  device: Device;
  /** Customers who have signed in to the Amlak app on this browser. */
  signedIn: string[];
  setLang: (l: Lang) => void;
  setDevice: (d: Device) => void;
  signIn: (personId: string) => void;
  signOut: (personId: string) => void;
  present: boolean;
  introSeen: boolean;
  setRole: (k: string) => void;
  setTheme: (t: Theme) => void;
  setPresent: (b: boolean) => void;
  setIntroSeen: () => void;
}

interface Actions {
  reset: () => void;
  advance: (caseId: string, stepKey: string, by: string, note?: string) => void;
  createCase: (journey: JourneyId, title: string, parties: Partial<Record<PartyRole, string>>, opts?: Partial<Case>, completeFirst?: number) => Case;
  issueOffer: (caseId: string, bankId: string, rate: number, fixedYears: number, fee: number) => void;
  acceptOffer: (caseId: string, bankId: string, by: string) => void;
  decide: (approvalId: string, decision: "approved" | "rejected", by: string) => void;
  setLeadStage: (leadId: string, stage: Lead["stage"]) => void;
  placeOrder: (o: Omit<Order, "id" | "ref" | "at" | "status" | "fee" | "amount"> & { status?: Order["status"] }) => Order;
  cancelOrder: (orderId: string) => void;
  topUp: (personId: string, amount: number, rail: LedgerEntry["rail"], memo: string) => void;
  withdraw: (personId: string, amount: number) => void;
  toggleSave: (personId: string, listingId: string) => void;
  addListing: (l: Omit<Listing, "id" | "createdAt" | "views" | "saves" | "leads" | "status" | "checks">) => Listing;
  setTicket: (id: string, status: Ticket["status"]) => void;
  addTicket: (t: Omit<Ticket, "id" | "at" | "status">) => void;
  payRent: (tenancyId: string, amount: number) => void;
  setConsent: (id: string, status: Consent["status"]) => void;
  commitTranche: (poolId: string, trancheName: string, investorId: string) => void;
  log: (e: Omit<AppEvent, "id" | "at">) => void;
}

export type Store = Data & Session & Actions;

const nowIso = () => new Date().toISOString();
let uid = Date.now() % 100000;
const nextId = (p: string) => `${p}${(uid++).toString(36)}`;

export const useOS = createWithEqualityFn<Store>()(
  persist(
    (set, get) => ({
      ...seedData(),
      role: DEFAULT_ROLE,
      theme: "dark",
      lang: "en",
      device: "ios",
      signedIn: ["p_aisha", "p_grace", "p_ahmed", "p_omars", "p_james", "p_noura"],
      setLang: (lang) => set({ lang }),
      setDevice: (device) => set({ device }),
      signIn: (id) => set((s) => ({ signedIn: s.signedIn.includes(id) ? s.signedIn : [...s.signedIn, id] })),
      signOut: (id) => set((s) => ({ signedIn: s.signedIn.filter((x) => x !== id) })),
      present: false,
      introSeen: false,
      setRole: (role) => set({ role }),
      setTheme: (theme) => set({ theme }),
      setPresent: (present) => set({ present }),
      setIntroSeen: () => set({ introSeen: true }),

      reset: () => set({ ...seedData() }),

      log: (e) => set((s) => ({ events: [{ ...e, id: nextId("ev"), at: nowIso() }, ...s.events].slice(0, 120) })),

      advance: (caseId, stepKey, by, note) => {
        const c = get().cases.find((x) => x.id === caseId);
        if (!c) return;
        const def = JOURNEYS[c.journey];
        const idx = c.steps.findIndex((s) => s.key === stepKey);
        if (idx < 0 || c.steps[idx].status !== "active") return;
        const steps: CaseStep[] = c.steps.map((s, i) =>
          i === idx ? { ...s, status: "done", at: nowIso(), by, note } : i === idx + 1 ? { ...s, status: "active", at: nowIso() } : s,
        );
        const done = idx === steps.length - 1;
        const updated: Case = { ...c, steps, status: done ? "done" : "active", updatedAt: nowIso() };
        set((s) => ({ cases: s.cases.map((x) => (x.id === caseId ? updated : x)) }));
        effects(updated, def.steps[idx].key, by);
        const step = def.steps[idx];
        const next = def.steps[idx + 1];
        get().log({
          title: done ? `${def.name} complete` : `${step.label}`,
          detail: done ? `${c.title} (${c.ref})` : `${c.title}. Next: ${next?.label}.`,
          tone: done ? "success" : "info",
          actors: next ? [next.actor, "os"] : ["os", "customer"],
          business: def.business,
          link: `#/case/${c.id}`,
        });
        if (next?.auto) scheduleAuto(caseId, next.key);
      },

      createCase: (journey, title, parties, opts = {}, completeFirst = 1) => {
        const def = JOURNEYS[journey];
        const ref = `${{ buy: "BUY", rent: "RNT", list: "LST", homefin: "HF", rentfin: "MR", offplan: "OP", tokenize: "TKN", invest: "INV", resale: "RSL", fund: "FND", devfin: "CF", supplier: "SF", plug: "PRT", movein: "MOV" }[journey]}-${25000 + (uid++ % 9000)}`;
        const steps: CaseStep[] = def.steps.map((s, i) =>
          i < completeFirst ? { key: s.key, status: "done", at: nowIso(), by: parties.customer ?? parties.landlord ?? parties.developer ?? parties.agent } : i === completeFirst ? { key: s.key, status: "active", at: nowIso() } : { key: s.key, status: "waiting" },
        );
        const c: Case = { id: nextId("cs_"), ref, journey, title, status: "active", steps, parties, createdAt: nowIso(), updatedAt: nowIso(), ...opts };
        set((s) => ({ cases: [c, ...s.cases] }));
        const active = def.steps[completeFirst];
        get().log({ title: `${def.name} started`, detail: `${title}. Next: ${active?.label}.`, tone: "info", actors: [active?.actor ?? "os", "os"], business: def.business, link: `#/case/${c.id}` });
        if (active?.auto) scheduleAuto(c.id, active.key);
        return c;
      },

      issueOffer: (caseId, bankId, rate, fixedYears, fee) => {
        set((s) => ({
          cases: s.cases.map((c) => {
            if (c.id !== caseId || !c.finance) return c;
            const amount = c.finance.amount;
            const o: FinanceOffer = { bankId, product: "Ijara", rate, fixedYears, fee, monthly: S.monthly(amount, rate, c.finance.tenorYears), status: "offered" };
            const offers = c.finance.offers.some((x) => x.bankId === bankId) ? c.finance.offers.map((x) => (x.bankId === bankId ? o : x)) : [...c.finance.offers, o];
            return { ...c, finance: { ...c.finance, offers }, updatedAt: nowIso() };
          }),
        }));
        const c = get().cases.find((x) => x.id === caseId);
        const org = get().orgs.find((o) => o.id === bankId);
        get().log({ title: `Offer from ${org?.short ?? bankId}`, detail: `${rate.toFixed(2)}% fixed for ${fixedYears} years. ${c?.title}.`, tone: "success", actors: ["customer", "financing"], business: "financing", link: `#/case/${caseId}` });
        if (c && c.steps.find((s) => s.key === "offers")?.status === "active") get().advance(caseId, "offers", bankId);
      },

      acceptOffer: (caseId, bankId, by) => {
        set((s) => ({
          cases: s.cases.map((c) => (c.id !== caseId || !c.finance ? c : {
            ...c,
            parties: { ...c.parties, bank: bankId },
            finance: { ...c.finance, offers: c.finance.offers.map((o) => (o.bankId === bankId ? { ...o, status: "accepted" } : o.status === "offered" || o.status === "requested" ? { ...o, status: "declined" } : o)) },
          })),
        }));
        get().advance(caseId, "choose", by);
      },

      decide: (approvalId, decision, by) => {
        const a = get().approvals.find((x) => x.id === approvalId);
        set((s) => ({ approvals: s.approvals.map((x) => (x.id === approvalId ? { ...x, status: decision, decidedAt: nowIso(), decidedBy: by } : x)) }));
        if (!a) return;
        get().log({ title: `${decision === "approved" ? "Approved" : "Declined"}: ${a.title}`, detail: a.ref, tone: decision === "approved" ? "success" : "warning", actors: ["os", "compliance", "treasury"], business: a.business });
        if (decision === "approved" && a.kind === "Payout" && a.amount) {
          get().topUp("p_omars", Math.round(a.amount * (180 / 33500) * 100) / 100, "Internal", "Rental distribution, MG1");
        }
        if (decision === "approved" && a.kind === "Listing") set((s) => ({ listings: s.listings.map((l) => (l.id === "ls101" ? { ...l, status: "rejected" } : l)) }));
      },

      setLeadStage: (leadId, stage) => set((s) => ({ leads: s.leads.map((l) => (l.id === leadId ? { ...l, stage, respondedMins: l.respondedMins ?? 4 } : l)) })),

      placeOrder: (o) => {
        const amount = Math.round(o.units * o.price * 100) / 100;
        const fee = o.venue === "primary" ? Math.round(amount * 0.02) : o.venue === "secondary" ? Math.round(amount * 0.01) : 0;
        const order: Order = { ...o, id: nextId("od"), ref: `ORD-${82000 + (uid % 9000)}`, at: nowIso(), amount, fee, status: o.status ?? (o.kind === "sell" ? "open" : "pending") };
        set((s) => ({ orders: [order, ...s.orders] }));
        const pay = o.kind === "sell" ? 0 : amount + fee;
        if (pay) set((s) => ({ wallets: { ...s.wallets, [o.personId]: Math.round(((s.wallets[o.personId] ?? 0) - pay) * 100) / 100 } }));
        const token = get().tokens.find((t) => t.id === o.assetId);
        const fund = get().funds.find((f) => f.id === o.assetId);
        const name = token?.symbol ?? fund?.short ?? o.assetId;
        if (o.venue === "primary" && token) {
          set((s) => ({ tokens: s.tokens.map((t) => (t.id === token.id ? { ...t, sold: Math.min(t.supply, t.sold + o.units), investors: t.investors + 1 } : t)) }));
          get().createCase("invest", `${o.units} ${name} tokens, ${token.name}`, { customer: o.personId, issuer: token.issuerId }, { amount: pay, data: { orderId: order.id } });
          pushLedger({ from: walletName(o.personId), to: `Zand escrow, ${name} offer`, amount: pay, rail: "Aani", memo: `Subscription ${name}, ${o.units} tokens plus 2% fee`, business: "tokenization", status: "pending" });
        } else if (o.venue === "secondary" && token) {
          get().createCase("resale", `${o.kind === "sell" ? "Sell" : "Buy"} ${o.units} ${name} at AED ${o.price.toFixed(2)}`, { customer: o.personId, issuer: token.issuerId }, { amount, data: { orderId: order.id, side: o.kind } });
        } else if (fund) {
          get().createCase("fund", `${fund.short} subscription`, { customer: o.personId, fundadmin: fund.adminId }, { amount: pay, data: { fundId: fund.id, orderId: order.id } });
          pushLedger({ from: walletName(o.personId), to: `Apex subscription account, ${fund.short}`, amount: pay, rail: "Aani", memo: `${fund.short} subscription`, business: "investment", status: "pending" });
        }
        return order;
      },

      cancelOrder: (orderId) => set((s) => ({ orders: s.orders.map((o) => (o.id === orderId ? { ...o, status: "cancelled" } : o)) })),

      topUp: (personId, amount, rail, memo) => {
        set((s) => ({ wallets: { ...s.wallets, [personId]: Math.round(((s.wallets[personId] ?? 0) + amount) * 100) / 100 } }));
        pushLedger({ from: rail === "Internal" ? "Distribution" : `${rail}`, to: walletName(personId), amount, rail, memo, business: "os", status: "settled" });
      },

      withdraw: (personId, amount) => {
        set((s) => ({ wallets: { ...s.wallets, [personId]: Math.round(((s.wallets[personId] ?? 0) - amount) * 100) / 100 } }));
        pushLedger({ from: walletName(personId), to: "Registered bank account", amount, rail: "Aani", memo: "Withdrawal", business: "os", status: "settled" });
      },

      toggleSave: (personId, listingId) => set((s) => {
        const cur = s.saved[personId] ?? [];
        return { saved: { ...s.saved, [personId]: cur.includes(listingId) ? cur.filter((x) => x !== listingId) : [...cur, listingId] } };
      }),

      addListing: (l) => {
        const listing: Listing = { ...l, id: nextId("ls"), createdAt: nowIso(), views: 0, saves: 0, leads: 0, status: "checks", checks: { licence: false, permit: false, title: false, media: false } };
        set((s) => ({ listings: [listing, ...s.listings] }));
        const p = get().properties.find((x) => x.id === l.propertyId);
        get().createCase("list", `${p?.building ?? "Property"}, ${l.purpose === "sale" ? "for sale" : "for rent"}`, { agent: l.agentId, agency: l.agencyId }, { propertyId: l.propertyId, amount: l.price, data: { listingId: listing.id } });
        return listing;
      },

      setTicket: (id, status) => set((s) => ({ tickets: s.tickets.map((t) => (t.id === id ? { ...t, status } : t)) })),
      addTicket: (t) => set((s) => ({ tickets: [{ ...t, id: nextId("tk"), at: nowIso(), status: "open" }, ...s.tickets] })),

      payRent: (tenancyId, amount) => {
        const t = get().tenancies.find((x) => x.id === tenancyId);
        set((s) => ({ tenancies: s.tenancies.map((x) => (x.id === tenancyId ? { ...x, paid: x.paid + amount } : x)) }));
        if (t) pushLedger({ from: walletName(t.tenantId), to: t.managerId ? "Kaizen collection account" : "Landlord account", amount, rail: "Aani", memo: "Monthly rent", business: "financing", status: "settled" });
      },

      setConsent: (id, status) => set((s) => ({ consents: s.consents.map((c) => (c.id === id ? { ...c, status } : c)) })),

      commitTranche: (poolId, trancheName, investorId) => {
        set((s) => ({ pools: s.pools.map((p) => (p.id !== poolId ? p : { ...p, tranches: p.tranches.map((t) => (t.name === trancheName ? { ...t, investorId, status: "committed" } : t)) })) }));
        const pool = get().pools.find((p) => p.id === poolId);
        get().log({ title: `Commitment to ${pool?.name}`, detail: `${trancheName} committed at par.`, tone: "success", actors: ["financing", "treasury"], business: "financing" });
      },
    }),
    {
      name: "amlak-os.v1",
      // Bump when the records change shape; a saved view keeps its role and theme, records reload.
      version: 3,
      migrate: (persisted, from) => {
        const p = (persisted ?? {}) as Partial<Store>;
        return (from < 3 ? { role: p.role } : p) as Store;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => {
        const { setRole, setTheme, setPresent, setIntroSeen, setLang, setDevice, signIn, signOut, reset, advance, createCase, issueOffer, acceptOffer, decide, setLeadStage, placeOrder, cancelOrder, topUp, withdraw, toggleSave, addListing, setTicket, addTicket, payRent, setConsent, commitTranche, log, ...rest } = s;
        return rest;
      },
    },
  ),
  shallow,
);

/* ------------------------------ Side effects ------------------------------ */

function walletName(personId: string) {
  const p = useOS.getState().people.find((x) => x.id === personId);
  return `${p?.name ?? personId} wallet`;
}

function pushLedger(e: Omit<LedgerEntry, "id" | "at" | "ref">) {
  const n = 560000 + (uid++ % 30000);
  useOS.setState((s) => ({ ledger: [{ ...e, id: `lg${n}`, ref: `TX-${n}`, at: nowIso() }, ...s.ledger] }));
}

/** What a completed step changes in the rest of the platform. */
function effects(c: Case, stepKey: string, by: string) {
  const st = useOS.getState();
  const tokenId = c.data?.tokenId as string | undefined;
  const setToken = (patch: Partial<TokenAsset>) => tokenId && useOS.setState((s) => ({ tokens: s.tokens.map((t) => (t.id === tokenId ? { ...t, ...patch } : t)) }));
  switch (`${c.journey}.${stepKey}`) {
    case "list.review":
    case "list.live": {
      const lid = c.data?.listingId as string;
      if (stepKey === "live" || stepKey === "review") useOS.setState((s) => ({ listings: s.listings.map((l) => (l.id === lid ? { ...l, status: stepKey === "live" ? "live" : l.status, checks: { licence: true, permit: true, title: true, media: true } } : l)) }));
      break;
    }
    case "tokenize.valuation": setToken({ status: "Due diligence" }); break;
    case "tokenize.compliance": setToken({ status: "Approved" }); break;
    case "tokenize.certificate": setToken({ dldCertificate: `PTOC-2026-${String(700 + (uid % 200)).padStart(6, "0")}` }); break;
    case "tokenize.open": setToken({ status: "Offer open", opensAt: nowIso(), closesAt: new Date(Date.now() + 21 * 864e5).toISOString() }); break;
    case "invest.allocate": {
      const order = st.orders.find((o) => o.id === c.data?.orderId);
      if (order) {
        useOS.setState((s) => {
          const h = s.holdings.find((x) => x.personId === order.personId && x.assetId === order.assetId);
          const holdings = h ? s.holdings.map((x) => (x === h ? { ...x, units: x.units + order.units, cost: x.cost + order.amount } : x)) : [...s.holdings, { personId: order.personId, assetId: order.assetId, kind: "token" as const, units: order.units, cost: order.amount }];
          return { holdings, orders: s.orders.map((o) => (o.id === order.id ? { ...o, status: "settled" } : o)) };
        });
      }
      break;
    }
    case "resale.settle": {
      const order = st.orders.find((o) => o.id === c.data?.orderId);
      if (order) {
        const sign = order.kind === "sell" ? -1 : 1;
        useOS.setState((s) => {
          const h = s.holdings.find((x) => x.personId === order.personId && x.assetId === order.assetId);
          const holdings = h ? s.holdings.map((x) => (x === h ? { ...x, units: Math.max(0, x.units + sign * order.units), cost: Math.max(0, x.cost + sign * order.units * (sign > 0 ? order.price : x.cost / Math.max(1, x.units))) } : x)) : sign > 0 ? [...s.holdings, { personId: order.personId, assetId: order.assetId, kind: "token" as const, units: order.units, cost: order.amount }] : s.holdings;
          const wallets = order.kind === "sell" ? { ...s.wallets, [order.personId]: Math.round(((s.wallets[order.personId] ?? 0) + order.amount - order.fee) * 100) / 100 } : s.wallets;
          return { holdings, wallets, orders: s.orders.map((o) => (o.id === order.id ? { ...o, status: "settled" } : o)), tokens: s.tokens.map((t) => (t.id === order.assetId ? { ...t, lastPrice: order.price, history: [...t.history.slice(-23), order.price] } : t)) };
        });
        pushLedger({ from: order.kind === "sell" ? "Secondary market" : walletName(order.personId), to: order.kind === "sell" ? walletName(order.personId) : "Secondary market", amount: order.amount, rail: "XRP Ledger", memo: `${order.kind === "sell" ? "Sell" : "Buy"} ${order.units} at AED ${order.price.toFixed(2)}`, business: "liquidity", status: "settled" });
      }
      break;
    }
    case "fund.register": {
      const order = st.orders.find((o) => o.id === c.data?.orderId);
      const fund = st.funds.find((f) => f.id === c.data?.fundId);
      if (order && fund) {
        useOS.setState((s) => {
          const h = s.holdings.find((x) => x.personId === order.personId && x.assetId === fund.id);
          const units = Math.round(order.amount / fund.nav);
          const holdings = h ? s.holdings.map((x) => (x === h ? { ...x, units: x.units + units, cost: x.cost + order.amount } : x)) : [...s.holdings, { personId: order.personId, assetId: fund.id, kind: "fund" as const, units, cost: order.amount }];
          return { holdings, orders: s.orders.map((o) => (o.id === order.id ? { ...o, status: "settled" } : o)) };
        });
      }
      break;
    }
    case "homefin.register":
      pushLedger({ from: `${st.orgs.find((o) => o.id === c.parties.bank)?.short ?? "Bank"}`, to: "Seller, via trustee", amount: c.finance?.amount ?? c.amount ?? 0, rail: "Bank transfer", memo: `Financing released, ${c.ref}`, business: "financing", status: "settled" });
      pushLedger({ from: `${st.orgs.find((o) => o.id === c.parties.bank)?.short ?? "Bank"}`, to: "Amlak Financing", amount: Math.round((c.finance?.amount ?? 0) * 0.0075), rail: "Bank transfer", memo: `Placement fee, ${c.ref}`, business: "financing", status: "settled" });
      break;
    case "buy.transfer":
      pushLedger({ from: "Buyer", to: "Dubai Land Department", amount: Math.round((c.amount ?? 0) * 0.04), rail: "Bank transfer", memo: "4% transfer fee", business: "portal", status: "settled" });
      break;
    case "rentfin.fund":
      pushLedger({ from: "DIB rent funding", to: "Landlord", amount: c.amount ?? 0, rail: "Bank transfer", memo: "Monthly rent plan, annual rent paid upfront", business: "financing", status: "settled" });
      break;
    case "devfin.release":
      pushLedger({ from: "DIB", to: "Ellington Properties", amount: c.amount ?? 0, rail: "Escrow", memo: "Stage release, Istisna'a", business: "financing", status: "settled" });
      break;
    case "supplier.pay":
      useOS.setState((s) => ({ supplierOrders: s.supplierOrders.map((o) => (c.title.startsWith(o.item.split(",")[0]) || (o.amount === c.amount) ? { ...o, status: "paid early" } : o)) }));
      pushLedger({ from: "DIB", to: st.orgs.find((o) => o.id === c.parties.supplier)?.short ?? "Supplier", amount: c.amount ?? 0, rail: "Bank transfer", memo: "Early payment, Murabaha of materials", business: "financing", status: "settled" });
      break;
    case "rent.ejari":
    case "rent.movein": {
      const p = st.properties.find((x) => x.id === c.propertyId);
      const tenantId = c.parties.customer;
      if (!p || !tenantId || st.tenancies.some((x) => x.tenantId === tenantId && x.propertyId === p.id)) break;
      const start = new Date();
      const end = new Date(start.getFullYear() + 1, start.getMonth(), start.getDate() - 1);
      const plan = (c.data?.plan as string) === "monthly" ? "Monthly" : (c.data?.plan as string) === "1" ? "1 cheque" : "4 cheques";
      useOS.setState((s) => ({ tenancies: [{ id: nextId("tn"), propertyId: p.id, tenantId, landlordId: p.ownerId ?? c.parties.landlord ?? "", rent: c.amount ?? p.rent, start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10), ejari: `0126${String(start.getMonth() + 1).padStart(2, "0")}${String(start.getDate()).padStart(2, "0")}${String(10000 + (uid % 89999))}`, plan, status: "active", paid: 0 }, ...s.tenancies] }));
      break;
    }
    case "supplier.deliver":
      useOS.setState((s) => ({ supplierOrders: s.supplierOrders.map((o) => (o.amount === c.amount ? { ...o, status: "delivered" } : o)) }));
      break;
  }
  void by;
}

/** Steps owned by Amlak OS or a registry complete on their own after a short delay. */
const pending = new Set<string>();
export function scheduleAuto(caseId: string, stepKey: string) {
  const k = `${caseId}:${stepKey}`;
  if (pending.has(k)) return;
  pending.add(k);
  setTimeout(() => {
    pending.delete(k);
    const c = useOS.getState().cases.find((x) => x.id === caseId);
    const step = c?.steps.find((s) => s.key === stepKey);
    if (step?.status === "active") useOS.getState().advance(caseId, stepKey, "os");
  }, 1400 + Math.random() * 1400);
}

/** Resume any automatic steps left active when the page was closed. */
export function resumeAuto() {
  for (const c of useOS.getState().cases) {
    if (c.status !== "active") continue;
    const def = JOURNEYS[c.journey];
    const i = c.steps.findIndex((s) => s.status === "active");
    if (i >= 0 && def.steps[i].auto) scheduleAuto(c.id, def.steps[i].key);
  }
}

/* -------------------------------- Selectors ------------------------------- */

export const useRole = (): RoleDef => roleByKey(useOS((s) => s.role));
export const usePersona = (): Person => {
  const role = useRole();
  return useOS((s) => s.people.find((p) => p.id === role.personId))!;
};

/** Can this role act on the active step of a case? */
export function canAct(role: RoleDef, c: Case, people: Person[]): boolean {
  const def = JOURNEYS[c.journey];
  const i = c.steps.findIndex((s) => s.status === "active");
  if (i < 0) return false;
  const step = def.steps[i];
  if (step.auto) return false;
  if (role.all) return true;
  if (!role.actors.includes(step.actor)) return false;
  const me = people.find((p) => p.id === role.personId);
  const org = me?.orgId;
  const P = c.parties;
  switch (step.actor) {
    case "customer": return P.customer === role.personId;
    case "landlord": return P.landlord === role.personId || (!!org && P.landlord === org) || (role.key === "developer" && !!P.developer);
    case "agent": return P.agent === role.personId || (!!org && P.agency === org) || (!!org && people.find((p) => p.id === P.agent)?.orgId === org);
    case "bank":
      if (step.key === "offers") return !!c.finance?.offers.some((o) => o.bankId === org && o.status === "requested");
      return P.bank === org;
    case "valuer": case "trustee": case "takaful": case "escrow": case "telco": case "employer": case "issuer": case "fundadmin": case "pm": case "consultant": case "supplier": case "developer":
      return P[step.actor as PartyRole] === org;
    default: return true;
  }
}

/** The role that should take the active step, for the hand-over button. */
export function roleForActive(c: Case, people: Person[]): RoleDef | undefined {
  const def = JOURNEYS[c.journey];
  const i = c.steps.findIndex((s) => s.status === "active");
  if (i < 0) return undefined;
  const step = def.steps[i];
  if (step.auto) return undefined;
  const byPerson = (pid?: string) => ROLES.find((r) => r.personId === pid);
  const byOrg = (oid?: string) => ROLES.find((r) => people.find((p) => p.id === r.personId)?.orgId === oid && r.actors.includes(step.actor));
  if (step.actor === "customer") return byPerson(c.parties.customer) ?? undefined;
  if (step.actor === "landlord") return byPerson(c.parties.landlord) ?? (c.parties.landlord === "ellington" ? roleByKey("developer") : undefined);
  if (step.actor === "agent") return byPerson(c.parties.agent) ?? ROLES.find((r) => r.key === "agency" && c.parties.agency === "hnh");
  if (step.actor === "bank" && step.key === "offers") {
    const req = c.finance?.offers.find((o) => o.status === "requested");
    return byOrg(req?.bankId);
  }
  const party = (c.parties as Record<string, string | undefined>)[step.actor];
  if (party) return byOrg(party);
  const key = ACTOR_ROLE[step.actor as Actor];
  return key ? roleByKey(key) : undefined;
}

/** Active steps this role can take now. */
export function tasksFor(role: RoleDef, cases: Case[], people: Person[]) {
  return cases.filter((c) => c.status === "active" && canAct(role, c, people));
}

export function approvalsFor(role: RoleDef, approvals: Approval[]) {
  return approvals.filter((a) => a.status === "pending" && (role.all || a.checker.includes(role.key)) && a.makerId !== role.personId);
}

export const activeStep = (c: Case) => {
  const i = c.steps.findIndex((s) => s.status === "active");
  return i < 0 ? undefined : { index: i, def: JOURNEYS[c.journey].steps[i], state: c.steps[i] };
};
