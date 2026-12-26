import type { Person } from "../types";

/** People are fictional. Each signs in to the view of their role. */
export const PEOPLE: Person[] = [
  // Amlak OS team
  { id: "p_khalid", name: "Khalid Al Suwaidi", avatar: "khalid-al-suwaidi", orgId: "amlak", title: "Group Chief Executive, Amlak OS", email: "khalid.alsuwaidi@amlakfinance.com", kyc: "verified", joined: "2025-06-01", segment: "Staff" },
  { id: "p_rashid", name: "Rashid Al Nuaimi", avatar: "rashid-al-nuaimi", orgId: "amlak", title: "Head of Platform, Amlak OS", email: "rashid.alnuaimi@amlakfinance.com", kyc: "verified", joined: "2025-06-01", segment: "Staff" },
  { id: "p_layla", name: "Layla Haddad", avatar: "layla-haddad", orgId: "amlak", title: "Head of Portal Operations", email: "layla.haddad@amlakfinance.com", kyc: "verified", joined: "2025-07-15", segment: "Staff" },
  { id: "p_omarf", name: "Omar Farouk", avatar: "omar-farouk", orgId: "amlak", title: "Head of Financing Marketplace", email: "omar.farouk@amlakfinance.com", kyc: "verified", joined: "2025-08-01", segment: "Staff" },
  { id: "p_hassan", name: "Hassan Qureshi", avatar: "hassan-qureshi", orgId: "amlak", title: "Head of Tokenization", email: "hassan.qureshi@amlakfinance.com", kyc: "verified", joined: "2025-09-01", segment: "Staff" },
  { id: "p_victor", name: "Victor Lindqvist", avatar: "victor-lindqvist", orgId: "amlak", title: "Portfolio Manager, Amlak Investment", email: "victor.lindqvist@amlakfinance.com", kyc: "verified", joined: "2026-02-01", segment: "Staff" },
  { id: "p_arjun", name: "Arjun Mehta", avatar: "arjun-mehta", orgId: "amlak", title: "Head of Markets, Amlak Liquidity", email: "arjun.mehta@amlakfinance.com", kyc: "verified", joined: "2026-01-10", segment: "Staff" },
  { id: "p_fatima", name: "Fatima Rahman", avatar: "fatima-rahman", orgId: "amlak", title: "Chief Compliance Officer and MLRO", email: "fatima.rahman@amlakfinance.com", kyc: "verified", joined: "2025-06-15", segment: "Staff" },
  { id: "p_tariq", name: "Tariq Mahmood", avatar: "tariq-mahmood", orgId: "amlak-sharia", title: "Secretary, Internal Sharia Supervision Committee", email: "tariq.mahmood@amlakfinance.com", kyc: "verified", joined: "2025-06-15", segment: "Staff" },
  { id: "p_priya", name: "Priya Nair", avatar: "priya-nair", orgId: "amlak", title: "Group Treasurer", email: "priya.nair@amlakfinance.com", kyc: "verified", joined: "2025-07-01", segment: "Staff" },

  // Customers
  { id: "p_aisha", name: "Aisha Khan", avatar: "aisha-khan", title: "First home buyer, Dubai resident", email: "aisha.khan@icloud.com", phone: "+971 50 418 2276", residency: "resident", nationality: "Pakistan", city: "Dubai", kyc: "verified", uaePass: true, risk: "low", joined: "2026-08-14", income: 42000, segment: "Buyer" },
  { id: "p_grace", name: "Grace Okafor", avatar: "grace-okafor", title: "Tenant, Jumeirah Village Circle", email: "grace.okafor@gmail.com", phone: "+971 55 902 1184", residency: "resident", nationality: "Nigeria", city: "Dubai", kyc: "verified", uaePass: true, risk: "low", joined: "2026-09-02", income: 24000, segment: "Tenant" },
  { id: "p_ahmed", name: "Ahmed Al Mansoori", avatar: "ahmed-al-mansoori", title: "Owner of four Dubai homes", email: "ahmed.almansoori@outlook.com", phone: "+971 50 777 3401", residency: "resident", nationality: "UAE", city: "Dubai", kyc: "verified", uaePass: true, risk: "low", joined: "2026-02-11", income: 95000, segment: "Landlord" },
  { id: "p_omars", name: "Omar Siddiqui", avatar: "omar-siddiqui", title: "Investor, Dubai resident", email: "omar.siddiqui@gmail.com", phone: "+971 52 610 4459", residency: "resident", nationality: "India", city: "Dubai", kyc: "verified", uaePass: true, risk: "low", joined: "2026-03-22", income: 38000, segment: "Investor" },
  { id: "p_james", name: "James Whitfield", avatar: "james-whitfield", title: "Overseas investor, London", email: "james.whitfield@protonmail.com", phone: "+44 7700 900412", residency: "overseas", nationality: "United Kingdom", city: "London", kyc: "verified", uaePass: false, risk: "low", joined: "2026-06-30", segment: "Investor" },
  { id: "p_noura", name: "Noura Al Ketbi", avatar: "noura-al-ketbi", orgId: "alnoura", title: "Investment Director, Al Noura Family Office", email: "noura@alnourafo.ae", residency: "resident", nationality: "UAE", city: "Abu Dhabi", kyc: "verified", uaePass: true, risk: "low", joined: "2026-04-03", segment: "Investor" },

  // Property services
  { id: "p_zainab", name: "Zainab Malik", avatar: "zainab-malik", orgId: "hnh", title: "Property Consultant, haus & haus", email: "zainab.malik@hausandhaus.com", phone: "+971 56 330 8812", kyc: "verified", joined: "2025-12-15", segment: "Professional" },
  { id: "p_lucas", name: "Lucas Moreau", avatar: "lucas-moreau", orgId: "hnh", title: "Sales Director, haus & haus", email: "lucas.moreau@hausandhaus.com", kyc: "verified", joined: "2025-12-15", segment: "Professional" },
  { id: "p_marcus", name: "Marcus Bauer", avatar: "marcus-bauer", orgId: "valustrat", title: "Senior Valuer MRICS, ValuStrat", email: "marcus.bauer@valustrat.com", kyc: "verified", joined: "2025-12-01", segment: "Professional" },
  { id: "p_leila", name: "Leila Karimi", avatar: "leila-karimi", orgId: "conveyance", title: "Registration Trustee, Conveyance.ae", email: "leila.karimi@conveyance.ae", kyc: "verified", joined: "2026-01-01", segment: "Professional" },
  { id: "p_elena", name: "Elena Petrova", avatar: "elena-petrova", orgId: "kaizen", title: "Head of Property Management, Kaizen AMS", email: "elena.petrova@kaizenams.com", kyc: "verified", joined: "2026-01-15", segment: "Professional" },
  { id: "p_daniel", name: "Daniel Reyes", avatar: "daniel-reyes", orgId: "tt", title: "Project Director, Turner & Townsend", email: "daniel.reyes@turnerandtownsend.com", kyc: "verified", joined: "2026-04-01", segment: "Professional" },

  // Developers and supply
  { id: "p_salma", name: "Salma Idris", avatar: "salma-idris", orgId: "ellington", title: "Director of Sales, Ellington Properties", email: "salma.idris@ellingtonproperties.ae", kyc: "verified", joined: "2026-03-01", segment: "Professional" },
  { id: "p_yousef", name: "Yousef Haddad", avatar: "yousef-haddad", orgId: "emsteel", title: "Receivables Manager, Emirates Steel", email: "yousef.haddad@emsteel.com", kyc: "verified", joined: "2026-06-01", segment: "Professional" },

  // Banks, insurers and escrow
  { id: "p_sara", name: "Sara Kim", avatar: "sara-kim", orgId: "dib", title: "Head of Home Finance Partnerships, Dubai Islamic Bank", email: "sara.kim@dib.ae", kyc: "verified", joined: "2025-12-01", segment: "Professional" },
  { id: "p_hana", name: "Hana Yamamoto", avatar: "hana-yamamoto", orgId: "salama", title: "Takaful Underwriting Lead, Salama", email: "hana.yamamoto@salama.ae", kyc: "verified", joined: "2026-02-01", segment: "Professional" },
  { id: "p_david", name: "David Cohen", avatar: "david-cohen", orgId: "zand", title: "Head of Escrow Operations, Zand", email: "david.cohen@zand.ae", kyc: "verified", joined: "2025-09-01", segment: "Professional" },

  // Capital markets
  { id: "p_mei", name: "Mei Lin Tan", avatar: "mei-lin-tan", orgId: "ctrlalt", title: "Head of Issuance Operations, Ctrl Alt", email: "meilin.tan@ctrl-alt.co", kyc: "verified", joined: "2026-02-20", segment: "Professional" },
  { id: "p_sophie", name: "Sophie Laurent", avatar: "sophie-laurent", orgId: "apex", title: "Fund Services Director, Apex Group", email: "sophie.laurent@apexgroup.com", kyc: "verified", joined: "2026-06-01", segment: "Professional" },
  { id: "p_rami", name: "Rami Saad", orgId: "almal", title: "Head of Liquidity Solutions, Al Mal Capital", email: "rami.saad@almalcapital.ae", kyc: "verified", joined: "2026-07-01", segment: "Professional" },

  // Everyday partners
  { id: "p_nadia", name: "Nadia Saleh", orgId: "eand", title: "Partnerships Manager, e& Home", email: "nadia.saleh@eand.com", kyc: "verified", joined: "2026-05-01", segment: "Professional" },
  { id: "p_mariam", name: "Mariam Al Hashimi", orgId: "bayzat", title: "Payroll Operations Lead, Bayzat", email: "mariam.alhashimi@bayzat.com", kyc: "verified", joined: "2026-03-15", segment: "Professional" },

  // Government and regulators
  { id: "p_saeed", name: "Saeed Al Marri", orgId: "dld", title: "Director, Real Estate Registration, DLD", email: "saeed.almarri@dubailand.gov.ae", kyc: "verified", joined: "2025-08-01", segment: "Professional" },
  { id: "p_reem", name: "Reem Al Shamsi", orgId: "vara", title: "Supervision Lead, VARA", email: "reem.alshamsi@vara.ae", kyc: "verified", joined: "2025-11-01", segment: "Professional" },
  { id: "p_faisal", name: "Faisal Al Zaabi", orgId: "cbuae", title: "Supervisor, Finance Companies, CBUAE", email: "faisal.alzaabi@cbuae.gov.ae", kyc: "verified", joined: "2025-08-01", segment: "Professional" },
];

