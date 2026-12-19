import type { FinProduct, KycFile, Person } from "../types";

/* Applicants waiting on the compliance team, and the financing products Amlak arranges. */

const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();

const a = (id: string, name: string, email: string, country: string, nat: string, city: string, h: number, k: Partial<KycFile>): { p: Person; k: KycFile } => {
  const [firstName, ...rest] = name.split(" ");
  return {
    p: { id, name, email, title: "Amlak member", kyc: k.status === "approved" ? "verified" : "review", joined: ago(h + 2), residency: country === "AE" ? "resident" : "overseas", nationality: nat, city, segment: "Investor" },
    k: {
      personId: id, status: "review", steps: ["about", "identity", "liveness", "address", "tax", "profile", "declare", "review"], country, residency: country === "AE" ? "resident" : "overseas",
      firstName, lastName: rest.join(" "), nationality: nat, submittedAt: ago(h), screening: "clear", liveness: 99, docScore: 98, ...k,
    },
  };
};

const rows = [
  a("u_rk01", "Rohan Kapoor", "rohan.kapoor@gmail.com", "IN", "IN", "Mumbai", 3, { idType: "Passport", idNumber: "Z4821937", dob: "1986-04-11", address: "Hiranandani Gardens, Powai", city: "Mumbai", postcode: "400076", addressDoc: "Utility bill under 3 months", taxCountry: "IN", taxId: "ABCPK4821K", usPerson: false, employment: "Employed", employer: "Tata Consultancy Services", income: "AED 150K to 500K", sourceOfFunds: ["Salary", "Savings"], plannedAmount: "AED 25K to 100K", experience: "Some", objective: "Both", classification: "retail", pep: false, risk: "medium", phone: "+91 98201 44718" }),
  a("u_hw02", "Hannah Weber", "hannah.weber@posteo.de", "DE", "DE", "Munich", 7, { idType: "Personalausweis", idNumber: "L01X00T47", dob: "1979-09-02", address: "Leopoldstrasse 118", city: "Munich", postcode: "80804", addressDoc: "Meldebescheinigung", taxCountry: "DE", taxId: "65 929 970 489", usPerson: false, employment: "Business owner", employer: "Weber Architektur GmbH", income: "Over AED 1M", sourceOfFunds: ["Business income", "Investments"], plannedAmount: "Over AED 500K", experience: "Experienced", objective: "Rental income", classification: "professional", pep: false, risk: "medium", phone: "+49 151 2384 9921" }),
  a("u_fa03", "Faisal Al Harbi", "f.alharbi@outlook.sa", "SA", "SA", "Riyadh", 1.5, { idType: "Nafath", digitalId: "Nafath (NIC)", idNumber: "1093384721", dob: "1990-01-23", address: "Al Malqa district, King Fahd Road", city: "Riyadh", addressDoc: "National Address certificate (SPL)", taxCountry: "SA", taxId: "1093384721", usPerson: false, employment: "Employed", employer: "Saudi Aramco", income: "AED 500K to 1M", sourceOfFunds: ["Salary"], plannedAmount: "AED 100K to 500K", experience: "Some", objective: "Growth", classification: "retail", pep: true, risk: "high", screening: "match", phone: "+966 55 381 2290" }),
  a("u_ao04", "Adaeze Okonkwo", "adaeze.ok@yahoo.com", "NG", "NG", "Lagos", 26, { status: "info", note: "A bank statement under three months showing your Lagos address.", idType: "Passport", idNumber: "B03918274", dob: "1992-07-30", address: "Admiralty Way, Lekki Phase 1", city: "Lagos", addressDoc: "Utility bill under 3 months", taxCountry: "NG", taxId: "23918472-0001", usPerson: false, employment: "Self-employed", employer: "Okonkwo Studio", income: "AED 150K to 500K", sourceOfFunds: ["Business income"], plannedAmount: "Under AED 25K", experience: "None", objective: "Rental income", classification: "retail", pep: false, risk: "medium", phone: "+234 803 559 2017" }),
  a("u_ml05", "Mark Lewis", "mark.lewis@icloud.com", "GB", "GB", "London", 49, { status: "approved", decidedAt: ago(48), decidedBy: "rules", idType: "Passport", idNumber: "548812047", dob: "1983-12-05", address: "14 Elgin Crescent", city: "London", postcode: "W11 2JA", addressDoc: "Council tax bill", taxCountry: "GB", taxId: "QQ 12 34 56 C", usPerson: false, employment: "Employed", employer: "Barclays", income: "AED 500K to 1M", sourceOfFunds: ["Salary", "Investments"], plannedAmount: "AED 25K to 100K", experience: "Experienced", objective: "Both", classification: "retail", pep: false, risk: "low", phone: "+44 7700 900318" }),
  a("u_ny06", "Nadia Yousef", "nadia.yousef@gmail.com", "AE", "JO", "Dubai", 0.4, { idType: "UAE Pass", digitalId: "UAE Pass (TDRA)", idNumber: "784-1991-4412907-3", dob: "1991-03-18", address: "Marina Gate 2, Dubai Marina", city: "Dubai", addressDoc: "Ejari tenancy contract", taxCountry: "AE", usPerson: false, employment: "Employed", employer: "Emirates NBD", income: "AED 150K to 500K", sourceOfFunds: ["Salary", "Savings"], plannedAmount: "AED 25K to 100K", experience: "Some", objective: "Rental income", classification: "retail", pep: false, risk: "low", phone: "+971 50 772 1904" }),
];

