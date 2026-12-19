import type {
  Approval, AppEvent, Case, CaseStep, Consent, ConnectorState, Fund, Holding, Invoice, JourneyId, Lead, LedgerEntry,
  Listing, Order, PartyRole, Pool, Project, SupplierOrder, Tenancy, Ticket, TokenAsset,
} from "../types";
import { JOURNEYS } from "../journeys";
import { ORGS } from "./orgs";
import { PEOPLE } from "./people";
import { PROPERTIES, propertyById } from "./properties";

const NOW = Date.now();
const DAY = 864e5;
export const ago = (d: number, h = 0) => new Date(NOW - d * DAY - h * 36e5).toISOString();
export const ahead = (d: number) => new Date(NOW + d * DAY).toISOString();

/** Deterministic pseudo random, so every reset gives the same platform. */
let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

export const monthly = (principal: number, ratePct: number, years: number) => {
  const r = ratePct / 100 / 12;
  const n = years * 12;
  return Math.round((principal * r) / (1 - Math.pow(1 + r, -n)));
};

/* -------------------------------- Listings -------------------------------- */

const AGENTS_BY_AGENCY: Record<string, string[]> = {
  hnh: ["p_zainab", "a11", "a12"], aa: ["a01", "a02"], bh: ["a03", "a04"], fam: ["a05", "a06"], driven: ["a07", "a08"], metro: ["a09"], ev: ["a10"],
};

const LISTING_ROWS: [string, "sale" | "rent", string, number?, Partial<Listing>?][] = [
  ["pr01", "rent", "hnh"], ["pr02", "sale", "aa"], ["pr03", "sale", "fam"], ["pr04", "rent", "bh"], ["pr05", "sale", "ev"],
  ["pr06", "sale", "metro"], ["pr07", "sale", "hnh", 2350000, { featured: true, tour3d: true, exclusive: true }], ["pr08", "rent", "driven"],
  ["pr09", "sale", "hnh", 1780000, { tour3d: true }], ["pr10", "sale", "ev", 7800000, { featured: true, tour3d: true }], ["pr11", "rent", "aa"],
  ["pr12", "rent", "hnh", 82000], ["pr13", "sale", "driven"], ["pr14", "sale", "hnh", 1350000], ["pr15", "rent", "fam"],
  ["pr16", "sale", "hnh", 1700000, { tour3d: true }], ["pr17", "sale", "hnh", 1450000, { exclusive: true }], ["pr19", "rent", "ev"],
  ["pr20", "sale", "ev", 32000000, { featured: true, tour3d: true }], ["pr21", "rent", "bh"], ["pr22", "sale", "aa"], ["pr23", "rent", "metro"],
  ["pr24", "sale", "hnh", 1850000], ["pr25", "rent", "aa"], ["pr26", "sale", "fam"], ["pr27", "rent", "hnh", 125000], ["pr28", "rent", "driven"],
  ["pr29", "sale", "driven"], ["pr30", "sale", "ev", 24000000, { tour3d: true }], ["pr32", "rent", "bh"], ["pr33", "rent", "metro"],
  ["pr34", "sale", "driven", 1520000, { featured: true }], ["pr35", "sale", "metro", 1420000], ["pr36", "sale", "fam", 960000], ["pr38", "sale", "hnh", 4300000],
  ["pr13", "rent", "bh", 55000], ["pr14", "rent", "fam", 98000], ["pr28", "sale", "hnh", 720000],
];

export const LISTINGS: Listing[] = LISTING_ROWS.map(([propertyId, purpose, agencyId, price, extra], i) => {
  const p = propertyById(propertyId)!;
  const agents = AGENTS_BY_AGENCY[agencyId];
  const agentId = agencyId === "hnh" ? (i % 3 === 2 ? "a11" : "p_zainab") : agents[i % agents.length];
  const views = 400 + Math.round(rnd() * 5200);
  return {
    id: `ls${String(i + 1).padStart(3, "0")}`,
    propertyId,
    purpose,
    price: price ?? (purpose === "sale" ? p.value : p.rent),
    agentId,
    agencyId,
    status: "live",
    permit: `${71000 + i * 397}${String(1000 + i * 77).slice(0, 4)}`,
    createdAt: ago(2 + Math.round(rnd() * 40)),
    views,
    saves: Math.round(views * (0.04 + rnd() * 0.05)),
    leads: Math.round(views * (0.012 + rnd() * 0.02)),
    checks: { licence: true, permit: true, title: true, media: true },
    ...extra,
  };
});

// Three listings waiting for the portal team, each with a flag found by the checks.
LISTINGS.push(
  { id: "ls101", propertyId: "pr31", purpose: "sale", price: 1395000, agentId: "a05", agencyId: "fam", status: "checks", permit: "7104821190", createdAt: ago(0, 3), views: 0, saves: 0, leads: 0, checks: { licence: true, permit: true, title: true, media: false }, flag: "Two photos match a different unit in Al Majara (image check)." },
  { id: "ls102", propertyId: "pr19", purpose: "sale", price: 3650000, agentId: "a07", agencyId: "driven", status: "checks", permit: "7104830077", createdAt: ago(0, 6), views: 0, saves: 0, leads: 0, checks: { licence: true, permit: true, title: true, media: true }, flag: "Price is 25% below the Property Monitor estimate for this unit." },
  { id: "ls103", propertyId: "pr26", purpose: "rent", price: 195000, agentId: "a01", agencyId: "aa", status: "checks", permit: "7104835512", createdAt: ago(0, 9), views: 0, saves: 0, leads: 0, checks: { licence: true, permit: false, title: true, media: true }, flag: "The Trakheesi permit is for a sale listing; this advert is a rental." },
  { id: "ls104", propertyId: "pr37", purpose: "rent", price: 195000, agentId: "a12", agencyId: "hnh", status: "checks", permit: "", createdAt: ago(0, 9), views: 0, saves: 0, leads: 0, checks: { licence: true, permit: false, title: true, media: true }, flag: "Waiting for the Trakheesi advertising permit. Hidden from the portal until it is issued." },
);

/* ---------------------------------- Leads --------------------------------- */

const LEAD_PEOPLE = ["p_aisha", "c001", "c003", "c006", "c013", "c022", "c027", "c031", "c035", "c012", "c009", "c016", "c024", "c005", "c007", "c010", "c018", "c021"];
const STAGES: Lead["stage"][] = ["new", "new", "contacted", "contacted", "viewing", "viewing", "offer", "won", "lost"];
export const LEADS: Lead[] = [];
LISTINGS.filter((l) => l.agencyId === "hnh" && l.status === "live").forEach((l, i) => {
  const n = 2 + (i % 3);
  for (let k = 0; k < n; k++) {
    const stage = STAGES[(i * 3 + k) % STAGES.length];
    LEADS.push({
      id: `ld${String(LEADS.length + 1).padStart(3, "0")}`,
      listingId: l.id,
      personId: LEAD_PEOPLE[LEADS.length % LEAD_PEOPLE.length],
      agentId: l.agentId,
      stage,
      source: k === 2 ? "Referral" : "Amlak app",
      createdAt: ago(k + i % 6, (i * 5 + k) % 20),
      respondedMins: stage === "new" ? undefined : 3 + ((i + k) * 7) % 40,
      viewingAt: stage === "viewing" ? ahead(1 + (k % 3)) : undefined,
      budgetProof: k !== 1,
      financeReady: (i + k) % 3 === 0,
    });
  }
});
// Aisha's lead on Park Heights 2 has moved to an offer.
const aishaLead = LEADS.find((l) => l.personId === "p_aisha");
if (aishaLead) { aishaLead.listingId = "ls007"; aishaLead.stage = "offer"; aishaLead.budgetProof = true; aishaLead.financeReady = true; }

