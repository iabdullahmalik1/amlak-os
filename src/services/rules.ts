/**
 * Product rules shared by the app, the console and the service layer.
 * One table, so a fee or limit shown to a customer is the same one the platform enforces.
 */
import type { Ccy } from "@/os/types";

/** Dirhams per unit, mid-market. The dirham is pegged to the dollar at 3.6725. */
export const MID: Record<Ccy, number> = { AED: 1, USD: 3.6725, EUR: 3.9812, GBP: 4.6735, SAR: 0.9793 };
export const toAed = (ccy: Ccy, amount: number) => Math.round(amount * MID[ccy] * 100) / 100;

/** Fees on Property Share and Property Vault orders. */
export const FEES = {
  primary: 0.02, // new offers, paid by the buyer
  secondary: 0.01, // resale, each side
  fund: 0, // vault entry fee, waived for the first close
  cardFx: 0.012, // card top-up in a currency other than AED
} as const;

export type DepositMethod = "applepay" | "googlepay" | "card" | "aani" | "bank";

/** Per top-up limits in dirhams. Larger sums go by bank transfer, which is checked by the payments team. */
export const DEPOSIT_LIMITS: Record<DepositMethod, { min: number; max: number; label: string }> = {
  applepay: { min: 50, max: 20_000, label: "Apple Pay" },
  googlepay: { min: 50, max: 20_000, label: "Google Pay" },
  card: { min: 50, max: 50_000, label: "Card" },
  aani: { min: 50, max: 250_000, label: "Aani" },
  bank: { min: 500, max: 5_000_000, label: "Bank transfer" },
};

export const WITHDRAW_MIN = 50;
