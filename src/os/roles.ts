import type { Actor } from "./types";

export type AppKind = "consumer" | "workspace";
export type GroupKey = "amlak" | "customers" | "market" | "developers" | "finance" | "capital" | "partners" | "government";

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  /** Counter shown beside the item. */
  badge?: "tasks" | "approvals" | "leads" | "reviews" | "inbox" | "kyc";
  section?: string;
}

export interface RoleDef {
  key: string;
  group: GroupKey;
  label: string;
  sub: string;
  personId: string;
  app: AppKind;
  /** Product name on the workspace header. */
  product: string;
  actors: Actor[];
  /** May act on every step and approval: the platform administrator. */
  all?: boolean;
  /** Not listed in the view picker: the account a person opens in the Amlak app. */
  hidden?: boolean;
  nav: NavItem[];
}

export const GROUPS: { key: GroupKey; title: string; sub: string; icon: string }[] = [
  { key: "amlak", title: "Amlak OS team", sub: "Operator of the platform", icon: "layers" },
  { key: "customers", title: "Customers", sub: "Buyers, tenants, owners and investors", icon: "users" },
  { key: "market", title: "Property services", sub: "Brokers, valuers, trustees and managers", icon: "briefcase-business" },
  { key: "developers", title: "Developers and supply", sub: "Projects, escrow and suppliers", icon: "building-2" },
  { key: "finance", title: "Banks and insurers", sub: "Financing, takaful and escrow", icon: "landmark" },
  { key: "capital", title: "Capital markets", sub: "Issuer, fund administration and liquidity", icon: "coins" },
  { key: "partners", title: "Everyday partners", sub: "Telco and payroll on the OS", icon: "plug" },
  { key: "government", title: "Government and regulators", sub: "Supervisory access", icon: "shield-check" },
];

const CONSOLE_CORE: NavItem[] = [
  { id: "o.launch", label: "All ventures", icon: "layout-grid" },
  { id: "o.home", label: "Control centre", icon: "layout-dashboard" },
  { id: "o.approvals", label: "Approvals", icon: "inbox", badge: "approvals" },
  { id: "o.journeys", label: "Journeys", icon: "route", badge: "tasks" },
];
const CONSOLE_BUSINESS: NavItem[] = [
  { id: "o.portal", label: "Property portal", icon: "house", section: "Businesses" },
  { id: "o.financing", label: "Financing", icon: "landmark", section: "Businesses" },
  { id: "o.tokenization", label: "Tokenization", icon: "coins", section: "Businesses" },
  { id: "o.investment", label: "Funds", icon: "chart-pie", section: "Businesses" },
  { id: "o.liquidity", label: "Markets", icon: "candlestick-chart", section: "Businesses" },
  { id: "o.membership", label: "Membership", icon: "badge-check", section: "Businesses" },
  { id: "o.social", label: "Reels and community", icon: "clapperboard", section: "Businesses" },
];
const CONSOLE_CUSTOMERS: NavItem[] = [
  { id: "o.crm", label: "CRM", icon: "contact", section: "Customers" },
  { id: "o.kyc", label: "Verification", icon: "scan-face", badge: "kyc", section: "Customers" },
  { id: "o.care", label: "Amlak Care", icon: "message-circle", badge: "inbox", section: "Customers" },
  { id: "o.customers", label: "Accounts", icon: "users", section: "Customers" },
];
const CONSOLE_MONEY: NavItem[] = [
  { id: "o.payments", label: "Payments and treasury", icon: "credit-card", section: "Money" },
  { id: "o.ledger", label: "Ledger", icon: "book-open", section: "Money" },
];
const CONSOLE_CONTROL: NavItem[] = [
  { id: "o.compliance", label: "Compliance", icon: "shield-check", section: "Control" },
  { id: "o.rules", label: "Rules and limits", icon: "sliders-horizontal", section: "Control" },
  { id: "o.sharia", label: "Sharia", icon: "scale", section: "Control" },
  { id: "o.reports", label: "Reports", icon: "file-text", section: "Control" },
];
const CONSOLE_PLATFORM: NavItem[] = [
  { id: "o.partners", label: "Integrations", icon: "cable", section: "Platform" },
  { id: "o.apps", label: "App directory", icon: "layout-grid", section: "Platform" },
  { id: "o.access", label: "Team and access", icon: "key-round", section: "Platform" },
  { id: "o.activity", label: "Activity log", icon: "history", section: "Platform" },
];
/** Everything the Amlak team console shows, in order. */
export const TEAM_NAV: NavItem[] = [...CONSOLE_CORE, ...CONSOLE_BUSINESS, ...CONSOLE_CUSTOMERS, ...CONSOLE_MONEY, ...CONSOLE_CONTROL, ...CONSOLE_PLATFORM];
const pickNav = (ids: string[]) => TEAM_NAV.filter((n) => ids.includes(n.id));

