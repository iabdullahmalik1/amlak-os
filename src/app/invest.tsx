import * as React from "react";
import { api } from "@/services/api";
import { LearnRow } from "./blocks";
import { FEES } from "@/services/rules";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useBook } from "@/os/market";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT, useDate, useLang } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn, num } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { OrgLogo, Photo, Donut } from "@/ui/kit";
import type { Fund, TokenAsset } from "@/os/types";
import { AppSheet, Btn, Dock, Keypad, Pill, Screen, Segment, UaePassSheet, Done, HScroll, shareLink } from "./ui";
import { Line, LineChart, useHoldings } from "./common";
import { AddMoneySheet } from "./money";

/* ------------------------------- Marketplace ------------------------------- */

/** Which tokens and funds this customer can buy. Residents-only offers are left out for customers abroad. */
export function useEligible() {
  const me = usePersona();
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const overseas = me.residency === "overseas";
  return React.useMemo(() => ({
    tokens: tokens.filter((t) => ["Offer open", "Live", "Approved"].includes(t.status) && !(overseas && t.residentsOnly)),
    funds: funds.filter((f) => !overseas || f.openToOverseas),
  }), [tokens, funds, overseas]);
}


export function Invest({ query }: { query?: URLSearchParams }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const { tokens, funds } = useEligible();
  const properties = useOS((s) => s.properties);
  const holdings = useHoldings(me.id);
  const cash = useOS((s) => s.wallets[me.id] ?? 0);
  const [tab, setTab] = React.useState<"offers" | "market" | "funds">((query?.get("tab") as "offers") ?? "offers");
  const open = tokens.filter((x) => x.status === "Offer open");
  const soon = tokens.filter((x) => x.status === "Approved");
  const live = tokens.filter((x) => x.status === "Live");
  return (
    <Screen title={t("Invest", "استثمر")} right={<button type="button" onClick={() => go("c.wallet")} className="me-1 flex h-8 items-center gap-1.5 rounded-full bg-surface px-3 text-[14px] font-semibold tabular edge"><Icon name="wallet" className="size-4 text-brand-ink" />{money(cash, { compact: true })}</button>}>
      <div className="sticky top-0 z-20 bg-background/95 px-4 pb-3 pt-1 backdrop-blur-xl">
        <Segment value={tab} onChange={setTab} options={[["offers", t("Property Share", "حصص العقار")], ["market", t("Resale", "إعادة البيع")], ["funds", t("Vaults", "الخزائن")]]} />
      </div>
      {tab === "offers" && (
        <div className="space-y-4 px-4">
          <LearnRow />
          {open.map((x) => <OfferCard key={x.id} a={x} />)}
          {soon.length > 0 && (
            <>
              <div className="px-1 pt-2 text-[20px] font-bold tracking-[-0.02em]">{t("Opening soon", "قريباً")}</div>
              <HScroll className="-mx-4 px-4">
                {soon.map((x) => {
                  const p = properties.find((y) => y.id === x.propertyId);
                  return (
                    <button key={x.id} type="button" onClick={() => go("c.asset", x.id)} className="w-[220px] shrink-0 overflow-hidden rounded-[18px] bg-surface text-start edge">
                      <Photo k={p?.images[0] ?? "c1"} className="h-[118px]" w={500} />
                      <div className="p-3"><div className="truncate text-[15px] font-semibold">{p?.building}</div><div className="mt-0.5 flex justify-between text-[13px] text-muted tabular"><span>{x.netYield.toFixed(1)}% {t("net", "صافي")}</span><span>{x.opensAt ? `${t("Opens", "يفتح")} ${new Date(x.opensAt).getDate()}/${new Date(x.opensAt).getMonth() + 1}` : ""}</span></div></div>
                    </button>
                  );
                })}
              </HScroll>
            </>
          )}
        </div>
      )}
      {tab === "market" && (
        <div className="space-y-3 px-4">
          <div className="flex items-start gap-3 rounded-[20px] bg-surface p-4 edge">
            <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-brand-soft text-brand-ink"><Icon name="repeat" className="size-5" /></span>
            <div className="min-w-0 flex-1"><div className="text-[16px] font-semibold">{t("Buy and sell between owners", "البيع والشراء بين الملاك")}</div><div className="mt-0.5 text-[13px] leading-snug text-muted">{t("Prices follow each home's latest valuation. A licensed liquidity provider buys and sells every day.", "تتبع الأسعار آخر تقييم لكل منزل. مزود سيولة مرخص يشتري ويبيع يومياً.")}</div></div>
          </div>
          {live.map((x) => {
            const p = properties.find((y) => y.id === x.propertyId);
            const since = ((x.lastPrice - x.price) / x.price) * 100;
            const mine = holdings.find((h) => h.assetId === x.id);
            return (
              <button key={x.id} type="button" onClick={() => go("c.asset", x.id)} className="flex w-full items-center gap-3 rounded-[20px] bg-surface p-3 text-start edge active:scale-[0.99]">
                <Photo k={p?.images[0] ?? "c1"} className="size-[72px] shrink-0 rounded-[14px]" w={220} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-semibold">{p?.building}</span>
                  <span className="block truncate text-[13px] text-muted">{p?.community} · {x.netYield.toFixed(1)}% {t("net yield", "صافي العائد")}</span>
                  <span className="mt-1.5 flex items-center gap-2 text-[13px]">
                    <span className="font-semibold tabular">{money(x.lastPrice, { decimals: true })} <span className="font-normal text-muted">{t("a share", "للحصة")}</span></span>
                    <span className={cn("tabular", since >= 0 ? "text-brand-ink" : "text-danger")}>{since >= 0 ? "+" : ""}{since.toFixed(1)}%</span>
                  </span>
                  {mine && <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[12px] font-semibold text-gold-ink"><Icon name="chart-pie" className="size-3" />{t("You own", "تملك")} {num(mine.units)}</span>}
                </span>
                <Icon name="chevron-right" className="size-5 text-subtle rtl:rotate-180" />
              </button>
            );
          })}
        </div>
      )}
      {tab === "funds" && (
        <div className="space-y-3 px-4">
          {funds.map((f) => (
            <button key={f.id} type="button" onClick={() => go("c.fund", f.id)} className="block w-full overflow-hidden rounded-[20px] bg-surface text-start edge active:scale-[0.99]">
              <Photo k={f.image} className="h-[120px]" w={800} overlay>
                <div className="absolute inset-x-0 bottom-0 p-4 text-white"><div className="text-[18px] font-bold leading-tight">{f.short}</div><div className="text-[13px] text-white/75">{f.dealing}</div></div>
              </Photo>
              <div className="grid grid-cols-3 divide-x divide-[var(--border)] py-3 text-center rtl:divide-x-reverse">
                <div><div className="text-[17px] font-bold tabular">{f.nav.toFixed(2)}</div><div className="text-[12px] text-muted">NAV</div></div>
                <div><div className="text-[17px] font-bold tabular text-brand-ink">{f.distYield.toFixed(1)}%</div><div className="text-[12px] text-muted">{t("Income", "الدخل")}</div></div>
                <div><div className="text-[17px] font-bold tabular">+{f.ytd.toFixed(1)}%</div><div className="text-[12px] text-muted">{t("This year", "هذا العام")}</div></div>
              </div>
            </button>
          ))}
        </div>
      )}
    </Screen>
  );
}

export function OfferCard({ a }: { a: TokenAsset }) {
  const t = useT();
  const money = useMoney();
  const p = useOS((s) => s.properties.find((x) => x.id === a.propertyId));
  const pct = (a.sold / a.supply) * 100;
  const days = a.closesAt ? Math.max(0, Math.ceil((new Date(a.closesAt).getTime() - Date.now()) / 864e5)) : 0;
  return (
    <button type="button" onClick={() => go("c.asset", a.id)} className="block w-full overflow-hidden rounded-[22px] bg-surface text-start edge active:scale-[0.99]">
      <Photo k={p?.images[0] ?? "c1"} className="h-[188px]" w={900} overlay>
        <div className="absolute start-3 top-3 flex gap-1.5"><Pill tone="dark">{a.symbol}</Pill>{a.status === "Live" ? <Pill tone="dark"><Icon name="repeat" className="size-3" />{t("On resale", "في إعادة البيع")}</Pill> : pct >= 100 ? <Pill tone="dark"><Icon name="check" className="size-3" />{t("Fully funded", "مكتمل التمويل")}</Pill> : <Pill tone="dark"><Icon name="clock" className="size-3" />{days > 1 ? `${days} ${t("days left", "يوم متبقٍ")}` : t("Closes today", "يغلق اليوم")}</Pill>}</div>
        <div className="absolute inset-x-0 bottom-0 p-4 text-white"><div className="text-[22px] font-bold leading-tight tracking-[-0.02em]">{p?.building}</div><div className="text-[14px] text-white/75">{p?.beds ? `${p.beds} ${t("bed", "غرف")}` : t("Studio", "استوديو")} · {p?.community}</div></div>
      </Photo>
      <div className="p-4">
        <div className="grid grid-cols-3 gap-2">
          <div><div className="text-[12px] text-muted">{t("Net yield", "صافي العائد")}</div><div className="text-[18px] font-bold text-brand-ink tabular">{a.netYield.toFixed(1)}%</div></div>
          <div><div className="text-[12px] text-muted">{t("Growth, 5y", "النمو ٥ سنوات")}</div><div className="text-[18px] font-bold tabular">{a.appreciation.toFixed(1)}%</div></div>
          <div><div className="text-[12px] text-muted">{t("From", "من")}</div><div className="text-[18px] font-bold tabular">{money(a.minInvest)}</div></div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-3"><motion.div className="h-full rounded-full bg-[linear-gradient(90deg,var(--brand),#4fd18e)]" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: [0.2, 0, 0, 1] }} /></div>
        <div className="mt-1.5 flex justify-between text-[13px] text-muted tabular"><span><b className="text-foreground">{pct.toFixed(0)}%</b> {t("funded", "ممول")}</span><span>{num(a.investors)} {t("investors", "مستثمر")}</span></div>
      </div>
    </button>
  );
}

/* ------------------------------ Token detail ------------------------------- */

export function Asset({ param }: { param?: string }) {
  const t = useT();
  const money = useMoney();
  const date = useDate();
  const me = usePersona();
  const a = useOS((s) => s.tokens.find((x) => x.id === param));
  const p = useOS((s) => s.properties.find((x) => x.id === a?.propertyId));
  const orgs = useOS((s) => s.orgs);
  const myOrders = useOS((s) => s.orders.filter((o) => o.personId === me.id && o.assetId === param && (o.status === "open" || o.status === "pending")));
  const holding = useHoldings(me.id).find((h) => h.assetId === param);
  const [tab, setTab] = React.useState<"about" | "income" | "docs">("about");
  const [sheet, setSheet] = React.useState<null | "buy" | "sell">(null);
  const [notify, setNotify] = React.useState(false);
  if (!a || !p) return <Screen title="" backTo="c.invest"><div /></Screen>;
  const live = a.status === "Live";
  const offer = a.status === "Offer open";
  const pct = (a.sold / a.supply) * 100;
  const issuer = orgs.find((o) => o.id === a.issuerId);
  const manager = orgs.find((o) => o.id === a.managerId);
  const rentYear = Math.round((p.value * a.grossYield) / 100);
  return (
    <Screen bleed large={false} backTo="c.invest" title={a.symbol} tabbar={false} right={<button type="button" aria-label="share" onClick={() => shareLink(`${a.symbol} on Amlak`, `${a.name}: net yield ${a.netYield}%, from AED ${a.minInvest.toLocaleString("en-US")}.`)} className="grid size-9 place-items-center rounded-full bg-black/35 text-white backdrop-blur-md"><Icon name="share" className="size-[18px]" /></button>}>
      <Photo k={p.images[0]} className="h-[300px]" w={1000} overlay>
        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <div className="flex gap-1.5"><Pill tone="dark">{a.symbol}</Pill>{a.dldCertificate && <Pill tone="dark"><Icon name="badge-check" className="size-3" />DLD</Pill>}</div>
          <div className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.025em]">{p.building}</div>
          <div className="text-[14px] text-white/75">{p.beds ? `${p.beds} ${t("bed", "غرف")}` : t("Studio", "استوديو")} · {num(p.area)} {t("sq ft", "قدم²")} · {p.community}</div>
        </div>
      </Photo>
      <div className="px-4 pb-36">
        {live ? (
          <LiveValue a={a} />
        ) : offer ? (
          <div className="mt-4 rounded-[20px] bg-surface p-4 edge">
            <div className="flex items-center justify-between"><div className="text-[28px] font-bold tabular">{pct.toFixed(0)}%</div><div className="text-end text-[13px] text-muted">{t("Closes", "يغلق")} {a.closesAt ? date(a.closesAt) : ""}</div></div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-3"><motion.div className="h-full rounded-full bg-[linear-gradient(90deg,var(--brand),#4fd18e)]" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1 }} /></div>
            <div className="mt-2 flex justify-between text-[13px] text-muted tabular"><span>{money(a.sold * a.price, { compact: true })} {t("of", "من")} {money(a.supply * a.price, { compact: true })}</span><span>{num(a.investors)} {t("investors", "مستثمر")}</span></div>
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-[20px] bg-surface p-4 edge">
            <span className="grid size-11 place-items-center rounded-full bg-gold-soft text-gold-ink"><Icon name="calendar-clock" className="size-5" /></span>
            <div className="min-w-0 flex-1"><div className="text-[16px] font-semibold">{t("Opens", "يفتح")} {a.opensAt ? date(a.opensAt) : ""}</div><div className="text-[13px] text-muted">{money(a.supply * a.price, { compact: true })} · {num(a.supply)} {t("shares", "رمز")}</div></div>
          </div>
        )}

        <div className="mt-3 grid grid-cols-3 gap-2">
          {[[t("Net yield", "صافي العائد"), `${a.netYield.toFixed(1)}%`, true], [t("Gross yield", "العائد الإجمالي"), `${a.grossYield.toFixed(1)}%`, false], [t("Growth, 5y", "النمو ٥ سنوات"), `${a.appreciation.toFixed(1)}%`, false]].map(([k, v, hi]) => (
            <div key={k as string} className="rounded-[16px] bg-surface p-3 edge"><div className="text-[12px] text-muted">{k}</div><div className={cn("text-[19px] font-bold tabular", hi && "text-brand-ink")}>{v}</div></div>
          ))}
        </div>

        {holding && (
          <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-brand-soft/60 p-4">
            <div className="min-w-0 flex-1"><div className="text-[13px] text-muted">{t("You own", "تملك")}</div><div className="text-[18px] font-bold tabular">{num(holding.units)} {a.symbol}</div></div>
            <div className="text-end"><div className="text-[18px] font-bold tabular">{money(holding.value)}</div><div className={cn("text-[13px] font-semibold tabular", holding.gain >= 0 ? "text-brand-ink" : "text-danger")}>{money(holding.gain, { sign: true })}</div></div>
          </div>
        )}
        {myOrders.map((o) => (
          <div key={o.id} className="mt-2 flex items-center gap-3 rounded-[16px] bg-surface px-4 py-3 edge">
            <Icon name={o.kind === "sell" ? "arrow-up-right" : "arrow-down-left"} className="size-5 text-muted" />
            <div className="min-w-0 flex-1 text-[14px]"><b className="font-semibold">{o.kind === "sell" ? t("Sell", "بيع") : o.kind === "buy" ? t("Buy", "شراء") : t("Subscription", "اكتتاب")}</b> {num(o.units)} · {o.price.toFixed(2)}</div>
            <Pill tone={o.status === "open" ? "info" : "gold"}>{o.status === "open" ? t("In the book", "في السجل") : t("Allocating", "قيد التخصيص")}</Pill>
          </div>
        ))}

        <LearnRow className="mt-5" />
        <Segment className="mt-5" value={tab} onChange={setTab} options={[["about", t("Property", "العقار")], ["income", t("Income", "الدخل")], ["docs", t("Documents", "المستندات")]]} />
        {tab === "about" && (
          <div className="mt-3 space-y-3">
            <div className="rounded-[18px] bg-surface px-4 py-1 edge">
              <Line k={t("Property value", "قيمة العقار")} v={money(p.value)} />
              <Line k={t("Shares", "الرموز")} v={`${num(a.supply)} × ${money(a.price)}`} />
              <Line k={t("Tenancy", "الإيجار")} v={`${money(rentYear)} / ${t("yr", "سنة")}`} />
              <Line k={t("Service charge", "رسوم الخدمات")} v={`${money(p.serviceCharge)}/${t("sq ft", "قدم²")}`} />
              <Line k={t("Title deed", "سند الملكية")} v={p.titleDeed} />
              {a.dldCertificate && <Line k={t("Share certificate", "شهادة الرمز")} v={a.dldCertificate} />}
            </div>
            <div className="rounded-[18px] bg-surface px-4 py-1 edge">
              {[[issuer, t("Issued by", "المُصدر")], [manager, t("Managed by", "إدارة العقار")]].map(([o, k]) => o && typeof o === "object" && (
                <div key={k as string} className="flex items-center gap-3 border-b border-[var(--border)] py-3 last:border-0"><OrgLogo org={o} size={36} /><div className="min-w-0 flex-1"><div className="text-[12px] text-muted">{k as string}</div><div className="truncate text-[15px] font-semibold">{o.name}</div></div></div>
              ))}
            </div>
          </div>
        )}
        {tab === "income" && (
          <div className="mt-3 space-y-3">
            <div className="rounded-[18px] bg-surface p-4 edge">
              <div className="text-[13px] text-muted">{t("Paid per share", "المدفوع لكل رمز")}</div>
              <div className="mt-3 flex h-[110px] items-end gap-1.5">
                {(a.distributions.length ? a.distributions : [{ date: new Date().toISOString(), perToken: 0 }]).slice(-12).map((d, i, arr) => {
                  const max = Math.max(...arr.map((x) => x.perToken), 0.01);
                  return <motion.div key={d.date} className="flex-1 rounded-t-[5px] bg-brand/80" initial={{ height: 0 }} animate={{ height: `${(d.perToken / max) * 100}%` }} transition={{ delay: i * 0.03, duration: 0.5 }} title={d.perToken.toFixed(3)} />;
                })}
              </div>
            </div>
            <div className="rounded-[18px] bg-surface px-4 py-1 edge">
              {a.distributions.slice(-6).reverse().map((d) => <Line key={d.date} k={date(d.date)} v={`${money(d.perToken, { decimals: true })}`} sub={holding ? money(d.perToken * holding.units, { decimals: true }) : undefined} />)}
              {!a.distributions.length && <Line k={t("First payment", "أول دفعة")} v={t("One month after funding", "بعد شهر من التمويل")} />}
            </div>
          </div>
        )}
        {tab === "docs" && (
          <div className="mt-3 overflow-hidden rounded-[18px] bg-surface edge">
            {[[t("Offering memorandum", "نشرة الطرح"), "PDF · 3.1 MB"], [t("Valuation report", "تقرير التقييم"), "PDF · 1.8 MB"], [t("Tenancy contract and Ejari", "عقد الإيجار وإيجاري"), "PDF · 420 KB"], [t("Title deed", "سند الملكية"), "PDF · 210 KB"], [t("Sharia certificate", "شهادة الشريعة"), "PDF · 160 KB"]].map(([n, s], i) => (
              <button key={n} type="button" onClick={() => toast(n)} className={cn("flex w-full items-center gap-3 px-4 py-3 text-start active:bg-surface-2", i > 0 && "border-t border-[var(--border)]")}>
                <span className="grid size-9 place-items-center rounded-[10px] bg-danger-soft text-danger"><Icon name="file-text" className="size-[18px]" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{n}</span><span className="block text-[12px] text-muted">{s}</span></span>
                <Icon name="download" className="size-[18px] text-muted" />
              </button>
            ))}
          </div>
        )}
      </div>
      <Dock>
        {live ? (
          <div className="flex gap-2">{holding && <Btn variant="secondary" className="flex-1" onClick={() => setSheet("sell")}>{t("Sell", "بيع")}</Btn>}<Btn className="flex-[2]" onClick={() => setSheet("buy")}>{t("Buy", "شراء")}</Btn></div>
        ) : offer ? (
          <Btn className="w-full" onClick={() => setSheet("buy")}>{t("Invest", "استثمر")} · {t("from", "من")} {money(a.minInvest)}</Btn>
        ) : (
          <Btn className="w-full" variant={notify ? "secondary" : "primary"} icon={notify ? "bell-ring" : "bell"} onClick={() => { setNotify(!notify); if (!notify) toast.success(t("We will notify you when it opens", "سنبلغك عند الافتتاح")); }}>{notify ? t("You will be notified", "سيتم إبلاغك") : t("Notify me", "أبلغني")}</Btn>
        )}
      </Dock>
      <BuySheet open={sheet === "buy"} onOpenChange={(o) => !o && setSheet(null)} a={a} />
      {holding && <SellSheet open={sheet === "sell"} onOpenChange={(o) => !o && setSheet(null)} a={a} owned={holding.units} />}
    </Screen>
  );
}

function useMonthLabels(n: number) {
  const lang = useLang();
  const en = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const ar = ["ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف", "ديس"];
  const m = lang === "ar" ? ar : en;
  return Array.from({ length: n }, (_, i) => m[(10 - (n - 1 - i) + 120) % 12]);
}

/* ---------------------------------- Buy ----------------------------------- */

/** A share already on resale: its value, how it has moved since the offer, and the two prices a person can act on today. */
function LiveValue({ a }: { a: TokenAsset }) {
  const t = useT();
  const money = useMoney();
  const book = useBook(a);
  const since = ((a.lastPrice - a.price) / a.price) * 100;
  const q = [a.price, ...a.history.filter((_, i) => i % 3 === 2)].slice(-5);
  const max = Math.max(...q), min = Math.min(...q) * 0.985;
  return (
    <div className="mt-4 space-y-3">
      <div className="rounded-[20px] bg-surface p-4 edge">
        <div className="flex items-start justify-between gap-3">
          <div><div className="text-[13px] text-muted">{t("Value of one share", "قيمة الحصة")}</div><div className="text-[32px] font-bold leading-tight tracking-[-0.03em] tabular">{money(a.lastPrice, { decimals: true })}</div></div>
          <span className={cn("mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold tabular", since >= 0 ? "bg-brand-soft text-brand-ink" : "bg-danger-soft text-danger")}><Icon name={since >= 0 ? "arrow-up-right" : "arrow-down-right"} className="size-4" />{since >= 0 ? "+" : ""}{since.toFixed(1)}% {t("since the offer", "منذ الطرح")}</span>
        </div>
        <div className="mt-4 flex h-[76px] items-end gap-2" aria-label={t("Value each quarter", "القيمة كل ربع")}>
          {q.map((v, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
              <span className={cn("w-full rounded-[8px]", i === q.length - 1 ? "bg-brand" : "bg-brand/25")} style={{ height: `${18 + ((v - min) / Math.max(0.01, max - min)) * 52}px` }} />
              <span className="text-[11px] text-subtle">{i === 0 ? t("Offer", "الطرح") : `Q${((i + 1) % 4) + 1}`}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-[12px] text-muted"><Icon name="landmark" className="size-3.5" />{t("Valued each quarter by an RICS registered valuer", "تقييم ربع سنوي من مقيّم معتمد")}</div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[18px] bg-surface p-3.5 edge"><div className="text-[12px] text-muted">{t("Buy today at", "اشترِ اليوم بسعر")}</div><div className="mt-0.5 text-[19px] font-bold tabular">{money(book.asks[0]?.price ?? a.lastPrice, { decimals: true })}</div></div>
        <div className="rounded-[18px] bg-surface p-3.5 edge"><div className="text-[12px] text-muted">{t("Sell today at", "بع اليوم بسعر")}</div><div className="mt-0.5 text-[19px] font-bold tabular">{money(book.bids[0]?.price ?? a.lastPrice, { decimals: true })}</div></div>
      </div>
    </div>
  );
}

function BuySheet({ open, onOpenChange, a }: { open: boolean; onOpenChange: (o: boolean) => void; a: TokenAsset }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const cash = useOS((s) => s.wallets[me.id] ?? 0);
  const p = useOS((s) => s.properties.find((x) => x.id === a.propertyId));
  const primary = a.status === "Offer open";
  const book = useBook(a);
  const price = primary ? a.price : book.asks[0]?.price ?? a.lastPrice;
  const [amount, setAmount] = React.useState("");
  const [stage, setStage] = React.useState<"amount" | "review" | "sign" | "done">("amount");
  const [add, setAdd] = React.useState(false);
  React.useEffect(() => { if (open) { setAmount(String(primary ? a.minInvest : Math.round(price * 10))); setStage("amount"); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const value = Number(amount || 0);
  const units = Math.floor(value / price);
  const gross = Math.round(units * price * 100) / 100;
  const fee = Math.round(gross * (primary ? FEES.primary : FEES.secondary));
  const total = gross + fee;
  const short = total > cash;
  const tooSmall = primary && value < a.minInvest;
  const ownPct = (units / a.supply) * 100;
  const key = (k: string) => setAmount((v) => (k === "del" ? v.slice(0, -1) : (v + k).replace(/^0+/, "").slice(0, 8)));
  const confirm = async () => {
    const r = await api.orders.place({ personId: me.id, assetId: a.id, side: "buy", units, price });
    if (r.ok) setStage("done"); else { setStage("review"); toast.error(r.message); }
  };
  if (stage === "sign") {
    return <UaePassSheet open={open} onOpenChange={(o) => { if (!o) setStage((v) => (v === "sign" ? "review" : v)); }} title={t("Subscription agreement", "اتفاقية الاكتتاب")} lines={[[a.symbol, `${num(units)} ${t("shares", "رمز")}`], [t("Total", "الإجمالي"), money(total, { decimals: true })], [t("Paid from", "الدفع من"), t("Amlak wallet", "محفظة أملاك")]]} onConfirmed={confirm} />;
  }
  return (
    <>
      <AppSheet open={open && !add} onOpenChange={onOpenChange} full title={stage === "done" ? "" : primary ? `${t("Invest in", "استثمر في")} ${a.symbol}` : `${t("Buy", "شراء")} ${a.symbol}`}
        footer={stage === "amount" ? (
          short && !tooSmall && units > 0
            ? <Btn className="w-full" icon="plus" onClick={() => setAdd(true)}>{t("Add", "أضف")} {money(Math.ceil(total - cash))}</Btn>
            : <Btn className="w-full" disabled={units < 1 || tooSmall} onClick={() => setStage("review")}>{t("Review", "مراجعة")}</Btn>
        ) : stage === "review" ? <Btn className="w-full" onClick={() => (primary ? setStage("sign") : confirm())}>{primary ? t("Continue to sign", "متابعة للتوقيع") : t("Place order", "تنفيذ الطلب")}</Btn> : undefined}>
        {stage === "amount" && (
          <div className="flex h-full flex-col">
            <div className="pt-4 text-center">
              <div className={cn("text-[46px] font-bold tracking-[-0.035em] tabular", tooSmall && "text-muted")}>{money(value)}</div>
              <div className="mt-1 text-[15px] text-muted tabular">{num(units)} {t("shares", "رمز")} · {ownPct < 0.01 ? "<0.01" : ownPct.toFixed(2)}% {t("of the home", "من العقار")}</div>
              {units > 0 && <div className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-ink tabular"><Icon name="sparkles" className="size-3.5" weight="fill" />{t(`About ${money((units * price * a.netYield) / 100 / 12, { decimals: true })} a month in rent at the current ${a.netYield}% net yield`, `حوالي ${money((units * price * a.netYield) / 100 / 12, { decimals: true })} شهرياً من الإيجار بالعائد الصافي الحالي ${a.netYield}٪`)}</div>}
              <div className={cn("mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] tabular", short ? "bg-gold-soft text-gold-ink" : "bg-surface text-muted edge")}><Icon name="wallet" className="size-3.5" />{money(cash, { decimals: true })} {t("available", "متاح")}</div>
            </div>
            <div className="mt-4 flex justify-center gap-2">{(primary ? [a.minInvest, 5000, 10000, 25000] : [1000, 5000, 10000, 25000]).map((v) => <button key={v} type="button" onClick={() => setAmount(String(v))} className="h-8 whitespace-nowrap rounded-full bg-surface px-3 text-[13px] font-semibold tabular edge">{money(v, { compact: true })}</button>)}</div>
            {!primary && (
              <div className="mx-auto mt-4 flex w-full items-center gap-3 rounded-[16px] bg-surface p-3 text-start edge">
                <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand-ink"><Icon name="shield-check" className="size-5" /></span>
                <span className="min-w-0 flex-1 text-[13px] leading-snug text-muted">{t(`${money(price, { decimals: true })} a share, quoted by a licensed liquidity provider. The latest valuation is ${money(a.lastPrice, { decimals: true })}.`, `${money(price, { decimals: true })} للحصة بسعر مزود سيولة مرخص. آخر تقييم ${money(a.lastPrice, { decimals: true })}.`)}</span>
              </div>
            )}
            <div className="mt-auto pt-4"><Keypad onKey={key} /></div>
          </div>
        )}
        {stage === "review" && (
          <div>
            <div className="flex items-center gap-3 rounded-[18px] bg-surface p-3 edge"><Photo k={p?.images[0] ?? "c1"} className="size-14 shrink-0 rounded-[12px]" w={200} /><div className="min-w-0"><div className="truncate text-[16px] font-semibold">{p?.building}</div><div className="text-[13px] text-muted">{a.symbol} · {primary ? t("New offer", "طرح جديد") : t("Market order", "أمر سوق")}</div></div></div>
            <div className="mt-3 rounded-[18px] bg-surface px-4 py-1 edge">
              <Line k={t("Shares", "الرموز")} v={num(units)} />
              <Line k={t("Price", "السعر")} v={money(price, { decimals: true })} />
              <Line k={t("Amount", "المبلغ")} v={money(gross, { decimals: true })} />
              <Line k={primary ? t("Platform fee, 2%", "رسوم المنصة ٢٪") : t("Resale fee, 1%", "رسوم إعادة البيع ١٪")} v={money(fee, { decimals: true })} />
              <Line strong k={t("Total", "الإجمالي")} v={money(total, { decimals: true })} />
            </div>
            <div className="mt-3 rounded-[18px] bg-surface px-4 py-1 edge">
              <Line k={t("Expected income a year", "الدخل المتوقع سنوياً")} v={money((gross * a.netYield) / 100)} />
              <Line k={t("Ownership recorded with", "تسجيل الملكية لدى")} v={t("Dubai Land Department", "دائرة الأراضي والأملاك")} />
              <Line k={t("Settles", "التسوية")} v={primary ? t("When the offer closes", "عند إغلاق الطرح") : t("Instantly", "فوراً")} />
            </div>
          </div>
        )}
        {stage === "done" && (
          <div className="-mx-4 -mt-10 h-full"><Done title={primary ? t("You're in", "تم الاكتتاب") : t("Shares bought", "تم شراء الحصص")} sub={primary ? t(`${num(units)} ${a.symbol} reserved. Tokens arrive when the offer closes.`, `تم حجز ${num(units)} ${a.symbol}. تصل الرموز عند إغلاق الطرح.`) : t(`${num(units)} ${a.symbol} at ${money(price, { decimals: true })}`, `${num(units)} ${a.symbol} بسعر ${money(price, { decimals: true })}`)} onDone={() => { onOpenChange(false); go("c.portfolio"); }} doneLabel={t("View portfolio", "عرض المحفظة")} /></div>
        )}
      </AppSheet>
      <AddMoneySheet open={add} onOpenChange={setAdd} suggested={Math.ceil(total - cash)} />
    </>
  );
}

/* ---------------------------------- Sell ---------------------------------- */

/** Selling shares, as a form rather than a trading screen: how many, then sell now at the quoted price or list at your own. */
function SellSheet({ open, onOpenChange, a, owned }: { open: boolean; onOpenChange: (o: boolean) => void; a: TokenAsset; owned: number }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const book = useBook(a);
  const quote = book.bids[0]?.price ?? a.lastPrice;
  const [units, setUnits] = React.useState(Math.min(owned, 10));
  const [how, setHow] = React.useState<"now" | "list">("now");
  const [ask, setAsk] = React.useState(a.lastPrice);
  const [stage, setStage] = React.useState<"form" | "done">("form");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (open) { setStage("form"); setHow("now"); setAsk(Math.round(a.lastPrice * 100) / 100); setUnits(Math.min(owned, 10)); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const price = how === "now" ? quote : ask;
  const gross = Math.round(units * price * 100) / 100;
  const fee = Math.round(gross * FEES.secondary * 100) / 100;
  const low = Math.round(a.lastPrice * 0.97 * 100) / 100, high = Math.round(a.lastPrice * 1.03 * 100) / 100;
  const outside = how === "list" && (ask < low || ask > high);
  const submit = async () => {
    setBusy(true);
    const r = await api.orders.place({ personId: me.id, assetId: a.id, side: "sell", units, price });
    setBusy(false);
    if (r.ok) setStage("done"); else toast.error(r.message);
  };
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} full title={stage === "done" ? "" : t("Sell shares", "بيع الحصص")}
      footer={stage === "done" ? undefined : <Btn className="w-full" loading={busy} disabled={units < 1 || units > owned} onClick={submit}>{how === "now" ? `${t("Sell for", "بيع مقابل")} ${money(gross - fee, { decimals: true })}` : t("List my shares", "اعرض حصصي")}</Btn>}>
      {stage === "done" ? (
        <div className="-mx-4 -mt-10 h-full"><Done title={how === "now" ? t("Shares sold", "تم البيع") : t("Your shares are listed", "حصصك معروضة")}
          sub={how === "now" ? t(`${money(gross - fee, { decimals: true })} is on its way to your wallet.`, `${money(gross - fee, { decimals: true })} في طريقها إلى محفظتك.`) : t(`${num(units)} shares at ${money(ask, { decimals: true })}. We will tell you when a buyer takes them. You can cancel any time.`, `${num(units)} حصة بسعر ${money(ask, { decimals: true })}. سنخبرك عند البيع. يمكنك الإلغاء في أي وقت.`)} onDone={() => onOpenChange(false)} /></div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-[20px] bg-surface p-4 edge">
            <div className="flex items-center justify-between"><span className="text-[15px] font-semibold">{t("How many shares", "كم حصة")}</span><span className="text-[13px] text-muted tabular">{t("You own", "تملك")} {num(owned)}</span></div>
            <div className="mt-3 flex items-center gap-3">
              <button type="button" aria-label={t("Fewer", "أقل")} onClick={() => setUnits(Math.max(1, units - 1))} className="grid size-11 place-items-center rounded-full bg-surface-3"><Icon name="minus" className="size-5" /></button>
              <div className="flex-1 text-center"><div className="text-[34px] font-bold leading-none tabular">{num(units)}</div><div className="mt-1 text-[13px] text-muted">{((units / Math.max(1, owned)) * 100).toFixed(0)}% {t("of your shares", "من حصصك")}</div></div>
              <button type="button" aria-label={t("More", "أكثر")} onClick={() => setUnits(Math.min(owned, units + 1))} className="grid size-11 place-items-center rounded-full bg-surface-3"><Icon name="plus" className="size-5" /></button>
            </div>
            <div className="mt-3 flex gap-2">{[0.25, 0.5, 1].map((k) => <button key={k} type="button" onClick={() => setUnits(Math.max(1, Math.floor(owned * k)))} className={cn("h-9 flex-1 rounded-full text-[13px] font-semibold", units === Math.max(1, Math.floor(owned * k)) ? "bg-foreground text-background" : "bg-surface-3")}>{k === 1 ? t("All", "الكل") : `${k * 100}%`}</button>)}</div>
          </div>

          <div role="radiogroup" aria-label={t("How to sell", "طريقة البيع")} className="space-y-2">
            {([["now", "zap", t("Sell now", "بع الآن"), `${money(quote, { decimals: true })} ${t("a share", "للحصة")}`, t("A licensed liquidity provider buys them today. Paid into your wallet in minutes.", "يشتريها مزود سيولة مرخص اليوم. تصل إلى محفظتك خلال دقائق.")],
               ["list", "tag", t("List at your price", "اعرض بسعرك"), t("Other owners can buy", "يمكن للملاك الآخرين الشراء"), t("Set your price near the latest valuation. You can cancel any time.", "حدد سعرك قريباً من آخر تقييم. يمكنك الإلغاء في أي وقت.")]] as const).map(([k, ic, title, val, sub]) => (
              <button key={k} type="button" role="radio" aria-checked={how === k} onClick={() => setHow(k)} className={cn("flex w-full items-start gap-3 rounded-[20px] p-4 text-start transition-colors", how === k ? "bg-brand-soft ring-2 ring-brand" : "bg-surface edge")}>
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-[12px]", how === k ? "bg-brand text-white" : "bg-surface-3 text-foreground")}><Icon name={ic} className="size-5" /></span>
                <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="text-[16px] font-semibold">{title}</span><span className="text-[14px] font-semibold tabular">{val}</span></span><span className="mt-0.5 block text-[13px] leading-snug text-muted">{sub}</span></span>
              </button>
            ))}
          </div>

          {how === "list" && (
            <div className="rounded-[20px] bg-surface p-4 edge">
              <div className="flex items-center justify-between"><span className="text-[15px] font-semibold">{t("Your price a share", "سعرك للحصة")}</span><span className="text-[13px] text-muted tabular">{t("Valuation", "التقييم")} {money(a.lastPrice, { decimals: true })}</span></div>
              <div className="mt-3 flex items-center gap-3">
                <button type="button" aria-label={t("Lower", "أقل")} onClick={() => setAsk((v) => Math.round((v - 0.1) * 100) / 100)} className="grid size-11 place-items-center rounded-full bg-surface-3"><Icon name="minus" className="size-5" /></button>
                <div className="flex-1 text-center text-[30px] font-bold tabular">{ask.toFixed(2)}</div>
                <button type="button" aria-label={t("Higher", "أعلى")} onClick={() => setAsk((v) => Math.round((v + 0.1) * 100) / 100)} className="grid size-11 place-items-center rounded-full bg-surface-3"><Icon name="plus" className="size-5" /></button>
              </div>
              <div className="relative mt-4 h-2 rounded-full bg-surface-3">
                <span className="absolute inset-y-0 rounded-full bg-brand/25" style={{ left: "25%", right: "25%" }} />
                <span className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-4 ring-surface" style={{ left: `${Math.min(100, Math.max(0, 50 + ((ask - a.lastPrice) / (a.lastPrice * 0.06)) * 50))}%` }} />
              </div>
              <div className="mt-1.5 flex justify-between text-[12px] text-muted tabular"><span>{low.toFixed(2)}</span><span>{t("Usual range", "النطاق المعتاد")}</span><span>{high.toFixed(2)}</span></div>
              {outside && <div className="mt-2 flex items-start gap-2 text-[13px] text-warning"><Icon name="info" className="mt-0.5 size-4 shrink-0" />{t("Prices outside the usual range tend to wait longer for a buyer.", "الأسعار خارج النطاق المعتاد تنتظر وقتاً أطول.")}</div>}
            </div>
          )}

          <div className="rounded-[20px] bg-surface px-4 py-1 edge">
            <Line k={`${num(units)} × ${money(price, { decimals: true })}`} v={money(gross, { decimals: true })} />
            <Line k={t("Resale fee, 1%", "رسوم إعادة البيع ١٪")} v={`-${money(fee, { decimals: true })}`} />
            <Line strong k={t("You receive", "تستلم")} v={money(gross - fee, { decimals: true })} />
          </div>
        </div>
      )}
    </AppSheet>
  );
}

/* ---------------------------------- Funds --------------------------------- */

const COLORS = ["var(--brand)", "#d4b81f", "#1b8f7f", "#7fb89a", "#a88e0b", "#6f7871"];

export function FundPage({ param }: { param?: string }) {
  const t = useT();
  const money = useMoney();
  const date = useDate();
  const me = usePersona();
  const f = useOS((s) => s.funds.find((x) => x.id === param));
  const orgs = useOS((s) => s.orgs);
  const holding = useHoldings(me.id).find((h) => h.assetId === param);
  const [buy, setBuy] = React.useState(false);
  const labels = useMonthLabels(f?.history.length ?? 0);
  if (!f) return <Screen title="" backTo="c.invest"><div /></Screen>;
  const admin = orgs.find((o) => o.id === f.adminId);
  const custodian = orgs.find((o) => o.id === f.custodianId);
  return (
    <Screen bleed large={false} backTo="c.invest" title={f.short} tabbar={false}>
      <Photo k={f.image} className="h-[240px]" w={1000} overlay>
        <div className="absolute inset-x-0 bottom-0 p-5 text-white"><div className="text-[26px] font-bold leading-tight tracking-[-0.025em]">{f.short}</div><div className="text-[14px] text-white/75">{f.strategy}</div></div>
      </Photo>
      <div className="px-4 pb-36">
        <div className="mt-4 flex items-end justify-between">
          <div><div className="text-[13px] text-muted">NAV · {date(f.navDate)}</div><div className="text-[34px] font-bold tracking-[-0.03em] tabular">{money(f.nav, { decimals: true })}</div></div>
          <span className="mb-2 rounded-[8px] bg-brand-soft px-2 py-0.5 text-[14px] font-semibold text-brand-ink tabular">+{f.ytd.toFixed(1)}% {t("YTD", "منذ بداية العام")}</span>
        </div>
        <LineChart className="mt-2" data={f.history} labels={labels} height={140} format={(n) => n.toFixed(2)} />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[[t("Income", "الدخل"), `${f.distYield.toFixed(1)}%`], [t("Fee", "الرسوم"), `${f.mgmtFee.toFixed(2)}%`], [t("Minimum", "الحد الأدنى"), money(f.minInvest, { compact: true })]].map(([k, v]) => <div key={k} className="rounded-[16px] bg-surface p-3 edge"><div className="text-[12px] text-muted">{k}</div><div className="text-[18px] font-bold tabular">{v}</div></div>)}
        </div>
        {holding && (
          <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-brand-soft/60 p-4">
            <div className="min-w-0 flex-1"><div className="text-[13px] text-muted">{t("Your units", "وحداتك")}</div><div className="text-[18px] font-bold tabular">{num(holding.units)}</div></div>
            <div className="text-end"><div className="text-[18px] font-bold tabular">{money(holding.value)}</div><div className={cn("text-[13px] font-semibold tabular", holding.gain >= 0 ? "text-brand-ink" : "text-danger")}>{money(holding.gain, { sign: true })}</div></div>
          </div>
        )}
        <div className="mt-6 text-[20px] font-bold tracking-[-0.02em]">{t("What it holds", "مكونات الصندوق")}</div>
        <div className="mt-3 flex items-center gap-4 rounded-[18px] bg-surface p-4 edge">
          <Donut parts={f.holdings.map((h, i) => ({ value: h.weight, color: COLORS[i % COLORS.length] }))} size={110} thickness={14} />
          <div className="min-w-0 flex-1 space-y-1.5">{f.holdings.map((h, i) => <div key={h.name} className="flex items-center gap-2 text-[13px]"><span className="size-2.5 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} /><span className="min-w-0 flex-1 truncate">{h.name}</span><span className="font-semibold tabular">{h.weight}%</span></div>)}</div>
        </div>
        <div className="mt-3 rounded-[18px] bg-surface px-4 py-1 edge">
          <Line k={t("Dealing", "التداول")} v={f.dealing} />
          <Line k={t("Open to", "متاح لـ")} v={f.eligibility} />
          <Line k={t("Administrator", "مدير الإدارة")} v={admin?.name ?? ""} />
          <Line k={t("Custodian", "أمين الحفظ")} v={custodian?.name ?? ""} />
          <Line k={t("Sharia supervision", "الرقابة الشرعية")} v={f.shariaBoard} />
          <Line k={t("Launched", "تاريخ الإطلاق")} v={date(f.inception)} />
        </div>
      </div>
      <Dock><Btn className="w-full" onClick={() => setBuy(true)}>{holding ? t("Add to this fund", "أضف إلى الصندوق") : t("Subscribe", "اكتتب")}</Btn></Dock>
      <FundSheet open={buy} onOpenChange={setBuy} f={f} />
    </Screen>
  );
}

function FundSheet({ open, onOpenChange, f }: { open: boolean; onOpenChange: (o: boolean) => void; f: Fund }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const cash = useOS((s) => s.wallets[me.id] ?? 0);
  const placeOrder = useOS((s) => s.placeOrder);
  const [amount, setAmount] = React.useState(String(f.minInvest));
  const [stage, setStage] = React.useState<"amount" | "done">("amount");
  const [add, setAdd] = React.useState(false);
  React.useEffect(() => { if (open) { setAmount(String(f.minInvest)); setStage("amount"); } }, [open, f.minInvest]);
  const value = Number(amount || 0);
  const units = Math.floor(value / f.nav);
  const short = value > cash;
  const key = (k: string) => setAmount((v) => (k === "del" ? v.slice(0, -1) : (v + k).replace(/^0+/, "").slice(0, 9)));
  return (
    <>
      <AppSheet open={open && !add} onOpenChange={onOpenChange} full title={stage === "done" ? "" : f.short}
        footer={stage === "amount" ? (short && value >= f.minInvest ? <Btn className="w-full" icon="plus" onClick={() => setAdd(true)}>{t("Add", "أضف")} {money(Math.ceil(value - cash))}</Btn> : <Btn className="w-full" disabled={value < f.minInvest} onClick={() => { placeOrder({ personId: me.id, assetId: f.id, kind: "subscribe", venue: "fund", units, price: f.nav }); setStage("done"); }}>{t("Subscribe", "اكتتب")}</Btn>) : undefined}>
        {stage === "amount" ? (
          <div className="flex h-full flex-col">
            <div className="pt-4 text-center">
              <div className={cn("text-[46px] font-bold tracking-[-0.035em] tabular", value < f.minInvest && "text-muted")}>{money(value)}</div>
              <div className="mt-1 text-[15px] text-muted tabular">≈ {num(units)} {t("units at", "وحدة بسعر")} {f.nav.toFixed(2)}</div>
              <div className={cn("mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] tabular", short ? "bg-gold-soft text-gold-ink" : "bg-surface text-muted edge")}><Icon name="wallet" className="size-3.5" />{money(cash, { decimals: true })} {t("available", "متاح")}</div>
            </div>
            <div className="mx-auto mt-5 w-full rounded-[16px] bg-surface px-4 py-1 edge">
              <Line k={t("Units priced at", "تسعير الوحدات")} v={t("Next dealing day", "يوم التداول القادم")} />
              <Line k={t("Entry fee", "رسوم الدخول")} v={t("None", "لا يوجد")} />
            </div>
            <div className="mt-auto pt-4"><Keypad onKey={key} /></div>
          </div>
        ) : (
          <div className="-mx-4 -mt-10 h-full"><Done title={t("Subscription received", "تم استلام الاكتتاب")} sub={t(`${money(value)} into ${f.short}. Units are issued at the next NAV.`, `${money(value)} في ${f.short}. تصدر الوحدات عند صافي القيمة التالي.`)} onDone={() => onOpenChange(false)} /></div>
        )}
      </AppSheet>
      <AddMoneySheet open={add} onOpenChange={setAdd} suggested={Math.ceil(value - cash)} />
    </>
  );
}

