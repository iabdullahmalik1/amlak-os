import { createWithEqualityFn } from "zustand/traditional";
import { shallow } from "zustand/shallow";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import type { Notice,
  Account, Actor, AppEvent, Approval, Case, CaseStep, Ccy, Chat, Consent, ConnectorState, FinanceOffer, Fund, Holding, Invoice, JourneyId, KycFile, Lead,
  LedgerEntry, Listing, FinProduct, IntegrationState, Message, Order, Org, PartyRole, PayMethod, Person, Pool, Project, Property, SupplierOrder, Tenancy, Ticket, TokenAsset,
} from "./types";
import { CARE, seedChats } from "./chat";
import { APPLICANTS, PRODUCTS } from "./seed/v3";
import { POSTS, type Post } from "./social";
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
  accounts: Account[];
  kyc: KycFile[];
  chats: Chat[];
  messages: Message[];
  /** Balances held in currencies other than dirhams. Dirhams stay in wallets. */
  fx: Record<string, Partial<Record<Ccy, number>>>;
  methods: Record<string, PayMethod[]>;
  products: FinProduct[];
  /** A partner bank's own profit rate on a catalogue product, keyed "productId:bankId". Feeds the customer's top three. */
  bankRates: Record<string, number>;
  /** Automations an Amlak operator has paused, by id; "all-money" is the kill switch for automated money movement. */
  paused: Record<string, boolean>;
  integrations: Record<string, IntegrationState>;
  market: { halted: string[]; band: Record<string, number>; mm?: Record<string, MakerQuote> };
  posts: Post[];
  follows: Record<string, string[]>;
  notices: Notice[];
}

/** The liquidity provider's standing quote on one token: total spread in dirhams, depth, size and lean. */
export interface MakerQuote { spread: number; levels: number; size: number; skew: number; auto: boolean }

/** A calm start: for each sample customer, the latest step of each live deal (read), one new update and, for
    investors, this month's rent. Steps waiting for the customer are shown live in the list, not stored. */
function seedNotices(cases: Case[]): Notice[] {
  const out: Notice[] = [];
  const at = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
  for (const pid of ["p_aisha", "p_grace", "p_ahmed", "p_omars", "p_james"]) {
    const mine = cases.filter((c) => c.status === "active" && (c.parties.customer === pid || c.parties.landlord === pid));
    mine.slice(0, 3).forEach((c, i) => {
      const def = JOURNEYS[c.journey];
      const last = [...c.steps].reverse().find((x) => x.status === "done");
      const step = def?.steps.find((x) => x.key === last?.key);
      if (!step) return;
      out.push({ id: `nt_${pid}_${c.id}`, personId: pid, at: last?.at ?? at(30 + i * 20), priority: "update", kind: "deal", title: step.label, body: c.title, thread: c.title, link: ["c.deal", c.id], read: i > 0 });
    });
    if (pid === "p_omars" || pid === "p_james") out.push({ id: `nt_${pid}_pay`, personId: pid, at: at(50), priority: "update", kind: "payout", title: "Rent paid: AED 96.12", body: "Your share of last month's rent from Marina Gate 1.", thread: "Wallet", link: ["c.wallet"], read: true });
  }
  return out;
}

const seedData = (): Data => {
  const people = [...S.ALL_PEOPLE, CARE, ...APPLICANTS.people];
  const { chats, messages } = seedChats(S.LEADS, people, S.LISTINGS, S.ALL_PROPERTIES);
  return structuredClone({
    orgs: S.ALL_ORGS, people, properties: S.ALL_PROPERTIES, listings: S.LISTINGS, leads: S.LEADS, cases: S.CASES,
    tokens: S.TOKENS, funds: S.FUNDS, pools: S.POOLS, holdings: S.HOLDINGS, orders: S.ORDERS, tenancies: S.TENANCIES, tickets: S.TICKETS,
    projects: S.PROJECTS, supplierOrders: S.SUPPLIER_ORDERS, ledger: S.LEDGER, consents: S.CONSENTS, approvals: S.APPROVALS,
    connectors: S.CONNECTOR_STATES, events: S.EVENTS, invoices: S.INVOICES, wallets: S.WALLETS, saved: { p_aisha: ["ls007", "ls009", "ls024"], p_grace: ["ls012"] },
    accounts: [], kyc: APPLICANTS.kyc, chats, messages,
    products: PRODUCTS, bankRates: {}, paused: {}, integrations: {}, market: { halted: [], band: {} },
    posts: POSTS, follows: { p_omars: ["p_hassan"], p_aisha: ["p_zainab"] },
    notices: seedNotices(S.CASES),
    fx: { p_james: { GBP: 18450, USD: 2200 }, p_omars: { USD: 1200 }, p_noura: { USD: 250000 } },
    methods: {
      p_james: [{ id: "pm1", kind: "card", label: "Visa", detail: "•••• 4417", brand: "visa" }, { id: "pm2", kind: "bank", label: "Barclays", detail: "GB •••• 2214", ccy: "GBP" }],
      p_omars: [{ id: "pm3", kind: "applepay", label: "Apple Pay", detail: "Mastercard •••• 9012" }, { id: "pm4", kind: "bank", label: "Emirates Islamic", detail: "AE •••• 4471", ccy: "AED" }],
    },
  });
};