/* ---------------------------------- Cases --------------------------------- */

let refN = 24000;
function mkCase(journey: JourneyId, title: string, at: string | "done", parties: Partial<Record<PartyRole, string>>, opts: Partial<Case> & { startDays?: number } = {}): Case {
  const def = JOURNEYS[journey];
  const idx = at === "done" ? def.steps.length : def.steps.findIndex((s) => s.key === at);
  const start = opts.startDays ?? 6;
  const span = Math.max(1, idx);
  const steps: CaseStep[] = def.steps.map((s, i) => {
    if (i < idx) return { key: s.key, status: "done", at: ago(start - (start * (i + 1)) / (span + 1), 2), by: s.actor === "os" || s.actor === "dld" ? "os" : undefined };
    if (i === idx) return { key: s.key, status: "active", at: ago(0, 2 + (refN % 9)) };
    return { key: s.key, status: "waiting" };
  });
  refN += 37;
  const prefix = { buy: "BUY", rent: "RNT", list: "LST", homefin: "HF", rentfin: "MR", offplan: "OP", tokenize: "TKN", invest: "INV", resale: "RSL", fund: "FND", devfin: "CF", supplier: "SF", plug: "PRT", movein: "MOV" }[journey];
  return {
    id: `cs_${prefix.toLowerCase()}_${refN}`,
    ref: `${prefix}-${refN}`,
    journey,
    title,
    status: at === "done" ? "done" : "active",
    steps,
    parties,
    createdAt: ago(start),
    updatedAt: ago(0, 1 + (refN % 7)),
    ...opts,
  };
}

const fin = (price: number, ltv: number, years: number, income: number, offers: Case["finance"] extends infer F ? F extends { offers: infer O } ? O : never : never) => ({
  product: "Home finance Ijara", amount: Math.round(price * ltv), price, tenorYears: years, income, offers,
});
const offer = (bankId: string, amount: number, rate: number, fixedYears: number, fee: number, status: "requested" | "offered" | "accepted" | "declined" = "offered", product = "Ijara") => ({
  bankId, product, rate, fixedYears, fee, monthly: status === "requested" ? 0 : monthly(amount, rate, 25), status,
});

export const CASES: Case[] = [
  // Aisha buys Park Heights 2 with home finance from the marketplace.
  mkCase("buy", "Park Heights 2, 2 bed apartment", "funds", { customer: "p_aisha", agent: "p_zainab", agency: "hnh", landlord: "c015", trustee: "conveyance" }, { propertyId: "pr07", amount: 2350000, startDays: 18 }),
  mkCase("homefin", "Home finance for Park Heights 2", "choose", { customer: "p_aisha", agent: "p_zainab", bank: "dib", valuer: "valustrat", trustee: "conveyance", takaful: "salama" }, {
    propertyId: "pr07", amount: 1880000, startDays: 9,
    finance: fin(2350000, 0.8, 25, 42000, [offer("ei", 1880000, 4.29, 2, 0.5), offer("adib", 1880000, 4.49, 5, 0.75), offer("dib", 1880000, 0, 3, 0, "requested"), offer("mashreq", 1880000, 4.35, 3, 1)]),
  }),
  mkCase("homefin", "Home finance for Golf Suites, Dubai Hills", "valuation", { customer: "c001", agent: "p_zainab", bank: "dib", valuer: "valustrat", trustee: "conveyance", takaful: "salama" }, {
    propertyId: "pr09", amount: 1424000, startDays: 12, finance: fin(1780000, 0.8, 25, 46000, [offer("dib", 1424000, 4.39, 3, 0.5, "accepted"), offer("ei", 1424000, 4.29, 2, 0.5, "declined")]),
  }),
  mkCase("homefin", "Home finance for Paramount Tower", "approval", { customer: "c013", agent: "a11", bank: "dib", valuer: "cavendish", trustee: "conveyance", takaful: "salama" }, {
    propertyId: "pr16", amount: 1360000, startDays: 15, finance: fin(1700000, 0.8, 20, 39000, [offer("dib", 1360000, 4.45, 3, 0.75, "accepted"), offer("adib", 1360000, 4.55, 5, 0.75, "declined")]),
  }),
  mkCase("homefin", "Home finance for Creek Rise", "route", { customer: "c022", agent: "p_zainab", valuer: "valustrat", trustee: "conveyance", takaful: "salama" }, {
    propertyId: "pr24", amount: 1480000, startDays: 2, finance: fin(1850000, 0.8, 25, 44000, []),
  }),
  mkCase("homefin", "Home finance for Hartland Greens", "takaful", { customer: "c027", agent: "a02", bank: "adib", valuer: "kf", trustee: "conveyance", takaful: "salama" }, {
    propertyId: "pr22", amount: 1840000, startDays: 21, finance: fin(2300000, 0.8, 25, 52000, [offer("adib", 1840000, 4.49, 5, 0.75, "accepted")]),
  }),
  mkCase("homefin", "Home finance for Lake Shore Tower", "register", { customer: "c031", agent: "a05", bank: "dib", valuer: "valustrat", trustee: "conveyance", takaful: "salama" }, {
    propertyId: "pr27", amount: 1400000, startDays: 26, finance: fin(1750000, 0.8, 25, 41000, [offer("dib", 1400000, 4.39, 3, 0.5, "accepted")]),
  }),
  mkCase("homefin", "Home finance for Binghatti Gems", "done", { customer: "c003", agent: "p_zainab", bank: "ei", valuer: "valustrat", trustee: "conveyance", takaful: "salama" }, {
    propertyId: "pr14", amount: 1080000, startDays: 44, finance: fin(1350000, 0.8, 25, 36000, [offer("ei", 1080000, 4.29, 2, 0.5, "accepted")]),
  }),

  mkCase("buy", "Golf Suites, 1 bed apartment", "viewing", { customer: "c035", agent: "p_zainab", agency: "hnh", landlord: "c003" }, { propertyId: "pr09", amount: 1780000, startDays: 3 }),
  mkCase("buy", "Executive Towers, 1 bed apartment", "accept", { customer: "c013", agent: "p_zainab", agency: "hnh", landlord: "p_ahmed", trustee: "conveyance" }, { propertyId: "pr17", amount: 1450000, startDays: 5 }),
  mkCase("buy", "Lake Shore Tower, 2 bed apartment", "transfer", { customer: "c031", agent: "a05", agency: "fam", landlord: "c018", trustee: "conveyance" }, { propertyId: "pr27", amount: 1750000, startDays: 27 }),
  mkCase("buy", "Binghatti Gems, 2 bed apartment", "done", { customer: "c003", agent: "p_zainab", agency: "hnh", landlord: "c013", trustee: "conveyance" }, { propertyId: "pr14", amount: 1350000, startDays: 46 }),

  mkCase("rent", "Bloom Towers, 1 bed apartment", "sign", { customer: "p_grace", agent: "p_zainab", agency: "hnh", landlord: "p_ahmed" }, { propertyId: "pr12", amount: 82000, startDays: 4 }),
  mkCase("rent", "Safi 1, 1 bed apartment", "accept", { customer: "c005", agent: "a07", agency: "driven", landlord: "c025" }, { propertyId: "pr28", amount: 58000, startDays: 2 }),
  mkCase("rentfin", "Monthly rent for Bloom Towers", "salary", { customer: "p_grace", employer: "bayzat", bank: "dib" }, { propertyId: "pr12", amount: 82000, startDays: 1 }),
  mkCase("rentfin", "Monthly rent for Belgravia Heights 1", "approve", { customer: "c010", employer: "bayzat", bank: "dib" }, { propertyId: "pr13", amount: 55000, startDays: 2 }),
  mkCase("rentfin", "Monthly rent for Azizi Plaza", "fund", { customer: "c021", employer: "bayzat", bank: "dib" }, { propertyId: "pr32", amount: 72000, startDays: 3 }),
  mkCase("movein", "Move-in at Bloom Towers", "request", { customer: "p_grace", telco: "eand" }, { propertyId: "pr12", startDays: 0 }),
  mkCase("movein", "Move-in at Harbour Gate", "internet", { customer: "c007", telco: "eand" }, { propertyId: "pr23", startDays: 2 }),

  mkCase("list", "Al Majara, 1 bed for sale", "review", { agent: "a05", agency: "fam" }, { propertyId: "pr31", amount: 1395000, startDays: 0, data: { listingId: "ls101" } }),
  mkCase("list", "Oceana Pacific, 2 bed for sale", "review", { agent: "a07", agency: "driven" }, { propertyId: "pr19", amount: 3650000, startDays: 0, data: { listingId: "ls102" } }),
  mkCase("list", "Palmera 2, 3 bed for rent", "review", { agent: "a01", agency: "aa" }, { propertyId: "pr26", amount: 195000, startDays: 0, data: { listingId: "ls103" } }),

  mkCase("tokenize", "Shoreline Apartments, Al Hatimi, 3 bed", "valuation", { landlord: "p_ahmed", valuer: "valustrat", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: "pr18", amount: 6400000, startDays: 3, data: { tokenId: "t8" } }),
  mkCase("tokenize", "City Walk Building 13, 2 bed", "terms", { landlord: "c015", valuer: "cavendish", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: "pr33", amount: 4100000, startDays: 8, data: { tokenId: "t9" } }),
  mkCase("tokenize", "Cayan Tower, 2 bed", "manage", { landlord: "c012", valuer: "cavendish", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: "pr02", amount: 1750000, startDays: 9 }),
  mkCase("tokenize", "Hartland Greens, 2 bed", "sharia", { landlord: "c025", valuer: "valustrat", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: "pr22", amount: 2300000, startDays: 11, data: { tokenId: "t10" } }),
  mkCase("tokenize", "Creek Rise, 1 bed", "compliance", { landlord: "c031", valuer: "kf", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: "pr24", amount: 1850000, startDays: 14, data: { tokenId: "t11" } }),
  mkCase("tokenize", "Paramount Tower, 1 bed", "mint", { landlord: "c015", valuer: "valustrat", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: "pr16", amount: 1700000, startDays: 17, data: { tokenId: "t12" } }),
  mkCase("tokenize", "Golf Promenade, 2 bed", "certificate", { landlord: "c018", valuer: "cavendish", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: "pr29", amount: 1700000, startDays: 19, data: { tokenId: "t13" } }),
  mkCase("tokenize", "Peninsula One, 2 bed", "done", { landlord: "c025", valuer: "valustrat", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: "pr15", amount: 2950000, startDays: 30, data: { tokenId: "t7" } }),

  mkCase("offplan", "Mercer House, 1 bed, level 22", "oqood", { customer: "p_james", developer: "ellington", agent: "a07", escrow: "zand" }, { propertyId: "pr34", amount: 1520000, startDays: 2 }),
  mkCase("offplan", "Mercer House, 2 bed, level 31", "done", { customer: "c008", developer: "ellington", agent: "a09", escrow: "zand" }, { propertyId: "pr34", amount: 2380000, startDays: 35 }),
  mkCase("fund", "Al Noura FO subscription, Property Income Fund", "allot", { customer: "p_noura", fundadmin: "apex" }, { amount: 2500000, startDays: 1, data: { fundId: "f1" } }),
  mkCase("devfin", "Mercer House, superstructure stage", "cover", { developer: "ellington", escrow: "zand", consultant: "tt", bank: "dib" }, { amount: 38000000, startDays: 4, data: { projectId: "prj1" } }),
  mkCase("devfin", "The Highbury, MEP stage", "certify", { developer: "ellington", escrow: "zand", consultant: "tt", bank: "dib" }, { amount: 24500000, startDays: 6, data: { projectId: "prj5" } }),
  mkCase("supplier", "Rebar for Mercer House, levels 20 to 30", "deliver", { developer: "ellington", supplier: "emsteel", consultant: "tt", bank: "dib" }, { amount: 4200000, startDays: 3, data: { projectId: "prj1" } }),
  mkCase("supplier", "Tiles for The Highbury, phase 2", "pay", { developer: "ellington", supplier: "rakceramics", consultant: "tt", bank: "dib" }, { amount: 2850000, startDays: 9, data: { projectId: "prj5" } }),
  mkCase("plug", "e& home internet on Amlak OS", "done", { telco: "eand" }, { startDays: 40 }),
  mkCase("plug", "du home internet on Amlak OS", "review", { telco: "du" }, { startDays: 6 }),
];