const T = {
  home: { id: "c.home", label: "Home", icon: "house" },
  search: { id: "c.explore", label: "Search", icon: "search" },
  mortgage: { id: "c.finance", label: "Mortgage", icon: "landmark" },
  saved: { id: "c.saved", label: "Saved", icon: "heart" },
  account: { id: "c.profile", label: "Account", icon: "circle-user-round" },
  rent: { id: "c.rent", label: "My home", icon: "key-round" },
  owner: { id: "c.owner", label: "Properties", icon: "building-2" },
  invest: { id: "c.invest", label: "Invest", icon: "trending-up" },
  portfolio: { id: "c.portfolio", label: "Portfolio", icon: "chart-pie" },
  wallet: { id: "c.wallet", label: "Wallet", icon: "wallet" },
  reels: { id: "c.reels", label: "Reels", icon: "clapperboard" },
} satisfies Record<string, NavItem>;

/** One app for every customer: the same five tabs, with each person's own things on Home and in Account. */
const APP_NAV: NavItem[] = [T.home, { ...T.search, label: "Explore" }, T.reels, T.invest, T.account];

const PARTNER_TAIL: NavItem[] = [
  { id: "x.integration", label: "Connection", icon: "cable", section: "Amlak OS" },
  { id: "x.statements", label: "Statements", icon: "receipt", section: "Amlak OS" },
];

