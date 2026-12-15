import type { NavItem } from "@/os/roles";

/*
  The team console is organised by business. The launcher shows one tile per business; opening a tile gives that
  business its own console: its own menu, overview, revenue, rules and limits, with nothing from the others in the way.
  Shared services (customers, money, control and platform) are businesses of their own, so each desk sees only its work.
*/

export type StreamStatus = "live" | "waived" | "later";

export interface Stream {
  name: string;
  /** How the fee is charged. */
  basis: string;
  status: StreamStatus;
  /** Sample month to date and full year Base, in dirhams. */
  mtd: number;
  year: number;
  note?: string;
}

export interface Space {
  id: string;
  name: string;
  short: string;
  icon: string;
  /** Two colours for the tile, in the Amlak green and gold family. */
  tint: [string, string];
  blurb: string;
  group: "Businesses" | "Shared services";
  nav: NavItem[];
  streams: Stream[];
  /** Rule packs that apply to this business (keys of PACKS). */
  packs: string[];
}

const ALL: NavItem = { id: "o.launch", label: "All businesses", icon: "layout-grid" };
const n = (id: string, label: string, icon: string, extra: Partial<NavItem> = {}): NavItem => ({ id, label, icon, ...extra });

export const SPACES: Space[] = [
  {
    id: "group", name: "Group overview", short: "Group", icon: "layout-dashboard", tint: ["#0c653a", "#062818"], group: "Businesses",
    blurb: "Every business on one page: approvals, journeys, revenue and reports.",
    nav: [ALL, n("o.home", "Control centre", "layout-dashboard"), n("s.group", "Revenue by business", "chart-column"), n("o.approvals", "Approvals", "inbox", { badge: "approvals" }), n("o.journeys", "Journeys", "route", { badge: "tasks" }), n("o.reports", "Reports", "file-text")],
    streams: [], packs: [],
  },
  {
    id: "portal", name: "Property Portal", short: "Portal", icon: "house", tint: ["#11804a", "#0a3d26"], group: "Businesses",
    blurb: "Listings, agencies, developers, reels and the leads they bring.",
    nav: [ALL, n("s.portal", "Overview", "layout-dashboard"), n("o.portal", "Listings and agencies", "list-checks"), n("o.social", "Reels and community", "clapperboard"), n("o.crm", "Leads and CRM", "contact"), n("o.rules", "Listing rules", "shield-check"), n("o.approvals", "Approvals", "inbox", { badge: "approvals" })],
    streams: [
      { name: "Featured listings", basis: "Per listing per week", status: "live", mtd: 182_400, year: 2_900_000 },
      { name: "Developer launch campaigns", basis: "Per campaign, reels and stories", status: "live", mtd: 240_000, year: 3_600_000 },
      { name: "Agency subscriptions", basis: "Per seat per month", status: "waived", mtd: 0, year: 0, note: "Free for launch partner brokerages in year one, given up for growth" },
      { name: "Market data for developers", basis: "Annual licence", status: "later", mtd: 0, year: 0, note: "After 12 months of listing history" },
    ],
    packs: ["listing"],
  },
  {
    id: "share", name: "Property Share", short: "Share", icon: "chart-pie", tint: ["#c9a91f", "#6b5a10"], group: "Businesses",
    blurb: "Shares in ready, rented Emaar homes from AED 500: assets, offers, register and payouts.",
    nav: [ALL, n("s.share", "Overview", "layout-dashboard"), n("o.tokenization", "Assets and offers", "coins"), n("o.liquidity", "Resale market", "candlestick-chart"), n("o.payments", "Rent payouts", "credit-card"), n("o.rules", "Rules and limits", "shield-check"), n("o.approvals", "Approvals", "inbox", { badge: "approvals" })],
    streams: [
      { name: "Subscription fee", basis: "1.5% of each purchase", status: "live", mtd: 96_300, year: 1_450_000 },
      { name: "Asset management fee", basis: "0.75% a year of asset value", status: "live", mtd: 71_200, year: 860_000 },
      { name: "Resale market fee", basis: "0.5% of each trade, both sides", status: "live", mtd: 18_900, year: 240_000 },
      { name: "Currency exchange", basis: "Spread on non-dirham funding", status: "live", mtd: 9_400, year: 120_000 },
    ],
    packs: ["share", "market"],
  },
  {
    id: "funds", name: "Funds", short: "Funds", icon: "layers", tint: ["#0f5f52", "#062a24"], group: "Businesses",
    blurb: "Income funds over rented homes: dealing, NAV and distributions.",
    nav: [ALL, n("s.funds", "Overview", "layout-dashboard"), n("o.investment", "Funds and dealing", "chart-pie"), n("o.rules", "Eligibility rules", "shield-check"), n("o.approvals", "Approvals", "inbox", { badge: "approvals" })],
    streams: [
      { name: "Management fee", basis: "1% a year of NAV", status: "live", mtd: 54_000, year: 650_000 },
      { name: "Subscription fee", basis: "Up to 1% of each subscription", status: "waived", mtd: 0, year: 0, note: "Waived for the first close" },
    ],
    packs: ["fund"],
  },
  {
    id: "finance", name: "Finance marketplace", short: "Finance", icon: "landmark", tint: ["#3d6b5a", "#16302a"], group: "Businesses",
    blurb: "Later, through partner banks: pre-approval, offers and bank routing.",
    nav: [ALL, n("s.finance", "Overview", "layout-dashboard"), n("o.financing", "Applications and banks", "landmark"), n("o.rules", "Affordability rules", "shield-check"), n("o.approvals", "Approvals", "inbox", { badge: "approvals" })],
    streams: [
      { name: "Partner bank referral", basis: "Paid by the bank per funded case", status: "later", mtd: 0, year: 0, note: "Needs a finance arranging licence; partner banks carry the finance" },
      { name: "Takaful and home services", basis: "Commission from partners", status: "later", mtd: 0, year: 0 },
    ],
    packs: ["finance"],
  },
  {
    id: "member", name: "Membership", short: "Member", icon: "badge-check", tint: ["#e5cb2e", "#0c653a"], group: "Businesses",
    blurb: "The Amlak membership card: verified proofs people reuse with partners, tiers, points and perks.",
    nav: [ALL, n("s.member", "Overview", "layout-dashboard"), n("o.membership", "Cards, proofs and perks", "badge-check"), n("o.kyc", "Verification", "scan-face", { badge: "kyc" }), n("o.customers", "Accounts", "users"), n("o.rules", "Sharing rules", "shield-check")],
    streams: [
      { name: "Verified onboarding", basis: "Paid by the partner per customer it accepts", status: "live", mtd: 38_500, year: 520_000, note: "Partners verify once and accept the proof" },
      { name: "Partner perks", basis: "Partners fund perks for members", status: "live", mtd: 12_000, year: 150_000 },
      { name: "Proof reuse share", basis: "Issuers earn a share each time their proof is reused", status: "later", mtd: 0, year: 0 },
    ],
    packs: ["member"],
  },
  {
    id: "customers", name: "Customers and Care", short: "Care", icon: "message-circle", tint: ["#1d7a56", "#0b2e22"], group: "Shared services",
    blurb: "One view of each customer: CRM, Amlak Care, verification and accounts.",
    nav: [ALL, n("o.crm", "CRM", "contact"), n("o.care", "Amlak Care", "message-circle", { badge: "inbox" }), n("o.kyc", "Verification", "scan-face", { badge: "kyc" }), n("o.customers", "Accounts", "users")],
    streams: [], packs: [],
  },
  {
    id: "money", name: "Money", short: "Money", icon: "wallet", tint: ["#2b5f45", "#0d241a"], group: "Shared services",
    blurb: "Payments, payouts, escrow and the ledger behind every business.",
    nav: [ALL, n("o.payments", "Payments and treasury", "credit-card"), n("o.ledger", "Ledger", "book-open"), n("o.approvals", "Approvals", "inbox", { badge: "approvals" })],
    streams: [], packs: [],
  },
  {
    id: "control", name: "Risk and compliance", short: "Control", icon: "shield-check", tint: ["#4b4f2a", "#1c1d0f"], group: "Shared services",
    blurb: "Screening, rules, Sharia supervision, reports and the activity log.",
    nav: [ALL, n("o.compliance", "Compliance", "shield-check"), n("o.rules", "All rules and limits", "sliders-horizontal"), n("o.sharia", "Sharia", "scale"), n("o.reports", "Reports", "file-text"), n("o.activity", "Activity log", "history")],
    streams: [], packs: ["share", "market", "listing", "fund", "finance", "member", "aml"],
  },
  {
    id: "platform", name: "Platform and partners", short: "Platform", icon: "blocks", tint: ["#33453d", "#111916"], group: "Shared services",
    blurb: "Integrations, the app directory, foundation partners and team access.",
    nav: [ALL, n("o.apps", "App directory", "layout-grid"), n("o.partners", "Integrations", "cable"), n("o.access", "Team and access", "key-round"), n("o.activity", "Activity log", "history")],
    streams: [
      { name: "App directory share", basis: "Share of revenue from listed apps", status: "later", mtd: 0, year: 0 },
      { name: "Foundation partner programme", basis: "Annual partner fee", status: "waived", mtd: 0, year: 0, note: "Waived for the first ten foundation partners" },
    ],
    packs: [],
  },
];