/* More home finance files, so a partner bank testing its workspace sees a working day: files at every stage, most
   with Dubai Islamic Bank (the sample bank) and some with the other partner banks. Figures are illustrative. */
(() => {
  const homes = PROPERTIES.filter((p) => p.status === "Ready" && p.value >= 800_000 && p.value <= 6_000_000);
  const banks = ["dib", "dib", "ei", "dib", "adib", "mashreq", "dib", "ajman"];
  const stages = ["offers", "offers", "offers", "valuation", "approval", "offers", "takaful", "register", "choose", "done", "offers", "approval"];
  const agents = ["p_zainab", "a11", "a12", "a02", "a05", "a07", "a09", "a03"];
  const valuers = ["valustrat", "cavendish", "kf"];
  for (let i = 0; i < 26; i++) {
    const home = homes[(i * 7) % homes.length];
    const bank = banks[i % banks.length];
    const at = stages[i % stages.length];
    const ltv = [0.8, 0.75, 0.7, 0.8, 0.6][i % 5];
    const price = Math.round(home.value / 10_000) * 10_000;
    const amount = Math.round((price * ltv) / 1_000) * 1_000;
    const income = 26_000 + ((i * 7_919) % 52_000);
    const rate = 4.25 + ((i * 13) % 30) / 100;
    const others = ["ei", "adib", "mashreq"].filter((b) => b !== bank).slice(0, 1 + (i % 2));
    const offers = at === "offers"
      ? [offer(bank, amount, 0, 3, 0, "requested"), ...others.map((b, k) => offer(b, amount, rate + k * 0.1, 3, 0.5))]
      : at === "choose"
        ? [offer(bank, amount, rate, 3, 0.5), ...others.map((b, k) => offer(b, amount, rate + 0.08 + k * 0.1, 3, 0.5))]
        : [offer(bank, amount, rate, 3, 0.5, "accepted"), ...others.map((b) => offer(b, amount, rate + 0.12, 3, 0.5, "declined"))];
    CASES.push(mkCase("homefin", `Home finance for ${home.building}`, at, {
      customer: `c${String(4 + ((i * 5) % 33)).padStart(3, "0")}`, agent: agents[i % agents.length], bank,
      valuer: valuers[i % 3], trustee: "conveyance", takaful: "salama",
    }, { propertyId: home.id, amount, startDays: 1 + ((i * 11) % 34), finance: fin(price, ltv, [25, 20, 25, 15][i % 4], income, offers) }));
  }
})();

/* ---------------------------------- Tokens -------------------------------- */

const hist = (start: number, drift: number, n = 24) => {
  const out: number[] = [];
  let v = start;
  for (let i = 0; i < n; i++) { v = v * (1 + drift / n + (rnd() - 0.5) * 0.012); out.push(Math.round(v * 100) / 100); }
  return out;
};
const dist = (perToken: number, n: number) => Array.from({ length: n }, (_, i) => ({ date: ago(30 * (n - i) - 2), perToken: Math.round(perToken * (0.96 + rnd() * 0.08) * 1000) / 1000 }));

