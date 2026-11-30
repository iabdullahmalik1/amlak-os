import * as React from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT, useDate, useLang } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn, num, sum } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { OrgLogo, Photo, Donut } from "@/ui/kit";
import { AppSheet, Btn, Keypad, Pill, Screen, Segment, Done } from "./ui";
import { Line, LineChart, useHoldings } from "./common";
import { AmlakTile } from "@/brand/brand";

/* -------------------------------- Statement -------------------------------- */

type Txn = { id: string; at: string; title: string; sub: string; amount: number; icon: string; pending?: boolean };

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
          {[[t("Property tokens", "رموز عقارية"), tokenV, COLORS.token], [t("Funds", "الصناديق"), fundV, COLORS.fund], [t("Cash", "النقد"), cash, COLORS.cash]].map(([k, v, c]) => (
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
      <div className="px-4"><Segment value={view} onChange={setView} options={[["all", t("All", "الكل")], ["token", t("Tokens", "الرموز")], ["fund", t("Funds", "الصناديق")]]} /></div>
      <div className="mx-4 mt-3 overflow-hidden rounded-[18px] bg-surface edge">
        {list.map((r, i) => (
          <button key={r.assetId} type="button" onClick={() => go(r.kind === "fund" ? "c.fund" : "c.asset", r.assetId)} className={cn("flex w-full items-center gap-3 px-4 py-3 text-start active:bg-surface-2", i > 0 && "border-t border-[var(--border)]")}>
            <Photo k={r.property?.images[0] ?? r.fund?.image ?? "c1"} className="size-11 shrink-0 rounded-[12px]" w={160} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{r.symbol || r.name}</span><span className="block truncate text-[13px] text-muted">{num(r.units)} {r.kind === "fund" ? t("units", "وحدة") : t("tokens", "رمز")} · {r.name}</span></span>
            <span className="text-end"><span className="block text-[15px] font-semibold tabular">{money(r.value, { compact: r.value >= 100000 })}</span><span className={cn("block text-[12px] font-semibold tabular", r.gain >= 0 ? "text-brand-ink" : "text-danger")}>{money(r.gain, { sign: true })}</span></span>
          </button>
        ))}
        {!list.length && <div className="px-4 py-8 text-center text-[15px] text-muted">{t("Nothing here yet", "لا شيء بعد")}</div>}
      </div>
      <div className="px-4 pt-3"><Btn variant="secondary" className="w-full" icon="plus" onClick={() => go("c.invest")}>{t("Invest more", "استثمر المزيد")}</Btn></div>
    </Screen>
  );
}

/* ---------------------------------- Wallet --------------------------------- */

export function Wallet({ query }: { query?: URLSearchParams }) {
  const t = useT();
  const money = useMoney();
  const date = useDate();
  const me = usePersona();
  const cash = useOS((s) => s.wallets[me.id] ?? 0);
  const statement = useStatement(me.id);
  const [sheet, setSheet] = React.useState<null | "add" | "withdraw">(query?.get("add") ? "add" : null);
  const [filter, setFilter] = React.useState<"all" | "in" | "out">("all");
  const iban = ibanFor(me.id);
  const rows = statement.filter((s) => filter === "all" || (filter === "in" ? s.amount > 0 : s.amount < 0));
  const groups = React.useMemo(() => {
    const g: { k: string; items: Txn[] }[] = [];
    rows.forEach((r) => { const k = date(r.at); const last = g[g.length - 1]; if (last?.k === k) last.items.push(r); else g.push({ k, items: [r] }); });
    return g;
  }, [rows, date]);
  return (
    <Screen title={t("Wallet", "المحفظة")}>
      <div className="px-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,#0c653a,#063d24_60%,#04271a)] p-5 text-white shadow-[0_24px_60px_-28px_#0c653a]">
          <svg className="pointer-events-none absolute -end-10 -top-6 h-[220px] w-[220px] opacity-[0.16]" viewBox="0 0 100 100" fill="none" stroke="#DFC42B" strokeWidth="1.2">{[18, 28, 38, 48].map((r) => <path key={r} d={`M${50 - r} 100 V60 a${r} ${r} 0 0 1 ${r * 2} 0 V100`} />)}</svg>
          <div className="flex items-center justify-between"><span className="text-[13px] text-white/70">{t("Available", "الرصيد المتاح")}</span><AmlakTile size={30} /></div>
          <div className="mt-1 text-[38px] font-bold tracking-[-0.03em] tabular">{money(cash, { decimals: true })}</div>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(iban.replace(/\s/g, "")); toast.success(t("IBAN copied", "تم نسخ رقم الآيبان")); }} className="mt-4 flex items-center gap-2 text-[13px] text-white/75"><span className="font-mono tracking-wide">{iban}</span><Icon name="copy" className="size-3.5" /></button>
        </motion.div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[["plus", t("Add money", "إضافة"), () => setSheet("add")], ["arrow-up-right", t("Withdraw", "سحب"), () => setSheet("withdraw")], ["file-text", t("Statement", "كشف الحساب"), () => toast.success(t(`November statement sent to ${me.email}`, `تم إرسال كشف نوفمبر إلى ${me.email}`))]].map(([i, l, f]) => (
            <button key={l as string} type="button" onClick={f as () => void} className="flex flex-col items-center gap-1.5 rounded-[18px] bg-surface py-3 edge active:scale-[0.98]"><span className="grid size-10 place-items-center rounded-full bg-brand text-white"><Icon name={i as string} className="size-5" /></span><span className="text-[13px] font-semibold">{l as string}</span></button>
          ))}
        </div>
      </div>
      <div className="px-4 pb-1 pt-6"><Segment value={filter} onChange={setFilter} options={[["all", t("All", "الكل")], ["in", t("In", "وارد")], ["out", t("Out", "صادر")]]} /></div>
      {groups.map((g) => (
        <div key={g.k}>
          <div className="px-5 pb-1.5 pt-4 text-[13px] font-semibold text-muted">{g.k}</div>
          <div className="mx-4 overflow-hidden rounded-[18px] bg-surface edge">
            {g.items.map((r, i) => (
              <div key={r.id} className={cn("flex items-center gap-3 px-4 py-3", i > 0 && "border-t border-[var(--border)]")}>
                <span className={cn("grid size-9 place-items-center rounded-full", r.amount > 0 ? "bg-brand-soft text-brand-ink" : "bg-surface-3 text-foreground")}><Icon name={r.icon} className="size-[18px]" /></span>
                <div className="min-w-0 flex-1"><div className="truncate text-[15px] font-medium">{r.title}</div><div className="truncate text-[12px] text-muted">{r.sub}</div></div>
                <div className="text-end"><div className={cn("text-[15px] font-semibold tabular", r.amount > 0 && "text-brand-ink")}>{money(r.amount, { sign: true, decimals: true })}</div>{r.pending && <div className="text-[11px] font-medium text-gold-ink">{t("Pending", "معلق")}</div>}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <AddMoneySheet open={sheet === "add"} onOpenChange={(o) => setSheet(o ? "add" : null)} />
      <WithdrawSheet open={sheet === "withdraw"} onOpenChange={(o) => setSheet(o ? "withdraw" : null)} />
    </Screen>
  );
}

const SOURCE_BANKS = ["dib", "ei", "adib", "mashreq"];

/** Add money: instant bank payment, card, or a transfer to the wallet's own IBAN. */
export function AddMoneySheet({ open, onOpenChange, suggested }: { open: boolean; onOpenChange: (o: boolean) => void; suggested?: number }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const orgs = useOS((s) => s.orgs);
  const topUp = useOS((s) => s.topUp);
  const overseas = me.residency === "overseas";
  const [method, setMethod] = React.useState<"aani" | "card" | "transfer">(overseas ? "transfer" : "aani");
  const [bank, setBank] = React.useState("dib");
  const [amount, setAmount] = React.useState("");
  const [stage, setStage] = React.useState<"amount" | "paying" | "done">("amount");
  React.useEffect(() => { if (open) { setAmount(String(suggested && suggested > 0 ? suggested : 5000)); setStage("amount"); } }, [open, suggested]);
  const value = Number(amount || 0);
  const iban = ibanFor(me.id);
  const key = (k: string) => setAmount((v) => (k === "del" ? v.slice(0, -1) : (v + k).replace(/^0+/, "").slice(0, 8)));
  const pay = () => {
    setStage("paying");
    setTimeout(() => { topUp(me.id, value, method === "card" ? "Card" : "Aani", method === "card" ? "Visa ending 4417" : `From ${orgs.find((o) => o.id === bank)?.short ?? "bank"}`); setStage("done"); }, 1500);
  };
  const copy = (v: string) => { navigator.clipboard?.writeText(v); toast.success(t("Copied", "تم النسخ")); };
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} full title={stage === "done" ? "" : t("Add money", "إضافة أموال")}
      footer={stage === "amount" && method !== "transfer" ? <Btn className="w-full" disabled={value < 100} onClick={pay}>{t("Add", "إضافة")} {money(value)}</Btn> : stage === "amount" ? <Btn className="w-full" variant="secondary" onClick={() => onOpenChange(false)}>{t("Done", "تم")}</Btn> : undefined}>
      {stage === "done" ? (
        <div className="-mx-4 -mt-10 h-full"><Done title={t("Money added", "تمت الإضافة")} sub={`${money(value)} ${t("is in your wallet", "في محفظتك")}`} onDone={() => onOpenChange(false)} /></div>
      ) : stage === "paying" ? (
        <div className="grid h-full place-items-center text-center">
          <div><div className="mx-auto size-14 animate-spin rounded-full border-[3px] border-brand border-r-transparent" /><div className="mt-5 text-[17px] font-semibold">{method === "card" ? t("Confirming with your bank", "جارٍ التأكيد مع البنك") : t("Waiting for approval in your bank app", "بانتظار الموافقة في تطبيق البنك")}</div><div className="mt-1 text-[15px] text-muted tabular">{money(value)}</div></div>
        </div>
      ) : (
        <div className="flex h-full flex-col">
          <Segment value={method} onChange={setMethod} options={overseas ? [["transfer", t("Bank transfer", "تحويل بنكي")], ["card", t("Card", "بطاقة")]] : [["aani", "Aani"], ["card", t("Card", "بطاقة")], ["transfer", t("Transfer", "تحويل")]]} />
          {method === "transfer" ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-[18px] bg-surface px-4 py-1 edge">
                {[[t("Account name", "اسم الحساب"), `${me.name}, Amlak wallet`], ["IBAN", iban], ["SWIFT", "ZANDAEAAXXX"], [t("Bank", "البنك"), "Zand Bank PJSC, Dubai"], [t("Reference", "المرجع"), me.id.toUpperCase().replace("P_", "AML-")]].map(([k, v]) => (
                  <button key={k} type="button" onClick={() => copy(v)} className="flex w-full items-center gap-3 border-b border-[var(--border)] py-3 text-start last:border-0"><span className="w-[92px] shrink-0 text-[13px] text-muted">{k}</span><span className="min-w-0 flex-1 truncate font-mono text-[14px]">{v}</span><Icon name="copy" className="size-4 text-muted" /></button>
                ))}
              </div>
              <div className="flex items-center gap-3 rounded-[16px] bg-surface p-4 text-[14px] edge"><Icon name="clock" className="size-5 shrink-0 text-muted" /><span>{overseas ? t("International transfers arrive in 1 to 2 business days. GBP, USD and EUR are converted at the mid-market rate plus 0.35%.", "تصل التحويلات الدولية خلال يوم إلى يومين عمل.") : t("Transfers from UAE banks arrive within minutes.", "تصل التحويلات من البنوك الإماراتية خلال دقائق.")}</span></div>
            </div>
          ) : (
            <>
              <div className="pt-6 text-center"><div className="text-[46px] font-bold tracking-[-0.035em] tabular">{money(value)}</div></div>
              {method === "aani" ? (
                <>
                <div className="mt-1 text-center text-[14px] text-muted">{t("From", "من")} {orgs.find((o) => o.id === bank)?.name}</div>
                <div className="mt-4 flex justify-center gap-2.5">{SOURCE_BANKS.map((id) => { const o = orgs.find((x) => x.id === id); return <button key={id} type="button" onClick={() => setBank(id)} className={cn("rounded-[14px] p-1.5 transition-shadow", bank === id ? "shadow-[0_0_0_2px_var(--brand)]" : "opacity-60")}><OrgLogo org={o} size={40} /></button>; })}</div>
                </>
              ) : (
                <div className="mx-auto mt-4 flex items-center gap-3 rounded-[14px] bg-surface px-4 py-2.5 edge"><span className="grid h-6 w-9 place-items-center rounded-[4px] bg-[#1a1f71] text-[10px] font-bold italic text-white">VISA</span><span className="text-[15px] tabular">•••• 4417</span></div>
              )}
              <div className="mt-auto pt-4"><Keypad onKey={key} /></div>
            </>
          )}
        </div>
      )}
    </AppSheet>
  );
}

function WithdrawSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const cash = useOS((s) => s.wallets[me.id] ?? 0);
  const withdraw = useOS((s) => s.withdraw);
  const [amount, setAmount] = React.useState("");
  const [done, setDone] = React.useState(false);
  React.useEffect(() => { if (open) { setAmount(""); setDone(false); } }, [open]);
  const value = Number(amount || 0);
  const key = (k: string) => setAmount((v) => (k === "del" ? v.slice(0, -1) : (v + k).replace(/^0+/, "").slice(0, 8)));
  const overseas = me.residency === "overseas";
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} full title={done ? "" : t("Withdraw", "سحب")} footer={done ? undefined : <Btn className="w-full" disabled={value < 1 || value > cash} onClick={() => { withdraw(me.id, value); setDone(true); }}>{t("Withdraw", "سحب")} {money(value)}</Btn>}>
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

