/**
 * Amlak OS service layer.
 *
 * Screens call these functions instead of writing to the store. Each call checks its input
 * against the product rules, waits a realistic moment, applies the change through the store
 * (the mock back end, persisted in this browser) and writes an audit event. Swapping the mock
 * for a real HTTP adapter changes this file only; screens keep the same calls and results.
 */
import { useOS } from "@/os/store";
import type { Ccy } from "@/os/types";
import { DEPOSIT_LIMITS, FEES, WITHDRAW_MIN, toAed, type DepositMethod } from "./rules";

export type Result<T = void> = { ok: true; data: T } | { ok: false; code: string; message: string };
const ok = <T,>(data: T): Result<T> => ({ ok: true, data });
const fail = (code: string, message: string): Result<never> => ({ ok: false, code, message });

/** Network-like delay so screens show their pending states. */
const LATENCY = { quick: 350, normal: 900, payment: 1600 };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const S = () => useOS.getState();
const aed = (n: number) => `AED ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------ Wallet ------------------------------------------------------------------ */

export interface DepositInput { personId: string; ccy: Ccy; amount: number; method: DepositMethod; source: string }

export function checkDeposit({ ccy, amount, method }: Pick<DepositInput, "ccy" | "amount" | "method">): Result<{ aed: number }> {
  const lim = DEPOSIT_LIMITS[method];
  const inAed = toAed(ccy, amount);
  if (!amount || amount <= 0) return fail("amount", "Enter an amount.");
  if (inAed < lim.min) return fail("min", `The smallest top-up by ${lim.label} is ${aed(lim.min)}.`);
  if (inAed > lim.max) return fail("max", `${lim.label} takes up to ${aed(lim.max)} at a time. Use ${method === "aani" ? "a bank transfer" : "Aani or a bank transfer"} for more.`);
  return ok({ aed: inAed });
}

async function deposit(input: DepositInput): Promise<Result<{ ref: string }>> {
  const check = checkDeposit(input);
  if (!check.ok) return check;
  await wait(input.method === "card" ? LATENCY.payment + 1000 : LATENCY.payment);
  const rail = input.method === "aani" ? "Aani" : input.method === "bank" ? "Bank transfer" : "Card";
  S().addFunds(input.personId, input.ccy, input.amount, rail, input.source);
  return ok({ ref: `TOP-${Date.now().toString(36).toUpperCase()}` });
}

async function withdraw({ personId, amount }: { personId: string; amount: number }): Promise<Result> {
  const cash = S().wallets[personId] ?? 0;
  if (amount < WITHDRAW_MIN) return fail("min", `The smallest withdrawal is ${aed(WITHDRAW_MIN)}.`);
  if (amount > cash) return fail("balance", `Your wallet holds ${aed(cash)}.`);
  await wait(LATENCY.normal);
  S().withdraw(personId, amount);
  return ok(undefined);
}

async function exchange({ personId, from, to, amount, rate }: { personId: string; from: Ccy; to: Ccy; amount: number; rate: number }): Promise<Result> {
  if (from === to) return fail("same", "Choose two different currencies.");
  const st = S();
  const held = from === "AED" ? st.wallets[personId] ?? 0 : st.fx[personId]?.[from] ?? 0;
  if (!amount || amount > held) return fail("balance", `You hold ${from} ${held.toLocaleString("en-US")}.`);
  await wait(LATENCY.quick);
  st.convert(personId, from, to, amount, rate);
  return ok(undefined);
}

/* ------------------------------------------------------------------ Property Share and Vaults ------------------------------------------------------------------ */

export interface OrderInput { personId: string; assetId: string; side: "buy" | "sell"; units: number; price: number }

export function quoteOrder({ assetId, side, units, price }: Omit<OrderInput, "personId">) {
  const st = S();
  const token = st.tokens.find((t) => t.id === assetId);
  const fund = st.funds.find((f) => f.id === assetId);
  const venue: "primary" | "secondary" | "fund" = fund ? "fund" : token?.status === "Live" ? "secondary" : "primary";
  const gross = Math.round(units * price * 100) / 100;
  const rate = venue === "primary" ? FEES.primary : venue === "secondary" ? FEES.secondary : FEES.fund;
  const fee = Math.round(gross * rate);
  return { venue, gross, fee, total: side === "sell" ? gross - fee : gross + fee, token, fund };
}

async function placeOrder(input: OrderInput): Promise<Result<{ orderId: string; ref: string }>> {
  const st = S();
  const q = quoteOrder(input);
  if (!q.token && !q.fund) return fail("asset", "This property is no longer offered.");
  if (input.units < 1) return fail("units", "Choose at least one share.");
  if (q.token && st.market.halted.includes(q.token.id)) return fail("halted", "Trading in this property is paused. You can try again later today.");
  if (input.side === "buy") {
    const cash = st.wallets[input.personId] ?? 0;
    if (q.total > cash) return fail("balance", `This needs ${aed(q.total)}. Your wallet holds ${aed(cash)}.`);
    if (q.venue === "primary" && q.token && q.token.sold + input.units > q.token.supply) return fail("supply", `Only ${(q.token.supply - q.token.sold).toLocaleString("en-US")} shares are left in this offer.`);
    if (q.fund && q.gross < q.fund.minInvest) return fail("min", `The smallest investment in this vault is ${aed(q.fund.minInvest)}.`);
  } else {
    const owned = st.holdings.filter((h) => h.personId === input.personId && h.assetId === input.assetId).reduce((a, h) => a + h.units, 0);
    if (input.units > owned) return fail("units", `You own ${owned.toLocaleString("en-US")} shares.`);
  }
  await wait(LATENCY.normal);
  const order = st.placeOrder({
    personId: input.personId, assetId: input.assetId, units: input.units, price: input.price,
    kind: input.side === "sell" ? "sell" : q.venue === "secondary" ? "buy" : "subscribe", venue: q.venue,
  });
  return ok({ orderId: order.id, ref: order.ref });
}

/* ------------------------------------------------------------------ Home, finance, identity ------------------------------------------------------------------ */

async function payRent({ tenancyId, amount }: { tenancyId: string; amount: number }): Promise<Result> {
  const t = S().tenancies.find((x) => x.id === tenancyId);
  if (!t) return fail("tenancy", "This tenancy is no longer active.");
  await wait(LATENCY.payment);
  S().payRent(tenancyId, amount);
  return ok(undefined);
}

async function acceptOffer({ caseId, bankId, by }: { caseId: string; bankId: string; by: string }): Promise<Result> {
  const c = S().cases.find((x) => x.id === caseId);
  if (!c) return fail("case", "This request is closed.");
  await wait(LATENCY.normal);
  S().acceptOffer(caseId, bankId, by);
  return ok(undefined);
}

async function submitKyc({ personId }: { personId: string }): Promise<Result> {
  const k = S().kyc.find((x) => x.personId === personId);
  if (!k) return fail("kyc", "Start verification first.");
  await wait(LATENCY.normal);
  S().submitKyc(personId);
  return ok(undefined);
}

export const api = {
  wallet: { deposit, withdraw, exchange, checkDeposit },
  orders: { place: placeOrder, quote: quoteOrder },
  homes: { payRent },
  finance: { acceptOffer },
  identity: { submitKyc },
};

/* ------------------------------------------------------------------ React hook ------------------------------------------------------------------ */

import * as React from "react";

/** Run a service call with a pending flag and the last error, for buttons and sheets. */
export function useCall<A extends unknown[], T>(fn: (...a: A) => Promise<Result<T>>) {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const run = React.useCallback(async (...a: A): Promise<Result<T>> => {
    setPending(true); setError(null);
    try {
      const r = await fn(...a);
      if (!r.ok) setError(r.message);
      return r;
    } finally { setPending(false); }
  }, [fn]);
  return { run, pending, error, clear: () => setError(null) };
}