const tk = (id: string, propertyId: string, symbol: string, status: TokenAsset["status"], soldPct: number, investors: number, net: number, extra: Partial<TokenAsset> = {}): TokenAsset => {
  const p = propertyById(propertyId)!;
  const supply = Math.round(p.value / 100);
  const gross = Math.round((p.rent / p.value) * 1000) / 10;
  const live = status === "Live";
  return {
    id, propertyId, name: p.title, symbol, supply, price: 100, sold: Math.round(supply * soldPct), investors, status,
    grossYield: gross, netYield: net, appreciation: 4.5, minInvest: 500, maxShare: 20, issuerId: "ctrlalt", managerId: "kaizen",
    address: `r${symbol}${"Kx9Lm2Qp7Vt3Bn8Wc4Hd6Fy1Zs5Rj".slice(0, 25 - symbol.length)}`,
    dldCertificate: live || status === "Funded" ? `PTOC-2026-${String(318 + Number(id.replace(/\D/g, "")) * 47 + (supply % 97)).padStart(6, "0")}` : undefined,
    lastPrice: live ? 100 : 100, history: live ? hist(100, 0.05) : [100],
    distributions: live ? dist((net / 12) * 1, 8) : [],
    residentsOnly: true,
    ...extra,
  };
};

export const TOKENS: TokenAsset[] = [
  tk("t1", "pr01", "MG1", "Live", 1, 412, 4.9, { lastPrice: 104.6, sponsorId: "c015" }),
  tk("t2", "pr04", "BRJ", "Live", 1, 297, 5.2, { lastPrice: 102.9 }),
  tk("t3", "pr39", "BLM", "Live", 1, 638, 6.4, { lastPrice: 106.1 }),
  tk("t4", "pr31", "MAJ", "Live", 1, 251, 5.3, { lastPrice: 101.8 }),
  tk("t5", "pr21", "SCV", "Offer open", 0.74, 188, 5.1, { opensAt: ago(6), closesAt: ahead(8) }),
  tk("t6", "pr25", "ALV", "Offer open", 0.38, 96, 4.4, { opensAt: ago(2), closesAt: ahead(19) }),
  tk("t7", "pr15", "PEN", "Approved", 0, 0, 5.0, { opensAt: ahead(3), closesAt: ahead(24) }),
  tk("t8", "pr18", "SHO", "Due diligence", 0, 0, 4.1),
  tk("t9", "pr33", "CW13", "Submitted", 0, 0, 4.4),
  tk("t10", "pr22", "HGR", "Due diligence", 0, 0, 5.0),
  tk("t11", "pr24", "CRR", "Due diligence", 0, 0, 4.8),
  tk("t12", "pr16", "PAR", "Approved", 0, 0, 5.4),
  tk("t13", "pr29", "GPR", "Approved", 0, 0, 5.2),
];
// Make the live price series end on the last traded price.
TOKENS.forEach((t) => { if (t.history.length > 1) { const k = t.lastPrice / t.history[t.history.length - 1]; t.history = t.history.map((v) => Math.round(v * k * 100) / 100); } });

/* ---------------------------------- Funds --------------------------------- */

export const FUNDS: Fund[] = [
  {
    id: "f1", name: "Amlak Sharia Property Income Fund", short: "Property Income Fund", strategy: "Leased Dubai homes and tokenized property, paying income quarterly",
    nav: 10.38, navDate: ago(0), units: 14120000, mgmtFee: 1.25, perfFee: 0, hurdle: 0, minInvest: 10000, dealing: "Monthly dealing, 5 business days notice",
    eligibility: "UAE residents and professional investors abroad", distYield: 6.4, ytd: 7.1, inception: "2026-06-15", adminId: "apex", custodianId: "zand",
    shariaBoard: "Amlak Internal Sharia Supervision Committee", openToOverseas: true, image: "c9",
    holdings: [
      { name: "Leased homes, Dubai Hills and Marina", kind: "Direct property", weight: 38 }, { name: "Bloom Towers studio portfolio (BLM)", kind: "Property tokens", weight: 17 },
      { name: "Marina Gate 1 (MG1)", kind: "Property tokens", weight: 12 }, { name: "Burj Royale (BRJ)", kind: "Property tokens", weight: 9 },
      { name: "Home Ijara Pool 2026-A", kind: "Financing pool", weight: 16 }, { name: "Cash and Sharia deposits", kind: "Liquidity", weight: 8 },
    ],
    history: hist(10, 0.038, 18),
  },
  {
    id: "f2", name: "Amlak Tokenized Homes Fund", short: "Tokenized Homes Fund", strategy: "A spread of DLD property tokens across communities, with daily liquidity",
    nav: 10.12, navDate: ago(0), units: 3760000, mgmtFee: 1.0, perfFee: 0, hurdle: 0, minInvest: 1000, dealing: "Daily dealing",
    eligibility: "UAE residents with Emirates ID", distYield: 5.6, ytd: 4.2, inception: "2026-09-01", adminId: "apex", custodianId: "zand",
    shariaBoard: "Amlak Internal Sharia Supervision Committee", openToOverseas: false, image: "c13",
    holdings: [
      { name: "MG1, Marina Gate 1", kind: "Property tokens", weight: 22 }, { name: "BLM, Bloom Towers portfolio", kind: "Property tokens", weight: 24 },
      { name: "BRJ, Burj Royale", kind: "Property tokens", weight: 18 }, { name: "MAJ, Al Majara", kind: "Property tokens", weight: 16 },
      { name: "SCV, Sobha Creek Vistas", kind: "Property tokens", weight: 12 }, { name: "Cash", kind: "Liquidity", weight: 8 },
    ],
    history: hist(10, 0.012, 12),
  },
  {
    id: "f3", name: "Amlak Development Istisna'a Fund", short: "Development Fund", strategy: "Funds certified construction stages of Dubai projects through Istisna'a",
    nav: 101.42, navDate: ago(0), units: 611000, mgmtFee: 1.25, perfFee: 20, hurdle: 10, minInvest: 250000, dealing: "Quarterly dealing, 30 days notice",
    eligibility: "Professional investors", distYield: 8.2, ytd: 6.9, inception: "2026-07-01", adminId: "apex", custodianId: "zand",
    shariaBoard: "Amlak Internal Sharia Supervision Committee", openToOverseas: true, image: "c2",
    holdings: [
      { name: "Construction Istisna'a Pool 2026-1", kind: "Financing pool", weight: 61 }, { name: "Supplier Murabaha programme", kind: "Financing pool", weight: 24 }, { name: "Cash and Sharia deposits", kind: "Liquidity", weight: 15 },
    ],
    history: hist(100, 0.04, 15),
  },
];

/* ---------------------------------- Pools --------------------------------- */

