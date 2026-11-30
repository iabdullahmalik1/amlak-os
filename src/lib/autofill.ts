import { makePdf } from "./pdf";

/*
  Auto-fill: read a term sheet or valuation PDF in the browser and lift the figures a form needs.
  Nothing leaves the device. pdf.js loads only when a file is chosen.
*/

export async function readPdfText(file: File): Promise<string> {
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return await file.text();
  const pdfjs = await import("pdfjs-dist");
  const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const lines: string[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, 12); n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    // Group text runs that share a baseline into one line, left to right.
    const rows = new Map<number, { x: number; s: string }[]>();
    for (const it of content.items as { str: string; transform: number[] }[]) {
      if (!it.str?.trim()) continue;
      const y = Math.round(it.transform[5] / 3) * 3;
      rows.set(y, [...(rows.get(y) ?? []), { x: it.transform[4], s: it.str }]);
    }
    [...rows.entries()].sort((a, b) => b[0] - a[0]).forEach(([, r]) => lines.push(r.sort((a, b) => a.x - b.x).map((x) => x.s).join("  ")));
  }
  return lines.join("\n");
}

const num = (s?: string) => (s ? Number(s.replace(/[^\d.]/g, "")) : NaN);
const money = (s?: string) => {
  if (!s) return NaN;
  const m = s.match(/([\d.,]+)\s*(m|mn|million|k|thousand)?\b/i);
  if (!m) return NaN;
  const v = num(m[1]);
  const unit = (m[2] ?? "").toLowerCase();
  return unit.startsWith("m") ? v * 1e6 : unit.startsWith("k") || unit === "thousand" ? v * 1e3 : v;
};
function after(text: string, labels: string[]): string | undefined {
  for (const l of labels) {
    const m = text.match(new RegExp(`${l}\\s*[:\\-]?\\s+([^\\n]+)`, "i"));
    if (m) return m[1].trim();
  }
  return undefined;
}

export interface TermSheet {
  building?: string; community?: string; type?: string; beds?: number; area?: number; value?: number; rent?: number; serviceCharge?: number;
  titleDeed?: string; makani?: string; valuer?: string; valuation?: number; price?: number; min?: number; cap?: number; mgmt?: number; reserve?: number; growth?: number; days?: number;
}

/** Lift tokenization terms from free text: labelled lines first, then common phrasings. */
export function parseTermSheet(text: string): TermSheet {
  const t = text.replace(/ /g, " ");
  const out: TermSheet = {};
  const building = after(t, ["Building", "Property name", "Asset"]);
  if (building) out.building = building.split(/,|  /)[0].trim();
  const community = after(t, ["Community", "Area", "Location", "District"]);
  if (community && !/sq/i.test(community)) out.community = community.split(/,|  /)[0].trim();
  const type = t.match(/\b(Apartment|Villa|Townhouse|Penthouse|Office)\b/i)?.[1];
  if (type) out.type = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
  const beds = t.match(/(\d+)\s*(?:bed|bedroom|br)\b/i)?.[1] ?? after(t, ["Bedrooms"]);
  if (beds && !isNaN(num(beds))) out.beds = num(beds);
  const area = t.match(/([\d,]{3,7})\s*(?:sq\.?\s?ft|square feet|sqft)/i)?.[1] ?? after(t, ["Built-up area", "Area, sq ft", "Size"]);
  if (area && !isNaN(num(area))) out.area = num(area);
  const valuation = money(after(t, ["Market value", "Valuation", "Valued at", "Appraised value"]));
  if (!isNaN(valuation)) { out.valuation = valuation; out.value = valuation; }
  const rent = money(after(t, ["Annual rent", "Contracted rent", "Rent per annum", "Gross rent"]));
  if (!isNaN(rent)) out.rent = rent;
  const sc = after(t, ["Service charge"]);
  if (sc) { const v = num(sc.match(/[\d.]+/)?.[0]); if (!isNaN(v)) out.serviceCharge = v; }
  const deed = after(t, ["Title deed number", "Title deed", "Title no"]);
  if (deed) out.titleDeed = deed.match(/[\w-]+/)?.[0];
  const makani = after(t, ["Makani number", "Makani"]);
  if (makani) out.makani = makani.replace(/[^\d ]/g, "").trim();
  const valuer = t.match(/\b(ValuStrat|Cavendish Maxwell|Knight Frank)\b/i)?.[1]?.toLowerCase();
  if (valuer) out.valuer = valuer.startsWith("valu") ? "valustrat" : valuer.startsWith("cav") ? "cavendish" : "kf";
  const price = after(t, ["Token price", "Price per token", "Unit price"]);
  if (price && !isNaN(num(price))) out.price = num(price);
  const min = after(t, ["Minimum investment", "Minimum subscription", "Minimum"]);
  if (min && !isNaN(money(min))) out.min = money(min);
  const cap = after(t, ["Cap per investor", "Maximum per investor", "Investor cap"]);
  if (cap) out.cap = num(cap.match(/[\d.]+/)?.[0]);
  const mgmt = after(t, ["Management fee"]);
  if (mgmt) out.mgmt = num(mgmt.match(/[\d.]+/)?.[0]);
  const reserve = after(t, ["Maintenance reserve", "Reserve"]);
  if (reserve) out.reserve = num(reserve.match(/[\d.]+/)?.[0]);
  const growth = after(t, ["Growth assumption", "Capital growth", "Value growth"]);
  if (growth) out.growth = num(growth.match(/[\d.]+/)?.[0]);
  const days = after(t, ["Offer period", "Subscription period"]);
  if (days) out.days = num(days.match(/\d+/)?.[0]);
  (Object.keys(out) as (keyof TermSheet)[]).forEach((k) => { const v = out[k]; if (v === undefined || (typeof v === "number" && isNaN(v)) || v === "") delete out[k]; });
  return out;
}

/** A sample term sheet to try the import with. Figures are illustrative. */
export async function sampleTermSheet() {
  await makePdf({
    file: "Sample term sheet, Delphine Tower.pdf", title: "Term sheet", subtitle: "Delphine Tower, Dubai Marina. Illustrative sample for the Amlak OS prototype", label: "Sample",
    meta: [["Prepared", new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })], ["Status", "Draft for approval"]],
    sections: [
      { heading: "Property", pairs: [["Building", "Delphine Tower"], ["Community", "Dubai Marina"], ["Type", "Apartment, 2 bed"], ["Built-up area", "1,340 sq ft"], ["Title deed number", "TD-2026-118407"], ["Makani number", "16728 94031"], ["Service charge", "19 AED per sq ft"]] },
      { heading: "Valuation and income", pairs: [["Valuer", "ValuStrat"], ["Market value", "AED 2,950,000"], ["Annual rent", "AED 182,000"], ["Management fee", "5% of rent"], ["Maintenance reserve", "3% of rent"], ["Growth assumption", "4% a year, from the valuer's report"]] },
      { heading: "Offer", pairs: [["Token price", "AED 100"], ["Minimum investment", "AED 2,000"], ["Cap per investor", "15% of supply"], ["Offer period", "21 days"]] },
      { text: "This sample shows the fields Amlak OS reads from a term sheet. It is not an offer and the figures are illustrative." },
    ],
  });
}
