import * as React from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT, useDate, useLang } from "@/lib/i18n";
import { go, setQuery } from "@/lib/router";
import { cn, num, sum } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { OrgLogo, Photo, Donut } from "@/ui/kit";
import { AppSheet, Btn, Chip, Keypad, Pill, Screen, Segment, Done, AppEmpty } from "./ui";
import { LineChart, useHoldings } from "./common";
import { AmlakTile } from "@/brand/brand";
import { CardSection, RentMandate } from "./card";
import type { Ccy } from "@/os/types";
import { MID, DEPOSIT_LIMITS, type DepositMethod } from "@/services/rules";
import { api } from "@/services/api";
import { makePdf, aedText, ccyText, dateText } from "@/lib/pdf";

/* -------------------------------- Statement -------------------------------- */

export type Txn = { id: string; at: string; title: string; sub: string; amount: number; icon: string; pending?: boolean };

/** One statement per customer: payments in and out of the wallet, orders, and rental income from tokens. */
export function useStatement(personId: string) {
  const me = useOS((s) => s.people.find((p) => p.id === personId));
  const ledger = useOS((s) => s.ledger);
  const orders = useOS((s) => s.orders);
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const holdings = useOS((s) => s.holdings);
  return React.useMemo(() => {
    const wallet = `${me?.name} wallet`;
    const out: Txn[] = [];
    ledger.forEach((l) => {
      if (l.to === wallet && l.from !== "Secondary market") out.push({ id: l.id, at: l.at, title: l.rail === "Internal" ? l.memo : `${l.rail}`, sub: l.rail === "Internal" ? l.from : l.memo, amount: l.amount, icon: l.rail === "Internal" ? "coins" : "arrow-down-left" });
      else if (l.from === wallet && (l.memo === "Withdrawal" || l.memo === "Monthly rent")) out.push({ id: l.id, at: l.at, title: l.memo, sub: l.to, amount: -l.amount, icon: l.memo === "Withdrawal" ? "arrow-up-right" : "key-round" });
    });
    orders.filter((o) => o.personId === personId && o.status !== "cancelled").forEach((o) => {
      const tk = tokens.find((x) => x.id === o.assetId);
      const fd = funds.find((x) => x.id === o.assetId);
      const name = tk?.symbol ?? fd?.short ?? "";
      if (o.kind === "sell" && o.status !== "settled") return;
      out.push({ id: o.id, at: o.at, title: o.kind === "sell" ? `Sold ${num(o.units)} ${name}` : o.kind === "buy" ? `Bought ${num(o.units)} ${name}` : `${name} subscription`, sub: o.ref, amount: o.kind === "sell" ? o.amount - o.fee : -(o.amount + o.fee), icon: o.kind === "sell" ? "trending-up" : "shopping-bag", pending: o.status === "pending" });
    });
    holdings.filter((h) => h.personId === personId && h.kind === "token").forEach((h) => {
      const tk = tokens.find((x) => x.id === h.assetId);
      tk?.distributions.slice(-4).forEach((d) => out.push({ id: `${h.assetId}-${d.date}`, at: d.date, title: `${tk.symbol} rent`, sub: `${num(h.units)} × AED ${d.perToken.toFixed(3)}`, amount: Math.round(h.units * d.perToken * 100) / 100, icon: "coins" }));
    });
    return out.sort((a, b) => b.at.localeCompare(a.at));
  }, [me?.name, ledger, orders, tokens, funds, holdings, personId]);
}

/** A virtual IBAN for each wallet, held at the custodian bank. */
export function ibanFor(personId: string) {
  let h = 0;
  for (const c of personId) h = (h * 31 + c.charCodeAt(0)) % 1e9;
  const d = String(h).padStart(9, "0");
  return `AE38 0960 0000 ${d.slice(0, 4)} ${d.slice(4, 8)} ${d.slice(8)}12`;
}

/* -------------------------------- Portfolio -------------------------------- */

const COLORS = { token: "var(--brand)", fund: "#d4b81f", cash: "#64748b" };