export const POOLS: Pool[] = [
  { id: "pool1", name: "Home Ijara Pool 2026-A", product: "Home finance", structure: "Ijara, financier of record per account; tranches placed at par", target: 400000000, financed: 312400000, accounts: 168, wal: 6.2, arrears: 0.4, status: "Servicing", shariaApproved: true,
    tranches: [{ name: "Tranche A", size: 180000000, profit: 5.15, investorId: "dib", status: "funded" }, { name: "Tranche B", size: 120000000, profit: 5.35, investorId: "adib", status: "funded" }, { name: "Tranche C", size: 60000000, profit: 6.1, investorId: "almal", status: "committed" }, { name: "Tranche D", size: 40000000, profit: 6.4, investorId: "alnoura", status: "open" }] },
  { id: "pool2", name: "Monthly Rent Ijara Pool 2026-B", product: "Monthly rent", structure: "Ijara of the lease; funding partner pays the landlord upfront", target: 80000000, financed: 46500000, accounts: 1240, wal: 0.6, arrears: 0.9, status: "Servicing", shariaApproved: true,
    tranches: [{ name: "Tranche A", size: 50000000, profit: 5.6, investorId: "dib", status: "funded" }, { name: "Tranche B", size: 30000000, profit: 6.8, investorId: "almal", status: "committed" }] },
  { id: "pool3", name: "Construction Istisna'a Pool 2026-1", product: "Construction finance", structure: "Istisna'a, released on certified stages from escrow", target: 250000000, financed: 96000000, accounts: 4, wal: 2.1, arrears: 0, status: "Committed", shariaApproved: true,
    tranches: [{ name: "Tranche A", size: 120000000, profit: 6.2, investorId: "dib", status: "committed" }, { name: "Tranche B", size: 80000000, profit: 7.4, investorId: "almal", status: "open" }, { name: "Tranche C", size: 50000000, profit: 8.1, investorId: "amlak", status: "committed" }] },
  { id: "pool4", name: "Home Ijara Pool 2026-B", product: "Home finance", structure: "Ijara, financier of record per account; tranches placed at par", target: 400000000, financed: 88200000, accounts: 47, wal: 6.8, arrears: 0, status: "Building", shariaApproved: true,
    tranches: [{ name: "Tranche A", size: 200000000, profit: 5.1, investorId: "ei", status: "committed" }, { name: "Tranche B", size: 120000000, profit: 5.3, status: "open" }, { name: "Tranche C", size: 80000000, profit: 6.0, status: "open" }] },
];

/* ----------------------------- Holdings, orders ---------------------------- */

export const HOLDINGS: Holding[] = [
  { personId: "p_omars", assetId: "t1", kind: "token", units: 180, cost: 18000 }, { personId: "p_omars", assetId: "t3", kind: "token", units: 250, cost: 25000 },
  { personId: "p_omars", assetId: "t4", kind: "token", units: 120, cost: 12000 }, { personId: "p_omars", assetId: "t5", kind: "token", units: 60, cost: 6000 },
  { personId: "p_omars", assetId: "f2", kind: "fund", units: 1480, cost: 14800 },
  { personId: "p_aisha", assetId: "t3", kind: "token", units: 40, cost: 4000 },
  { personId: "p_ahmed", assetId: "t2", kind: "token", units: 500, cost: 50000 }, { personId: "p_ahmed", assetId: "f1", kind: "fund", units: 9640, cost: 100000 },
  { personId: "p_james", assetId: "f1", kind: "fund", units: 19280, cost: 200000 }, { personId: "p_james", assetId: "f3", kind: "fund", units: 2480, cost: 250000 },
  { personId: "p_noura", assetId: "t1", kind: "token", units: 6200, cost: 620000 }, { personId: "p_noura", assetId: "t2", kind: "token", units: 4400, cost: 440000 },
  { personId: "p_noura", assetId: "t3", kind: "token", units: 9800, cost: 980000 }, { personId: "p_noura", assetId: "t5", kind: "token", units: 2800, cost: 280000 },
  { personId: "p_noura", assetId: "f1", kind: "fund", units: 482000, cost: 5000000 }, { personId: "p_noura", assetId: "f3", kind: "fund", units: 29600, cost: 3000000 },
  { personId: "p_rami", assetId: "t1", kind: "token", units: 1500, cost: 152000 }, { personId: "p_rami", assetId: "t3", kind: "token", units: 2100, cost: 214000 },
  { personId: "p_rami", assetId: "t4", kind: "token", units: 1250, cost: 126000 }, { personId: "p_rami", assetId: "t2", kind: "token", units: 900, cost: 91000 },
];
// Other investors, so the registers look like a live market.
PEOPLE.filter((p) => p.segment === "Investor" && p.id.startsWith("c")).forEach((p, i) => {
  const ids = ["t1", "t2", "t3", "t4", "t5", "t6"];
  for (let k = 0; k < 2 + (i % 3); k++) {
    const assetId = ids[(i + k * 2) % ids.length];
    const units = 20 + Math.round(rnd() * 380);
    if (p.residency === "overseas") continue;
    HOLDINGS.push({ personId: p.id, assetId, kind: "token", units, cost: units * 100 });
  }
});

let ordN = 81240;
const ord = (personId: string, assetId: string, kind: Order["kind"], venue: Order["venue"], units: number, price: number, status: Order["status"], d: number, h = 0): Order => {
  const amount = Math.round(units * price * 100) / 100;
  const fee = venue === "primary" ? Math.round(amount * 0.02) : venue === "secondary" ? Math.round(amount * 0.01) : 0;
  return { id: `od${ordN}`, ref: `ORD-${ordN++}`, personId, assetId, kind, venue, units, price, amount, fee, status, at: ago(d, h) };
};
export const ORDERS: Order[] = [
  ord("p_omars", "t5", "subscribe", "primary", 60, 100, "pending", 1, 4),
  ord("p_omars", "t1", "buy", "secondary", 40, 104.1, "settled", 6),
  ord("p_omars", "t4", "sell", "secondary", 30, 101.9, "open", 0, 5),
  ord("p_omars", "f2", "subscribe", "fund", 1480, 10.0, "settled", 40),
  ord("p_aisha", "t3", "subscribe", "primary", 40, 100, "settled", 58),
  ord("p_noura", "t5", "subscribe", "primary", 2800, 100, "pending", 2),
  ord("p_noura", "f1", "subscribe", "fund", 240800, 10.38, "pending", 1),
  ord("p_james", "f3", "subscribe", "fund", 2480, 100.8, "settled", 70),
  ord("p_rami", "t1", "sell", "secondary", 300, 104.9, "open", 0, 2),
  ord("p_rami", "t3", "buy", "secondary", 220, 105.8, "open", 0, 3),
  ord("c002", "t1", "buy", "secondary", 60, 104.6, "settled", 0, 6),
  ord("c009", "t3", "buy", "secondary", 150, 106.1, "settled", 0, 9),
  ord("c016", "t2", "sell", "secondary", 80, 103.2, "open", 1),
  ord("c004", "t6", "subscribe", "primary", 300, 100, "pending", 0, 7),
];

/* ------------------------- Tenancies and maintenance ------------------------ */

export const TENANCIES: Tenancy[] = [
  { id: "tn1", propertyId: "pr27", tenantId: "c007", landlordId: "p_ahmed", rent: 125000, start: "2026-03-01", end: "2027-02-28", ejari: "0126030114927", plan: "4 cheques", status: "active", paid: 93750 },
  { id: "tn2", propertyId: "pr18", tenantId: "c017", landlordId: "p_ahmed", rent: 330000, start: "2026-01-15", end: "2027-01-14", ejari: "0126011509163", plan: "4 cheques", status: "renewal", paid: 330000 },
  { id: "tn3", propertyId: "pr01", tenantId: "c012", landlordId: "t1", rent: 210000, start: "2026-05-01", end: "2027-04-30", ejari: "0126050122840", plan: "Monthly", managerId: "kaizen", funderId: "dib", status: "active", paid: 122500 },
  { id: "tn4", propertyId: "pr04", tenantId: "c019", landlordId: "t2", rent: 150000, start: "2026-07-01", end: "2027-06-30", ejari: "0126070103318", plan: "Monthly", managerId: "kaizen", funderId: "dib", status: "active", paid: 62500 },
  { id: "tn5", propertyId: "pr31", tenantId: "c026", landlordId: "t4", rent: 115000, start: "2026-04-01", end: "2027-03-31", ejari: "0126040176102", plan: "4 cheques", managerId: "kaizen", status: "active", paid: 86250 },
  { id: "tn6", propertyId: "pr39", tenantId: "c033", landlordId: "t3", rent: 525000, start: "2026-02-01", end: "2027-01-31", ejari: "Ten contracts", plan: "Monthly", managerId: "kaizen", status: "active", paid: 437500 },
];