export type Theme = "light" | "dark" | "system";
export type Lang = "en" | "ar";
export type Device = "ios" | "android";

interface Session {
  role: string;
  /** The signed-in Amlak app account shown in place of the role's persona. */
  as: string | null;
  setAs: (personId: string | null) => void;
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
  createAccount: (email: string, country: string) => Person;
  touchAccount: (personId: string) => void;
  /** A member of the Amlak team signing in to the console for the first time. */
  addStaff: (email: string) => Person;
  saveKyc: (personId: string, patch: Partial<KycFile>, step?: string) => void;
  submitKyc: (personId: string) => void;
  decideKyc: (personId: string, status: "approved" | "rejected" | "info" | "review", by: string, note?: string) => void;
  sendMessage: (chatId: string, from: string, text: string, extra?: Partial<Message>) => Message;
  /** A message that arrived from another device: kept once, with its conversation if this device has not seen it. */
  ingestMessage: (m: Message, chat?: Chat) => boolean;
  ingestRead: (chatId: string, by: string) => void;
  openChat: (kind: Chat["kind"], members: string[], title: string, extra?: Partial<Chat>) => Chat;
  react: (messageId: string, emoji: string, by: string) => void;
  markRead: (chatId: string, by: string) => void;
  addFunds: (personId: string, ccy: Ccy, amount: number, rail: LedgerEntry["rail"], memo: string) => void;
  convert: (personId: string, from: Ccy, to: Ccy, amount: number, rate: number) => void;
  addMethod: (personId: string, m: Omit<PayMethod, "id">) => void;
  addProperty: (p: Omit<Property, "id" | "x" | "y">) => Property;
  addToken: (t: Omit<TokenAsset, "id">) => TokenAsset;
  updateToken: (id: string, patch: Partial<TokenAsset>, note?: string) => void;
  runDistribution: (tokenId: string, perToken: number, by: string) => { holders: number; total: number };
  setListing: (id: string, patch: Partial<Listing>) => void;
  publishNav: (fundId: string, nav: number, by: string) => void;
  setMarket: (patch: Partial<Data["market"]>) => void;
  setQuote: (tokenId: string, q: Partial<MakerQuote>) => void;
  fillOrder: (orderId: string, by: string, price?: number) => void;
  addApproval: (a: Omit<Approval, "id" | "createdAt" | "status">) => Approval;
  likePost: (id: string, by: string) => void;
  commentPost: (id: string, by: string, text: string) => void;
  sharePost: (id: string) => void;
  addPost: (p: Pick<Post, "by" | "text" | "ref" | "tag" | "media" | "poll" | "clip">) => void;
  votePoll: (postId: string, optionId: string, by: string) => void;
  likeComment: (postId: string, commentId: string, by: string) => void;
  follow: (by: string, who: string) => void;
  setIntegration: (id: string, st: IntegrationState) => void;
  setProduct: (id: string, patch: Partial<FinProduct>) => void;
  setBankRate: (productId: string, bankId: string, rate: number) => void;
  setPaused: (id: string, on: boolean) => void;
  advance: (caseId: string, stepKey: string, by: string, note?: string) => void;
  createCase: (journey: JourneyId, title: string, parties: Partial<Record<PartyRole, string>>, opts?: Partial<Case>, completeFirst?: number) => Case;
  issueOffer: (caseId: string, bankId: string, rate: number, fixedYears: number, fee: number) => void;
  acceptOffer: (caseId: string, bankId: string, by: string) => void;
  decide: (approvalId: string, decision: "approved" | "rejected", by: string) => void;
  setLeadStage: (leadId: string, stage: Lead["stage"]) => void;
  assignLead: (leadId: string, agentId: string) => void;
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
  notify: (n: Omit<Notice, "id" | "at"> & { at?: string }) => void;
  readNotices: (personId: string, ids?: string[]) => void;
}

export type Store = Data & Session & Actions;

const nowIso = () => new Date().toISOString();
let uid = Date.now() % 100000;
const nextId = (p: string) => `${p}${(uid++).toString(36)}`;

/**
 * One record for every view. The platform data is shared across tabs and windows through localStorage and
 * re-read the moment another window writes, so a change made in one view shows in every other view at once.
 * What a person is looking at (role, language, theme) stays with that tab, in sessionStorage.
 */