export function Portfolio() {
  const t = useT();
  const money = useMoney();
  const date = useDate();
  const lang = useLang();
  const me = usePersona();
  const rows = useHoldings(me.id);
  const cash = useOS((s) => s.wallets[me.id] ?? 0);
  const orders = useOS((s) => s.orders.filter((o) => o.personId === me.id && (o.status === "open" || o.status === "pending")));
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const cancelOrder = useOS((s) => s.cancelOrder);
  const statement = useStatement(me.id);
  const invested = sum(rows, (r) => r.value);
  const cost = sum(rows, (r) => r.cost);
  const total = invested + cash;
  const tokenV = sum(rows.filter((r) => r.kind === "token"), (r) => r.value);
  const fundV = invested - tokenV;
  const income = sum(statement.filter((s) => s.icon === "coins"), (s) => s.amount);
  const series = React.useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const v = sum(rows, (r) => {
      const h = r.token?.history ?? r.fund?.history ?? [];
      const at = h[Math.max(0, h.length - 12 + i)] ?? r.price;
      return r.units * at;
    });
    return Math.round(v + cash);
  }), [rows, cash]);
  const months = lang === "ar" ? ["ديس", "ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف"] : ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const [view, setView] = React.useState<"all" | "token" | "fund">("all");
  const list = rows.filter((r) => view === "all" || r.kind === view);
  return (
    <Screen title={t("Portfolio", "استثماراتي")}>
      <div className="px-5">
        <div className="text-[13px] text-muted">{t("Total value", "القيمة الإجمالية")}</div>
        <div className="text-[36px] font-bold tracking-[-0.03em] tabular">{money(total, { decimals: true })}</div>
        <div className={cn("text-[15px] font-semibold tabular", invested - cost >= 0 ? "text-brand-ink" : "text-danger")}>{money(invested - cost, { sign: true, decimals: true })} · {cost ? (((invested - cost) / cost) * 100).toFixed(2) : "0.00"}%</div>
      </div>
      <LineChart className="mt-2 px-2" data={series} labels={months} height={140} format={(n) => money(n, { compact: true })} />
      <div className="mx-4 mt-4 flex items-center gap-4 rounded-[20px] bg-surface p-4 edge">
        <Donut parts={[{ value: tokenV, color: COLORS.token }, { value: fundV, color: COLORS.fund }, { value: cash, color: COLORS.cash }]} size={96} thickness={12} />
        <div className="min-w-0 flex-1 space-y-2">
          {[[t("Property Share", "رموز عقارية"), tokenV, COLORS.token], [t("Vaults", "الخزائن"), fundV, COLORS.fund], [t("Cash", "النقد"), cash, COLORS.cash]].map(([k, v, c]) => (
            <div key={k as string} className="flex items-center gap-2 text-[14px]"><span className="size-2.5 rounded-full" style={{ background: c as string }} /><span className="flex-1">{k}</span><span className="font-semibold tabular">{money(v as number, { compact: true })}</span></div>
          ))}
        </div>
      </div>
      <div className="mx-4 mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-[18px] bg-surface p-4 edge"><div className="text-[13px] text-muted">{t("Rent received", "الإيجار المستلم")}</div><div className="text-[20px] font-bold text-brand-ink tabular">{money(income, { decimals: true })}</div></div>
        <div className="rounded-[18px] bg-surface p-4 edge"><div className="text-[13px] text-muted">{t("Next payout", "الدفعة القادمة")}</div><div className="text-[20px] font-bold tabular">{date(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 5))}</div></div>
      </div>

      {orders.length > 0 && (
        <>
          <div className="px-5 pb-2 pt-6 text-[20px] font-bold tracking-[-0.02em]">{t("Open orders", "الطلبات المفتوحة")}</div>
          <div className="mx-4 overflow-hidden rounded-[18px] bg-surface edge">
            {orders.map((o, i) => {
              const tk = tokens.find((x) => x.id === o.assetId);
              const fd = funds.find((x) => x.id === o.assetId);
              return (
                <div key={o.id} className={cn("flex items-center gap-3 px-4 py-3", i > 0 && "border-t border-[var(--border)]")}>
                  <span className={cn("grid size-9 place-items-center rounded-full", o.kind === "sell" ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-ink")}><Icon name={o.kind === "sell" ? "arrow-up-right" : "arrow-down-left"} className="size-[18px]" /></span>
                  <div className="min-w-0 flex-1"><div className="truncate text-[15px] font-semibold">{o.kind === "sell" ? t("Sell", "بيع") : o.kind === "buy" ? t("Buy", "شراء") : t("Subscribe", "اكتتاب")} {num(o.units)} {tk?.symbol ?? fd?.short}</div><div className="text-[13px] text-muted tabular">{o.price.toFixed(2)} · {money(o.amount, { compact: true })}</div></div>
                  {o.status === "open" ? <Btn size="sm" variant="secondary" onClick={() => { cancelOrder(o.id); toast(t("Order cancelled", "تم إلغاء الطلب")); }}>{t("Cancel", "إلغاء")}</Btn> : <Pill tone="gold">{t("Allocating", "قيد التخصيص")}</Pill>}
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="flex items-center justify-between px-5 pb-2 pt-6"><div className="text-[20px] font-bold tracking-[-0.02em]">{t("Holdings", "الأصول")}</div></div>
      <div className="px-4"><Segment value={view} onChange={setView} options={[["all", t("All", "الكل")], ["token", t("Shares", "الرموز")], ["fund", t("Vaults", "الخزائن")]]} /></div>
      <div className="mx-4 mt-3 overflow-hidden rounded-[18px] bg-surface edge">
        {list.map((r, i) => (
          <button key={r.assetId} type="button" onClick={() => go(r.kind === "fund" ? "c.fund" : "c.asset", r.assetId)} className={cn("flex w-full items-center gap-3 px-4 py-3 text-start active:bg-surface-2", i > 0 && "border-t border-[var(--border)]")}>
            <Photo k={r.property?.images[0] ?? r.fund?.image ?? "c1"} className="size-11 shrink-0 rounded-[12px]" w={160} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{r.symbol || r.name}</span><span className="block truncate text-[13px] text-muted">{num(r.units)} {r.kind === "fund" ? t("units", "وحدة") : t("shares", "رمز")} · {r.name}</span></span>
            <span className="text-end"><span className="block text-[15px] font-semibold tabular">{money(r.value, { compact: r.value >= 100000 })}</span><span className={cn("block text-[12px] font-semibold tabular", r.gain >= 0 ? "text-brand-ink" : "text-danger")}>{money(r.gain, { sign: true })}</span></span>
          </button>
        ))}
        {!list.length && <AppEmpty icon="trending-up" title={t("Nothing here yet", "لا شيء بعد")} text={t("Property shares and funds you buy appear here with their income.", "تظهر هنا رموز العقارات والصناديق التي تشتريها")} action={t("Explore investments", "استكشف الاستثمارات")} onAction={() => go("c.invest")} />}
      </div>
      <div className="px-4 pt-3"><Btn variant="secondary" className="w-full" icon="plus" onClick={() => go("c.invest")}>{t("Invest more", "استثمر المزيد")}</Btn></div>
    </Screen>
  );
}

/* ---------------------------------- Wallet --------------------------------- */

/* ------------------------------ Global wallet ------------------------------ */

export const CCYS: Ccy[] = ["AED", "USD", "EUR", "GBP", "SAR"];
export { MID } from "@/services/rules";
export const SPREAD = 0.0035;
export const CCY_META: Record<Ccy, { name: string; flag: string; sym: string }> = {
  AED: { name: "UAE dirham", flag: "🇦🇪", sym: "د.إ" }, USD: { name: "US dollar", flag: "🇺🇸", sym: "$" }, EUR: { name: "Euro", flag: "🇪🇺", sym: "€" },
  GBP: { name: "British pound", flag: "🇬🇧", sym: "£" }, SAR: { name: "Saudi riyal", flag: "🇸🇦", sym: "﷼" },
};
export const fmtCcy = (c: Ccy, n: number) => `${c} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** The account details customers use to send money in, per currency. */
export function bankDetails(personId: string, c: Ccy): [string, string][] {
  const iban = ibanFor(personId).replace(/\s/g, "");
  const ref = personId.toUpperCase().replace(/^P_|^U_/, "AML-");
  const d: Record<Ccy, [string, string][]> = {
    AED: [["Account name", "Amlak client money account"], ["IBAN", ibanFor(personId)], ["Bank", "Zand Bank PJSC, Dubai"], ["SWIFT", "ZANDAEAAXXX"], ["Reference", ref]],
    USD: [["Account name", "Amlak client money account"], ["Account number", `8${iban.slice(-11)}`], ["Routing (ACH)", "026073150"], ["SWIFT", "ZANDAEAAXXX"], ["Reference", ref]],
    EUR: [["Account name", "Amlak client money account"], ["IBAN", `BE71 9671 ${iban.slice(-8, -4)} ${iban.slice(-4)}`], ["BIC", "TRWIBEB1XXX"], ["Network", "SEPA, usually same day"], ["Reference", ref]],
    GBP: [["Account name", "Amlak client money account"], ["Sort code", "23-14-70"], ["Account number", iban.slice(-8)], ["Network", "Faster Payments, minutes"], ["Reference", ref]],
    SAR: [["Account name", "Amlak client money account"], ["IBAN", `SA44 2000 0001 ${iban.slice(-8, -4)} ${iban.slice(-4)}`], ["SWIFT", "RIBLSARIXXX"], ["Network", "SARIE or SWIFT"], ["Reference", ref]],
  };
  return d[c];
}

export function useBalances(personId: string) {
  const aed = useOS((s) => s.wallets[personId] ?? 0);
  const fx = useOS((s) => s.fx[personId]);
  return React.useMemo(() => {
    const b: Record<Ccy, number> = { AED: aed, USD: fx?.USD ?? 0, EUR: fx?.EUR ?? 0, GBP: fx?.GBP ?? 0, SAR: fx?.SAR ?? 0 };
    const total = CCYS.reduce((a, c) => a + b[c] * MID[c], 0);
    return { b, total };
  }, [aed, fx]);
}

export async function statementPdf(personId: string, rows: Txn[]) {
  const st = useOS.getState();
  const p = st.people.find((x) => x.id === personId);
  const k = st.kyc.find((x) => x.personId === personId);
  const fx = st.fx[personId] ?? {};
  const from = new Date(new Date().getFullYear(), new Date().getMonth() - 2, 1);
  const inRange = rows.filter((r) => new Date(r.at) >= from);
  const ins = inRange.filter((r) => r.amount > 0).reduce((a, r) => a + r.amount, 0);
  const outs = inRange.filter((r) => r.amount < 0).reduce((a, r) => a + r.amount, 0);
  await makePdf({
    file: `Amlak statement ${p?.name ?? personId}.pdf`, title: "Account statement", subtitle: `${dateText(from)} to ${dateText(new Date())}`, label: "Statement",
    to: [p?.name ?? "", k?.address ?? (p?.residency === "overseas" ? p?.city ?? "" : "Dubai, United Arab Emirates"), p?.email ?? ""].filter(Boolean),
    meta: [["Account", ibanFor(personId)], ["Customer number", personId.toUpperCase().replace(/^P_|^U_/, "AML-")], ["Issued", dateText(new Date())]],
    sections: [
      { heading: "Balances", kpis: [["AED", aedText(st.wallets[personId] ?? 0)], ...(Object.entries(fx).filter(([, v]) => v).map(([c, v]) => [c, ccyText(c, v as number)]) as [string, string][]), ["Money in", aedText(ins)], ["Money out", aedText(-outs)]] },
      { heading: "Transactions", table: { head: ["Date", "Description", "Reference", "Amount"], widths: [70, 230, 120, 100], align: ["l", "l", "l", "r"], rows: inRange.map((r) => [dateText(r.at), r.title, r.sub, `${r.amount < 0 ? "-" : ""}${aedText(Math.abs(r.amount))}`]), total: ["", "Net movement", "", aedText(ins + outs)] } },
      { text: "Client money is held in segregated accounts at Zand Bank PJSC. Property tokens are recorded with Dubai Land Department and held by the licensed issuer for you. Please tell Amlak Care within 30 days if anything on this statement is not right." },
    ],
  });
}

export function Wallet({ query }: { query?: URLSearchParams }) {
  const t = useT();
  const money = useMoney();
  const date = useDate();
  const me = usePersona();
  const { b, total } = useBalances(me.id);
  const statement = useStatement(me.id);
  const [sheet, setSheet] = React.useState<null | "add" | "withdraw" | "convert" | "details">(query?.get("add") ? "add" : null);
  // The sheet opened from a link: clear the link, so back and refresh do not open it again.
  // Opened from the end of sign-up: once the first deposit is done, Done takes the customer home.
  const firstDeposit = React.useRef(!!query?.get("add"));
  React.useEffect(() => { if (query?.get("add")) setQuery({}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [ccy, setCcy] = React.useState<Ccy>("AED");
  const [filter, setFilter] = React.useState<"all" | "in" | "out">("all");
  const [shown, setShown] = React.useState<Ccy[]>([]);
  const [pdf, setPdf] = React.useState(false);
  const held = CCYS.filter((c) => c === "AED" || b[c] > 0);
  const rows = statement.filter((s) => filter === "all" || (filter === "in" ? s.amount > 0 : s.amount < 0));
  const groups = React.useMemo(() => {
    const g: { k: string; items: Txn[] }[] = [];
    rows.forEach((r) => { const k = date(r.at); const last = g[g.length - 1]; if (last?.k === k) last.items.push(r); else g.push({ k, items: [r] }); });
    return g;
  }, [rows, date]);
  return (
    <Screen title={t("Wallet", "المحفظة")} right={<button type="button" disabled={pdf} onClick={async () => { setPdf(true); await statementPdf(me.id, statement); setPdf(false); toast.success(t("Statement downloaded", "تم تنزيل الكشف")); }} className="me-1 grid size-9 place-items-center rounded-full text-brand-ink" aria-label="Statement">{pdf ? <span className="size-4 animate-spin rounded-full border-2 border-brand border-r-transparent" /> : <Icon name="file-down" className="size-5" />}</button>}>
      <div className="px-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,#0c653a,#063d24_60%,#04271a)] p-5 text-white shadow-[0_24px_60px_-28px_#0c653a]">
          <svg className="pointer-events-none absolute -end-10 -top-6 h-[220px] w-[220px] opacity-[0.16]" viewBox="0 0 100 100" fill="none" stroke="#DFC42B" strokeWidth="1.2">{[18, 28, 38, 48].map((r) => <path key={r} d={`M${50 - r} 100 V60 a${r} ${r} 0 0 1 ${r * 2} 0 V100`} />)}</svg>
          <div className="flex items-center justify-between"><span className="text-[13px] text-white/70">{t("Total in dirhams", "الإجمالي بالدرهم")}</span><AmlakTile size={30} /></div>
          <div className="mt-1 text-[34px] font-bold tracking-[-0.03em] tabular">{money(total)}</div>
          <div className="mt-3 flex flex-wrap gap-1.5">{held.map((c) => <span key={c} className="rounded-full bg-white/12 px-2.5 py-1 text-[12px] font-semibold tabular backdrop-blur">{CCY_META[c].flag} {c} {b[c].toLocaleString("en-US", { maximumFractionDigits: 0 })}</span>)}</div>
        </motion.div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {[["plus", t("Add", "إضافة"), "add"], ["arrow-up-right", t("Withdraw", "سحب"), "withdraw"], ["arrow-down-up", t("Exchange", "تحويل"), "convert"], ["landmark", t("Details", "التفاصيل"), "details"]].map(([i, l, k]) => (
            <button key={k} type="button" onClick={() => setSheet(k as "add")} className="flex flex-col items-center gap-1.5 rounded-[18px] bg-surface py-3 edge active:scale-[0.98]"><span className="grid size-10 place-items-center rounded-full bg-brand text-white"><Icon name={i} className="size-5" /></span><span className="text-[12px] font-semibold">{l}</span></button>
          ))}
        </div>
      </div>
      <CardSection personId={me.id} name={me.name} />
      <RentMandate personId={me.id} />
      <div className="px-5 pb-1.5 pt-6 text-[20px] font-bold tracking-[-0.02em]">{t("Accounts", "الحسابات")}</div>
      <div className="mx-4 overflow-hidden rounded-[18px] bg-surface edge">
        {CCYS.filter((c) => c === "AED" || b[c] > 0 || shown.includes(c)).map((c, i) => (
          <button key={c} type="button" onClick={() => { setCcy(c); setSheet("details"); }} className={cn("flex w-full items-center gap-3 px-4 py-3 text-start active:bg-surface-2", i > 0 && "border-t border-[var(--border)]")}>
            <span className="grid size-10 place-items-center rounded-full bg-surface-3 text-[22px]">{CCY_META[c].flag}</span>
            <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{c}</span><span className="block text-[13px] text-muted">{CCY_META[c].name}</span></span>
            <span className="text-end"><span className="block text-[16px] font-semibold tabular">{b[c].toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>{c !== "AED" && <span className="block text-[12px] text-subtle tabular">≈ {fmtCcy("AED", b[c] * MID[c])}</span>}</span>
          </button>
        ))}
      </div>
      {CCYS.some((c) => c !== "AED" && !(b[c] > 0) && !shown.includes(c)) && (
        <div className="mx-4 mt-2 flex gap-1.5 overflow-x-auto scrollbar-none">
          <span className="inline-flex h-9 shrink-0 items-center gap-1.5 ps-1 pe-1 text-[13px] font-medium text-muted"><Icon name="plus" className="size-4" />{t("Add a currency", "أضف عملة")}</span>
          {CCYS.filter((c) => c !== "AED" && !(b[c] > 0) && !shown.includes(c)).map((c) => <button key={c} type="button" onClick={() => setShown((v) => [...v, c])} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 text-[14px] font-semibold edge">{CCY_META[c].flag} {c}</button>)}
        </div>
      )}
      <div className="px-4 pb-1 pt-6"><Segment value={filter} onChange={setFilter} options={[["all", t("All", "الكل")], ["in", t("In", "وارد")], ["out", t("Out", "صادر")]]} /></div>
      {groups.map((g) => (
        <div key={g.k}>
          <div className="px-5 pb-1.5 pt-4 text-[13px] font-semibold text-muted">{g.k}</div>
          <div className="mx-4 overflow-hidden rounded-[18px] bg-surface edge">
            {g.items.map((r, i) => (
              <div key={r.id} className={cn("flex items-center gap-3 px-4 py-3", i > 0 && "border-t border-[var(--border)]")}>
                <span className={cn("grid size-9 place-items-center rounded-full", r.amount > 0 ? "bg-brand-soft text-brand-ink" : "bg-surface-3 text-foreground")}><Icon name={r.icon} className="size-[18px]" /></span>
                <div className="min-w-0 flex-1"><div className="truncate text-[15px] font-medium">{r.title}</div><div className="truncate text-[12px] text-muted">{r.sub}</div></div>
                <div className="text-end"><div className={cn("text-[15px] font-semibold tabular", r.amount > 0 && "text-brand-ink")}>{r.amount > 0 ? "+" : "-"}{money(Math.abs(r.amount))}</div>{r.pending && <div className="text-[11px] font-medium text-gold-ink">{t("Pending", "معلق")}</div>}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {!groups.length && <div className="px-5 py-10 text-center text-[15px] text-muted">{t("No transactions yet", "لا توجد معاملات")}</div>}
      <AddMoneySheet open={sheet === "add"} onOpenChange={(o) => setSheet(o ? "add" : null)} onFinished={firstDeposit.current ? () => { firstDeposit.current = false; setSheet(null); go("c.home"); } : undefined} />
      <WithdrawSheet open={sheet === "withdraw"} onOpenChange={(o) => setSheet(o ? "withdraw" : null)} />
      <ConvertSheet open={sheet === "convert"} onOpenChange={(o) => setSheet(o ? "convert" : null)} />
      <DetailsSheet open={sheet === "details"} onOpenChange={(o) => setSheet(o ? "details" : null)} ccy={ccy} setCcy={setCcy} />
    </Screen>
  );
}

const PAY = (f: string) => `${import.meta.env.BASE_URL}logos/pay/${f}`;
type Method = DepositMethod;

/** Add money: Apple Pay, Google Pay, cards, Aani for UAE banks, or a transfer in any of five currencies. */
export function AddMoneySheet({ open, onOpenChange, suggested, onFinished }: { open: boolean; onOpenChange: (o: boolean) => void; suggested?: number; onFinished?: () => void }) {
  const t = useT();
  const me = usePersona();
  const orgs = useOS((s) => s.orgs);
  const saved = useOS((s) => s.methods[me.id] ?? []);
  const overseas = me.residency === "overseas";
  const [method, setMethod] = React.useState<Method | null>(null);
  const [ccy, setCcy] = React.useState<Ccy>("AED");
  const [bank, setBank] = React.useState("dib");
  const [amount, setAmount] = React.useState("");
  const [stage, setStage] = React.useState<"pick" | "amount" | "auth" | "done">("pick");
  const [card, setCard] = React.useState({ num: "", exp: "", cvc: "" });
  // The suggested amount is a starting point: the first key replaces it rather than adding digits to it.
  const [fresh, setFresh] = React.useState(true);
  React.useEffect(() => { if (open) { setAmount(String(suggested && suggested > 0 ? suggested : 5000)); setFresh(true); setStage("pick"); setMethod(null); setCcy(overseas ? "USD" : "AED"); } }, [open, suggested, overseas]);
  const value = Number(amount || 0);
  const key = (k: string) => { setAmount((v) => (k === "del" ? (fresh ? "" : v.slice(0, -1)) : ((fresh ? "" : v) + k).replace(/^0+/, "").slice(0, 8))); setFresh(false); };
  const fee = method === "card" && ccy !== "AED" ? Math.round(value * 0.012 * 100) / 100 : 0;
  const check = method ? api.wallet.checkDeposit({ ccy, amount: value, method }) : null;
  const pay = async () => {
    if (!method) return;
    setStage("auth");
    const source = method === "applepay" ? "Apple Pay" : method === "googlepay" ? "Google Pay" : method === "aani" ? `Aani from ${orgs.find((o) => o.id === bank)?.short}` : `Card ${card.num ? `•••• ${card.num.slice(-4)}` : saved.find((m) => m.kind === "card")?.detail ?? ""}`;
    const r = await api.wallet.deposit({ personId: me.id, ccy, amount: value, method, source });
    if (r.ok) setStage("done"); else { setStage("amount"); toast.error(r.message); }
  };
  const methods: [Method, string, string, React.ReactNode][] = [
    ["applepay", "Apple Pay", t("Instant", "فوري"), <img key="a" src={PAY("applepay.svg")} alt="" className="h-6" />],
    ["googlepay", "Google Pay", t("Instant", "فوري"), <img key="g" src={PAY("googlepay.svg")} alt="" className="h-6" />],
    ["card", t("Debit or credit card", "بطاقة خصم أو ائتمان"), "Visa, Mastercard, Amex", <span key="c" className="flex gap-1"><img src={PAY("visa.svg")} alt="" className="h-4" /><img src={PAY("mastercard.svg")} alt="" className="h-4" /></span>],
    ...(!overseas ? [["aani", "Aani", t("From your UAE bank, instant", "من بنكك الإماراتي، فوري"), <span key="n" className="text-[13px] font-bold text-brand-ink">Aani</span>] as [Method, string, string, React.ReactNode]] : []),
    ["bank", t("Bank transfer", "تحويل بنكي"), "SWIFT, SEPA, Faster Payments, ACH", <span key="b" className="flex gap-1"><img src={PAY("swift.svg")} alt="" className="h-4" /><img src={PAY("sepa.svg")} alt="" className="h-4" /></span>],
  ];
  const title = stage === "done" ? "" : stage === "pick" ? t("Add money", "إضافة أموال") : methods.find((m) => m[0] === method)?.[1];
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} full title={title}
      footer={stage === "amount" && method !== "bank" ? <Btn className={cn("w-full", (method === "applepay") && "!bg-black text-white dark:!bg-white dark:text-black")} disabled={!check?.ok || (method === "card" && !saved.some((m) => m.kind === "card") && card.num.replace(/\s/g, "").length < 15)} onClick={pay}>{method === "applepay" ? "Pay with Apple Pay" : method === "googlepay" ? "Pay with Google Pay" : `${t("Add", "إضافة")} ${fmtCcy(ccy, value)}`}</Btn> : undefined}>
      {stage === "done" ? (
        <div className="-mx-4 -mt-10 h-full"><Done title={t("Money added", "تمت الإضافة")} sub={`${fmtCcy(ccy, value)} ${t("is in your wallet", "في محفظتك")}`} doneLabel={onFinished ? t("Go to Home", "إلى الرئيسية") : undefined} onDone={() => (onFinished ? onFinished() : onOpenChange(false))} /></div>
      ) : stage === "auth" ? (
        <div className="grid h-full place-items-center text-center">
          {method === "card" ? (
            <div className="w-full rounded-[18px] bg-surface p-5 edge">
              <div className="flex items-center justify-between"><img src={PAY("visa.svg")} alt="" className="h-5" /><span className="text-[12px] text-muted">Secure payment</span></div>
              <div className="mt-6 text-[17px] font-semibold">{t("Confirm in your bank app", "أكد في تطبيق البنك")}</div>
              <div className="mt-1 text-[14px] text-muted">3-D Secure · {fmtCcy(ccy, value + fee)} to Amlak</div>
              <span className="mx-auto mt-6 block size-10 animate-spin rounded-full border-[3px] border-brand border-r-transparent" />
            </div>
          ) : (
            <div><span className="mx-auto block size-14 animate-spin rounded-full border-[3px] border-brand border-r-transparent" /><div className="mt-5 text-[17px] font-semibold">{method === "applepay" ? "Double-click to pay" : method === "aani" ? t("Approve in your bank app", "وافق في تطبيق البنك") : t("Processing", "جارٍ المعالجة")}</div><div className="mt-1 text-[15px] text-muted tabular">{fmtCcy(ccy, value)}</div></div>
          )}
        </div>
      ) : stage === "pick" ? (
        <div className="space-y-2.5">
          {methods.map(([k, l, sub, logo]) => (
            <button key={k} type="button" onClick={() => { setMethod(k); setStage("amount"); if (k === "aani") setCcy("AED"); }} className="flex w-full items-center gap-3 rounded-[18px] bg-surface p-4 text-start edge active:scale-[0.99]">
              <span className="grid h-10 w-14 shrink-0 place-items-center rounded-[10px] bg-white ring-1 ring-black/5">{logo}</span>
              <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{l}</span><span className="block text-[13px] text-muted">{sub}</span></span>
              <Icon name="chevron-right" className="size-5 text-gray-8 rtl:rotate-180" />
            </button>
          ))}
          {saved.length > 0 && <div className="px-1 pt-3 text-[13px] text-muted">{t("Saved", "المحفوظة")}: {saved.map((m) => `${m.label} ${m.detail}`).join(" · ")}</div>}
        </div>
      ) : method === "bank" ? (
        <div className="space-y-4">
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none">{CCYS.map((c) => <Chip key={c} on={ccy === c} onClick={() => setCcy(c)}>{CCY_META[c].flag} {c}</Chip>)}</div>
          <BankDetailRows personId={me.id} ccy={ccy} />
          <div className="flex items-start gap-3 rounded-[16px] bg-surface p-4 text-[14px] edge"><Icon name="clock" className="mt-0.5 size-5 shrink-0 text-muted" /><span>{ccy === "AED" ? t("UAE transfers arrive within minutes. International SWIFT payments take one business day.", "") : ccy === "GBP" ? "Faster Payments arrive in minutes. Send from an account in your own name." : ccy === "EUR" ? "SEPA payments arrive the same or next business day." : ccy === "USD" ? "ACH arrives in one to two business days, wires the same day." : "SARIE payments arrive the same day."}</span></div>
          <Btn variant="secondary" className="w-full" onClick={() => onOpenChange(false)}>{t("Done", "تم")}</Btn>
        </div>
      ) : (
        <div className="flex h-full flex-col">
          {method !== "aani" && <div className="flex justify-center gap-1.5">{CCYS.map((c) => <button key={c} type="button" onClick={() => setCcy(c)} className={cn("h-8 rounded-full px-3 text-[13px] font-semibold", ccy === c ? "bg-foreground text-background" : "bg-surface-3 text-muted")}>{c}</button>)}</div>}
          <div className="pt-5 text-center"><div className="text-[44px] font-bold tracking-[-0.035em] tabular">{CCY_META[ccy].sym} {value.toLocaleString("en-US")}</div>{ccy !== "AED" && <div className="text-[14px] text-muted tabular">≈ {fmtCcy("AED", value * MID[ccy])}{fee ? ` · ${t("card fee", "رسوم البطاقة")} ${fmtCcy(ccy, fee)}` : ""}</div>}</div>
          {method === "aani" && <div className="mt-4 flex justify-center gap-2.5">{SOURCE_BANKS.map((id) => { const o = orgs.find((x) => x.id === id); return <button key={id} type="button" onClick={() => setBank(id)} className={cn("rounded-[14px] p-1.5 transition-shadow", bank === id ? "shadow-[0_0_0_2px_var(--brand)]" : "opacity-60")}><OrgLogo org={o} size={40} /></button>; })}</div>}
          {method === "card" && (saved.some((m) => m.kind === "card") ? (
            <div className="mx-auto mt-4 flex items-center gap-3 rounded-[14px] bg-surface px-4 py-2.5 edge"><img src={PAY("visa.svg")} alt="" className="h-4" /><span className="text-[15px] tabular">{saved.find((m) => m.kind === "card")?.detail}</span></div>
          ) : (
            <div className="mt-4 space-y-2">
              <input value={card.num} onChange={(e) => setCard({ ...card, num: e.target.value.replace(/[^\d]/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ") })} inputMode="numeric" autoComplete="cc-number" placeholder="Card number" className="h-12 w-full rounded-[12px] bg-surface px-4 text-[16px] tabular outline-none edge" />
              <div className="grid grid-cols-2 gap-2"><input value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value.replace(/[^\d]/g, "").slice(0, 4).replace(/(\d{2})(?=\d)/, "$1/") })} inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" className="h-12 rounded-[12px] bg-surface px-4 text-[16px] tabular outline-none edge" /><input value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" autoComplete="cc-csc" placeholder="CVC" className="h-12 rounded-[12px] bg-surface px-4 text-[16px] tabular outline-none edge" /></div>
            </div>
          ))}
          <div className={cn("mt-3 text-center text-[13px]", check && !check.ok && value > 0 ? "font-medium text-danger" : "text-muted")} aria-live="polite">
            {check && !check.ok && value > 0 ? check.message : method ? `${t("Up to", "حتى")} AED ${DEPOSIT_LIMITS[method].max.toLocaleString("en-US")} ${t("each time", "في كل مرة")}${fee ? ` · ${t("Fee", "الرسوم")} ${fmtCcy(ccy, fee)}` : ""}` : null}
          </div>
          <div className="mt-auto pt-4"><Keypad onKey={key} /></div>
        </div>
      )}
    </AppSheet>
  );
}

function BankDetailRows({ personId, ccy }: { personId: string; ccy: Ccy }) {
  const t = useT();
  const copy = (v: string) => { navigator.clipboard?.writeText(v); toast.success(t("Copied", "تم النسخ")); };
  return (
    <div className="rounded-[18px] bg-surface px-4 py-1 edge">
      {bankDetails(personId, ccy).map(([k, v]) => (
        <button key={k} type="button" onClick={() => copy(v)} className="flex w-full items-center gap-3 border-b border-[var(--border)] py-3 text-start last:border-0"><span className="w-[110px] shrink-0 text-[13px] text-muted">{k}</span><span className="min-w-0 flex-1 truncate font-mono text-[14px]">{v}</span><Icon name="copy" className="size-4 text-muted" /></button>
      ))}
    </div>
  );
}

function DetailsSheet({ open, onOpenChange, ccy, setCcy }: { open: boolean; onOpenChange: (o: boolean) => void; ccy: Ccy; setCcy: (c: Ccy) => void }) {
  const me = usePersona();
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={`${CCY_META[ccy].flag} ${ccy} account`}>
      <div className="mb-3 flex gap-1.5 overflow-x-auto scrollbar-none">{CCYS.map((c) => <Chip key={c} on={ccy === c} onClick={() => setCcy(c)}>{c}</Chip>)}</div>
      <BankDetailRows personId={me.id} ccy={ccy} />
      <p className="mt-3 px-1 text-[13px] text-muted">Money sent here lands in your {ccy} account, in your name. Keep the reference so it reaches you at once.</p>
    </AppSheet>
  );
}

function ConvertSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const me = usePersona();
  const { b } = useBalances(me.id);
  const [from, setFrom] = React.useState<Ccy>("USD");
  const [to, setTo] = React.useState<Ccy>("AED");
  const [amount, setAmount] = React.useState("");
  const [done, setDone] = React.useState(false);
  React.useEffect(() => { if (open) { setDone(false); setAmount(""); const f = CCYS.find((c) => c !== "AED" && b[c] > 0) ?? "AED"; setFrom(f); setTo(f === "AED" ? "USD" : "AED"); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const value = Number(amount || 0);
  const rate = Math.round((MID[from] / MID[to]) * (1 - SPREAD) * 1e6) / 1e6;
  const out = Math.round(value * rate * 100) / 100;
  const key = (k: string) => setAmount((v) => (k === "del" ? v.slice(0, -1) : (v + k).replace(/^0+/, "").slice(0, 8)));
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} full title={done ? "" : t("Exchange", "تحويل العملة")} footer={done ? undefined : <Btn className="w-full" disabled={!value || value > b[from] || from === to} onClick={async () => { const r = await api.wallet.exchange({ personId: me.id, from, to, amount: value, rate }); if (r.ok) setDone(true); else toast.error(r.message); }}>{t("Exchange", "تحويل")} {fmtCcy(from, value)}</Btn>}>
      {done ? <div className="-mx-4 -mt-10 h-full"><Done title={t("Exchanged", "تم التحويل")} sub={`${fmtCcy(from, value)} → ${fmtCcy(to, out)}`} onDone={() => onOpenChange(false)} /></div> : (
        <div className="flex h-full flex-col">
          <div className="rounded-[18px] bg-surface p-4 edge">
            <div className="flex items-center justify-between text-[13px] text-muted"><span>{t("From", "من")}</span><span className="tabular">{t("Balance", "الرصيد")} {fmtCcy(from, b[from])}</span></div>
            <div className="mt-2 flex items-center gap-3"><select value={from} onChange={(e) => setFrom(e.target.value as Ccy)} className="h-10 rounded-[10px] bg-surface-3 px-2 text-[15px] font-semibold outline-none">{CCYS.map((c) => <option key={c}>{c}</option>)}</select><span className="flex-1 text-end text-[30px] font-bold tabular">{value.toLocaleString("en-US")}</span></div>
          </div>
          <button type="button" onClick={() => { setFrom(to); setTo(from); }} className="mx-auto -my-3 z-10 grid size-10 place-items-center rounded-full bg-brand text-white ring-4 ring-background"><Icon name="arrow-down-up" className="size-5" /></button>
          <div className="rounded-[18px] bg-surface p-4 edge">
            <div className="text-[13px] text-muted">{t("To", "إلى")}</div>
            <div className="mt-2 flex items-center gap-3"><select value={to} onChange={(e) => setTo(e.target.value as Ccy)} className="h-10 rounded-[10px] bg-surface-3 px-2 text-[15px] font-semibold outline-none">{CCYS.map((c) => <option key={c}>{c}</option>)}</select><span className="flex-1 text-end text-[30px] font-bold tabular text-brand-ink">{out.toLocaleString("en-US")}</span></div>
          </div>
          <div className="mt-3 flex items-center justify-between px-1 text-[13px] text-muted tabular"><span>1 {from} = {rate.toFixed(4)} {to}</span><span>{t("Includes 0.35%", "يشمل ٠٫٣٥٪")}</span></div>
          <div className="mt-auto pt-4"><Keypad onKey={key} /></div>
        </div>
      )}
    </AppSheet>
  );
}

const SOURCE_BANKS = ["dib", "ei", "adib", "mashreq"];

function WithdrawSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const cash = useOS((s) => s.wallets[me.id] ?? 0);
  const [amount, setAmount] = React.useState("");
  const [done, setDone] = React.useState(false);
  React.useEffect(() => { if (open) { setAmount(""); setDone(false); } }, [open]);
  const value = Number(amount || 0);
  const key = (k: string) => setAmount((v) => (k === "del" ? v.slice(0, -1) : (v + k).replace(/^0+/, "").slice(0, 8)));
  const overseas = me.residency === "overseas";
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} full title={done ? "" : t("Withdraw", "سحب")} footer={done ? undefined : <Btn className="w-full" disabled={value < 50 || value > cash} onClick={async () => { const r = await api.wallet.withdraw({ personId: me.id, amount: value }); if (r.ok) setDone(true); else toast.error(r.message); }}>{t("Withdraw", "سحب")} {money(value)}</Btn>}>
      {done ? (
        <div className="-mx-4 -mt-10 h-full"><Done title={t("On its way", "في الطريق")} sub={overseas ? t("Arrives in 1 to 2 business days", "يصل خلال يوم إلى يومين عمل") : t("Arrives in your bank account within minutes", "يصل إلى حسابك البنكي خلال دقائق")} onDone={() => onOpenChange(false)} /></div>
      ) : (
        <div className="flex h-full flex-col">
          <div className="pt-6 text-center">
            <div className={cn("text-[46px] font-bold tracking-[-0.035em] tabular", value > cash && "text-danger")}>{money(value)}</div>
            <button type="button" onClick={() => setAmount(String(Math.floor(cash)))} className="mt-2 rounded-full bg-surface px-3 py-1 text-[13px] text-muted tabular edge">{t("Max", "الحد الأقصى")} {money(cash, { decimals: true })}</button>
          </div>
          <div className="mx-auto mt-5 flex w-full items-center gap-3 rounded-[16px] bg-surface p-3.5 edge">
            <span className="grid size-10 place-items-center rounded-full bg-surface-3"><Icon name="landmark" className="size-5" /></span>
            <div className="min-w-0 flex-1"><div className="text-[15px] font-semibold">{overseas ? "Barclays •••• 2214" : "Emirates Islamic •••• 4471"}</div><div className="text-[12px] text-muted">{t("Registered account in your name", "حساب مسجل باسمك")}</div></div>
          </div>
          <div className="mt-auto pt-4"><Keypad onKey={key} /></div>
        </div>
      )}
    </AppSheet>
  );
}