export const TICKETS: Ticket[] = [
  { id: "tk1", propertyId: "pr01", personId: "c012", title: "Air conditioning not cooling in the master bedroom", category: "AC", status: "scheduled", at: ago(1, 4), vendor: "Emrill" },
  { id: "tk2", propertyId: "pr39", personId: "c033", title: "Water heater replacement, studio 1408", category: "Plumbing", status: "open", at: ago(0, 6) },
  { id: "tk3", propertyId: "pr04", personId: "c019", title: "Access card for a second resident", category: "Access", status: "done", at: ago(4) },
  { id: "tk4", propertyId: "pr31", personId: "c026", title: "Balcony door seal", category: "Handyman", status: "open", at: ago(0, 2) },
];

/* ------------------------------- Developers ------------------------------- */

export const PROJECTS: Project[] = [
  { id: "prj1", developerId: "ellington", name: "Mercer House", community: "Jumeirah Lake Towers", units: 336, sold: 241, reserved: 14, priceFrom: 1290000, launch: "2025-09-10", handover: "Q4 2027", escrowBankId: "zand", escrowBalance: 286400000, progress: 46, plan: "60/40: 60% during construction, 40% on handover", image: "c2",
    milestones: [{ name: "Enabling works", pct: 10, certified: true, released: 31200000 }, { name: "Substructure", pct: 25, certified: true, released: 54800000 }, { name: "Superstructure", pct: 50, certified: false, released: 0 }, { name: "MEP and facade", pct: 75, certified: false, released: 0 }, { name: "Handover", pct: 100, certified: false, released: 0 }] },
  { id: "prj5", developerId: "ellington", name: "The Highbury", community: "Mohammed Bin Rashid City", units: 268, sold: 233, reserved: 6, priceFrom: 1650000, launch: "2025-02-18", handover: "Q2 2027", escrowBankId: "zand", escrowBalance: 198700000, progress: 64, plan: "50/50: 50% during construction, 50% on handover", image: "c12",
    milestones: [{ name: "Enabling works", pct: 10, certified: true, released: 22100000 }, { name: "Substructure", pct: 25, certified: true, released: 41300000 }, { name: "Superstructure", pct: 50, certified: true, released: 63800000 }, { name: "MEP and facade", pct: 75, certified: false, released: 0 }, { name: "Handover", pct: 100, certified: false, released: 0 }] },
  { id: "prj2", developerId: "sobha", name: "Sobha One", community: "Sobha Hartland", units: 1100, sold: 962, reserved: 21, priceFrom: 1420000, launch: "2024-10-01", handover: "Q2 2027", escrowBankId: "dib", escrowBalance: 512000000, progress: 78, plan: "60/40", image: "c4",
    milestones: [{ name: "Enabling works", pct: 10, certified: true, released: 0 }, { name: "Substructure", pct: 25, certified: true, released: 0 }, { name: "Superstructure", pct: 50, certified: true, released: 0 }, { name: "MEP and facade", pct: 75, certified: true, released: 0 }, { name: "Handover", pct: 100, certified: false, released: 0 }] },
  { id: "prj3", developerId: "binghatti", name: "Binghatti Skyrise", community: "Business Bay", units: 1210, sold: 688, reserved: 44, priceFrom: 960000, launch: "2026-02-15", handover: "Q3 2027", escrowBankId: "zand", escrowBalance: 401000000, progress: 22, plan: "70/30", image: "c15",
    milestones: [{ name: "Enabling works", pct: 10, certified: true, released: 0 }, { name: "Substructure", pct: 25, certified: false, released: 0 }, { name: "Superstructure", pct: 50, certified: false, released: 0 }, { name: "MEP and facade", pct: 75, certified: false, released: 0 }, { name: "Handover", pct: 100, certified: false, released: 0 }] },
];

export const SUPPLIER_ORDERS: SupplierOrder[] = [
  { id: "so1", projectId: "prj1", supplierId: "emsteel", item: "Rebar, levels 20 to 30", amount: 4200000, stage: "Superstructure", status: "ordered", at: ago(3), funderId: "dib" },
  { id: "so2", projectId: "prj5", supplierId: "rakceramics", item: "Porcelain tiles, phase 2", amount: 2850000, stage: "MEP and facade", status: "confirmed", at: ago(9), funderId: "dib" },
  { id: "so3", projectId: "prj5", supplierId: "emsteel", item: "Structural steel, podium", amount: 3100000, stage: "Superstructure", status: "paid early", at: ago(38), funderId: "dib" },
  { id: "so4", projectId: "prj1", supplierId: "alec", item: "Formwork package", amount: 6400000, stage: "Superstructure", status: "paid", at: ago(55) },
];

/* ---------------------------------- Ledger -------------------------------- */

const L: LedgerEntry[] = [];
let lgN = 551200;
const lg = (d: number, h: number, from: string, to: string, amount: number, rail: LedgerEntry["rail"], memo: string, business: LedgerEntry["business"], status: LedgerEntry["status"] = "settled") =>
  L.push({ id: `lg${lgN}`, at: ago(d, h), from, to, amount, rail, ref: `TX-${lgN++}`, memo, business, status });
lg(0, 1, "Tenant, Marina Gate 1", "Kaizen collection account", 17500, "Aani", "Monthly rent, December, MG1", "financing");
lg(0, 2, "Omar Siddiqui wallet", "Zand escrow, SCV offer", 6120, "Aani", "Subscription SCV, 60 tokens plus 2% fee", "tokenization", "pending");
lg(0, 3, "Ritu Sharma wallet", "Secondary market", 6276, "XRP Ledger", "Buy 60 MG1 at AED 104.60", "liquidity");
lg(0, 4, "Al Noura Family Office", "Apex subscription account", 2500000, "Bank transfer", "Property Income Fund subscription", "investment", "pending");
lg(0, 5, "haus & haus", "Amlak Portal", 7900, "Card", "Amlak Pro Growth plan, December", "portal");
lg(0, 7, "DIB", "Amlak Financing", 14100, "Bank transfer", "Placement fee, HF-24074", "financing");
lg(1, 2, "MG1 holders (412)", "Investor wallets", 13735, "Internal", "Rental distribution, November", "tokenization");
lg(1, 3, "BLM holders (638)", "Investor wallets", 34680, "Internal", "Rental distribution, November", "tokenization");
lg(1, 6, "DIB rent funding", "Landlord, Azizi Plaza", 72000, "Bank transfer", "Monthly rent plan, annual rent paid upfront", "financing");
lg(1, 8, "Buyer, Binghatti Gems", "Dubai Land Department", 54000, "Bank transfer", "4% transfer fee", "portal");
lg(2, 1, "Ellington escrow, Mercer House", "Ellington Properties", 54800000, "Escrow", "Release, substructure certified", "financing");
lg(2, 4, "Al Mal Capital", "Home Ijara Pool 2026-A", 60000000, "Bank transfer", "Tranche C commitment drawdown", "financing", "pending");
lg(2, 6, "Amlak OS", "e& UAE", 3480, "Bank transfer", "Revenue share, November move-ins", "os");
lg(3, 2, "Salama", "Amlak Financing", 2210, "Bank transfer", "Takaful commission, November", "financing");
lg(3, 5, "Hessa Al Mazrouei wallet", "Secondary market", 10290, "XRP Ledger", "Buy 100 BRJ at AED 102.90", "liquidity");
lg(4, 1, "Allsopp & Allsopp", "Amlak Portal", 14500, "Card", "Amlak Pro Scale plan, December", "portal");
lg(4, 3, "DIB", "Emirates Steel", 3100000, "Bank transfer", "Early payment, structural steel", "financing");
lg(5, 2, "Kaizen AMS", "Amlak Tokenization", 4120, "Internal", "Management fee share, November", "tokenization");
lg(6, 4, "Tenant, Bloom Towers studios", "Kaizen collection account", 43750, "Aani", "Monthly rent, ten studios", "financing");
lg(7, 2, "Apex Group", "Property Income Fund", 912000, "Internal", "Quarterly distribution, 6.4% a year", "investment");
lg(9, 6, "Investors, ALV offer", "Zand escrow, ALV offer", 2356000, "Aani", "Subscriptions to date", "tokenization", "pending");
lg(12, 3, "Amlak Portal", "Matterport", 18400, "Card", "3D capture credits", "portal");
lg(14, 1, "Investors, SCV offer", "Zand escrow, SCV offer", 10730000, "Aani", "Subscriptions to date", "tokenization", "pending");
lg(18, 4, "Zand escrow, BRJ offer", "Owner, Burj Royale", 2205000, "Escrow", "Offer closed, proceeds released after DLD certificate", "tokenization");
export const LEDGER = L;

