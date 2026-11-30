/**
 * Country rules for opening an account: identity documents (and national digital IDs where they exist),
 * address evidence and the tax number. Adapted from the Fasset Infinity onboarding rules.
 */
export interface IdOption {
  key: string;
  label: string;
  kind: string;
  sides: "photo page" | "front and back" | "digital";
  /** Government digital identity that returns verified data without a document scan. */
  digital?: { name: string; provider: string };
}

export interface CountryKyc {
  code: string;
  name: string;
  ids: IdOption[];
  address: string[];
  taxId: string;
}

const PASSPORT: IdOption = { key: "passport", label: "Passport", kind: "passport", sides: "photo page" };

export const KYC_COUNTRIES: Record<string, CountryKyc> = {
  AE: {
    code: "AE", name: "United Arab Emirates", taxId: "TRN (if registered)",
    ids: [
      { key: "uae-pass", label: "UAE Pass", kind: "national-id", sides: "digital", digital: { name: "UAE Pass", provider: "UAE Pass (TDRA)" } },
      { key: "emirates-id", label: "Emirates ID", kind: "national-id", sides: "front and back" },
      PASSPORT,
    ],
    address: ["Ejari tenancy contract", "DEWA, ADDC or SEWA utility bill", "Bank statement under 3 months"],
  },
  SA: {
    code: "SA", name: "Saudi Arabia", taxId: "National ID or Iqama number",
    ids: [
      { key: "nafath", label: "Nafath", kind: "national-id", sides: "digital", digital: { name: "Nafath", provider: "Nafath (NIC)" } },
      { key: "saudi-id", label: "National ID", kind: "national-id", sides: "front and back" },
      { key: "iqama", label: "Iqama (resident ID)", kind: "residence-id", sides: "front and back" },
      PASSPORT,
    ],
    address: ["National Address certificate (SPL)", "Bank statement under 3 months"],
  },
  PK: {
    code: "PK", name: "Pakistan", taxId: "NTN",
    ids: [
      { key: "cnic", label: "CNIC", kind: "national-id", sides: "front and back" },
      PASSPORT,
    ],
    address: ["Utility bill under 3 months", "Bank statement under 3 months"],
  },
  SG: {
    code: "SG", name: "Singapore", taxId: "NRIC or FIN",
    ids: [
      { key: "singpass", label: "Singpass Myinfo", kind: "national-id", sides: "digital", digital: { name: "Singpass Myinfo", provider: "Singpass (GovTech)" } },
      { key: "nric", label: "NRIC", kind: "national-id", sides: "front and back" },
      PASSPORT,
    ],
    address: ["Myinfo registered address", "Utility bill under 3 months"],
  },
  GB: {
    code: "GB", name: "United Kingdom", taxId: "National Insurance number",
    ids: [PASSPORT, { key: "uk-dl", label: "Photocard driving licence", kind: "driving-licence", sides: "front and back" }],
    address: ["Council tax bill", "Utility bill under 3 months", "Bank statement under 3 months"],
  },
  BH: {
    code: "BH", name: "Bahrain", taxId: "CPR number",
    ids: [{ key: "cpr", label: "CPR smart card", kind: "national-id", sides: "front and back" }, PASSPORT],
    address: ["CPR address record", "Utility bill under 3 months"],
  },
  QA: {
    code: "QA", name: "Qatar", taxId: "QID number",
    ids: [{ key: "qid", label: "Qatar ID", kind: "national-id", sides: "front and back" }, PASSPORT],
    address: ["Kahramaa utility bill", "Bank statement under 3 months"],
  },
  KW: {
    code: "KW", name: "Kuwait", taxId: "Civil ID number",
    ids: [{ key: "civil-id", label: "Civil ID", kind: "national-id", sides: "front and back" }, PASSPORT],
    address: ["PACI address record", "Bank statement under 3 months"],
  },
  IN: {
    code: "IN", name: "India", taxId: "PAN",
    ids: [{ key: "aadhaar", label: "Aadhaar", kind: "national-id", sides: "front and back" }, PASSPORT],
    address: ["Aadhaar address", "Utility bill under 3 months"],
  },
  US: {
    code: "US", name: "United States", taxId: "SSN or ITIN",
    ids: [{ key: "us-dl", label: "Driver's licence or state ID", kind: "driving-licence", sides: "front and back" }, PASSPORT],
    address: ["Utility bill under 3 months", "Bank statement under 3 months"],
  },
  CH: {
    code: "CH", name: "Switzerland", taxId: "AHV number",
    ids: [{ key: "ch-id", label: "Swiss identity card", kind: "national-id", sides: "front and back" }, PASSPORT],
    address: ["Residence registration certificate", "Utility bill under 3 months"],
  },
  LU: {
    code: "LU", name: "Luxembourg", taxId: "Matricule",
    ids: [{ key: "lu-id", label: "Luxembourg identity card", kind: "national-id", sides: "front and back" }, PASSPORT],
    address: ["Certificate of residence", "Utility bill under 3 months"],
  },
  DE: {
    code: "DE", name: "Germany", taxId: "Steuer-ID",
    ids: [{ key: "de-id", label: "Personalausweis", kind: "national-id", sides: "front and back" }, PASSPORT],
    address: ["Meldebescheinigung", "Utility bill under 3 months"],
  },
  FR: {
    code: "FR", name: "France", taxId: "Numero fiscal",
    ids: [{ key: "fr-id", label: "Carte nationale d'identite", kind: "national-id", sides: "front and back" }, PASSPORT],
    address: ["Justificatif de domicile under 3 months"],
  },
};