export const spaceById = (id: string) => SPACES.find((s) => s.id === id);

/** Screens any business console can open, plus the launcher and record pages. */
export const SPACE_SCREENS = new Set<string>(["o.launch", "case", "property", ...SPACES.flatMap((s) => s.nav.map((x) => x.id))]);

const KEY = "amlak-team.space";
export const readSpace = () => { try { return sessionStorage.getItem(KEY) ?? "group"; } catch { return "group"; } };
export const writeSpace = (id: string) => { try { sessionStorage.setItem(KEY, id); } catch { /* private mode */ } };

/** The business a screen belongs to: the current one if it has the screen, otherwise the first that does. */
export function spaceFor(screen: string, current: string): Space {
  if (screen.startsWith("s.")) return spaceById(screen.slice(2)) ?? SPACES[0];
  const cur = spaceById(current);
  if (cur && cur.nav.some((x) => x.id === screen)) return cur;
  return SPACES.find((s) => s.nav.some((x) => x.id === screen)) ?? SPACES[0];
}

/* ------------------------------------------------------------- Rules and limits ------------------------------------------------------------- */

export type Outcome = "pass" | "fail" | "review" | "skip";
export type Facts = Record<string, string | number | boolean>;

export interface Limit { key: string; label: string; value: number; unit: "AED" | "%" | "days" | "count" | "years" }
export interface Rule { id: string; name: string; why: string; test: (f: Facts, l: Record<string, number>) => [Exclude<Outcome, "skip">, string] }
export interface Pack { key: string; name: string; sub: string; limits: Limit[]; rules: Rule[]; presets: { key: string; label: string; sub: string; facts: Facts }[] }

