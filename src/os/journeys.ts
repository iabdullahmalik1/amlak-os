import type { ConnectorId, JourneyDef, JourneyId } from "./types";

/**
 * Every deal on Amlak OS runs as a journey: ordered steps, each owned by one party, each with the rule
 * that governs it. A step owned by Amlak OS or a registry runs on its own; every other step waits in
 * that party's queue. The same record moves across every stakeholder view.
 */
export const JOURNEYS: Record<JourneyId, JourneyDef> = {
  buy: {
    id: "buy", name: "Buy a home", business: "portal", icon: "house", who: "Buyer",
    steps: [
      { key: "shortlist", label: "Shortlists a verified home", actor: "customer", connector: "trakheesi", rule: "Every listing carries a valid Trakheesi permit." },
      { key: "budget", label: "Proves the budget once", actor: "customer", connector: "altareq", action: "Share budget proof", rule: "Statements stay with the bank. Only the proof is shared, with consent." },
      { key: "viewing", label: "Viewing confirmed", actor: "agent", action: "Confirm viewing", rule: "One thread for buyer, agent and owner." },
      { key: "offer", label: "Signs the offer and Form F", actor: "customer", connector: "uaepass", action: "Sign with UAE Pass", rule: "Signed with national identity. The 10% deposit is held by the agency in trust." },
      { key: "accept", label: "Seller countersigns", actor: "landlord", connector: "uaepass", action: "Countersign Form F", rule: "Nothing binds until both sides sign." },
      { key: "noc", label: "Developer NOC issued", actor: "os", auto: true, connector: "mollak", rule: "Service charges must be clear in Mollak before the NOC." },
      { key: "funds", label: "Payment ready", actor: "customer", action: "Confirm payment method", rule: "Manager's cheques or finance offer letter confirmed before the trustee booking." },
      { key: "transfer", label: "Transfer booked at the trustee office", actor: "trustee", connector: "rest", action: "Complete transfer", rule: "4% DLD fee, trustee fee AED 4,000 plus VAT, title deed AED 250." },
      { key: "title", label: "DLD issues the title deed", actor: "dld", auto: true, connector: "rest", rule: "DLD title stays the record of ownership." },
    ],
  },
  rent: {
    id: "rent", name: "Rent a home", business: "portal", icon: "key-round", who: "Tenant",
    steps: [
      { key: "find", label: "Finds a verified rental", actor: "customer", connector: "trakheesi", rule: "Every listing carries a valid permit." },
      { key: "income", label: "Proves income privately", actor: "customer", connector: "wps", action: "Share income proof", rule: "Payslips stay with the employer. A proof of salary band is shared." },
      { key: "accept", label: "Landlord accepts the tenant", actor: "landlord", action: "Accept tenant", rule: "Landlord sees the proof, never the payslips." },
      { key: "sign", label: "Signs the tenancy contract", actor: "customer", connector: "uaepass", action: "Sign with UAE Pass", rule: "Unified tenancy contract, signed digitally by both parties." },
      { key: "ejari", label: "Lease registered in Ejari", actor: "dld", auto: true, connector: "ejari", rule: "Registered the same day. Fee AED 177.75 online." },
      { key: "pay", label: "First rent collected", actor: "os", auto: true, connector: "aani", rule: "Monthly plan or cheques, as chosen by the tenant." },
      { key: "movein", label: "DEWA and internet connected", actor: "os", auto: true, connector: "dewa", rule: "Move-in services booked with the tenant's consent." },
    ],
  },
  list: {
    id: "list", name: "List a property", business: "portal", icon: "list-checks", who: "Agent",
    steps: [
      { key: "submit", label: "Agent submits the listing", actor: "agent", rule: "Source and submitter identified." },
      { key: "licence", label: "Broker licence and owner authority checked", actor: "os", auto: true, connector: "rest", rule: "An expired licence blocks publishing." },
      { key: "permit", label: "Trakheesi permit and unit validated", actor: "os", auto: true, connector: "trakheesi", rule: "Duplicates and mismatches go to review." },
      { key: "review", label: "Portal team reviews flagged items", actor: "portal", action: "Approve listing", rule: "Photos must match the unit. No price bait." },
      { key: "live", label: "Published with the verified badge", actor: "os", auto: true, rule: "Leads routed to the listing agent with response time tracked." },
    ],
  },
  homefin: {
    id: "homefin", name: "Home finance", business: "financing", icon: "landmark", who: "Buyer",
    steps: [
      { key: "request", label: "Requests finance", actor: "customer", rule: "Indicative answer only. Never an approval." },
      { key: "consent", label: "Applies once and gives consent", actor: "customer", connector: "uaepass", action: "Give consent", rule: "Consent recorded by purpose and expiry." },
      { key: "screen", label: "Identity, sanctions and bureau checks", actor: "os", auto: true, connector: "aecb", rule: "Unresolved cases go to a person." },
      { key: "income", label: "Income proven through Open Finance", actor: "os", auto: true, connector: "altareq", rule: "Source and date of each proof checked." },
      { key: "route", label: "Application routed to partner banks", actor: "financing", action: "Route to banks", rule: "The customer sees every offer. Amlak is paid the same by each bank." },
      { key: "offers", label: "Banks return offers", actor: "bank", action: "Issue offer", rule: "Rates quoted as profit rate, fixed period and fee." },
      { key: "choose", label: "Customer chooses an offer", actor: "customer", action: "Accept offer", rule: "Offers are compared on total cost over the term, fees included." },
      { key: "valuation", label: "Home valued, title checked", actor: "valuer", connector: "rest", action: "Submit valuation", rule: "Valuer from the bank's panel. Stale valuations are escalated." },
      { key: "approval", label: "Final approval and offer letter", actor: "bank", action: "Issue final offer", rule: "The bank decides and is financier of record." },
      { key: "takaful", label: "Property and life takaful bound", actor: "takaful", action: "Bind cover", rule: "Cover starts on the date of release." },
      { key: "register", label: "Financing registered with DLD, funds released", actor: "trustee", connector: "rest", action: "Register and release", rule: "0.25% of the amount plus AED 290. Maker and checker before money moves." },
      { key: "service", label: "Servicing starts", actor: "os", auto: true, connector: "aani", rule: "Instalments collected by direct debit. Hardship rules apply to arrears." },
    ],
  },
  rentfin: {
    id: "rentfin", name: "Monthly rent", business: "financing", icon: "calendar-check", who: "Tenant",
    steps: [
      { key: "choose", label: "Chooses monthly rent at the lease step", actor: "customer", rule: "Offered beside cheques, never as the default." },
      { key: "salary", label: "Employer confirms salary", actor: "employer", connector: "wps", action: "Confirm salary", rule: "Payslips stay private. A salary band is confirmed." },
      { key: "approve", label: "Ijara plan approved", actor: "financing", action: "Approve plan", rule: "Structured as an Ijara of the lease. Approved product terms only." },
      { key: "fund", label: "Funding partner pays the landlord for the year", actor: "bank", action: "Release funds", rule: "The partner carries the funding." },
      { key: "collect", label: "Monthly payments run", actor: "os", auto: true, connector: "aani", rule: "On-time history builds a credit profile, shared only with consent." },
    ],
  },
  offplan: {
    id: "offplan", name: "Off-plan purchase", business: "portal", icon: "building-2", who: "Buyer",
    steps: [
      { key: "reserve", label: "Reserves the unit and signs the SPA", actor: "customer", connector: "uaepass", rule: "Signed with national identity." },
      { key: "deposit", label: "Deposit paid into the project escrow", actor: "os", auto: true, connector: "aani", rule: "Paid only into the RERA escrow account of the project." },
      { key: "oqood", label: "Sale registered in Oqood", actor: "developer", connector: "oqood", action: "Register in Oqood", rule: "Registered against the project; 4% DLD fee." },
      { key: "confirm", label: "DLD confirms the interim registration", actor: "dld", auto: true, connector: "oqood", rule: "Oqood converts to a title deed at handover." },
      { key: "plan", label: "Payment plan active", actor: "os", auto: true, connector: "aani", rule: "Instalments released to the developer only on certified stages." },
    ],
  },
  tokenize: {
    id: "tokenize", name: "Tokenize a property", business: "tokenization", icon: "coins", who: "Owner",
    steps: [
      { key: "submit", label: "Owner submits the property and title", actor: "landlord", rule: "Required documents complete before review." },
      { key: "kyb", label: "Owner and beneficial owners verified", actor: "os", auto: true, connector: "worldcheck", rule: "Unresolved checks stop the offer." },
      { key: "valuation", label: "Independent valuation", actor: "valuer", connector: "rest", action: "Submit valuation", rule: "RICS valuer from the DLD register." },
      { key: "terms", label: "Token terms, fees and transfer rules set", actor: "tokenization", action: "Approve terms", rule: "Terms versioned. No buyer above 20% of any property." },
      { key: "manage", label: "Property manager signs the management agreement", actor: "pm", action: "Sign agreement", rule: "Rent collection, upkeep and the reserve set before the offer opens." },
      { key: "sharia", label: "Sharia review of the structure", actor: "sharia", action: "Approve structure", rule: "Holders own a share of the property itself, with rent shared pro rata." },
      { key: "compliance", label: "Offer document approved", actor: "compliance", action: "Approve offer", rule: "Published only after every check." },
      { key: "mint", label: "Licensed issuer mints the tokens", actor: "issuer", connector: "xrpl", action: "Mint tokens", rule: "Minted once, within the approved supply. Custody with Ripple Custody." },
      { key: "certificate", label: "DLD records the token certificate", actor: "dld", connector: "rest", action: "Record certificate", rule: "Register, ledger and DLD agree before the offer opens." },
      { key: "open", label: "Offer opens to eligible investors", actor: "os", auto: true, rule: "UAE residents with Emirates ID. From AED 2,000." },
    ],
  },
  invest: {
    id: "invest", name: "Invest in a property", business: "tokenization", icon: "trending-up", who: "Investor",
    steps: [
      { key: "order", label: "Places the order", actor: "customer", connector: "uaepass", rule: "Verified once, reused for every order." },
      { key: "eligibility", label: "Eligibility and limits checked", actor: "os", auto: true, rule: "Residents only for DLD tokens; 20% cap per property." },
      { key: "cash", label: "Cash held in escrow until issue", actor: "os", auto: true, connector: "aani", rule: "Cash held by Zand as escrow bank. Refunded if the offer does not close." },
      { key: "allocate", label: "Tokens placed in the investor wallet", actor: "os", auto: true, connector: "xrpl", rule: "Matched to the DLD record." },
      { key: "reconcile", label: "Register, ledger and DLD reconciled", actor: "os", auto: true, connector: "rest", rule: "Three-way reconciliation every day." },
    ],
  },
  resale: {
    id: "resale", name: "Resell tokens", business: "liquidity", icon: "repeat", who: "Investor",
    steps: [
      { key: "list", label: "Lists tokens for sale", actor: "customer", rule: "Price inside the daily band set by the market." },
      { key: "match", label: "Matched with a buyer or the liquidity pool", actor: "os", auto: true, rule: "Best price first; liquidity providers quote inside the band." },
      { key: "rules", label: "Transfer rules applied", actor: "os", auto: true, rule: "Buyer eligibility and the 20% cap checked again." },
      { key: "settle", label: "Settled and DLD updated", actor: "os", auto: true, connector: "xrpl", rule: "Cash and tokens move together. No double execution." },
    ],
  },
  fund: {
    id: "fund", name: "Subscribe to a fund", business: "investment", icon: "chart-pie", who: "Investor",
    steps: [
      { key: "subscribe", label: "Subscribes", actor: "customer", connector: "uaepass", rule: "Disclosure version recorded." },
      { key: "checks", label: "Cut-off and minimum applied", actor: "os", auto: true, rule: "Orders after cut-off deal at the next NAV." },
      { key: "allot", label: "Units allotted at NAV", actor: "fundadmin", action: "Allot units", rule: "Register matches cash before allotment." },
      { key: "register", label: "Register updated, statement sent", actor: "os", auto: true, rule: "Statement issued in the investor's inbox." },
    ],
  },
  devfin: {
    id: "devfin", name: "Construction finance", business: "financing", icon: "hard-hat", who: "Developer",
    steps: [
      { key: "apply", label: "Applies with project data", actor: "developer", rule: "Project data is drawn straight from the DLD record." },
      { key: "cover", label: "Escrow bank confirms cover", actor: "escrow", action: "Confirm cover", rule: "Balances stay with the bank." },
      { key: "certify", label: "Consultant certifies the stage", actor: "consultant", action: "Certify stage", rule: "Certificate placed on the record." },
      { key: "sharia", label: "Istisna'a structure approved", actor: "sharia", action: "Approve structure", rule: "Asset-backed and paid against delivery." },
      { key: "release", label: "Funding partner releases the stage", actor: "bank", action: "Release funds", rule: "Released on proof only." },
    ],
  },
  supplier: {
    id: "supplier", name: "Supplier early payment", business: "financing", icon: "truck", who: "Supplier",
    steps: [
      { key: "order", label: "Developer orders for a certified stage", actor: "developer", rule: "Linked to the stage and the escrow." },
      { key: "deliver", label: "Supplier delivers", actor: "supplier", action: "Confirm delivery", rule: "Delivery note on the record." },
      { key: "confirm", label: "Consultant confirms the delivery", actor: "consultant", action: "Confirm delivery", rule: "Signed confirmation." },
      { key: "pay", label: "Supplier paid early", actor: "bank", action: "Pay supplier", rule: "Murabaha of the materials. Paid on proof only." },
      { key: "settle", label: "Developer settles at term", actor: "os", auto: true, connector: "aani", rule: "Fee set in the partner terms." },
    ],
  },
  plug: {
    id: "plug", name: "Partner connects", business: "os", icon: "plug", who: "Partner",
    steps: [
      { key: "terms", label: "Signs the partner terms once", actor: "telco", action: "Sign terms", rule: "One agreement covers every business." },
      { key: "sandbox", label: "Sandbox tests pass", actor: "os", auto: true, rule: "Tested on the sandbox before any customer data." },
      { key: "review", label: "Compliance approves go-live", actor: "compliance", action: "Approve go-live", rule: "Data protection review against the PDPL." },
      { key: "live", label: "Live on Amlak OS", actor: "os", auto: true, rule: "Revenue share settles on its own through the ledger." },
    ],
  },
  movein: {
    id: "movein", name: "Move-in services", business: "os", icon: "truck", who: "Resident",
    steps: [
      { key: "request", label: "Chooses move-in services", actor: "customer", rule: "Offered with consent, once." },
      { key: "dewa", label: "DEWA account moved", actor: "os", auto: true, connector: "dewa", rule: "Ejari number used as the reference." },
      { key: "internet", label: "Home internet installed", actor: "telco", action: "Confirm installation", rule: "Installation slot chosen by the resident." },
      { key: "done", label: "Moved in", actor: "os", auto: true, rule: "Referral fee settles through the ledger." },
    ],
  },
};

export const CONNECTORS: Record<ConnectorId, { name: string; short: string }> = {
  uaepass: { name: "UAE Pass", short: "UAE Pass" },
  rest: { name: "Dubai REST (DLD)", short: "Dubai REST" },
  trakheesi: { name: "Trakheesi permits", short: "Trakheesi" },
  ejari: { name: "Ejari", short: "Ejari" },
  oqood: { name: "Oqood", short: "Oqood" },
  mollak: { name: "Mollak", short: "Mollak" },
  vara: { name: "VARA reporting", short: "VARA" },
  altareq: { name: "Open Finance (AlTareq)", short: "Open Finance" },
  aani: { name: "Aani instant payments", short: "Aani" },
  aecb: { name: "AECB credit bureau", short: "AECB" },
  icp: { name: "Emirates ID (ICP)", short: "Emirates ID" },
  wps: { name: "Payroll proof (WPS)", short: "Payroll" },
  dewa: { name: "DEWA", short: "DEWA" },
  xrpl: { name: "XRP Ledger", short: "XRP Ledger" },
  goaml: { name: "goAML (UAE FIU)", short: "goAML" },
  worldcheck: { name: "LSEG World-Check", short: "World-Check" },
};
