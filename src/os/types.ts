/** Amlak OS domain model. One record per thing, shared by every stakeholder view. */

export type ID = string;
export type ISODate = string;

/** The six companies of the group: the shared OS and five operating businesses. */
export type Business = "os" | "portal" | "financing" | "tokenization" | "investment" | "liquidity";

export type OrgKind =
  | "amlak" | "bank" | "developer" | "brokerage" | "valuer" | "trustee" | "pm" | "insurer" | "issuer"
  | "custodian" | "fundadmin" | "payments" | "telco" | "utility" | "employer" | "regulator" | "government"
  | "data" | "sharia" | "investor" | "kyc" | "contractor" | "media";

export type Connection = "live" | "sandbox" | "onboarding" | "invited";

export interface Org {
  id: ID;
  name: string;
  short?: string;
  logo?: string;
  /** Monogram colour when no logo file is used. */
  color?: string;
  kind: OrgKind;
  what: string;
  licence?: string;
  site?: string;
  connected: Connection;
  since?: ISODate;
  services?: string[];
  /** Share of Amlak OS fees on business this partner brings or serves, as a fraction. */
  revShare?: number;
  city?: string;
}

export type KycState = "verified" | "pending" | "review" | "none";

export interface Person {
  id: ID;
  name: string;
  avatar?: string;
  orgId?: ID;
  title: string;
  email: string;
  phone?: string;
  residency?: "resident" | "overseas";
  nationality?: string;
  city?: string;
  kyc: KycState;
  uaePass?: boolean;
  risk?: "low" | "medium" | "high";
  joined: ISODate;
  /** Verified monthly income band in AED, from consented bank or payroll data. */
  income?: number;
  segment?: "Buyer" | "Tenant" | "Landlord" | "Investor" | "Professional" | "Staff";
}

export type PropertyType = "Apartment" | "Villa" | "Townhouse" | "Penthouse" | "Office";

export interface Property {
  id: ID;
  title: string;
  community: string;
  building: string;
  type: PropertyType;
  beds: number;
  baths: number;
  area: number;
  value: number;
  rent: number;
  serviceCharge: number;
  status: "Ready" | "Off-plan";
  handover?: string;
  developerId?: ID;
  ownerId?: ID;
  images: string[];
  titleDeed: string;
  makani: string;
  floor?: number;
  view?: string;
  furnished?: boolean;
  amenities: string[];
  built?: number;
  /** Position on the community map, 0 to 100. */
  x: number;
  y: number;
}

export type ListingStatus = "checks" | "live" | "offer" | "closed" | "rejected" | "draft";

export interface Listing {
  id: ID;
  propertyId: ID;
  purpose: "sale" | "rent";
  price: number;
  agentId: ID;
  agencyId: ID;
  status: ListingStatus;
  permit: string;
  createdAt: ISODate;
  views: number;
  saves: number;
  leads: number;
  checks: { licence: boolean; permit: boolean; title: boolean; media: boolean };
  featured?: boolean;
  tour3d?: boolean;
  exclusive?: boolean;
  flag?: string;
}

export type LeadStage = "new" | "contacted" | "viewing" | "offer" | "won" | "lost";

export interface Lead {
  id: ID;
  listingId: ID;
  personId: ID;
  agentId: ID;
  stage: LeadStage;
  source: "Amlak app" | "Developer" | "Referral" | "Walk in";
  createdAt: ISODate;
  respondedMins?: number;
  viewingAt?: ISODate;
  budgetProof?: boolean;
  financeReady?: boolean;
  note?: string;
  /** Set when a brokerage supervisor moves the lead to another agent. */
  reassignedFrom?: ID;
}

/** Who may act on a journey step. Each stakeholder role holds one or more of these. */
export type Actor =
  | "customer" | "landlord" | "agent" | "os" | "bank" | "valuer" | "trustee" | "dld" | "developer" | "issuer"
  | "compliance" | "sharia" | "financing" | "tokenization" | "fundmgr" | "fundadmin" | "pm" | "employer"
  | "takaful" | "escrow" | "telco" | "liquidity" | "investor" | "vara" | "treasury" | "supplier" | "consultant"
  | "portal";