/** Other customers on the platform, for queues, registers and leads. */
const MORE: [string, string, Person["residency"], string, Person["segment"], Person["kyc"]][] = [
  ["Mohammed Al Falasi", "UAE", "resident", "Dubai", "Buyer", "verified"],
  ["Ritu Sharma", "India", "resident", "Dubai", "Investor", "verified"],
  ["Thomas Becker", "Germany", "resident", "Dubai", "Buyer", "verified"],
  ["Hessa Al Mazrouei", "UAE", "resident", "Abu Dhabi", "Investor", "verified"],
  ["Ali Raza", "Pakistan", "resident", "Sharjah", "Tenant", "verified"],
  ["Elif Yilmaz", "Turkey", "resident", "Dubai", "Buyer", "pending"],
  ["Kwame Mensah", "Ghana", "resident", "Dubai", "Tenant", "verified"],
  ["Sofia Rossi", "Italy", "overseas", "Milan", "Investor", "verified"],
  ["Rahul Menon", "India", "resident", "Dubai", "Investor", "verified"],
  ["Nour El Din", "Egypt", "resident", "Dubai", "Tenant", "verified"],
  ["Chen Wei", "China", "overseas", "Shanghai", "Investor", "review"],
  ["Maryam Al Qassimi", "UAE", "resident", "Sharjah", "Buyer", "verified"],
  ["Oliver Grant", "United Kingdom", "resident", "Dubai", "Buyer", "verified"],
  ["Fatemeh Rostami", "Iran", "resident", "Dubai", "Tenant", "review"],
  ["Abdullah Al Hammadi", "UAE", "resident", "Dubai", "Landlord", "verified"],
  ["Ana Ferreira", "Portugal", "resident", "Dubai", "Investor", "verified"],
  ["Imran Sheikh", "Pakistan", "resident", "Dubai", "Investor", "verified"],
  ["Lina Haddad", "Lebanon", "resident", "Dubai", "Tenant", "verified"],
  ["Viktor Ivanov", "Russia", "overseas", "Moscow", "Buyer", "review"],
  ["Shamma Al Nuaimi", "UAE", "resident", "Ajman", "Investor", "verified"],
  ["Daniel Kim", "South Korea", "resident", "Dubai", "Tenant", "verified"],
  ["Priyanka Desai", "India", "resident", "Dubai", "Buyer", "verified"],
  ["Youssef Benali", "Morocco", "resident", "Dubai", "Tenant", "pending"],
  ["Hannah Clarke", "Ireland", "resident", "Dubai", "Investor", "verified"],
  ["Saif Al Ketbi", "UAE", "resident", "Abu Dhabi", "Landlord", "verified"],
  ["Ayesha Siddiqa", "Bangladesh", "resident", "Dubai", "Tenant", "verified"],
  ["Marco Bianchi", "Italy", "resident", "Dubai", "Buyer", "verified"],
  ["Huda Al Suwaidi", "UAE", "resident", "Dubai", "Investor", "verified"],
  ["Arif Hossain", "Bangladesh", "resident", "Sharjah", "Tenant", "verified"],
  ["Claire Dubois", "France", "overseas", "Paris", "Investor", "verified"],
  ["Rashed Al Muhairi", "UAE", "resident", "Dubai", "Buyer", "verified"],
  ["Neha Kapoor", "India", "resident", "Dubai", "Investor", "verified"],
  ["Samuel Osei", "Ghana", "resident", "Dubai", "Tenant", "verified"],
  ["Latifa Al Shamsi", "UAE", "resident", "Dubai", "Investor", "pending"],
  ["Peter Novak", "Czechia", "resident", "Dubai", "Buyer", "verified"],
  ["Zara Ahmed", "United Kingdom", "overseas", "Manchester", "Investor", "verified"],
];

