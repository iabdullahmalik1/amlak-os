import type { Org } from "../types";

/** Organisations on Amlak OS. Names, licences and roles are the real ones; volumes on the platform are Amlak's own records. */
export const ORGS: Org[] = [
  // Amlak group
  { id: "amlak", name: "Amlak Finance", short: "Amlak", logo: "amlakfinance.com", kind: "amlak", what: "Sharia-compliant real estate finance company listed on the Dubai Financial Market; operator of Amlak OS.", licence: "CBUAE licensed finance company", connected: "live", city: "Dubai" },
  { id: "amlak-sharia", name: "Amlak Internal Sharia Supervision Committee", short: "Sharia Committee", logo: "amlakfinance.com", kind: "sharia", what: "Approves every product structure and audits Sharia compliance across the group.", connected: "live" },

  // Government and regulators
  { id: "dld", name: "Dubai Land Department", short: "DLD", logo: "x-dubai-land-department", kind: "regulator", what: "Registry of record for Dubai property. Runs Dubai REST, Ejari, Oqood, Mollak and Trakheesi, and the Real Estate Tokenization Project.", licence: "Government of Dubai, Law No. 7 of 2013", connected: "live", since: "2025-08-01", services: ["Title and transfers", "Ejari", "Oqood", "Trakheesi permits", "Mollak", "Token certificates"] },
  { id: "vara", name: "Virtual Assets Regulatory Authority", short: "VARA", logo: "vara.ae", kind: "regulator", what: "Licenses and supervises virtual asset activity in Dubai, including issuance of property tokens.", licence: "Dubai Law No. 4 of 2022", connected: "live", since: "2025-11-01" },
  { id: "cbuae", name: "Central Bank of the UAE", short: "CBUAE", logo: "centralbank.ae", kind: "regulator", what: "Licenses banks and finance companies; runs Aani and the Open Finance framework.", connected: "live", since: "2025-08-01" },
  { id: "dfsa", name: "Dubai Financial Services Authority", short: "DFSA", logo: "dfsa.ae", kind: "regulator", what: "Regulates funds and fund managers in the DIFC.", connected: "live" },
  { id: "uaepass", name: "UAE Pass", short: "UAE Pass", logo: "x-uaepass", kind: "government", what: "National digital identity and signature for residents and citizens.", connected: "live", since: "2025-08-01" },
  { id: "dewa", name: "Dubai Electricity and Water Authority", short: "DEWA", logo: "dewa.gov.ae", kind: "utility", what: "Electricity and water connections; move-in account transfer by Ejari number.", connected: "live", since: "2026-02-01" },
  { id: "aecb", name: "Al Etihad Credit Bureau", short: "AECB", color: "#0d4a7a", kind: "government", what: "Credit reports and scores for financing decisions.", connected: "live", since: "2026-03-01" },
  { id: "fiu", name: "UAE Financial Intelligence Unit", short: "UAE FIU", logo: "uaefiu.gov.ae", kind: "regulator", what: "Receives suspicious transaction reports through goAML.", connected: "live" },
  { id: "aani", name: "Al Etihad Payments (Aani)", short: "Aani", color: "#4b2a85", kind: "payments", what: "Instant account-to-account payments that settle in seconds, operated under the CBUAE.", connected: "live", since: "2026-01-15" },

  // Banks and lenders
  { id: "dib", name: "Dubai Islamic Bank", short: "DIB", logo: "dib.ae", kind: "bank", what: "Home finance (Ijara, diminishing musharaka), rent funding and construction finance partner.", licence: "CBUAE licensed bank", connected: "live", since: "2025-12-01", revShare: 0.0075, services: ["Home finance", "Monthly rent funding", "Construction finance", "Pool commitments"] },
  { id: "enbd", name: "Emirates NBD", short: "Emirates NBD", logo: "emirates-nbd.png", kind: "bank", what: "Conventional home loans through the marketplace, for customers who choose them.", licence: "CBUAE licensed bank", connected: "sandbox", since: "2026-12-01", revShare: 0.0075, services: ["Home loans"] },
  { id: "hsbc", name: "HSBC UAE", short: "HSBC", logo: "hsbc.svg", kind: "bank", what: "Conventional home loans for residents and buyers abroad.", licence: "CBUAE licensed bank", connected: "sandbox", since: "2026-12-01", revShare: 0.0075, services: ["Home loans"] },
  { id: "ei", name: "Emirates Islamic", short: "Emirates Islamic", logo: "emiratesislamic.ae", kind: "bank", what: "Islamic arm of Emirates NBD. Home finance offers through the marketplace.", licence: "CBUAE licensed bank", connected: "live", since: "2026-01-10", revShare: 0.0075, services: ["Home finance"] },
  { id: "adib", name: "Abu Dhabi Islamic Bank", short: "ADIB", logo: "adib.ae", kind: "bank", what: "Home finance and pool commitments.", licence: "CBUAE licensed bank", connected: "live", since: "2026-02-01", revShare: 0.0075, services: ["Home finance", "Pool commitments"] },
  { id: "mashreq", name: "Mashreq Al Islami", short: "Mashreq Al Islami", logo: "mashreq.com", kind: "bank", what: "Islamic home finance through the marketplace.", licence: "CBUAE licensed bank", connected: "live", since: "2026-04-01", revShare: 0.0075, services: ["Home finance"] },
  { id: "ajman", name: "Ajman Bank", short: "Ajman Bank", color: "#7a1f2b", kind: "bank", what: "Islamic home finance for residents of the northern emirates.", licence: "CBUAE licensed bank", connected: "sandbox", since: "2026-10-01", revShare: 0.0075, services: ["Home finance"] },
  { id: "zand", name: "Zand Bank", short: "Zand", color: "#121212", kind: "bank", what: "Escrow trustee and client money bank. Holds investor cash until tokens issue.", licence: "CBUAE licensed bank; RERA escrow trustee", connected: "live", since: "2025-09-01", services: ["Escrow accounts", "Client money", "Aani collection"] },

  // Developers
  { id: "ellington", name: "Ellington Properties", short: "Ellington", logo: "ellingtonproperties.ae", kind: "developer", what: "Design-led developer in Dubai. Projects in JLT, MBR City and Dubai Hills.", licence: "RERA registered developer", connected: "live", since: "2026-03-01" },
  { id: "sobha", name: "Sobha Realty", short: "Sobha", logo: "sobharealty.com", kind: "developer", what: "Master developer of Sobha Hartland.", licence: "RERA registered developer", connected: "live", since: "2026-05-01" },
  { id: "binghatti", name: "Binghatti Developers", short: "Binghatti", logo: "binghatti.com", kind: "developer", what: "Developer of high-rise residences in Business Bay and JVC.", licence: "RERA registered developer", connected: "live", since: "2026-06-01" },
  { id: "aldar", name: "Aldar Properties", short: "Aldar", logo: "aldar.com", kind: "developer", what: "Abu Dhabi master developer.", licence: "ADREC registered developer", connected: "onboarding", since: "2026-11-01" },
  { id: "damac", name: "DAMAC Properties", short: "DAMAC", logo: "damacproperties.com", kind: "developer", what: "Developer of DAMAC Hills and DAMAC Lagoons.", connected: "invited" },

  // Brokerages
  { id: "hnh", name: "haus & haus", short: "haus & haus", logo: "hausandhaus.com", kind: "brokerage", what: "Dubai brokerage for sales and lettings.", licence: "RERA registered brokerage", connected: "live", since: "2025-12-15", services: ["Sales", "Lettings"] },
  { id: "aa", name: "Allsopp & Allsopp", short: "Allsopp & Allsopp", logo: "allsoppandallsopp.com", kind: "brokerage", what: "Dubai brokerage for sales and lettings.", connected: "live", since: "2026-01-05" },
  { id: "bh", name: "betterhomes", short: "betterhomes", logo: "bhomes.com", kind: "brokerage", what: "Dubai brokerage and property management.", connected: "live", since: "2026-01-20" },
  { id: "fam", name: "fäm Properties", short: "fäm", logo: "famproperties.com", kind: "brokerage", what: "Dubai brokerage with a large secondary sales desk.", connected: "live", since: "2026-02-10" },
  { id: "driven", name: "Driven Properties", short: "Driven", logo: "drivenproperties.com", kind: "brokerage", what: "Dubai brokerage for sales and off-plan.", connected: "live", since: "2026-03-01" },
  { id: "metro", name: "Metropolitan Premium Properties", short: "Metropolitan", logo: "metropolitan.realestate", kind: "brokerage", what: "Dubai brokerage for off-plan and secondary sales.", connected: "live", since: "2026-04-12" },
  { id: "ev", name: "Engel & Völkers Dubai", short: "Engel & Völkers", logo: "engelvoelkers.com", kind: "brokerage", what: "Premium residential brokerage.", connected: "live", since: "2026-05-02" },

  // Valuers, trustees, consultants, managers
  { id: "valustrat", name: "ValuStrat", short: "ValuStrat", logo: "valustrat.com", kind: "valuer", what: "RICS valuer on the DLD register and on the panels of partner banks.", licence: "RICS regulated; DLD registered valuer", connected: "live", since: "2025-12-01" },
  { id: "cavendish", name: "Cavendish Maxwell", short: "Cavendish Maxwell", logo: "x-cavendish-maxwell", kind: "valuer", what: "RICS valuer and property consultant.", connected: "live", since: "2026-02-01" },
  { id: "kf", name: "Knight Frank", short: "Knight Frank", logo: "knightfrank.ae", kind: "valuer", what: "Valuation and research.", connected: "live", since: "2026-03-01" },
  { id: "conveyance", name: "Conveyance.ae", short: "Conveyance", logo: "conveyance.ae", kind: "trustee", what: "Conveyancing and registration trustee services for transfers and financing registrations.", licence: "DLD Real Estate Registration Trustee", connected: "live", since: "2026-01-01" },
  { id: "tt", name: "Turner & Townsend", short: "Turner & Townsend", logo: "turnerandtownsend.com", kind: "contractor", what: "Project consultant certifying construction stages for escrow and finance releases.", connected: "live", since: "2026-04-01" },
  { id: "kaizen", name: "Kaizen Asset Management Services", short: "Kaizen AMS", logo: "kaizenams.com", kind: "pm", what: "Property and owners association manager. Manages tokenized properties and pays income to token holders.", licence: "RERA licensed property manager", connected: "live", since: "2026-01-15" },
  { id: "frankporter", name: "Frank Porter", short: "Frank Porter", logo: "frankporter.com", kind: "pm", what: "Holiday home operator for owners who prefer short stays.", connected: "live", since: "2026-06-01" },

  // Insurers
  { id: "salama", name: "Salama Islamic Arab Insurance", short: "Salama", logo: "salama.ae", kind: "insurer", what: "Takaful for homes and financing (property and family takaful).", licence: "CBUAE licensed insurer", connected: "live", since: "2026-02-01", revShare: 0.1 },
  { id: "orient", name: "Orient Takaful", short: "Orient Takaful", logo: "orienttakaful.ae", kind: "insurer", what: "Home contents and property takaful.", connected: "live", since: "2026-05-01", revShare: 0.1 },

  // Capital markets
  { id: "ctrlalt", name: "Ctrl Alt", short: "Ctrl Alt", logo: "ctrl-alt.co", kind: "issuer", what: "Tokenization infrastructure partner of the DLD Real Estate Tokenization Project. Mints title deed tokens on the XRP Ledger with Ripple Custody.", licence: "VARA licensed: Issuance and Broker-Dealer", connected: "live", since: "2026-02-20", services: ["Token issuance", "Custody", "DLD sync"] },
  { id: "ripple", name: "Ripple Custody", short: "Ripple", logo: "x-ripple", kind: "custodian", what: "Custody technology securing title deed tokens for Ctrl Alt.", connected: "live", since: "2026-02-20" },
  { id: "apex", name: "Apex Group", short: "Apex", logo: "apexgroup.com", kind: "fundadmin", what: "Fund administrator: NAV, transfer agency and investor register for Amlak funds.", licence: "DFSA regulated", connected: "live", since: "2026-06-01" },
  { id: "almal", name: "Al Mal Capital", short: "Al Mal", logo: "almalcapitalreit.com", kind: "investor", what: "Dubai investment manager. Commits to financing pools and provides liquidity to the resale market.", connected: "live", since: "2026-07-01" },
  { id: "alnoura", name: "Al Noura Family Office", short: "Al Noura FO", color: "#6d5a1c", kind: "investor", what: "Abu Dhabi single family office investing in tokenized property and pools.", connected: "live", since: "2026-04-01" },

  // Payments, identity and data
  { id: "checkout", name: "Checkout.com", short: "Checkout.com", logo: "x-checkout", kind: "payments", what: "Card and Apple Pay acquiring with 3-D Secure.", connected: "live", since: "2025-10-01" },
  { id: "lean", name: "Lean Technologies", short: "Lean", logo: "x-lean", kind: "payments", what: "Licensed Open Finance provider for bank data and pay by bank.", connected: "live", since: "2026-01-01" },
  { id: "uqudo", name: "uqudo", short: "uqudo", logo: "uqudo.com", kind: "kyc", what: "Document and face checks for overseas customers without UAE Pass.", connected: "live", since: "2025-11-01" },
  { id: "lseg", name: "LSEG World-Check", short: "World-Check", logo: "lseg.com", kind: "kyc", what: "Sanctions, PEP and adverse media screening.", connected: "live", since: "2025-09-01" },
  { id: "pm-data", name: "Property Monitor", short: "Property Monitor", logo: "propertymonitor.com", kind: "data", what: "Transaction prices and automated valuations.", connected: "live", since: "2026-01-01" },
  { id: "matterport", name: "Matterport", short: "Matterport", logo: "matterport.com", kind: "media", what: "3D tours for listings.", connected: "live", since: "2026-02-01" },

  // Everyday partners
  { id: "eand", name: "e& UAE", short: "e&", logo: "eand.com", kind: "telco", what: "Home internet on moving day and offers to Amlak residents.", connected: "live", since: "2026-05-01", revShare: 0.08, services: ["Home internet", "Moving-day connection"] },
  { id: "du", name: "du", short: "du", color: "#7c2a8c", kind: "telco", what: "Home internet and mobile plans.", connected: "onboarding", since: "2026-11-10" },
  { id: "bayzat", name: "Bayzat", short: "Bayzat", logo: "bayzat.com", kind: "employer", what: "HR and payroll platform. Employers confirm salary bands and route housing allowance to rent.", connected: "live", since: "2026-03-15", services: ["Salary proof", "Housing allowance routing"] },

  // Construction supply
  { id: "emsteel", name: "Emirates Steel", short: "Emirates Steel", logo: "emsteel.com", kind: "contractor", what: "Rebar and structural steel supplier.", connected: "live", since: "2026-06-01" },
  { id: "rakceramics", name: "RAK Ceramics", short: "RAK Ceramics", logo: "rakceramics.com", kind: "contractor", what: "Tiles and sanitaryware supplier.", connected: "live", since: "2026-07-01" },
  { id: "alec", name: "ALEC", short: "ALEC", logo: "alec.ae", kind: "contractor", what: "Main contractor.", connected: "live", since: "2026-04-01" },
];

export const orgById = (id?: string) => ORGS.find((o) => o.id === id);