export type ConnectorId =
  | "uaepass" | "rest" | "trakheesi" | "ejari" | "oqood" | "mollak" | "vara" | "altareq" | "aani" | "aecb"
  | "icp" | "wps" | "dewa" | "xrpl" | "goaml" | "worldcheck";

export interface StepDef {
  key: string;
  label: string;
  actor: Actor;
  /** Completes on its own after a short system delay. */
  auto?: boolean;
  connector?: ConnectorId;
  action?: string;
  rule: string;
}

export type JourneyId =
  | "buy" | "rent" | "list" | "homefin" | "rentfin" | "offplan" | "tokenize" | "invest" | "resale"
  | "fund" | "devfin" | "supplier" | "plug" | "movein";

export interface JourneyDef {
  id: JourneyId;
  name: string;
  business: Business;
  icon: string;
  who: string;
  steps: StepDef[];
}

export type StepStatus = "done" | "active" | "waiting" | "skipped";

export interface CaseStep {
  key: string;
  status: StepStatus;
  at?: ISODate;
  by?: ID;
  note?: string;
}

export type PartyRole =
  | "customer" | "landlord" | "agent" | "agency" | "bank" | "valuer" | "trustee" | "developer" | "issuer"
  | "pm" | "takaful" | "employer" | "escrow" | "telco" | "supplier" | "fundmgr" | "fundadmin" | "investor" | "consultant";

export interface FinanceOffer {
  bankId: ID;
  product: string;
  rate: number;
  fixedYears: number;
  fee: number;
  monthly: number;
  status: "requested" | "offered" | "declined" | "accepted" | "lapsed";
  note?: string;
}

export interface Case {
  id: ID;
  ref: string;
  journey: JourneyId;
  title: string;
  status: "active" | "done" | "stopped";
  steps: CaseStep[];
  parties: Partial<Record<PartyRole, ID>>;
  propertyId?: ID;
  amount?: number;
  createdAt: ISODate;
  updatedAt: ISODate;
  finance?: {
    product: string;
    amount: number;
    price: number;
    tenorYears: number;
    income: number;
    offers: FinanceOffer[];
  };
  data?: Record<string, string | number | boolean>;
}

export type TokenStatus = "Submitted" | "Due diligence" | "Approved" | "Offer open" | "Funded" | "Live";

export interface TokenAsset {
  id: ID;
  propertyId: ID;
  name: string;
  symbol: string;
  supply: number;
  price: number;
  sold: number;
  investors: number;
  status: TokenStatus;
  grossYield: number;
  netYield: number;
  appreciation: number;
  minInvest: number;
  maxShare: number;
  issuerId: ID;
  managerId: ID;
  sponsorId?: ID;
  address: string;
  dldCertificate?: string;
  opensAt?: ISODate;
  closesAt?: ISODate;
  lastPrice: number;
  history: number[];
  distributions: { date: ISODate; perToken: number }[];
  residentsOnly: boolean;
  /** Issuance checks completed, keyed by check, with the time each was cleared. */
  checks?: Record<string, ISODate>;
  /** Template the asset was set up from. */
  template?: string;
}

export interface Holding {
  personId: ID;
  assetId: ID;
  kind: "token" | "fund";
  units: number;
  cost: number;
}

export interface Order {
  id: ID;
  ref: string;
  personId: ID;
  assetId: ID;
  kind: "subscribe" | "buy" | "sell" | "redeem";
  venue: "primary" | "secondary" | "fund";
  units: number;
  price: number;
  amount: number;
  fee: number;
  status: "open" | "pending" | "filled" | "settled" | "cancelled";
  at: ISODate;
  counterparty?: ID;
}

