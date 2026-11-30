import * as React from "react";
import { useOS, type MakerQuote } from "./store";
import type { Order, TokenAsset } from "./types";

/* The resale market, computed the same way in every tab: customer orders from the shared store, the liquidity
   provider's quotes from its settings, and a trade tape derived from the clock, so two screens never disagree. */

export const MM_DEFAULT: MakerQuote = { spread: 0.6, levels: 4, size: 140, skew: 0, auto: true };
export const MAKER_ID = "p_rami";
const SIZE_STEPS = [1, 1.6, 2.2, 3.4, 4.1, 5];
const STEP = 0.3;

export type Level = { price: number; units: number; own?: boolean; orderId?: string; who?: string };
export type Trade = { at: number; price: number; units: number; side: "buy" | "sell"; real?: boolean };

const hash = (s: string) => {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); }
  // Final mix, so neighbouring inputs give unrelated values.
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return (x >>> 0) / 4294967295;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

export function useQuote(tokenId: string): MakerQuote {
  const q = useOS((s) => s.market.mm?.[tokenId]);
  return q ?? MM_DEFAULT;
}

/** Re-render every `ms` milliseconds. */
export function useNow(ms = 1000) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

/** The maker's own levels around the mid, with the lean applied. Empty when halted or switched off. */
export function makerLevels(a: TokenAsset, q: MakerQuote, halted: boolean) {
  if (halted || !q.auto) return { asks: [] as Level[], bids: [] as Level[] };
  const mid = a.lastPrice + q.skew;
  const asks = Array.from({ length: q.levels }, (_, i) => ({ price: r2(mid + q.spread / 2 + i * STEP), units: Math.round(q.size * SIZE_STEPS[i]), own: true }));
  const bids = Array.from({ length: q.levels }, (_, i) => ({ price: r2(mid - q.spread / 2 - i * STEP), units: Math.round(q.size * SIZE_STEPS[i] * 0.9), own: true }));
  return { asks, bids };
}

/** Full book: resting customer orders first, then the maker's quotes. */
export function useBook(a: TokenAsset, depth = 5) {
  const orders = useOS((s) => s.orders.filter((o) => o.assetId === a.id && o.venue === "secondary" && o.status === "open"));
  const q = useQuote(a.id);
  const halted = useOS((s) => s.market.halted.includes(a.id));
  return React.useMemo(() => {
    const m = makerLevels(a, q, halted);
    const fromOrders = (o: Order): Level => ({ price: o.price, units: o.units, orderId: o.id, who: o.personId, own: o.personId === MAKER_ID });
    const asks = [...orders.filter((o) => o.kind === "sell").map(fromOrders), ...m.asks].sort((x, y) => x.price - y.price).slice(0, depth);
    const bids = [...orders.filter((o) => o.kind === "buy").map(fromOrders), ...m.bids].sort((x, y) => y.price - x.price).slice(0, depth);
    return { asks, bids, halted, spread: asks[0] && bids[0] ? r2(asks[0].price - bids[0].price) : 0 };
  }, [orders, a.lastPrice, a.id, q, halted, depth]);
}

/** Trades: fills recorded in the store, then the tape for the last few minutes from the clock. */
export function useTape(a: TokenAsset, n = 18) {
  const now = useNow(1000);
  const q = useQuote(a.id);
  const halted = useOS((s) => s.market.halted.includes(a.id));
  const fills = useOS((s) => s.orders.filter((o) => o.assetId === a.id && o.venue === "secondary" && o.status === "settled"));
  return React.useMemo(() => {
    const B = 6000;
    const cur = Math.floor(now / B);
    const out: Trade[] = [];
    for (let b = cur; b > cur - 140 && out.length < n; b--) {
      if (halted && b > cur - 6) continue;
      if (hash(`${a.id}|${b}`) > 0.5) continue;
      const side = hash(`${a.id}|${b}|s`) > 0.48 ? "buy" : "sell";
      const px = r2(a.lastPrice + q.skew + (side === "buy" ? 1 : -1) * q.spread / 2 * (0.6 + hash(`${a.id}|${b}|p`) * 0.8) - 0.12 + hash(`${a.id}|${b}|d`) * 0.24);
      out.push({ at: b * B + Math.floor(hash(`${a.id}|${b}|t`) * B), price: px, units: 4 + Math.floor(hash(`${a.id}|${b}|u`) ** 2 * 260), side });
    }
    const real: Trade[] = fills.map((o) => ({ at: Date.parse(o.at), price: o.price, units: o.units, side: o.kind === "sell" ? "sell" : "buy", real: true }));
    return [...real, ...out].sort((x, y) => y.at - x.at).slice(0, n);
  }, [Math.floor(now / 6000), a.id, a.lastPrice, q, halted, fills, n]);
}

/** Price series for the chart: the stored monthly history, then today's intraday path from the tape. */
export function intraday(a: TokenAsset, now: number, points = 60) {
  const B = 60000;
  const cur = Math.floor(now / B);
  return Array.from({ length: points }, (_, i) => {
    const b = cur - (points - 1 - i);
    const wave = Math.sin(b / 7 + hash(a.id) * 6) * 0.35 + Math.sin(b / 19) * 0.5;
    return r2(a.lastPrice + wave * (i / points) + (hash(`${a.id}|m|${b}`) - 0.5) * 0.3 - 0.4 * (1 - i / points));
  });
}

export const fmtPx = (n: number) => n.toFixed(2);