export const STORE_KEY = "amlak-os.v1";
const SESSION_KEYS = new Set(["role", "as", "theme", "lang", "device", "present", "introSeen", "signedIn"]);
const splitStorage: StateStorage = {
  getItem: (name) => {
    const shared = localStorage.getItem(name);
    const sess = sessionStorage.getItem(`${name}.session`);
    if (!shared && !sess) return null;
    const a = shared ? JSON.parse(shared) : { state: {}, version: 4 };
    const b = sess ? JSON.parse(sess) : { state: {} };
    return JSON.stringify({ state: { ...a.state, ...b.state }, version: a.version ?? 4 });
  },
  setItem: (name, value) => {
    const v = JSON.parse(value) as { state: Record<string, unknown>; version: number };
    const sess: Record<string, unknown> = {};
    const shared: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v.state)) (SESSION_KEYS.has(k) ? sess : shared)[k] = x;
    const ss = JSON.stringify({ state: sess, version: v.version });
    if (sessionStorage.getItem(`${name}.session`) !== ss) sessionStorage.setItem(`${name}.session`, ss);
    const sh = JSON.stringify({ state: shared, version: v.version });
    if (localStorage.getItem(name) !== sh) {
      try { localStorage.setItem(name, sh); } catch { /* storage full: the tab keeps working on its own copy */ }
    }
  },
  removeItem: (name) => { localStorage.removeItem(name); sessionStorage.removeItem(`${name}.session`); },
};

