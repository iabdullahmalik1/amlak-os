/* How a price is shown, the same way on every card, page and pin.
   Cards lead with the name of the home, then the price with its label. Listing prices on cards are rounded the way
   Dubai portals and developers round them (AED 1.75M, AED 820K); detail pages show the full figure. Where the figure is
   the lowest of a range it says so: "From" for off-plan, Property Share and monthly finance. A ready home's asking price
   is a single figure, so it is labelled "Asking price" rather than "From", which advertising rules would treat as
   misleading. */
import { money } from "./i18n";
import type { Lang } from "@/os/store";

export type PriceParts = { label: string; value: string; suffix?: string; full: string };

/** Card price: compact for sale, full for rent (rent is quoted to the dirham in Dubai). */
export function listingPrice(l: { purpose: "sale" | "rent"; price: number }, p: { status?: "Ready" | "Off-plan" }, lang: Lang = "en"): PriceParts {
  const ar = lang === "ar";
  if (l.purpose === "rent") return { label: ar ? "الإيجار" : "Rent", value: money(l.price, lang), suffix: ar ? "/سنة" : "/year", full: money(l.price, lang) };
  const value = money(l.price, lang, { compact: l.price >= 100000 });
  if (p.status === "Off-plan") return { label: ar ? "يبدأ من" : "From", value, full: money(l.price, lang) };
  return { label: ar ? "السعر المطلوب" : "Asking price", value, full: money(l.price, lang) };
}

/** Indicative home finance per month from partner banks: 20% down, 25 years, at the indicative profit rate. */
export const FINANCE = { down: 0.2, years: 25, rate: 0.0449 } as const;
export function monthlyFinance(price: number, f: { down: number; years: number; rate: number } = FINANCE) {
  const P = price * (1 - f.down), r = f.rate / 12, n = f.years * 12;
  return Math.round((P * r) / (1 - Math.pow(1 + r, -n)) / 10) * 10;
}
