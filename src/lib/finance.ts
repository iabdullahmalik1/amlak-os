/* Matching a home to partner banks' finance products. One source for the customer's top three (property page) and the
   bank's own view of where it ranks (Partner Hub, Products). A bank's rate is its own setting when it has made one,
   otherwise the product's published "from" rate plus a fixed step per bank, so the order is stable. */
import type { FinProduct, Org } from "@/os/types";
import { monthlyFinance } from "./price";

export const RATE_STEP: Record<string, number> = { dib: 0, ei: 0.1, adib: 0.15, mashreq: 0.2, ajman: 0.3, enbd: 0, hsbc: 0.12 };

export function bankRate(product: FinProduct, bankId: string, rates: Record<string, number>) {
  return rates[`${product.id}:${bankId}`] ?? Math.round((product.rateFrom + (RATE_STEP[bankId] ?? 0.25)) * 100) / 100;
}

/** Which catalogue product fits a home and a buyer. Islamic first, as Amlak is a Sharia-compliant company; a resident
    buying a ready home can also choose to see conventional loans (S4 working group, 18 Dec 2026). */
export function productFor(products: FinProduct[], o: { offplan: boolean; overseas: boolean; conventional?: boolean }) {
  const id = o.overseas ? "fp2" : o.offplan ? "fp3" : o.conventional ? "fp8" : "fp1";
  return products.find((x) => x.status === "live" && x.id === id);
}

export interface Ranked { bank: Org; rate: number; pay: number; rank: number }

/** Every bank offering the product, lowest rate first, with the monthly payment on this price. */
export function rankBanks(product: FinProduct, price: number, orgs: Org[], rates: Record<string, number>): Ranked[] {
  const down = 1 - product.maxLtv / 100;
  return product.banks
    .map((b) => ({ bank: orgs.find((o) => o.id === b)!, rate: bankRate(product, b, rates) }))
    .filter((r) => r.bank)
    .sort((a, b) => a.rate - b.rate || a.bank.name.localeCompare(b.bank.name))
    .map((r, i) => ({ ...r, rank: i + 1, pay: monthlyFinance(price, { down, years: product.tenorMax, rate: r.rate / 100 }) }));
}