/* --------------------------------- Consents -------------------------------- */

export const CONSENTS: Consent[] = [
  { id: "cn1", personId: "p_aisha", orgId: "lean", purpose: "Prove budget and income for home finance", data: "Balances and salary credits, 6 months", grantedAt: ago(9), expiresAt: ahead(81), status: "active", proof: true },
  { id: "cn2", personId: "p_aisha", orgId: "ei", purpose: "Home finance offer", data: "Application, income proof, property", grantedAt: ago(8), expiresAt: ahead(52), status: "active" },
  { id: "cn3", personId: "p_aisha", orgId: "adib", purpose: "Home finance offer", data: "Application, income proof, property", grantedAt: ago(8), expiresAt: ahead(52), status: "active" },
  { id: "cn4", personId: "p_aisha", orgId: "dib", purpose: "Home finance offer", data: "Application, income proof, property", grantedAt: ago(8), expiresAt: ahead(52), status: "active" },
  { id: "cn5", personId: "p_aisha", orgId: "aecb", purpose: "Credit report for home finance", data: "Credit report and score", grantedAt: ago(8), expiresAt: ahead(22), status: "used" },
  { id: "cn6", personId: "p_grace", orgId: "bayzat", purpose: "Prove salary band for rent", data: "Salary band only", grantedAt: ago(1), expiresAt: ahead(29), status: "active", proof: true },
  { id: "cn7", personId: "p_grace", orgId: "eand", purpose: "Move-in internet offer", data: "Name, mobile, address", grantedAt: ago(0, 3), expiresAt: ahead(30), status: "active" },
  { id: "cn8", personId: "p_omars", orgId: "ctrlalt", purpose: "Token wallet and register", data: "Identity and wallet address", grantedAt: ago(250), expiresAt: ahead(480), status: "active" },
  { id: "cn9", personId: "p_james", orgId: "uqudo", purpose: "Identity check without UAE Pass", data: "Passport and face match", grantedAt: ago(150), expiresAt: ahead(215), status: "used" },
];

/* --------------------------------- Approvals ------------------------------- */

let apN = 3310;
const ap = (kind: string, title: string, detail: string, business: Approval["business"], makerId: string, checker: string[], d: number, extra: Partial<Approval> = {}): Approval =>
  ({ id: `ap${apN}`, ref: `APR-${apN++}`, kind, title, detail, business, makerId, checker, status: "pending", createdAt: ago(d, (apN * 3) % 11), ...extra });

export const APPROVALS: Approval[] = [
  ap("Payout", "Rental distribution, MG1, December", "AED 13,920 to 412 token holders from the Kaizen collection account. Register snapshot taken at record date.", "tokenization", "p_elena", ["treasury"], 0, { amount: 13920 }),
  ap("Token mint", "Second signature: mint 17,000 PAR tokens", "Paramount Tower, 1 bed. Supply matches the approved terms (AED 1,700,000 at AED 100 a token). Issuer Ctrl Alt.", "tokenization", "p_hassan", ["exec", "compliance"], 0, { amount: 1700000 }),
  ap("Fee change", "Resale fee from 1.00% to 0.75% for liquidity providers", "Applies to orders from licensed liquidity providers that quote both sides inside the daily band.", "liquidity", "p_arjun", ["exec"], 1),
  ap("Partner access", "Production access for Ajman Bank", "Sandbox tests passed (42 of 42). Data sharing agreement signed. Scope: home finance offers.", "os", "p_rashid", ["compliance"], 1),
  ap("Withdrawal", "Withdrawal of AED 1,250,000 to a new bank account", "Al Noura Family Office. Account in the name of the family office at Emirates NBD, added 2 days ago.", "investment", "p_noura", ["treasury", "compliance"], 0, { amount: 1250000 }),
  ap("Listing", "Take down a listing after an image check", "Al Majara listing ls101 uses photos from another unit. Agency notified; repeat case for this agent.", "portal", "p_layla", ["compliance"], 0),
  ap("NAV", "Release NAV of 30 November, Property Income Fund", "NAV AED 10.38 a unit, up 0.6% on the month. Valuations from ValuStrat and token closing prices.", "investment", "p_sophie", ["fundmgr"], 0),
  ap("Screening", "Possible sanctions match on a new investor", "World-Check returned a 78% name match for Viktor Ivanov. Date of birth differs; nationality matches.", "os", "os", ["compliance"], 0),
  ap("Allocation", "Allocate Tranche D of Home Ijara Pool 2026-A to Al Noura FO", "AED 40,000,000 at 6.40% a year, placed at par. Concentration within the 25% limit per investor.", "financing", "p_omarf", ["treasury"], 1, { amount: 40000000 }),
  ap("Product", "New product: rent-to-own Ijara", "Tenant pays rent plus an acquisition portion; title passes at the end. Product terms version 1.", "financing", "p_omarf", ["sharia"], 2),
];
APPROVALS.push(
  { ...ap("Payout", "Rental distribution, BLM, November", "AED 34,680 to 638 holders.", "tokenization", "p_elena", ["treasury"], 2), status: "approved", decidedAt: ago(1, 3), decidedBy: "p_priya" },
  { ...ap("Token mint", "Second signature: mint 29,500 PEN tokens", "Peninsula One, 2 bed.", "tokenization", "p_hassan", ["exec", "compliance"], 5), status: "approved", decidedAt: ago(4), decidedBy: "p_fatima" },
  { ...ap("Listing", "Restore a listing after the permit was renewed", "Business Bay listing.", "portal", "p_layla", ["compliance"], 6), status: "approved", decidedAt: ago(5), decidedBy: "p_fatima" },
);

/* -------------------------------- Connectors ------------------------------- */