export interface Fund {
  id: ID;
  name: string;
  short: string;
  strategy: string;
  nav: number;
  navDate: ISODate;
  units: number;
  mgmtFee: number;
  perfFee: number;
  hurdle: number;
  minInvest: number;
  dealing: string;
  eligibility: string;
  distYield: number;
  ytd: number;
  inception: ISODate;
  adminId: ID;
  custodianId: ID;
  shariaBoard: string;
  holdings: { name: string; kind: string; weight: number }[];
  history: number[];
  openToOverseas: boolean;
  image: string;
}

export interface Tranche {
  name: string;
  size: number;
  profit: number;
  investorId?: ID;
  status: "open" | "committed" | "funded";
}

export interface Pool {
  id: ID;
  name: string;
  product: string;
  structure: string;
  target: number;
  financed: number;
  accounts: number;
  wal: number;
  arrears: number;
  status: "Building" | "Committed" | "Funded" | "Servicing";
  tranches: Tranche[];
  shariaApproved: boolean;
}

export interface LedgerEntry {
  id: ID;
  at: ISODate;
  from: string;
  to: string;
  amount: number;
  rail: "Aani" | "Card" | "Bank transfer" | "XRP Ledger" | "Internal" | "Escrow" | "Direct debit" | "WPS";
  ref: string;
  memo: string;
  business: Business;
  status: "settled" | "pending";
}

export interface Consent {
  id: ID;
  personId: ID;
  orgId: ID;
  purpose: string;
  data: string;
  grantedAt: ISODate;
  expiresAt: ISODate;
  status: "active" | "revoked" | "used";
  proof?: boolean;
}

export type RoleKey = string;

export interface Approval {
  id: ID;
  kind: string;
  title: string;
  detail: string;
  business: Business;
  ref: string;
  makerId: ID;
  checker: RoleKey[];
  status: "pending" | "approved" | "rejected";
  createdAt: ISODate;
  decidedAt?: ISODate;
  decidedBy?: ID;
  amount?: number;
  link?: string;
  caseId?: ID;
}

export interface ConnectorState {
  id: ConnectorId;
  name: string;
  orgId: ID;
  purpose: string;
  status: "live" | "degraded" | "sandbox";
  latency: number;
  calls: number;
  success: number;
  since: ISODate;
  usedBy: Business[];
}

export interface AppEvent {
  id: ID;
  at: ISODate;
  title: string;
  detail: string;
  tone: "success" | "info" | "warning";
  actors: Actor[];
  link?: string;
  business: Business;
}

export interface Tenancy {
  id: ID;
  propertyId: ID;
  tenantId: ID;
  landlordId: ID;
  rent: number;
  start: ISODate;
  end: ISODate;
  ejari: string;
  plan: "Monthly" | "4 cheques" | "1 cheque";
  managerId?: ID;
  funderId?: ID;
  status: "active" | "renewal" | "ended";
  paid: number;
}

export interface Ticket {
  id: ID;
  propertyId: ID;
  personId: ID;
  title: string;
  category: string;
  status: "open" | "scheduled" | "done";
  at: ISODate;
  vendor?: string;
}

export interface Project {
  id: ID;
  developerId: ID;
  name: string;
  community: string;
  units: number;
  sold: number;
  reserved: number;
  priceFrom: number;
  launch: ISODate;
  handover: string;
  escrowBankId: ID;
  escrowBalance: number;
  progress: number;
  plan: string;
  image: string;
  milestones: { name: string; pct: number; certified: boolean; released: number }[];
  tokenized?: boolean;
}

export interface SupplierOrder {
  id: ID;
  projectId: ID;
  supplierId: ID;
  item: string;
  amount: number;
  stage: string;
  status: "ordered" | "delivered" | "confirmed" | "paid early" | "paid";
  at: ISODate;
  funderId?: ID;
}

export interface Invoice {
  id: ID;
  orgId: ID;
  period: string;
  item: string;
  amount: number;
  status: "paid" | "due";
}