export const APPLICANTS = { people: rows.map((r) => r.p), kyc: rows.map((r) => r.k) };

export const PRODUCTS: FinProduct[] = [
  { id: "fp1", name: "Home finance", structure: "Ijara", for: "Residents buying a ready home", banks: ["dib", "ei", "adib", "mashreq", "ajman"], rateFrom: 4.29, maxLtv: 80, maxDbr: 50, tenorMax: 25, feePct: 0.5, status: "live", volume: 412_600_000 },
  { id: "fp2", name: "Home finance, non-resident", structure: "Diminishing musharaka", for: "Buyers abroad, ready homes", banks: ["ei", "mashreq"], rateFrom: 4.89, maxLtv: 60, maxDbr: 50, tenorMax: 20, feePct: 1, status: "live", volume: 58_300_000 },
  { id: "fp3", name: "Off-plan finance", structure: "Ijara", for: "Payments after handover", banks: ["dib", "adib"], rateFrom: 4.59, maxLtv: 50, maxDbr: 50, tenorMax: 25, feePct: 0.75, status: "live", volume: 36_900_000 },
  { id: "fp4", name: "Monthly rent", structure: "Ijara rent plan", for: "Tenants paying monthly", banks: ["dib"], rateFrom: 3.5, maxLtv: 100, maxDbr: 40, tenorMax: 1, feePct: 0, status: "live", volume: 19_800_000 },
  { id: "fp5", name: "Construction finance", structure: "Istisna'a", for: "Developers, stage by stage", banks: ["dib", "adib"], rateFrom: 5.25, maxLtv: 60, maxDbr: 0, tenorMax: 4, feePct: 1, status: "live", volume: 220_000_000 },
  { id: "fp6", name: "Supplier early payment", structure: "Murabaha", for: "Suppliers to developers", banks: ["dib"], rateFrom: 4.95, maxLtv: 100, maxDbr: 0, tenorMax: 1, feePct: 0.5, status: "live", volume: 14_200_000 },
  { id: "fp8", name: "Home loan", structure: "Conventional mortgage", for: "Residents who choose a conventional loan", banks: ["enbd", "hsbc"], rateFrom: 3.99, maxLtv: 80, maxDbr: 50, tenorMax: 25, feePct: 1, status: "live", volume: 0 },
  { id: "fp7", name: "Equity release", structure: "Diminishing musharaka", for: "Owners unlocking value", banks: ["adib"], rateFrom: 5.1, maxLtv: 50, maxDbr: 50, tenorMax: 15, feePct: 1, status: "draft", volume: 0 },
];