const aed = (v: number) => `AED ${Math.round(v).toLocaleString("en-US")}`;

export const PACKS: Record<string, Pack> = {
  share: {
    key: "share", name: "Property Share purchases", sub: "Checked before any purchase of shares in a property",
    limits: [
      { key: "cap", label: "Cap per person in one property", value: 100_000, unit: "AED" },
      { key: "retail", label: "Yearly limit for retail investors", value: 250_000, unit: "AED" },
      { key: "min", label: "Smallest purchase", value: 500, unit: "AED" },
      { key: "cool", label: "Cooling-off period", value: 2, unit: "days" },
    ],
    rules: [
      { id: "kyc", name: "Identity verified", why: "Every buyer passes verification before money moves.", test: (f) => (f.kyc === "approved" ? ["pass", "Verified with UAE Pass and Emirates ID"] : f.kyc === "review" ? ["review", "Verification is with the team"] : ["fail", "Verification not finished"]) },
      { id: "screen", name: "Sanctions and PEP screening", why: "Screened against UAE, UN and other lists at purchase.", test: (f) => (f.pep ? ["review", "Politically exposed person: enhanced checks first"] : f.sanction ? ["fail", "Possible sanctions match"] : ["pass", "No matches on any list"]) },
      { id: "min", name: "Smallest purchase", why: "Keeps the register practical.", test: (f, l) => (Number(f.amount) >= l.min ? ["pass", `${aed(Number(f.amount))} is at or above ${aed(l.min)}`] : ["fail", `Below the ${aed(l.min)} minimum`]) },
      { id: "cap", name: "Cap per person in one property", why: "Spreads each property across many holders.", test: (f, l) => (Number(f.amount) + Number(f.held ?? 0) <= l.cap ? ["pass", `${aed(Number(f.amount) + Number(f.held ?? 0))} of ${aed(l.cap)}`] : ["fail", `Would hold ${aed(Number(f.amount) + Number(f.held ?? 0))}, over ${aed(l.cap)}`]) },
      { id: "retail", name: "Yearly limit for retail investors", why: "Protects retail investors from concentration.", test: (f, l) => (f.pro ? ["pass", "Professional investor, no yearly limit"] : Number(f.amount) + Number(f.year ?? 0) <= l.retail ? ["pass", `${aed(Number(f.amount) + Number(f.year ?? 0))} of ${aed(l.retail)} this year`] : ["fail", `Over the ${aed(l.retail)} yearly limit`]) },
      { id: "residency", name: "No residency or visa promise", why: "Shares never count toward residency or the golden visa.", test: (f) => (f.ack ? ["pass", "The buyer confirmed the notice"] : ["review", "Ask the buyer to confirm the notice"]) },
    ],
    presets: [
      { key: "allow", label: "Clean purchase", sub: "Omar, resident, AED 10,000 in Downtown Views", facts: { kyc: "approved", amount: 10_000, held: 5_000, year: 40_000, ack: true } },
      { key: "cap", label: "Over the cap", sub: "James, AED 120,000 in one property", facts: { kyc: "approved", amount: 120_000, held: 0, year: 0, ack: true } },
      { key: "pep", label: "PEP", sub: "New member, politically exposed", facts: { kyc: "approved", amount: 25_000, pep: true, ack: true } },
    ],
  },
  market: {
    key: "market", name: "Resale market", sub: "Checked on every order in the resale market",
    limits: [
      { key: "band", label: "Price band around the last valuation", value: 10, unit: "%" },
      { key: "order", label: "Largest single order", value: 500_000, unit: "AED" },
    ],
    rules: [
      { id: "open", name: "Market open for the property", why: "Trading pauses during a corporate action or a halt.", test: (f) => (f.halted ? ["fail", "Trading is paused for this property"] : ["pass", "Open"]) },
      { id: "band", name: "Price inside the band", why: "Stops trades far from the valuation.", test: (f, l) => (Math.abs(Number(f.dev)) <= l.band ? ["pass", `${f.dev}% from valuation, band ±${l.band}%`] : ["fail", `${f.dev}% from valuation, outside ±${l.band}%`]) },
      { id: "size", name: "Order size", why: "Large orders go through the desk.", test: (f, l) => (Number(f.amount) <= l.order ? ["pass", `${aed(Number(f.amount))}`] : ["review", `Over ${aed(l.order)}: routed to the desk`]) },
      { id: "wash", name: "Self trade check", why: "A person cannot buy from themselves.", test: (f) => (f.self ? ["fail", "Buyer and seller are the same person"] : ["pass", "Different people"]) },
    ],
    presets: [
      { key: "ok", label: "Normal sale", sub: "Sell 40 shares at 2% above valuation", facts: { dev: 2, amount: 4_200 } },
      { key: "band", label: "Outside the band", sub: "Sell at 14% above valuation", facts: { dev: 14, amount: 9_800 } },
      { key: "big", label: "Large order", sub: "AED 750,000 buy", facts: { dev: 1, amount: 750_000 } },
    ],
  },
  listing: {
    key: "listing", name: "Listing quality", sub: "Checked before a listing goes live on the portal",
    limits: [
      { key: "photos", label: "Fewest photos", value: 8, unit: "count" },
      { key: "price", label: "Price allowed away from the valuation band", value: 30, unit: "%" },
    ],
    rules: [
      { id: "permit", name: "Advertising permit", why: "Every listing carries a valid Trakheesi permit.", test: (f) => (f.permit ? ["pass", `Permit ${f.permit} is valid`] : ["fail", "No advertising permit"]) },
      { id: "brn", name: "Broker registration", why: "The agent holds an active broker card.", test: (f) => (f.brn ? ["pass", "Broker card active"] : ["fail", "Broker card expired"]) },
      { id: "photos", name: "Photos", why: "Listings with fewer photos lose buyers.", test: (f, l) => (Number(f.photos) >= l.photos ? ["pass", `${f.photos} photos`] : ["review", `${f.photos} photos, ${l.photos} needed`]) },
      { id: "price", name: "Price near the valuation band", why: "Catches bait pricing.", test: (f, l) => (Math.abs(Number(f.dev)) <= l.price ? ["pass", `${f.dev}% from the band`] : ["review", `${f.dev}% from the band: check before going live`]) },
      { id: "dup", name: "Duplicate check", why: "One home, one listing per agency.", test: (f) => (f.dup ? ["fail", "Same home already listed by this agency"] : ["pass", "No duplicate"]) },
    ],
    presets: [
      { key: "ok", label: "Clean listing", sub: "Marina Gate 1, 14 photos, permit valid", facts: { permit: "71234590", brn: true, photos: 14, dev: 4 } },
      { key: "permit", label: "Missing permit", sub: "Listing sent without a permit", facts: { permit: "", brn: true, photos: 10, dev: 2 } },
      { key: "price", label: "Price outlier", sub: "Asking 45% under the band", facts: { permit: "71234611", brn: true, photos: 9, dev: -45 } },
    ],
  },
  fund: {
    key: "fund", name: "Fund subscriptions", sub: "Checked before a fund subscription is accepted",
    limits: [
      { key: "min", label: "Smallest subscription", value: 5_000, unit: "AED" },
      { key: "cut", label: "Dealing cut-off before the dealing day", value: 2, unit: "days" },
    ],
    rules: [
      { id: "kyc", name: "Identity verified", why: "Required by the fund administrator.", test: (f) => (f.kyc === "approved" ? ["pass", "Verified"] : ["fail", "Not verified"]) },
      { id: "class", name: "Investor classification", why: "Some funds are for professional investors only.", test: (f) => (f.proOnly && !f.pro ? ["fail", "This fund is for professional investors"] : ["pass", f.pro ? "Professional investor" : "Open to retail"]) },
      { id: "min", name: "Smallest subscription", why: "Set in the fund terms.", test: (f, l) => (Number(f.amount) >= l.min ? ["pass", aed(Number(f.amount))] : ["fail", `Below ${aed(l.min)}`]) },
      { id: "cut", name: "Dealing cut-off", why: "Late orders move to the next dealing day.", test: (f, l) => (Number(f.days) >= l.cut ? ["pass", `${f.days} days before dealing`] : ["review", "After the cut-off: next dealing day"]) },
    ],
    presets: [
      { key: "ok", label: "Retail subscription", sub: "AED 20,000 into the income fund", facts: { kyc: "approved", amount: 20_000, days: 5 } },
      { key: "pro", label: "Professional only fund", sub: "Retail investor, professional fund", facts: { kyc: "approved", amount: 50_000, days: 5, proOnly: true } },
      { key: "late", label: "After the cut-off", sub: "Order on the day before dealing", facts: { kyc: "approved", amount: 15_000, days: 1 } },
    ],
  },
  finance: {
    key: "finance", name: "Affordability for partner banks", sub: "Checked before a case is shared with partner banks",
    limits: [
      { key: "dbr", label: "Debt burden ratio", value: 50, unit: "%" },
      { key: "ltv", label: "Finance to value, first home, resident", value: 80, unit: "%" },
      { key: "age", label: "Age at the end of the term", value: 65, unit: "years" },
    ],
    rules: [
      { id: "consent", name: "Consent to share", why: "The customer chooses which banks see the file.", test: (f) => (f.consent ? ["pass", "Consent given for 3 partner banks"] : ["fail", "No consent recorded"]) },
      { id: "dbr", name: "Debt burden ratio", why: "Central Bank limit on monthly repayments to income.", test: (f, l) => (Number(f.dbr) <= l.dbr ? ["pass", `${f.dbr}% of income`] : ["fail", `${f.dbr}% of income, over ${l.dbr}%`]) },
      { id: "ltv", name: "Finance to value", why: "Central Bank limit for a first home.", test: (f, l) => (Number(f.ltv) <= l.ltv ? ["pass", `${f.ltv}% of value`] : ["fail", `${f.ltv}% of value, over ${l.ltv}%`]) },
      { id: "income", name: "Income proof", why: "Salary from the payroll partner or six bank statements.", test: (f) => (f.salaried ? ["pass", "Salary proof from payroll"] : ["review", "Self-employed: bank statements reviewed by the bank"]) },
      { id: "age", name: "Age at the end of the term", why: "Bank policy for salaried customers.", test: (f, l) => (Number(f.endAge) <= l.age ? ["pass", `${f.endAge} at the end`] : ["fail", `${f.endAge} at the end, over ${l.age}`]) },
    ],
    presets: [
      { key: "ok", label: "Within limits", sub: "Aisha, salaried, first home", facts: { consent: true, dbr: 38, ltv: 80, salaried: true, endAge: 58 } },
      { key: "dbr", label: "Debt burden too high", sub: "Repayments at 58% of income", facts: { consent: true, dbr: 58, ltv: 75, salaried: true, endAge: 55 } },
      { key: "self", label: "Self-employed", sub: "Business owner, bank statements", facts: { consent: true, dbr: 41, ltv: 70, salaried: false, endAge: 61 } },
    ],
  },
  member: {
    key: "member", name: "Sharing proofs with partners", sub: "Checked each time a member shares a proof",
    limits: [
      { key: "keep", label: "Keep each share record for", value: 365, unit: "days" },
      { key: "age", label: "Oldest proof a partner may accept", value: 90, unit: "days" },
    ],
    rules: [
      { id: "partner", name: "Partner approved", why: "Only approved partners may ask for proofs.", test: (f) => (f.approved ? ["pass", `${f.partner} is approved`] : ["fail", `${f.partner} is not an approved partner`]) },
      { id: "consent", name: "Member consent", why: "The member approves each share in the app.", test: (f) => (f.consent ? ["pass", "Approved in the app"] : ["fail", "Not approved by the member"]) },
      { id: "min", name: "Answer only, no document", why: "Partners get a yes or no, never the document.", test: (f) => (f.doc ? ["fail", "Partner asked for the document itself"] : ["pass", "Answer only"]) },
      { id: "age", name: "Proof is recent", why: "Old proofs are checked again with the source.", test: (f, l) => (Number(f.days) <= l.age ? ["pass", `${f.days} days old`] : ["review", `${f.days} days old: refresh with the source`]) },
    ],
    presets: [
      { key: "ok", label: "Resident proof to a bank", sub: "Member shares \"UAE resident\" with a partner bank", facts: { partner: "Dubai Islamic Bank", approved: true, consent: true, days: 12 } },
      { key: "unknown", label: "Unknown partner", sub: "A company outside the programme asks", facts: { partner: "QuickRent LLC", approved: false, consent: true, days: 12 } },
      { key: "doc", label: "Document requested", sub: "Partner asks for the Emirates ID image", facts: { partner: "Bayzat", approved: true, consent: true, doc: true, days: 30 } },
    ],
  },
  aml: {
    key: "aml", name: "Transaction monitoring", sub: "Checked on money in and out across every business",
    limits: [
      { key: "cash", label: "Report cash deposits from", value: 55_000, unit: "AED" },
      { key: "velocity", label: "Deposits in one day before review", value: 5, unit: "count" },
    ],
    rules: [
      { id: "cash", name: "Cash threshold", why: "Reported to the FIU through goAML.", test: (f, l) => (Number(f.cash) < l.cash ? ["pass", `${aed(Number(f.cash))} in cash`] : ["review", `${aed(Number(f.cash))} in cash: file a report`]) },
      { id: "velocity", name: "Deposit pattern", why: "Many small deposits in a day.", test: (f, l) => (Number(f.count) <= l.velocity ? ["pass", `${f.count} deposits today`] : ["review", `${f.count} deposits today`]) },
      { id: "source", name: "Source of funds", why: "Asked for larger amounts.", test: (f) => (f.source ? ["pass", "Salary account at a UAE bank"] : ["review", "Ask for source of funds"]) },
    ],
    presets: [
      { key: "ok", label: "Salary transfer", sub: "AED 18,000 from a UAE bank", facts: { cash: 0, count: 1, source: true } },
      { key: "cash", label: "Cash deposit", sub: "AED 60,000 in cash", facts: { cash: 60_000, count: 1, source: false } },
      { key: "many", label: "Many deposits", sub: "Seven deposits in one day", facts: { cash: 0, count: 7, source: true } },
    ],
  },
};
