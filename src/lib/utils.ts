import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...v: ClassValue[]) => twMerge(clsx(v));

const nf0 = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** AED amounts. compact: 1.88M, 412K. */
export function aed(n: number, opts: { compact?: boolean; decimals?: boolean; sign?: boolean } = {}) {
  const sign = opts.sign && n > 0 ? "+" : "";
  if (opts.compact) return `${sign}AED ${compact(n)}`;
  return `${sign}AED ${opts.decimals ? nf2.format(n) : nf0.format(n)}`;
}

export function compact(n: number) {
  const a = Math.abs(n);
  if (a >= 1e9) return `${trim(n / 1e9)}B`;
  if (a >= 1e6) return `${trim(n / 1e6)}M`;
  if (a >= 1e4) return `${trim(n / 1e3)}K`;
  return nf0.format(n);
}
const trim = (x: number) => (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2)).replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1");

export const num = (n: number) => nf0.format(n);
export const num2 = (n: number) => nf2.format(n);
export const pct = (n: number, dp = 1) => `${n.toFixed(dp)}%`;

const df = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dfs = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const tf = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
export const date = (iso: string) => df.format(new Date(iso));
export const dateShort = (iso: string) => dfs.format(new Date(iso));
export const time = (iso: string) => tf.format(new Date(iso));
export const dateTime = (iso: string) => `${dfs.format(new Date(iso))}, ${tf.format(new Date(iso))}`;

export function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 0) {
    const d = Math.round(-s / 86400);
    if (d >= 1) return `in ${d} day${d > 1 ? "s" : ""}`;
    const h = Math.round(-s / 3600);
    return h >= 1 ? `in ${h} h` : "soon";
  }
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : date(iso);
}

export const daysUntil = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5);

export function greeting(name: string) {
  const h = new Date().getHours();
  const first = name.split(" ")[0];
  return `${h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"}, ${first}`;
}

export const initials = (name: string) => name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export function sum<T>(arr: T[], f: (x: T) => number) {
  return arr.reduce((a, x) => a + f(x), 0);
}