const DEFAULT_COUNTRY: CountryKyc = {
  code: "XX", name: "Other", taxId: "Tax identification number",
  ids: [PASSPORT, { key: "national-id", label: "National ID card", kind: "national-id", sides: "front and back" }],
  address: ["Utility bill under 3 months", "Bank statement under 3 months"],
};

export function kycFor(country: string | undefined): CountryKyc {
  return (country && KYC_COUNTRIES[country]) || { ...DEFAULT_COUNTRY, code: country ?? "XX" };
}


/** Countries offered at sign-up, most common source markets for Dubai property first. */
export const SIGNUP_COUNTRIES: [string, string][] = [
  ["AE", "United Arab Emirates"], ["GB", "United Kingdom"], ["IN", "India"], ["SA", "Saudi Arabia"], ["PK", "Pakistan"], ["US", "United States"],
  ["DE", "Germany"], ["FR", "France"], ["CH", "Switzerland"], ["SG", "Singapore"], ["QA", "Qatar"], ["KW", "Kuwait"], ["BH", "Bahrain"],
  ["OM", "Oman"], ["EG", "Egypt"], ["JO", "Jordan"], ["LB", "Lebanon"], ["CA", "Canada"], ["AU", "Australia"], ["NG", "Nigeria"], ["ZA", "South Africa"],
  ["RU", "Russia"], ["CN", "China"], ["IT", "Italy"], ["NL", "Netherlands"], ["IE", "Ireland"], ["TR", "Turkey"], ["LU", "Luxembourg"],
];
export const FLAG = (code: string) => code.length === 2 ? String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "🌐";
export const DIAL: Record<string, string> = { AE: "+971", GB: "+44", IN: "+91", SA: "+966", PK: "+92", US: "+1", DE: "+49", FR: "+33", CH: "+41", SG: "+65", QA: "+974", KW: "+965", BH: "+973", OM: "+968", EG: "+20", JO: "+962", LB: "+961", CA: "+1", AU: "+61", NG: "+234", ZA: "+27", RU: "+7", CN: "+86", IT: "+39", NL: "+31", IE: "+353", TR: "+90", LU: "+352" };