export const useOS = createWithEqualityFn<Store>()(
  persist(
    (set, get) => ({
      ...seedData(),
      role: DEFAULT_ROLE,
      as: null,
      setAs: (as) => set({ as }),
      theme: "light",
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

      createAccount: (email, country) => {
        const existing = get().accounts.find((a) => a.email === email);
        if (existing) return get().people.find((p) => p.id === existing.personId)!;
        const id = nextId("u_");
        const local = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\d+/g, "").trim();
        const name = local ? local.split(" ").map((w) => w[0]?.toUpperCase() + w.slice(1)).join(" ") : "New member";
        const person: Person = { id, name, title: "Amlak member", email, kyc: "none", joined: nowIso(), residency: country === "AE" ? "resident" : "overseas", city: undefined, segment: "Investor" };
        const at = nowIso();
        set((s) => ({
          people: [...s.people, person],
          accounts: [...s.accounts, { personId: id, email, createdAt: at, lastSignIn: at, country }],
          kyc: [...s.kyc, { personId: id, status: "draft", steps: [], country, residency: country === "AE" ? "resident" : "overseas" }],
          wallets: { ...s.wallets, [id]: 0 },
          chats: [...s.chats, { id: `ch_care_${id}`, kind: "support", title: "Amlak Care", members: [id, CARE.id], createdAt: at }],
          messages: [...s.messages, { id: nextId("m"), chatId: `ch_care_${id}`, from: CARE.id, text: "Welcome to Amlak 👋 I'm Mariam from Amlak Care. Message me here any time.", at, readBy: [CARE.id] }],
        }));
        get().log({ title: "New account opened", detail: `${email}, ${country}`, tone: "info", actors: ["compliance"], business: "os" });
        get().notify({ personId: id, priority: "info", kind: "welcome", title: "Welcome to Amlak", body: "Verify your identity once to rent, buy and own shares in rented homes.", thread: "Your account", link: ["c.onboarding"], quiet: true });
        return person;
      },
      addStaff: (email) => {
        const known = get().people.find((p) => p.email?.toLowerCase() === email && p.orgId === "amlak");
        if (known) return known;
        const local = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\d+/g, "").trim();
        const name = local ? local.split(" ").map((w) => w[0]?.toUpperCase() + w.slice(1)).join(" ") : "Amlak team";
        const person: Person = { id: nextId("st_"), name, title: email.endsWith("@daoproptech.com") ? "DAO Proptech, platform team" : "Amlak Finance", orgId: "amlak", email, kyc: "verified", joined: nowIso() };
        set((s) => ({ people: [...s.people, person] }));
        get().log({ title: `${name} signed in to the team console`, detail: email, tone: "info", actors: ["os"], business: "os" });
        return person;
      },
      touchAccount: (personId) => set((s) => ({ accounts: s.accounts.map((a) => (a.personId === personId ? { ...a, lastSignIn: nowIso() } : a)) })),
      saveKyc: (personId, patch, step) => set((s) => {
        const cur = s.kyc.find((k) => k.personId === personId) ?? { personId, status: "draft" as const, steps: [] };
        const next: KycFile = { ...cur, ...patch, steps: step && !cur.steps.includes(step) ? [...cur.steps, step] : cur.steps };
        const people = patch.firstName || patch.lastName ? s.people.map((p) => (p.id === personId ? { ...p, name: `${next.firstName ?? ""} ${next.lastName ?? ""}`.trim() || p.name, nationality: next.nationality ?? p.nationality, residency: next.residency ?? p.residency, city: next.city ?? p.city, phone: next.phone ?? p.phone } : p)) : s.people;
        return { kyc: s.kyc.some((k) => k.personId === personId) ? s.kyc.map((k) => (k.personId === personId ? next : k)) : [...s.kyc, next], people };
      }),
      submitKyc: (personId) => {
        const k = get().kyc.find((x) => x.personId === personId);
        const risk = k?.pep ? "high" : k?.residency === "overseas" && !["GB", "US", "DE", "FR", "SG", "CA", "AU"].includes(k?.country ?? "") ? "medium" : "low";
        set((s) => ({
          kyc: s.kyc.map((x) => (x.personId === personId ? { ...x, status: "review", submittedAt: nowIso(), screening: "clear", risk } : x)),
          people: s.people.map((p) => (p.id === personId ? { ...p, kyc: "review" } : p)),
        }));
        const p = get().people.find((x) => x.id === personId);
        get().log({ title: "KYC submitted", detail: `${p?.name}, ${k?.country ?? ""}. Risk ${risk}.`, tone: "warning", actors: ["compliance"], business: "os" });
      },
      decideKyc: (personId, status, by, note) => {
        set((s) => ({
          kyc: s.kyc.map((x) => (x.personId === personId ? { ...x, status, decidedAt: nowIso(), decidedBy: by, note } : x)),
          people: s.people.map((p) => (p.id === personId ? { ...p, kyc: status === "approved" ? "verified" : status === "rejected" ? "none" : "review" } : p)),
        }));
        const chat = get().chats.find((c) => c.id === `ch_care_${personId}`);
        const p = get().people.find((x) => x.id === personId);
        if (chat) get().sendMessage(chat.id, CARE.id, status === "approved" ? `Good news ${p?.name.split(" ")[0]} 🎉 Your account is verified. You can add money and invest now.` : status === "info" ? `We need one more thing to finish your checks: ${note ?? "a clearer copy of your address proof"}. You can upload it from Account.` : status === "rejected" ? "We're unable to open an account for you at this time. A letter with the reasons is in your documents." : "Your file is with our compliance team now.");
        get().log({ title: status === "approved" ? "KYC approved" : status === "info" ? "More information requested" : status === "rejected" ? "KYC declined" : "KYC in review", detail: p?.name ?? personId, tone: status === "approved" ? "success" : "warning", actors: ["customer", "compliance"], business: "os" });
        if (status === "approved") get().notify({ personId, priority: "update", kind: "verify", title: "You're verified", body: "Your account is open. You can add money and invest.", thread: "Your account", link: ["c.wallet"] });
        if (status === "info") get().notify({ personId, priority: "action", kind: "verify", title: "We need one more document", body: note ?? "Open verification to see what is missing.", thread: "Your account", link: ["c.onboarding"] });
        if (status === "rejected") get().notify({ personId, priority: "update", kind: "verify", title: "We could not open your account", body: "The letter with the reasons is in your documents.", thread: "Your account", link: ["c.kyc"] });
      },
      sendMessage: (chatId, from, text, extra) => {
        const m: Message = { id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, chatId, from, text, at: nowIso(), readBy: [from], ...extra };
        set((s) => ({ messages: [...s.messages, m] }));
        return m;
      },
      ingestMessage: (m, chat) => {
        const st = get();
        if (st.messages.some((x) => x.id === m.id)) return false;
        set((s) => ({ chats: chat && !s.chats.some((c) => c.id === chat.id) ? [...s.chats, chat] : s.chats, messages: [...s.messages, m] }));
        return true;
      },
      ingestRead: (chatId, by) => get().markRead(chatId, by),
      openChat: (kind, members, title, extra) => {
        const found = get().chats.find((c) => c.kind === kind && members.every((m) => c.members.includes(m)) && (!extra?.listingId || c.listingId === extra.listingId));
        if (found) return found;
        const c: Chat = { id: nextId("ch_"), kind, members, title, createdAt: nowIso(), ...extra };
        set((s) => ({ chats: [...s.chats, c] }));
        return c;
      },
      react: (messageId, emoji, by) => set((s) => ({
        messages: s.messages.map((m) => {
          if (m.id !== messageId) return m;
          const r = { ...(m.reactions ?? {}) };
          const list = r[emoji] ?? [];
          r[emoji] = list.includes(by) ? list.filter((x) => x !== by) : [...list, by];
          if (!r[emoji].length) delete r[emoji];
          return { ...m, reactions: r };
        }),
      })),
      markRead: (chatId, by) => {
        const unread = get().messages.some((m) => m.chatId === chatId && !m.readBy.includes(by));
        if (unread) set((s) => ({ messages: s.messages.map((m) => (m.chatId === chatId && !m.readBy.includes(by) ? { ...m, readBy: [...m.readBy, by] } : m)) }));
      },
      addFunds: (personId, ccy, amount, rail, memo) => {
        get().notify({ personId, priority: "info", kind: "money", title: `${ccy} ${amount.toLocaleString("en-US")} added`, body: memo, thread: "Wallet", link: ["c.wallet"], quiet: true });
        if (ccy === "AED") { get().topUp(personId, amount, rail, memo); return; }
        set((s) => ({ fx: { ...s.fx, [personId]: { ...(s.fx[personId] ?? {}), [ccy]: Math.round(((s.fx[personId]?.[ccy] ?? 0) + amount) * 100) / 100 } } }));
        pushLedger({ from: rail, to: `${walletName(personId)} (${ccy})`, amount, rail, memo: `${memo}, ${ccy} ${amount.toLocaleString("en-US")}`, business: "os", status: "settled" });
      },
      convert: (personId, from, to, amount, rate) => {
        const out = Math.round(amount * rate * 100) / 100;
        set((s) => {
          const fx = { ...(s.fx[personId] ?? {}) };
          let wallets = s.wallets;
          if (from === "AED") wallets = { ...wallets, [personId]: Math.round(((wallets[personId] ?? 0) - amount) * 100) / 100 };
          else fx[from] = Math.round(((fx[from] ?? 0) - amount) * 100) / 100;
          if (to === "AED") wallets = { ...wallets, [personId]: Math.round(((wallets[personId] ?? 0) + out) * 100) / 100 };
          else fx[to] = Math.round(((fx[to] ?? 0) + out) * 100) / 100;
          return { wallets, fx: { ...s.fx, [personId]: fx } };
        });
        pushLedger({ from: `${walletName(personId)} (${from})`, to: `${walletName(personId)} (${to})`, amount: to === "AED" ? out : amount, rail: "Internal", memo: `Exchange ${from} ${amount.toLocaleString("en-US")} to ${to} at ${rate}`, business: "os", status: "settled" });
      },
      addProperty: (p) => {
        const prop: Property = { ...p, id: nextId("pr"), x: 30 + (uid % 40), y: 30 + (uid % 37) };
        set((s) => ({ properties: [...s.properties, prop] }));
        return prop;
      },
      addToken: (t) => {
        const tok: TokenAsset = { ...t, id: nextId("t") };
        set((s) => ({ tokens: [...s.tokens, tok] }));
        get().log({ title: `${tok.symbol} submitted for tokenization`, detail: `${tok.name}, ${tok.supply.toLocaleString("en-US")} tokens at AED ${tok.price}.`, tone: "info", actors: ["tokenization", "compliance", "sharia"], business: "tokenization" });
        return tok;
      },
      updateToken: (id, patch, note) => {
        set((s) => ({ tokens: s.tokens.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
        const t = get().tokens.find((x) => x.id === id);
        if (note && t) get().log({ title: `${t.symbol}: ${note}`, detail: t.name, tone: "success", actors: ["tokenization", "investor"], business: "tokenization" });
      },
      runDistribution: (tokenId, perToken, by) => {
        const st = get();
        const t = st.tokens.find((x) => x.id === tokenId);
        if (!t) return { holders: 0, total: 0 };
        const hs = st.holdings.filter((h) => h.assetId === tokenId && h.units > 0);
        const credits = hs.map((h) => [h.personId, Math.round(h.units * perToken * 100) / 100] as const);
        const total = Math.round(t.sold * perToken);
        set((s) => {
          const wallets = { ...s.wallets };
          credits.forEach(([pid, amt]) => { wallets[pid] = Math.round(((wallets[pid] ?? 0) + amt) * 100) / 100; });
          return { wallets, tokens: s.tokens.map((x) => (x.id === tokenId ? { ...x, distributions: [...x.distributions, { date: nowIso(), perToken }] } : x)) };
        });
        credits.forEach(([pid, amt]) => pushLedger({ from: `${t.symbol} rent account`, to: walletName(pid), amount: amt, rail: "Internal", memo: `Rental distribution, ${t.symbol}`, business: "tokenization", status: "settled" }));
        pushLedger({ from: "Kaizen collection account", to: `${t.symbol} holders (${t.investors})`, amount: total, rail: "Internal", memo: `Rental distribution ${t.symbol}, AED ${perToken.toFixed(3)} a token`, business: "tokenization", status: "settled" });
        get().log({ title: `${t.symbol} rent paid to holders`, detail: `AED ${perToken.toFixed(3)} a token, AED ${total.toLocaleString("en-US")} in total. Released by ${by}.`, tone: "success", actors: ["investor", "tokenization", "treasury"], business: "tokenization" });
        get().holdings.filter((h) => h.assetId === tokenId && h.kind === "token").forEach((h) => get().notify({ personId: h.personId, priority: "update", kind: "payout", title: `Rent paid: AED ${(h.units * perToken).toLocaleString("en-US", { maximumFractionDigits: 2 })}`, body: `Your share of this month's rent from ${t.name}.`, thread: "Wallet", link: ["c.wallet"] }));
        return { holders: t.investors, total };
      },
      setListing: (id, patch) => set((s) => ({ listings: s.listings.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),
      publishNav: (fundId, nav, by) => {
        set((s) => ({ funds: s.funds.map((f) => (f.id === fundId ? { ...f, nav, navDate: nowIso(), history: [...f.history.slice(-23), nav], ytd: Math.round(((nav / (f.history[0] || nav)) - 1) * 1000) / 10 } : f)) }));
        const f = get().funds.find((x) => x.id === fundId);
        get().log({ title: `NAV published, ${f?.short}`, detail: `AED ${nav.toFixed(4)} a unit. Released by ${by}.`, tone: "success", actors: ["investor", "fundmgr", "fundadmin"], business: "investment" });
      },
      setMarket: (patch) => set((s) => ({ market: { ...s.market, ...patch } })),
      setQuote: (tokenId, q) => set((s) => {
        const cur = s.market.mm?.[tokenId] ?? { spread: 0.6, levels: 4, size: 140, skew: 0, auto: true };
        return { market: { ...s.market, mm: { ...(s.market.mm ?? {}), [tokenId]: { ...cur, ...q } } } };
      }),
      fillOrder: (orderId, by, price) => {
        const st = get();
        const o = st.orders.find((x) => x.id === orderId);
        const t = o && st.tokens.find((x) => x.id === o.assetId);
        if (!o || !t || o.status !== "open" && o.status !== "pending") return;
        const px = Math.round((price ?? o.price) * 100) / 100;
        const amount = Math.round(o.units * px * 100) / 100;
        const fee = Math.round(amount * 0.01);
        const buyer = o.kind === "sell" ? by : o.personId;
        const seller = o.kind === "sell" ? o.personId : by;
        const move = (hs: Holding[], pid: string, d: number, cost: number) => {
          const i = hs.findIndex((h) => h.personId === pid && h.assetId === t.id);
          if (i < 0) return d > 0 ? [...hs, { personId: pid, assetId: t.id, kind: "token" as const, units: d, cost }] : hs;
          const h = hs[i];
          const units = Math.max(0, h.units + d);
          return hs.map((x, j) => (j === i ? { ...x, units, cost: d > 0 ? x.cost + cost : Math.round(x.cost * (units / Math.max(1, h.units))) } : x));
        };
        set((s) => {
          let holdings = move(s.holdings, buyer, o.units, amount);
          holdings = move(holdings, seller, -o.units, 0);
          const wallets = { ...s.wallets };
          wallets[seller] = Math.round(((wallets[seller] ?? 0) + amount - (seller === o.personId ? fee : 0)) * 100) / 100;
          if (buyer === by) wallets[by] = Math.round(((wallets[by] ?? 0) - amount) * 100) / 100;
          else if (px < o.price) wallets[buyer] = Math.round(((wallets[buyer] ?? 0) + (o.price - px) * o.units * 1.01) * 100) / 100;
          return {
            holdings, wallets,
            orders: s.orders.map((x) => (x.id === o.id ? { ...x, status: "settled" as const, price: px, amount, fee, counterparty: by } : x)),
            tokens: s.tokens.map((x) => (x.id === t.id ? { ...x, lastPrice: px, history: [...x.history.slice(1), px] } : x)),
            cases: s.cases.map((c) => (c.data?.orderId === o.id ? { ...c, status: "done" as const, steps: c.steps.map((k) => ({ ...k, status: k.status === "skipped" ? k.status : ("done" as const), at: k.at ?? nowIso() })), updatedAt: nowIso() } : c)),
          };
        });
        pushLedger({ from: walletName(buyer), to: walletName(seller), amount, rail: "XRP Ledger", memo: `${t.symbol} ${o.units} at AED ${px.toFixed(2)}, delivery versus payment`, business: "liquidity", status: "settled" });
        get().log({ title: `${t.symbol} order filled`, detail: `${o.kind === "sell" ? "Sold" : "Bought"} ${o.units.toLocaleString("en-US")} at AED ${px.toFixed(2)}. Settled on the XRP Ledger.`, tone: "success", actors: ["investor", "liquidity", "os"], business: "liquidity" });
      },
      likePost: (id, by) => set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, likes: p.likes.includes(by) ? p.likes.filter((x) => x !== by) : [...p.likes, by] } : p)) })),
      commentPost: (id, by, text) => set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, comments: [...p.comments, { id: nextId("cm"), by, text, at: nowIso() }] } : p)) })),
      sharePost: (id) => set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, shares: p.shares + 1 } : p)) })),
      addPost: (p) => set((s) => ({ posts: [{ ...p, id: nextId("po"), at: nowIso(), likes: [], comments: [], shares: 0 }, ...s.posts] })),
      votePoll: (postId, optionId, by) => set((s) => ({ posts: s.posts.map((p) => (p.id === postId && p.poll ? { ...p, poll: { ...p.poll, options: p.poll.options.map((o) => ({ ...o, votes: o.id === optionId ? (o.votes.includes(by) ? o.votes.filter((x) => x !== by) : [...o.votes, by]) : o.votes.filter((x) => x !== by) })) } } : p)) })),
      likeComment: (postId, commentId, by) => set((s) => ({ posts: s.posts.map((p) => (p.id === postId ? { ...p, comments: p.comments.map((c) => (c.id === commentId ? { ...c, likes: (c.likes ?? []).includes(by) ? (c.likes ?? []).filter((x) => x !== by) : [...(c.likes ?? []), by] } : c)) } : p)) })),
      follow: (by, who) => set((s) => { const cur = s.follows[by] ?? []; return { follows: { ...s.follows, [by]: cur.includes(who) ? cur.filter((x) => x !== who) : [...cur, who] } }; }),
      addApproval: (a) => {
        const ap: Approval = { ...a, id: nextId("ap"), createdAt: nowIso(), status: "pending" };
        set((s) => ({ approvals: [ap, ...s.approvals] }));
        return ap;
      },
      setIntegration: (id, st) => set((s) => ({ integrations: { ...s.integrations, [id]: st } })),
      setProduct: (id, patch) => set((s) => ({ products: s.products.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      setPaused: (id, on) => {
        set((s) => ({ paused: { ...s.paused, [id]: on } }));
        get().log({ title: id === "all-money" ? (on ? "Kill switch: automated money movement stopped" : "Automated money movement restarted") : `Automation ${on ? "paused" : "restarted"}: ${id}`, detail: "From the admin panel, Automation and AI.", tone: on ? "warning" : "success", actors: ["os"], business: "os" });
      },
      setBankRate: (productId, bankId, rate) => {
        set((s) => ({ bankRates: { ...s.bankRates, [`${productId}:${bankId}`]: Math.round(rate * 100) / 100 } }));
        const s1 = get();
        const bank = s1.orgs.find((o) => o.id === bankId), prod = s1.products.find((p) => p.id === productId);
        const last = s1.events[0];
        const title = `${bank?.short ?? bankId} changed its ${prod?.name ?? productId} rate`;
        const detail = `Now ${rate.toFixed(2)}% from. Customers' top three updates on every matching home.`;
        // A run of taps on the stepper is one change, so the feed keeps one line for it.
        if (last?.title === title) set((s) => ({ events: [{ ...s.events[0], detail, at: nowIso() }, ...s.events.slice(1)] }));
        else get().log({ title, detail, tone: "info", actors: ["financing", "bank"], business: "financing" });
      },
      addMethod: (personId, m) => set((s) => ({ methods: { ...s.methods, [personId]: [...(s.methods[personId] ?? []), { ...m, id: nextId("pm") }] } })),

      log: (e) => set((s) => ({ events: [{ ...e, id: nextId("ev"), at: nowIso() }, ...s.events].slice(0, 120) })),
      notify: (n) => set((s) => ({ notices: [{ ...n, id: nextId("nt"), at: n.at ?? nowIso() }, ...s.notices.filter((x) => !(x.personId === n.personId && x.thread === n.thread && x.title === n.title))].slice(0, 300) })),
      readNotices: (personId, ids) => set((s) => ({ notices: s.notices.map((x) => (x.personId === personId && (!ids || ids.includes(x.id)) ? { ...x, read: true } : x)) })),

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
        // Tell the customer and the owner, unless they took the step themselves.
        for (const role of ["customer", "landlord"] as const) {
          const pid = c.parties[role];
          if (!pid) continue;
          const mine = next && next.actor === role;
          if (pid !== by) get().notify({ personId: pid, priority: done ? "update" : "update", kind: "deal", title: done ? `${def.name} complete` : step.label, body: done ? c.title : `${c.title}${next ? `. Next: ${next.label.toLowerCase()}.` : ""}`, thread: c.title, link: ["c.deal", c.id] });
          if (mine && !done) get().notify({ personId: pid, priority: "action", kind: "deal", title: next.action ?? next.label, body: c.title, thread: c.title, link: ["c.deal", c.id] });
        }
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
        if (c?.parties.customer) get().notify({ personId: c.parties.customer, priority: "update", kind: "offer", title: `Offer from ${org?.short ?? bankId}: ${rate.toFixed(2)}%`, body: `Fixed for ${fixedYears} years. Compare it with the other offers before you choose.`, thread: c.title, link: ["c.offers", c.id] });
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

      assignLead: (leadId, agentId) => {
        const s0 = get();
        const l = s0.leads.find((x) => x.id === leadId);
        if (!l || l.agentId === agentId) return;
        set((s) => ({ leads: s.leads.map((x) => (x.id === leadId ? { ...x, agentId, reassignedFrom: x.agentId } : x)) }));
        const to = s0.people.find((p) => p.id === agentId);
        get().log({ title: "Lead reassigned by the brokerage", detail: `${leadId} to ${to?.name ?? agentId}.`, tone: "info", actors: ["agent"], business: "portal" });
      },
      setLeadStage: (leadId, stage) => set((s) => ({ leads: s.leads.map((l) => (l.id === leadId ? { ...l, stage, respondedMins: l.respondedMins ?? 4 } : l)) })),

      placeOrder: (o) => {
        const amount = Math.round(o.units * o.price * 100) / 100;
        const fee = o.venue === "primary" ? Math.round(amount * 0.02) : o.venue === "secondary" ? Math.round(amount * 0.01) : 0;
        const order: Order = { ...o, id: nextId("od"), ref: `ORD-${82000 + (uid % 9000)}`, at: nowIso(), amount, fee, status: o.status ?? (o.kind === "sell" || o.venue === "secondary" ? "open" : "pending") };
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
          // Marketable against the liquidity provider's standing quote: it fills straight away.
          const st = get();
          const q = st.market.mm?.[token.id] ?? { spread: 0.6, levels: 4, size: 140, skew: 0, auto: true };
          const ask = Math.round((token.lastPrice + q.skew + q.spread / 2) * 100) / 100;
          const bid = Math.round((token.lastPrice + q.skew - q.spread / 2) * 100) / 100;
          const hit = o.kind === "buy" ? o.price >= ask : o.price <= bid;
          if (o.personId !== "p_rami" && q.auto && hit && !st.market.halted.includes(token.id)) setTimeout(() => get().fillOrder(order.id, "p_rami", o.kind === "buy" ? ask : bid), 1400);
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
      version: 11,
      migrate: (persisted, from) => {
        const p = (persisted ?? {}) as Partial<Store>;
        if (from < 4) return { role: p.role } as Store;
        // v5: posts gained polls and video; reload the seeded feed and keep everything else.
        if (from < 5) { const { posts: _old, ...rest } = p; void _old; return rest as Store; }
        // v6: notifications became records raised by the platform; start them from the curated seed.
        if (from < 6) { const { notices: _n, ...rest } = p as Store; void _n; return { ...rest, theme: "light" } as Store; }
        // v7: the bright Amlak look became the default appearance (the person can still choose dark).
        const q = (from < 7 ? { ...p, theme: "light" } : p) as Store;
        // v9: creators' reels arrived with their own accounts; add any seeded person the saved records do not have.
        if (from < 9 && q.people) { const have = new Set(q.people.map((x) => x.id)); (q as Store).people = [...q.people, ...S.ALL_PEOPLE.filter((x) => !have.has(x.id))]; }
        // v10: seeded conversations gained photos, a viewing booking and follow-up questions; add the lines a saved record lacks.
        if (from < 10 && q.messages && q.people) {
          const seed = seedChats(S.LEADS, q.people, S.LISTINGS, S.ALL_PROPERTIES);
          const have = new Set(q.messages.map((m) => m.id));
          const chats = new Set((q.chats ?? []).map((c) => c.id));
          (q as Store).messages = [...q.messages, ...seed.messages.filter((m) => !have.has(m.id) && chats.has(m.chatId))];
        }
        // v11: conventional partner banks and their product, more home finance files and a brokerage listing waiting
        // for its permit; add the seeded records a saved state lacks, keeping everything the person has changed.
        if (from < 11) {
          const add = <T extends { id: string }>(cur: T[] | undefined, seed: T[]) => { if (!cur) return cur; const have = new Set(cur.map((x) => x.id)); return [...cur, ...seed.filter((x) => !have.has(x.id))]; };
          q.orgs = add(q.orgs, S.ALL_ORGS) ?? q.orgs; q.products = add(q.products, PRODUCTS) ?? q.products;
          q.cases = add(q.cases, S.CASES) ?? q.cases; q.listings = add(q.listings, S.LISTINGS) ?? q.listings;
          q.bankRates = q.bankRates ?? {}; q.paused = q.paused ?? {};
        }
        // v8: seeded agent threads put their opening message after the replies; move it back to the start of its thread.
        if (from < 8 && q.messages) {
          const firstAt = new Map<string, number>();
          q.messages.forEach((m) => { if (m.chatId.startsWith("ch_ld") && !/-1$/.test(m.id)) { const t = new Date(m.at).getTime(); firstAt.set(m.chatId, Math.min(firstAt.get(m.chatId) ?? Infinity, t)); } });
          return { ...q, messages: q.messages.map((m) => (m.chatId.startsWith("ch_ld") && /-1$/.test(m.id) && (firstAt.get(m.chatId) ?? Infinity) < new Date(m.at).getTime() ? { ...m, at: new Date((firstAt.get(m.chatId) as number) - 60000).toISOString() } : m)) };
        }
        return q;
      },
      storage: createJSONStorage(() => splitStorage),
      partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== "function")) as Partial<Store>,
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
/** The person whose view is open in this tab, outside React. */
export const currentPersonId = () => { const s = useOS.getState(); return s.as ?? roleByKey(s.role).personId; };

export const usePersona = (): Person => {
  const role = useRole();
  const as = useOS((s) => s.as);
  return useOS((s) => s.people.find((p) => p.id === (as ?? role.personId)) ?? s.people.find((p) => p.id === role.personId))!;
};

/** Re-read the shared record when another tab or window changes it. */
export function startSync() {
  if (typeof window === "undefined") return;
  window.addEventListener("storage", (e) => {
    if (e.key === STORE_KEY) void useOS.persist.rehydrate();
  });
}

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