export const CONNECTOR_STATES: ConnectorState[] = [
  { id: "uaepass", name: "UAE Pass", orgId: "uaepass", purpose: "Sign in and digital signature", status: "live", latency: 640, calls: 18420, success: 99.6, since: "2025-08-01", usedBy: ["portal", "financing", "tokenization", "investment", "liquidity"] },
  { id: "rest", name: "Dubai REST (DLD)", orgId: "dld", purpose: "Title, transfers, financing registration, broker licences", status: "live", latency: 910, calls: 6204, success: 99.2, since: "2025-08-01", usedBy: ["portal", "financing", "tokenization"] },
  { id: "trakheesi", name: "Trakheesi permits", orgId: "dld", purpose: "Advertising permit for every listing", status: "live", latency: 420, calls: 9310, success: 99.8, since: "2025-08-01", usedBy: ["portal"] },
  { id: "ejari", name: "Ejari", orgId: "dld", purpose: "Lease registration", status: "live", latency: 780, calls: 1140, success: 99.4, since: "2025-12-01", usedBy: ["portal", "financing"] },
  { id: "oqood", name: "Oqood", orgId: "dld", purpose: "Off-plan sale registration", status: "live", latency: 860, calls: 220, success: 99.1, since: "2026-03-01", usedBy: ["portal"] },
  { id: "mollak", name: "Mollak", orgId: "dld", purpose: "Service charges and NOCs", status: "degraded", latency: 2310, calls: 410, success: 96.4, since: "2026-01-10", usedBy: ["portal", "tokenization"] },
  { id: "xrpl", name: "XRP Ledger via Ctrl Alt", orgId: "ctrlalt", purpose: "Token issuance, transfers and DLD sync", status: "live", latency: 3900, calls: 2870, success: 99.9, since: "2026-02-20", usedBy: ["tokenization", "liquidity"] },
  { id: "vara", name: "VARA reporting", orgId: "vara", purpose: "Monthly returns and incident reports", status: "live", latency: 1200, calls: 12, success: 100, since: "2025-11-01", usedBy: ["tokenization", "liquidity"] },
  { id: "altareq", name: "Open Finance (AlTareq) via Lean", orgId: "lean", purpose: "Bank data and pay by bank, with consent", status: "live", latency: 1450, calls: 3920, success: 98.7, since: "2026-01-01", usedBy: ["financing", "portal"] },
  { id: "aani", name: "Aani instant payments", orgId: "aani", purpose: "Instant payments and collections", status: "live", latency: 380, calls: 12750, success: 99.7, since: "2026-01-15", usedBy: ["portal", "financing", "tokenization", "investment", "liquidity"] },
  { id: "aecb", name: "AECB credit bureau", orgId: "aecb", purpose: "Credit reports for financing", status: "live", latency: 1720, calls: 610, success: 99.5, since: "2026-03-01", usedBy: ["financing"] },
  { id: "icp", name: "Emirates ID (ICP)", orgId: "uaepass", purpose: "Identity document validation", status: "live", latency: 520, calls: 2410, success: 99.7, since: "2025-08-01", usedBy: ["portal", "financing", "tokenization"] },
  { id: "wps", name: "Payroll proof via Bayzat", orgId: "bayzat", purpose: "Salary band proofs from employers", status: "live", latency: 980, calls: 840, success: 99.3, since: "2026-03-15", usedBy: ["financing", "portal"] },
  { id: "dewa", name: "DEWA move-in", orgId: "dewa", purpose: "Account transfer by Ejari number", status: "live", latency: 1310, calls: 390, success: 98.9, since: "2026-02-01", usedBy: ["os"] },
  { id: "worldcheck", name: "LSEG World-Check", orgId: "lseg", purpose: "Sanctions, PEP and adverse media", status: "live", latency: 450, calls: 4210, success: 99.9, since: "2025-09-01", usedBy: ["portal", "financing", "tokenization", "investment", "liquidity"] },
  { id: "goaml", name: "goAML (UAE FIU)", orgId: "fiu", purpose: "Suspicious transaction reports", status: "sandbox", latency: 0, calls: 3, success: 100, since: "2026-11-20", usedBy: ["os"] },
];

/* ---------------------------------- Events -------------------------------- */

const ev = (d: number, h: number, title: string, detail: string, tone: AppEvent["tone"], actors: AppEvent["actors"], business: AppEvent["business"], link?: string): AppEvent =>
  ({ id: `ev${d}${h}${title.length}`, at: ago(d, h), title, detail, tone, actors, business, link });
export const EVENTS: AppEvent[] = [
  ev(0, 0.2, "Offer from Emirates Islamic", "4.29% fixed for 2 years on AED 1,880,000 for Park Heights 2.", "success", ["customer", "financing"], "financing"),
  ev(0, 0.6, "SCV offer is 74% subscribed", "Sobha Creek Vistas closes in 8 days. 188 investors so far.", "info", ["tokenization", "investor", "customer"], "tokenization"),
  ev(0, 1.4, "Three listings need review", "Image, price and permit checks flagged new listings.", "warning", ["portal"], "portal"),
  ev(0, 2.1, "Mollak is slow", "Average response 2.3 seconds. NOC requests are queued and retried.", "warning", ["os"], "os"),
  ev(0, 3.4, "Viewing booked", "Golf Suites, tomorrow at 17:30 with Mohammed Al Falasi.", "info", ["agent"], "portal"),
  ev(0, 5.2, "Rental income paid", "AED 13,735 to 412 MG1 holders.", "success", ["investor", "customer", "pm", "treasury"], "tokenization"),
  ev(1, 1, "Tranche C drawn", "Al Mal Capital funded AED 60,000,000 into Home Ijara Pool 2026-A.", "success", ["financing", "treasury", "liquidity"], "financing"),
  ev(1, 4, "Substructure certified", "Mercer House stage 2 certified by Turner & Townsend; AED 54.8M released from escrow.", "success", ["developer", "escrow", "consultant"], "financing"),
  ev(2, 2, "Peninsula One approved", "PEN offer opens in 3 days for residents with Emirates ID.", "info", ["tokenization", "customer", "investor"], "tokenization"),
];

/* -------------------------------- Invoices --------------------------------- */

export const INVOICES: Invoice[] = [
  { id: "inv1", orgId: "hnh", period: "December 2026", item: "Amlak Pro Growth, 50 listings and CRM", amount: 7900, status: "due" },
  { id: "inv2", orgId: "hnh", period: "November 2026", item: "Amlak Pro Growth, 50 listings and CRM", amount: 7900, status: "paid" },
  { id: "inv3", orgId: "hnh", period: "November 2026", item: "Featured listings, 6 weeks", amount: 2400, status: "paid" },
  { id: "inv4", orgId: "hnh", period: "October 2026", item: "Amlak Pro Growth, 50 listings and CRM", amount: 7900, status: "paid" },
  { id: "inv5", orgId: "hnh", period: "October 2026", item: "3D tours, 12 captures", amount: 3600, status: "paid" },
];

/* ------------------------------ Wallets (AED) ------------------------------ */

export const WALLETS: Record<string, number> = {
  p_aisha: 24600, p_grace: 3200, p_ahmed: 186400, p_omars: 41250, p_james: 0, p_noura: 4820000, p_rami: 2400000,
};

/* --------------------------- Platform time series -------------------------- */

const months = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const ramp = (a: number, b: number, curve = 1.6, dp = 0) => months.map((_, i) => {
  const v = a + (b - a) * Math.pow(i / (months.length - 1), curve) * (0.97 + 0.06 * ((i * 7919) % 11) / 11);
  return Math.round(Math.min(v, b) * 10 ** dp) / 10 ** dp;
}).map((v, i, arr) => (i === arr.length - 1 ? b : v));
export const SERIES = {
  months,
  users: ramp(0, 412000),
  verified: ramp(0, 168400),
  agencies: ramp(0, 486, 1.2),
  listings: ramp(0, 38400, 1.3),
  leads: ramp(0, 61200, 1.5),
  financing: ramp(0, 214, 1.4, 1),
  tokenized: ramp(0, 38, 1.8, 1),
  investors: ramp(0, 9850, 1.9),
  aum: ramp(0, 248, 2.2),
  resale: ramp(0, 12.6, 2.4, 1),
  fees: {
    portal: ramp(0, 1.84, 1.5, 2),
    financing: ramp(0, 2.31, 1.6, 2),
    tokenization: ramp(0, 0.92, 1.9, 2),
    investment: ramp(0, 0.29, 2.4, 2),
    liquidity: ramp(0, 0.18, 2.6, 2),
    os: ramp(0, 0.21, 2.0, 2),
  },
};

export const ALL_ORGS = ORGS;
export const ALL_PEOPLE = PEOPLE;
export const ALL_PROPERTIES = PROPERTIES;
export const pickOne = pick;