MORE.forEach(([name, nationality, residency, city, segment, kyc], i) => {
  const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");
  PEOPLE.push({
    id: `c${String(i + 1).padStart(3, "0")}`,
    name,
    title: segment === "Investor" ? (residency === "overseas" ? `Overseas investor, ${city}` : "Investor") : `${segment}, ${city}`,
    email: `${slug}@${["gmail.com", "outlook.com", "icloud.com", "yahoo.com"][i % 4]}`,
    residency,
    nationality,
    city,
    kyc,
    uaePass: residency === "resident",
    risk: kyc === "review" ? "medium" : "low",
    joined: `2026-${String((i % 10) + 1).padStart(2, "0")}-${String((i * 7) % 27 + 1).padStart(2, "0")}`,
    income: 18000 + ((i * 3700) % 52000),
    segment,
  });
});

const AGENCY_DOMAIN: Record<string, string> = { aa: "allsoppandallsopp.com", bh: "bhomes.com", fam: "famproperties.com", driven: "drivenproperties.com", metro: "metropolitan.realestate", ev: "engelvoelkers.com", hnh: "hausandhaus.com" };

/** Agents of other brokerages, for listings and leads. */
const AGENTS: [string, string][] = [
  ["Ryan Fletcher", "aa"], ["Amira Saleh", "aa"], ["Jake Morrison", "bh"], ["Nadine Farah", "bh"], ["Kiran Patel", "fam"],
  ["Lucy Hart", "fam"], ["Omar Nasser", "driven"], ["Sana Javed", "driven"], ["Georgia Mills", "metro"], ["Faris Odeh", "ev"],
  ["Chloe Bennett", "hnh"], ["Bilal Ansari", "hnh"],
];
AGENTS.forEach(([name, orgId], i) => {
  PEOPLE.push({ id: `a${String(i + 1).padStart(2, "0")}`, name, orgId, title: "Property Consultant", email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@${AGENCY_DOMAIN[orgId]}`, kyc: "verified", joined: "2026-01-01", segment: "Professional" });
});

/* Creators whose reels were shared with the team for the demo. These are real public accounts, credited by their own
   channel names and images (public/people/creators). They are not Amlak users and hold no data in the platform. */
export const CREATORS: Person[] = [
  { id: "c_axcapital", name: "AX CAPITAL Real Estate", avatar: "creators/ax-capital", title: "Real estate brokerage, Dubai", email: "", kyc: "verified", joined: "2026-12-16", segment: "Professional", city: "Dubai" },
  { id: "c_farooq", name: "Farooq Syed", avatar: "creators/farooq-syed", title: "Property consultant, Dubai", email: "", kyc: "verified", joined: "2026-12-16", segment: "Professional", city: "Dubai" },
  { id: "c_firas", name: "Firas Al Msaddi", avatar: "creators/firas-al-msaddi", orgId: "fam", title: "CEO, fäm Properties", email: "", kyc: "verified", joined: "2026-12-16", segment: "Professional", city: "Dubai" },
  { id: "c_dao", name: "DAO Proptech", avatar: "creators/dao-proptech", title: "Real estate tokenization, Pakistan", email: "", kyc: "verified", joined: "2026-12-16", segment: "Professional", city: "Islamabad" },
  { id: "c_dgs", name: "DGS Real Estate Dubai", avatar: "creators/dgs-real-estate", title: "Real estate brokerage, Dubai", email: "", kyc: "verified", joined: "2026-12-16", segment: "Professional", city: "Dubai" },
  { id: "c_learn", name: "Amlak Learn", avatar: undefined, orgId: "amlak", title: "Guides for buyers, sellers and investors", email: "", kyc: "verified", joined: "2026-12-16", segment: "Professional", city: "Dubai" },
];
PEOPLE.push(...CREATORS);

export const personById = (id?: string) => PEOPLE.find((p) => p.id === id);