export const ROLES: RoleDef[] = [
  // Amlak OS team
  { key: "exec", group: "amlak", label: "Group executive", sub: "Every business at a glance, second approver", personId: "p_khalid", app: "workspace", product: "Amlak OS", actors: [], nav: pickNav(["o.launch", "o.home", "o.approvals", "o.journeys", "o.portal", "o.financing", "o.tokenization", "o.investment", "o.liquidity", "o.crm", "o.payments", "o.reports", "o.partners", "o.compliance", "o.activity"]) },
  { key: "osadmin", group: "amlak", label: "Platform administrator", sub: "Every area, step, approval and setting", personId: "p_rashid", app: "workspace", product: "Amlak OS", actors: [], all: true, nav: TEAM_NAV },
  { key: "portal", group: "amlak", label: "Portal operations", sub: "Listings, agencies and lead quality", personId: "p_layla", app: "workspace", product: "Amlak OS", actors: ["portal"], nav: pickNav(["o.home", "o.journeys", "o.approvals", "o.portal", "o.crm", "o.care", "o.customers", "o.activity"]) },
  { key: "financing", group: "amlak", label: "Financing desk", sub: "Applications, bank routing and pools", personId: "p_omarf", app: "workspace", product: "Amlak OS", actors: ["financing"], nav: pickNav(["o.home", "o.journeys", "o.approvals", "o.financing", "o.crm", "o.customers", "o.care", "o.reports"]) },
  { key: "tokenization", group: "amlak", label: "Tokenization desk", sub: "Asset pipeline, offers and register", personId: "p_hassan", app: "workspace", product: "Amlak OS", actors: ["tokenization"], nav: pickNav(["o.home", "o.journeys", "o.approvals", "o.tokenization", "o.liquidity", "o.reports"]) },
  { key: "fundmgr", group: "amlak", label: "Fund manager", sub: "Funds, NAV and distributions", personId: "p_victor", app: "workspace", product: "Amlak OS", actors: ["fundmgr"], nav: pickNav(["o.home", "o.approvals", "o.investment", "o.journeys", "o.reports"]) },
  { key: "liquidity", group: "amlak", label: "Markets and liquidity", sub: "Resale market, pools and providers", personId: "p_arjun", app: "workspace", product: "Amlak OS", actors: ["liquidity"], nav: pickNav(["o.home", "o.liquidity", "o.approvals", "o.tokenization", "o.payments"]) },
  { key: "compliance", group: "amlak", label: "Compliance and MLRO", sub: "KYC, screening, rules and reports", personId: "p_fatima", app: "workspace", product: "Amlak OS", actors: ["compliance"], nav: pickNav(["o.home", "o.approvals", "o.kyc", "o.care", "o.compliance", "o.reports", "o.journeys", "o.partners", "o.activity"]) },
  { key: "sharia", group: "amlak", label: "Sharia supervision", sub: "Product approvals and Sharia audit", personId: "p_tariq", app: "workspace", product: "Amlak OS", actors: ["sharia"], nav: pickNav(["o.home", "o.approvals", "o.journeys", "o.sharia", "o.reports"]) },
  { key: "treasury", group: "amlak", label: "Treasury", sub: "Payouts, escrow, settlement and pools", personId: "p_priya", app: "workspace", product: "Amlak OS", actors: ["treasury"], nav: pickNav(["o.home", "o.approvals", "o.payments", "o.ledger", "o.financing", "o.liquidity", "o.reports"]) },

  // Customers
  { key: "buyer", group: "customers", label: "Home buyer", sub: "Aisha, buying her first home with finance", personId: "p_aisha", app: "consumer", product: "Amlak", actors: ["customer"], nav: APP_NAV },
  { key: "tenant", group: "customers", label: "Tenant", sub: "Grace, renting in JVC with monthly rent", personId: "p_grace", app: "consumer", product: "Amlak", actors: ["customer"], nav: APP_NAV },
  { key: "landlord", group: "customers", label: "Property owner", sub: "Ahmed, renting, selling and tokenizing homes", personId: "p_ahmed", app: "consumer", product: "Amlak", actors: ["customer", "landlord"], nav: APP_NAV },
  { key: "investor", group: "customers", label: "Resident investor", sub: "Omar, holding property tokens and funds", personId: "p_omars", app: "consumer", product: "Amlak", actors: ["customer", "investor"], nav: APP_NAV },
  { key: "overseas", group: "customers", label: "Overseas investor", sub: "James in London, buying and investing remotely", personId: "p_james", app: "consumer", product: "Amlak", actors: ["customer", "investor"], nav: APP_NAV },

  { key: "member", group: "customers", label: "Amlak member", sub: "A new account opened in the Amlak app", personId: "p_james", app: "consumer", product: "Amlak", actors: ["customer", "investor"], hidden: true, nav: APP_NAV },

  // Property services
  { key: "agency", group: "market", label: "Agency manager", sub: "haus & haus: team, listings and billing", personId: "p_lucas", app: "workspace", product: "Amlak Pro", actors: ["agent"], nav: [
    { id: "p.home", label: "Overview", icon: "layout-dashboard" }, { id: "p.listings", label: "Listings", icon: "list-checks" }, { id: "p.leads", label: "Leads", icon: "users", badge: "leads" },
    { id: "p.deals", label: "Deals", icon: "handshake", badge: "tasks" }, { id: "p.oversight", label: "Oversight", icon: "shield-check" }, { id: "p.performance", label: "Performance", icon: "chart-column" }, { id: "p.team", label: "Team", icon: "users-round" }, { id: "p.billing", label: "Plan and billing", icon: "receipt" }] },
  { key: "agent", group: "market", label: "Property consultant", sub: "Zainab at haus & haus: leads, viewings, deals", personId: "p_zainab", app: "workspace", product: "Amlak Pro", actors: ["agent"], nav: [
    { id: "p.home", label: "Today", icon: "layout-dashboard" }, { id: "p.leads", label: "Leads", icon: "users", badge: "leads" }, { id: "p.viewings", label: "Viewings", icon: "calendar" },
    { id: "p.listings", label: "My listings", icon: "list-checks" }, { id: "p.deals", label: "Deals", icon: "handshake", badge: "tasks" }, { id: "p.performance", label: "Performance", icon: "chart-column" }] },
  { key: "valuer", group: "market", label: "Valuer", sub: "ValuStrat: valuation jobs for banks and tokens", personId: "p_marcus", app: "workspace", product: "Amlak Partner Hub", actors: ["valuer"], nav: [{ id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Valuation jobs", icon: "clipboard-check", badge: "tasks" }, ...PARTNER_TAIL] },
  { key: "trustee", group: "market", label: "Registration trustee", sub: "Conveyance.ae: transfers and registrations", personId: "p_leila", app: "workspace", product: "Amlak Partner Hub", actors: ["trustee"], nav: [{ id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Transfers", icon: "stamp", badge: "tasks" }, ...PARTNER_TAIL] },
  { key: "pm", group: "market", label: "Property manager", sub: "Kaizen AMS: rent, maintenance, token income", personId: "p_elena", app: "workspace", product: "Amlak Partner Hub", actors: ["pm"], nav: [
    { id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "m.portfolio", label: "Managed homes", icon: "building" }, { id: "m.collections", label: "Rent collection", icon: "wallet" },
    { id: "m.distributions", label: "Token income", icon: "coins" }, { id: "m.maintenance", label: "Maintenance", icon: "wrench" }, ...PARTNER_TAIL] },
  { key: "consultant", group: "market", label: "Project consultant", sub: "Turner & Townsend: stage certificates", personId: "p_daniel", app: "workspace", product: "Amlak Partner Hub", actors: ["consultant"], nav: [{ id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Certificates", icon: "clipboard-check", badge: "tasks" }, { id: "d.projects", label: "Projects", icon: "hard-hat" }, ...PARTNER_TAIL] },

  // Developers and supply
  { key: "developer", group: "developers", label: "Developer sales", sub: "Ellington: projects, Oqood, escrow, tokens", personId: "p_salma", app: "workspace", product: "Amlak for Developers", actors: ["developer", "landlord"], nav: [
    { id: "d.home", label: "Overview", icon: "layout-dashboard" }, { id: "d.projects", label: "Projects", icon: "hard-hat" }, { id: "d.sales", label: "Sales and Oqood", icon: "file-signature", badge: "tasks" },
    { id: "d.finance", label: "Construction finance", icon: "landmark" }, { id: "d.tokenize", label: "Tokenize", icon: "coins" }, { id: "d.brokers", label: "Broker channel", icon: "handshake" }] },
  { key: "supplier", group: "developers", label: "Supplier", sub: "Emirates Steel: orders and early payment", personId: "p_yousef", app: "workspace", product: "Amlak Partner Hub", actors: ["supplier"], nav: [{ id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Orders", icon: "truck", badge: "tasks" }, ...PARTNER_TAIL] },

  // Banks and insurers
  { key: "bank", group: "finance", label: "Partner bank", sub: "Dubai Islamic Bank: offers, funding, pools", personId: "p_sara", app: "workspace", product: "Amlak Partner Hub", actors: ["bank"], nav: [
    { id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "b.applications", label: "Applications", icon: "file-text", badge: "tasks" }, { id: "b.products", label: "Products on Amlak", icon: "list" }, { id: "b.pools", label: "Pools and commitments", icon: "layers" },
    { id: "b.book", label: "Financing book", icon: "book-open" }, ...PARTNER_TAIL] },
  { key: "takaful", group: "finance", label: "Takaful provider", sub: "Salama: property and family takaful", personId: "p_hana", app: "workspace", product: "Amlak Partner Hub", actors: ["takaful"], nav: [{ id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Cover requests", icon: "shield", badge: "tasks" }, ...PARTNER_TAIL] },
  { key: "escrow", group: "finance", label: "Escrow bank", sub: "Zand: escrow, client money, releases", personId: "p_david", app: "workspace", product: "Amlak Partner Hub", actors: ["escrow"], nav: [{ id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Release requests", icon: "vault", badge: "tasks" }, { id: "e.accounts", label: "Escrow accounts", icon: "landmark" }, ...PARTNER_TAIL] },

  // Capital markets
  { key: "issuer", group: "capital", label: "Token issuer", sub: "Ctrl Alt: minting, custody, DLD sync", personId: "p_mei", app: "workspace", product: "Amlak Partner Hub", actors: ["issuer"], nav: [{ id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Issuance queue", icon: "coins", badge: "tasks" }, { id: "i.register", label: "Token register", icon: "table" }, ...PARTNER_TAIL] },
  { key: "fundadmin", group: "capital", label: "Fund administrator", sub: "Apex Group: NAV and transfer agency", personId: "p_sophie", app: "workspace", product: "Amlak Partner Hub", actors: ["fundadmin"], nav: [{ id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Dealing", icon: "clipboard-check", badge: "tasks" }, { id: "f.nav", label: "NAV", icon: "chart-line" }, ...PARTNER_TAIL] },
  { key: "institution", group: "capital", label: "Family office", sub: "Al Noura FO: tokens, funds and pool tranches", personId: "p_noura", app: "workspace", product: "Amlak Institutional", actors: ["customer", "investor"], nav: [
    { id: "n.home", label: "Overview", icon: "layout-dashboard" }, { id: "n.pools", label: "Pool tranches", icon: "layers" }, { id: "c.invest", label: "Tokens and funds", icon: "trending-up" }, { id: "c.portfolio", label: "Holdings", icon: "chart-pie" }, { id: "c.wallet", label: "Cash", icon: "wallet" }] },
  { key: "lp", group: "capital", label: "Liquidity provider", sub: "Al Mal Capital: quotes in the resale market", personId: "p_rami", app: "workspace", product: "Amlak Institutional", actors: ["investor", "liquidity"], nav: [{ id: "l.home", label: "Market making", icon: "repeat" }, { id: "n.pools", label: "Pool tranches", icon: "layers" }, { id: "c.portfolio", label: "Inventory", icon: "chart-pie" }, ...PARTNER_TAIL] },

  // Everyday partners
  { key: "telco", group: "partners", label: "Telco", sub: "e&: Amlak in the e& app, rent on e& money, network checks, home internet", personId: "p_nadia", app: "workspace", product: "Amlak Partner Hub", actors: ["telco"], nav: [{ id: "t.home", label: "Overview", icon: "layout-dashboard" }, { id: "t.miniapp", label: "Amlak in the e& app", icon: "smartphone" }, { id: "t.rent", label: "Rent with e& money", icon: "wallet" }, { id: "t.checks", label: "Network checks", icon: "shield-check" }, { id: "x.tasks", label: "Installations", icon: "wifi", badge: "tasks" }, { id: "t.plans", label: "Move-in offers", icon: "gift" }, ...PARTNER_TAIL] },
  { key: "employer", group: "partners", label: "Payroll platform", sub: "Bayzat: salary proofs for employers", personId: "p_mariam", app: "workspace", product: "Amlak Partner Hub", actors: ["employer"], nav: [{ id: "x.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Salary proofs", icon: "badge-check", badge: "tasks" }, ...PARTNER_TAIL] },

  // Government and regulators
  { key: "dld", group: "government", label: "Dubai Land Department", sub: "Registrations, permits and token register", personId: "p_saeed", app: "workspace", product: "Supervisory access", actors: ["dld"], nav: [{ id: "g.home", label: "Overview", icon: "layout-dashboard" }, { id: "x.tasks", label: "Certificates", icon: "stamp", badge: "tasks" }, { id: "g.register", label: "Token register", icon: "table" }, { id: "g.permits", label: "Listings and permits", icon: "badge-check" }, { id: "g.reports", label: "Reports", icon: "file-text" }] },
  { key: "vara", group: "government", label: "VARA", sub: "Token issuance and resale market oversight", personId: "p_reem", app: "workspace", product: "Supervisory access", actors: ["vara"], nav: [{ id: "g.home", label: "Overview", icon: "layout-dashboard" }, { id: "g.register", label: "Token register", icon: "table" }, { id: "g.market", label: "Resale market", icon: "repeat" }, { id: "g.reports", label: "Reports", icon: "file-text" }] },
  { key: "cbuae", group: "government", label: "Central Bank of the UAE", sub: "Financing, consumer protection, Open Finance", personId: "p_faisal", app: "workspace", product: "Supervisory access", actors: [], nav: [{ id: "g.home", label: "Overview", icon: "layout-dashboard" }, { id: "g.financing", label: "Financing", icon: "landmark" }, { id: "g.consents", label: "Open Finance consents", icon: "shield-check" }, { id: "g.reports", label: "Reports", icon: "file-text" }] },
];

export const roleByKey = (k: string) => ROLES.find((r) => r.key === k) ?? ROLES[1];
export const DEFAULT_ROLE = "buyer";

/** Which role should act on a step, for the "open as" hand-over. */
export const ACTOR_ROLE: Partial<Record<Actor, string>> = {
  customer: "buyer", landlord: "landlord", agent: "agent", bank: "bank", valuer: "valuer", trustee: "trustee", dld: "dld", developer: "developer",
  issuer: "issuer", compliance: "compliance", sharia: "sharia", financing: "financing", tokenization: "tokenization", fundmgr: "fundmgr",
  fundadmin: "fundadmin", pm: "pm", employer: "employer", takaful: "takaful", escrow: "escrow", telco: "telco", liquidity: "liquidity",
  investor: "investor", vara: "vara", treasury: "treasury", supplier: "supplier", consultant: "consultant", portal: "portal",
};

/** Detail screens open from any role that can see the record; list screens follow the role's navigation. */
const DETAIL = new Set(["case", "property", "c.property", "c.asset", "c.fund", "b.file"]);
export function canOpen(role: { all?: boolean; app: string; nav: { id: string }[] }, screen: string): boolean {
  if (!screen) return false;
  if (role.all || DETAIL.has(screen)) return true;
  if (role.app === "consumer" && screen.startsWith("c.")) return true;
  return role.nav.some((n) => n.id === screen);
}