/* ------------------------- Accounts, KYC and chat (v3) ------------------------- */

export type Ccy = "AED" | "USD" | "EUR" | "GBP" | "SAR";

/** A customer account opened in the Amlak app with an email code. */
export interface Account {
  personId: ID;
  email: string;
  createdAt: ISODate;
  lastSignIn: ISODate;
  country: string;
}

export type KycStatus = "draft" | "submitted" | "review" | "info" | "approved" | "rejected";

/** The customer's onboarding file: what they declared, what the checks returned, and the decision. */
export interface KycFile {
  personId: ID;
  status: KycStatus;
  steps: string[];
  country?: string;
  residency?: "resident" | "overseas";
  firstName?: string;
  lastName?: string;
  dob?: string;
  nationality?: string;
  phone?: string;
  idType?: string;
  idNumber?: string;
  idExpiry?: string;
  digitalId?: string;
  docScore?: number;
  liveness?: number;
  address?: string;
  city?: string;
  postcode?: string;
  addressDoc?: string;
  taxCountry?: string;
  taxId?: string;
  usPerson?: boolean;
  employment?: string;
  employer?: string;
  income?: string;
  sourceOfFunds?: string[];
  plannedAmount?: string;
  experience?: string;
  objective?: string;
  classification?: "retail" | "professional";
  pep?: boolean;
  screening?: "clear" | "match" | "pending";
  risk?: "low" | "medium" | "high";
  submittedAt?: ISODate;
  decidedAt?: ISODate;
  decidedBy?: ID;
  note?: string;
}

export interface Chat {
  id: ID;
  kind: "agent" | "support" | "deal";
  title: string;
  members: ID[];
  listingId?: ID;
  caseId?: ID;
  createdAt: ISODate;
}

export interface Message {
  id: ID;
  chatId: ID;
  from: ID;
  text: string;
  at: ISODate;
  kind?: "text" | "file" | "system" | "image" | "voice" | "call";
  file?: { name: string; size: string };
  /** Image or voice note as a data address, kept with the message so it travels between tabs and devices. */
  media?: string;
  /** Voice note length in seconds, with a waveform of 32 bars from 0 to 1. */
  duration?: number;
  wave?: number[];
  replyTo?: ID;
  call?: { video: boolean; secs: number; missed?: boolean; ai?: boolean };
  icon?: string;
  reactions?: Record<string, ID[]>;
  readBy: ID[];
}

export interface PayMethod {
  id: ID;
  kind: "card" | "bank" | "applepay" | "googlepay";
  label: string;
  detail: string;
  brand?: "visa" | "mastercard" | "amex";
  ccy?: Ccy;
}

/** A financing product Amlak arranges, with the partner banks that fund it. */
export interface FinProduct {
  id: ID;
  name: string;
  structure: "Ijara" | "Diminishing musharaka" | "Murabaha" | "Istisna'a" | "Ijara rent plan" | "Conventional mortgage";
  for: string;
  banks: ID[];
  rateFrom: number;
  maxLtv: number;
  maxDbr: number;
  tenorMax: number;
  feePct: number;
  status: "live" | "paused" | "draft";
  volume: number;
}

export interface IntegrationState { status: "live" | "sandbox" | "off" | "degraded"; since?: ISODate; key?: string; webhook?: string }

/** A notification for one person, raised by the platform when something on their account changes. */
export interface Notice {
  id: ID;
  personId: ID;
  at: ISODate;
  /** action: the customer has a step to take. update: progress on something of theirs. info: good to know. */
  priority: "action" | "update" | "info";
  kind: "deal" | "offer" | "money" | "payout" | "verify" | "message" | "welcome";
  title: string;
  body: string;
  /** What it belongs to (a deal, the wallet), so the inbox can group. */
  thread: string;
  link: [string, string?];
  read?: boolean;
  /** Raised by the customer's own action: listed, never shown as a banner. */
  quiet?: boolean;
}
