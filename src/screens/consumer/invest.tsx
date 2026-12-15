import * as React from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import type { Fund, Order, TokenAsset } from "@/os/types";
import { aed, ago, cn, date, num, pct, sum } from "@/lib/utils";
import { go, back } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Badge, Button, Card, CardHeader, Donut, Empty, Field, Input, KV, OrgLogo, PageHeader, Photo, Progress, Section, Segmented, Sheet, Sparkline, Bars } from "@/ui/kit";
import { JourneyTrack, Metric, MoneyLine, TokenCard } from "@/ui/domain";
import type { ScreenProps } from "../shared";
import { useHoldings } from "./home";

export function Invest() {
  const me = usePersona();
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const overseas = me.residency === "overseas";
  const [tab, setTab] = React.useState<"offers" | "trading" | "funds">(overseas ? "funds" : "offers");
  const open = tokens.filter((t) => t.status === "Offer open" || t.status === "Approved");
  const live = tokens.filter((t) => t.status === "Live");
  return (
    <div>
      <PageHeader title="Invest" sub="Own part of a Dubai home from AED 500, earn rent monthly and resell on the Amlak market. Or hold a Sharia property fund." />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          ["coins", "Registered with DLD", "Each token is tied to a title deed and recorded by the Dubai Land Department."],
          ["calendar-check", "Income every month", "Kaizen collects the rent and pays it to holders, net of costs."],
          ["repeat", "Resell when you want", "Sell to another investor or a licensed liquidity provider inside the daily band."],
        ].map(([i, t, d]) => (
          <Card key={t} className="flex gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-gold-soft text-gold-ink"><Icon name={i} className="size-5" /></span><span><span className="block text-[14px] font-semibold">{t}</span><span className="mt-0.5 block text-[13px] text-muted">{d}</span></span></Card>
        ))}
      </div>
      <Segmented value={tab} onChange={setTab} className="mb-4" options={[{ value: "offers", label: "New offers", count: open.length }, { value: "trading", label: "Resale market", count: live.length }, { value: "funds", label: "Funds", count: funds.length }]} />
      {overseas && tab !== "funds" && (
        <div className="mb-4 flex items-start gap-3 rounded-[16px] bg-info-soft p-4 text-[13px] text-info">
          <Icon name="info" className="mt-0.5 size-4 shrink-0" />
          <span>DLD property tokens are open to UAE residents with an Emirates ID. From abroad you can hold the Amlak Sharia Property Income Fund and the Development Fund, or buy a whole home.</span>
        </div>
      )}
      {tab === "offers" && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{open.map((t) => <TokenCard key={t.id} t={t} onOpen={() => go("c.asset", t.id)} />)}</div>}
      {tab === "trading" && <Market tokens={live} />}
      {tab === "funds" && (
        <div className="grid gap-4 md:grid-cols-3">{funds.map((f) => <FundCard key={f.id} f={f} />)}</div>
      )}
    </div>
  );
}

function Market({ tokens }: { tokens: TokenAsset[] }) {
  const properties = useOS((s) => s.properties);
  return (
    <Card className="overflow-hidden">
      <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_120px] gap-3 border-b border-[var(--border)] px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-subtle md:grid"><span>Property</span><span>Last price</span><span>Since issue</span><span>Net yield</span><span>30 days</span></div>
      {tokens.map((t) => {
        const p = properties.find((x) => x.id === t.propertyId)!;
        const ch = t.lastPrice - 100;
        return (
          <button key={t.id} type="button" onClick={() => go("c.asset", t.id)} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 border-b border-[var(--border)] px-5 py-3.5 text-start last:border-0 hover:bg-surface-2 md:grid-cols-[2fr_1fr_1fr_1fr_120px]">
            <span className="flex min-w-0 items-center gap-3"><Photo k={p.images[0]} className="size-11 shrink-0 rounded-[12px]" w={200} /><span className="min-w-0"><span className="block truncate text-[14px] font-semibold">{p.building}</span><span className="block text-[12px] text-muted">{t.symbol} · {p.community}</span></span></span>
            <span className="text-end md:text-start"><span className="block text-[14px] font-semibold tabular">AED {t.lastPrice.toFixed(2)}</span><span className={cn("block text-[12px] font-semibold md:hidden", ch >= 0 ? "text-success" : "text-danger")}>{ch >= 0 ? "+" : ""}{ch.toFixed(1)}%</span></span>
            <span className={cn("hidden text-[14px] font-semibold tabular md:block", ch >= 0 ? "text-success" : "text-danger")}>{ch >= 0 ? "+" : ""}{ch.toFixed(1)}%</span>
            <span className="hidden text-[14px] font-semibold md:block">{pct(t.netYield)}</span>
            <span className="hidden md:block"><Sparkline data={t.history} color={ch >= 0 ? "var(--success)" : "var(--danger)"} height={30} fill={false} /></span>
          </button>
        );
      })}
    </Card>
  );
}

function FundCard({ f }: { f: Fund }) {
  return (
    <Card className="overflow-hidden" onClick={() => go("c.fund", f.id)}>
      <Photo k={f.image} className="aspect-[16/9]" w={700} overlay>
        <div className="absolute left-3 top-3 flex gap-1.5"><Badge tone="dark">{f.openToOverseas ? "Residents and investors abroad" : "UAE residents"}</Badge></div>
        <div className="absolute bottom-3 left-4 right-4 text-white"><div className="text-[16px] font-semibold leading-tight">{f.name}</div></div>
      </Photo>
      <div className="p-4">
        <p className="line-clamp-2 text-[13px] text-muted">{f.strategy}</p>
        <div className="mt-3 grid grid-cols-3 gap-2"><Metric label="NAV" value={`AED ${f.nav.toFixed(2)}`} /><Metric label="Income" value={pct(f.distYield)} /><Metric label="This year" value={`+${pct(f.ytd)}`} /></div>
        <Sparkline data={f.history} height={36} className="mt-3" />
      </div>
    </Card>
  );
}

/* --------------------------------- Asset page ------------------------------- */

export function AssetDetail({ param }: ScreenProps) {
  const t = useOS((s) => s.tokens.find((x) => x.id === param));
  const p = useOS((s) => s.properties.find((x) => x.id === t?.propertyId));
  const orgs = useOS((s) => s.orgs);
  const me = usePersona();
  const holding = useHoldings(me.id).find((h) => h.assetId === param);
  const tenancy = useOS((s) => s.tenancies.find((x) => x.propertyId === t?.propertyId));
  const [order, setOrder] = React.useState<null | "buy" | "sell">(null);
  if (!t || !p) return <Empty title="Offer not found" />;
  const live = t.status === "Live";
  const funded = (t.sold / t.supply) * 100;
  const issuer = orgs.find((o) => o.id === t.issuerId);
  const manager = orgs.find((o) => o.id === t.managerId);
  const blocked = t.residentsOnly && me.residency === "overseas";
  const yearlyIncome = t.netYield;
  const book = (() => {
    const mid = t.lastPrice;
    return { bids: [0.4, 0.9, 1.5, 2.2].map((d, i) => ({ price: +(mid * (1 - d / 100)).toFixed(2), units: [220, 540, 300, 900][i] })), asks: [0.3, 0.8, 1.4, 2.0].map((d, i) => ({ price: +(mid * (1 + d / 100)).toFixed(2), units: [180, 410, 650, 300][i] })) };
  })();

  return (
    <div>
      <button type="button" onClick={() => back("c.invest")} className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-muted hover:text-foreground"><Icon name="chevron-left" className="size-4" /> Invest</button>
      <Card className="overflow-hidden">
        <Photo k={p.images[0]} className="h-[220px] md:h-[300px]" w={1600} overlay>
          <div className="absolute left-5 top-5 flex flex-wrap gap-1.5">
            <Badge tone={live ? "success" : t.status === "Offer open" ? "gold" : "neutral"} className="!bg-white/92">{live ? "Open for resale" : t.status}</Badge>
            <span className="inline-flex h-[22px] items-center rounded-full bg-black/45 px-2 text-[12px] font-semibold text-white backdrop-blur">{t.symbol}</span>
          </div>
          <div className="absolute bottom-5 left-5 right-5 text-white">
            <div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-white/70">{p.community}</div>
            <h1 className="text-[26px] font-bold tracking-[-0.025em] md:text-[32px]">{p.title}</h1>
          </div>
        </Photo>
        <div className="grid grid-cols-2 gap-4 p-5 md:grid-cols-5">
          <Metric label={live ? "Value of one share" : "Share price"} value={`AED ${(live ? t.lastPrice : t.price).toFixed(2)}`} />
          <Metric label="Net rental yield" value={pct(t.netYield)} />
          <Metric label="Gross yield" value={pct(t.grossYield)} />
          <Metric label="Property value" value={aed(p.value, { compact: true })} />
          <Metric label={live ? "Holders" : "Investors"} value={num(t.investors)} />
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          {live ? (
            <Card>
              <CardHeader icon="chart-column" title="Value of one share" sub="Valued each quarter by an RICS registered valuer" action={<span className={cn("text-[14px] font-semibold", t.lastPrice >= t.price ? "text-success" : "text-danger")}>{t.lastPrice >= t.price ? "+" : ""}{(((t.lastPrice - t.price) / t.price) * 100).toFixed(1)}% since the offer</span>} />
              <div className="px-5 pb-5"><Bars data={[t.price, ...[0.25, 0.5, 0.75, 1].map((k) => +(t.price + (t.lastPrice - t.price) * k).toFixed(2))]} labels={["Offer", "Q1", "Q2", "Q3", "Q4"]} format={(v) => `AED ${v.toFixed(2)}`} color="var(--brand)" /></div>
              <div className="grid gap-3 border-t border-[var(--border)] p-5 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-[14px] bg-surface-2 p-3 hairline"><span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-gold-soft text-gold-ink"><Icon name="zap" className="size-4" /></span><span><span className="block text-[14px] font-semibold">Sell now at AED {book.bids[0].price.toFixed(2)}</span><span className="block text-[12.5px] text-muted">Paid today by a licensed liquidity provider</span></span></div>
                <div className="flex items-start gap-3 rounded-[14px] bg-surface-2 p-3 hairline"><span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand-ink"><Icon name="tag" className="size-4" /></span><span><span className="block text-[14px] font-semibold">Or list at your price</span><span className="block text-[12.5px] text-muted">Other owners can buy it; cancel any time</span></span></div>
              </div>
            </Card>
          ) : (
            <Card className="p-5">
              <div className="flex items-center justify-between text-[14px]"><span className="font-semibold">{funded.toFixed(0)}% subscribed</span><span className="text-muted">{t.closesAt ? `Closes ${ago(t.closesAt)}` : t.opensAt ? `Opens ${ago(t.opensAt)}` : ""}</span></div>
              <Progress value={funded} tone="gold" className="mt-2" />
              <div className="mt-2 flex justify-between text-[13px] text-muted"><span>{aed(t.sold * t.price)} of {aed(t.supply * t.price)}</span><span>{num(t.investors)} investors</span></div>
            </Card>
          )}

          {t.distributions.length > 0 && (
            <Card>
              <CardHeader icon="calendar-check" title="Income paid per token" sub="Rent collected by Kaizen, net of service charge, management and maintenance" />
              <div className="px-5 pb-5"><Bars data={t.distributions.map((d) => d.perToken)} labels={t.distributions.map((d) => new Date(d.date).toLocaleDateString("en-GB", { month: "short" }))} format={(v) => `AED ${v.toFixed(3)}`} color="var(--amlak-gold)" /></div>
            </Card>
          )}

          <Card>
            <CardHeader icon="workflow" title="How this property is held" sub="Each party connects once to Amlak OS" />
            <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
              {[
                ["dld", "Record of title", t.dldCertificate ? `Property token certificate ${t.dldCertificate}` : "Certificate issued before the offer opens"],
                [t.issuerId, "Issuer and custody", "Mints on the XRP Ledger, held with Ripple Custody"],
                [t.managerId, "Property manager", tenancy ? `Leased at ${aed(tenancy.rent)} a year until ${date(tenancy.end)}` : "Leasing and maintenance"],
                ["zand", "Escrow bank", "Holds investor cash until the tokens issue"],
              ].map(([id, k, v]) => (
                <div key={k} className="flex items-start gap-3 rounded-[14px] bg-surface-2 p-3 hairline">
                  <OrgLogo org={orgs.find((o) => o.id === id)} size={34} />
                  <span className="min-w-0"><span className="block text-[12px] font-medium text-muted">{k}</span><span className="block text-[14px] font-semibold">{orgs.find((o) => o.id === id)?.short}</span><span className="block text-[12px] text-muted">{v}</span></span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader icon="file-text" title="Key terms" />
            <div className="px-5 pb-4"><KV rows={[["Total tokens", num(t.supply)], ["Minimum", aed(t.minInvest)], ["Largest holding", `${t.maxShare}% of the property per investor`], ["Who can invest", t.residentsOnly ? "UAE residents with Emirates ID, 18 and over" : "All verified investors"], ["Purchase fee", "2% of the amount"], ["Resale fee", "1% of the sale"], ["Token address", <span key="a" className="font-mono text-[12px]">{t.address.slice(0, 10)}…{t.address.slice(-4)}</span>], ["Sharia", "Approved by the Amlak Internal Sharia Supervision Committee"]]} /></div>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-0 lg:self-start">
          <Card className="p-5">
            {holding && <div className="mb-4 rounded-[14px] bg-brand-soft p-3"><div className="text-[12px] font-semibold text-brand-ink">You hold</div><div className="flex items-baseline justify-between"><span className="text-[20px] font-bold tabular">{num(holding.units)} {t.symbol}</span><span className="text-[14px] font-semibold tabular">{aed(holding.value)}</span></div></div>}
            <div className="text-[13px] font-semibold text-muted">AED 10,000 invested today earns about</div>
            <div className="mt-1 text-[28px] font-bold tabular tracking-[-0.02em]">{aed(10000 * yearlyIncome / 100)}<span className="text-[14px] font-medium text-muted"> a year</span></div>
            <div className="text-[13px] text-muted">in rent at today's net yield, paid monthly. Rent and value can go down as well as up.</div>
            <div className="mt-4 grid gap-2">
              {blocked ? (
                <div className="rounded-[14px] bg-info-soft p-3.5 text-[13px] text-info"><Icon name="lock" className="mb-1 size-4" />This offer is open to UAE residents with an Emirates ID, under the DLD tokenization rules.</div>
              ) : live ? (
                <>
                  <Button full size="lg" icon="plus" onClick={() => setOrder("buy")}>Buy {t.symbol}</Button>
                  {holding && <Button full size="lg" variant="outline" icon="arrow-up-right" onClick={() => setOrder("sell")}>Sell</Button>}
                </>
              ) : t.status === "Offer open" ? (
                <Button full size="lg" variant="gold" icon="coins" onClick={() => setOrder("buy")}>Invest</Button>
              ) : <Button full size="lg" variant="outline" icon="bell" onClick={() => toast.success("We will tell you when it opens")}>Notify me when it opens</Button>}
            </div>
          </Card>
          <Card className="flex items-center gap-3 p-4">
            <OrgLogo org={issuer} size={36} />
            <div className="min-w-0 text-[13px] text-muted"><b className="text-foreground">{issuer?.short}</b> · {issuer?.licence}</div>
          </Card>
          <Card className="flex items-center gap-3 p-4"><OrgLogo org={manager} size={36} /><div className="min-w-0 text-[13px] text-muted"><b className="text-foreground">{manager?.short}</b> manages the home and pays income monthly.</div></Card>
        </div>
      </div>
      <OrderSheet t={t} side={order} onClose={() => setOrder(null)} />
    </div>
  );
}

/** Buy or sell, then watch the order move through its journey live. */
function OrderSheet({ t, side, onClose }: { t: TokenAsset; side: null | "buy" | "sell"; onClose: () => void }) {
  const me = usePersona();
  const wallet = useOS((s) => s.wallets[me.id] ?? 0);
  const placeOrder = useOS((s) => s.placeOrder);
  const topUp = useOS((s) => s.topUp);
  const holding = useHoldings(me.id).find((h) => h.assetId === t.id);
  const live = t.status === "Live";
  const [amount, setAmount] = React.useState("5000");
  const [units, setUnits] = React.useState(String(Math.min(50, holding?.units ?? 50)));
  const [stage, setStage] = React.useState<"form" | "auth" | "track">("form");
  const [placed, setPlaced] = React.useState<Order | null>(null);
  const caseId = useOS((s) => (placed ? s.cases.find((c) => c.data?.orderId === placed.id)?.id : undefined));
  const c = useOS((s) => s.cases.find((x) => x.id === caseId));
  React.useEffect(() => { if (side) { setStage("form"); setPlaced(null); } }, [side]);
  const price = live ? +(t.lastPrice * (side === "sell" ? 0.997 : 1.003)).toFixed(2) : t.price;
  const n = side === "sell" ? Math.max(0, Math.min(holding?.units ?? 0, parseInt(units) || 0)) : Math.floor((parseFloat(amount) || 0) / price);
  const gross = n * price;
  const fee = Math.round(gross * (live ? 0.01 : 0.02));
  const total = side === "sell" ? gross - fee : gross + fee;
  const short = side !== "sell" && total > wallet;
  const tooSmall = side !== "sell" && gross < (live ? 1000 : t.minInvest);

  const confirm = () => {
    setStage("auth");
    setTimeout(() => {
      if (short) topUp(me.id, Math.ceil(total - wallet + 1), "Aani", "Top-up by Aani for an order");
      const o = placeOrder({ personId: me.id, assetId: t.id, kind: side === "sell" ? "sell" : live ? "buy" : "subscribe", venue: live ? "secondary" : "primary", units: n, price });
      setPlaced(o);
      setStage("track");
    }, 1300);
  };

  return (
    <Sheet open={!!side} onOpenChange={(o) => !o && onClose()} title={stage === "track" ? "Order placed" : side === "sell" ? `Sell ${t.symbol}` : live ? `Buy ${t.symbol}` : `Invest in ${t.symbol}`} sub={t.name}
      footer={stage === "form" ? <Button full size="lg" icon="fingerprint" disabled={!n || tooSmall} onClick={confirm}>{side === "sell" ? `Sell for ${aed(total)}` : `Pay ${aed(total)}`}</Button> : stage === "track" ? <Button full size="lg" variant="outline" onClick={() => { onClose(); go("c.portfolio"); }}>See portfolio</Button> : undefined}>
      <AnimatePresence mode="wait">
        {stage === "form" && (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {side === "sell" ? (
              <Field label={`Tokens to sell (you hold ${num(holding?.units ?? 0)})`}><Input inputMode="numeric" value={units} onChange={(e) => setUnits(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
            ) : (
              <>
                <Field label="Amount (AED)" hint={`Minimum ${aed(live ? 1000 : t.minInvest)}. Up to ${t.maxShare}% of the property per investor.`}><Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
                <div className="mt-2 flex gap-2">{[500, 2000, 10000, 25000].map((v) => <button key={v} type="button" onClick={() => setAmount(String(v))} className="h-8 rounded-full bg-surface-3 px-3 text-[13px] font-semibold">{aed(v, { compact: true })}</button>)}</div>
              </>
            )}
            <Card className="mt-4 p-4">
              <MoneyLine label="Tokens" value={num(n)} />
              <MoneyLine label="Price per token" value={`AED ${price.toFixed(2)}`} />
              <MoneyLine label={live ? "Resale fee (1%)" : "Purchase fee (2%)"} value={aed(fee)} />
              <MoneyLine strong label={side === "sell" ? "You receive" : "You pay"} value={aed(total)} />
            </Card>
            {side !== "sell" && (
              <div className={cn("mt-3 flex items-center justify-between rounded-[14px] p-3 text-[13px]", short ? "bg-warning-soft text-warning" : "bg-surface-3 text-muted")}>
                <span>Wallet balance {aed(wallet)}</span>
                {short && <span className="font-semibold">Tops up {aed(Math.ceil(total - wallet))} by Aani</span>}
              </div>
            )}
            <p className="mt-3 text-[12px] text-subtle">Cash is held by Zand in escrow until the tokens are issued and matched to the DLD record. If the offer does not complete, it is refunded in full.</p>
          </motion.div>
        )}
        {stage === "auth" && (
          <motion.div key="auth" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center py-12 text-center">
            <span className="relative grid size-24 place-items-center rounded-[28px] bg-brand-soft text-brand-ink"><span className="absolute inset-0 rounded-[28px] ring-2 ring-brand/40 ping-soft" /><Icon name="scan-face" className="size-12" strokeWidth={1.4} /></span>
            <div className="mt-5 text-[17px] font-semibold">Confirm with UAE Pass</div>
            <div className="mt-1 text-[13px] text-muted">Face ID on your phone</div>
          </motion.div>
        )}
        {stage === "track" && placed && (
          <motion.div key="track" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="mb-4 flex items-center gap-3 rounded-[16px] bg-success-soft p-4"><Icon name="circle-check" className="size-6 text-success" /><div><div className="text-[15px] font-semibold">{placed.ref}</div><div className="text-[13px] text-muted">{num(placed.units)} {t.symbol} at AED {placed.price.toFixed(2)}</div></div></div>
            {c && <JourneyTrack c={c} compact />}
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  );
}

/* ---------------------------------- Funds ---------------------------------- */

export function FundDetail({ param }: ScreenProps) {
  const f = useOS((s) => s.funds.find((x) => x.id === param));
  const orgs = useOS((s) => s.orgs);
  const me = usePersona();
  const placeOrder = useOS((s) => s.placeOrder);
  const wallet = useOS((s) => s.wallets[me.id] ?? 0);
  const topUp = useOS((s) => s.topUp);
  const holding = useHoldings(me.id).find((h) => h.assetId === param);
  const [open, setOpen] = React.useState(false);
  const [amount, setAmount] = React.useState("25000");
  if (!f) return <Empty title="Fund not found" />;
  const blocked = !f.openToOverseas && me.residency === "overseas";
  const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"];
  const amt = parseInt(amount) || 0;
  return (
    <div>
      <button type="button" onClick={() => back("c.invest")} className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-muted hover:text-foreground"><Icon name="chevron-left" className="size-4" /> Invest</button>
      <PageHeader eyebrow="Amlak Investment" title={f.name} sub={f.strategy} actions={blocked ? <Badge tone="info" icon="lock">UAE residents only</Badge> : <Button icon="plus" onClick={() => setOpen(true)}>Subscribe</Button>} />
      <div className="grid gap-3 md:grid-cols-4">
        {[["NAV per unit", `AED ${f.nav.toFixed(2)}`, `at ${date(f.navDate)}`], ["Income yield", pct(f.distYield), "paid quarterly"], ["Return this year", `+${pct(f.ytd)}`, "after fees"], ["Fund size", aed(f.nav * f.units, { compact: true }), `${num(f.units)} units`]].map(([k, v, s]) => <Card key={k} className="p-4"><div className="text-[13px] font-medium text-muted">{k}</div><div className="mt-1 text-[22px] font-bold tabular">{v}</div><div className="text-[12px] text-subtle">{s}</div></Card>)}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_380px]">
        <Card><CardHeader icon="chart-line" title="NAV since launch" sub={`Launched ${date(f.inception)}`} /><div className="px-5 pb-5"><Sparkline data={f.history} height={160} /></div></Card>
        <Card>
          <CardHeader icon="chart-pie" title="What the fund holds" />
          <div className="flex flex-col items-center gap-4 px-5 pb-5">
            <Donut parts={f.holdings.map((h, i) => ({ value: h.weight, color: colors[i % colors.length] }))} size={150} thickness={18} center={<div><div className="text-[18px] font-bold">{f.holdings.length}</div><div className="text-[11px] text-muted">holdings</div></div>} />
            <div className="w-full space-y-1.5">{f.holdings.map((h, i) => <div key={h.name} className="flex items-center gap-2 text-[13px]"><span className="size-2.5 rounded-full" style={{ background: colors[i % colors.length] }} /><span className="min-w-0 flex-1 truncate">{h.name}</span><span className="font-semibold tabular">{h.weight}%</span></div>)}</div>
          </div>
        </Card>
      </div>
      <Card className="mt-5"><CardHeader icon="file-text" title="Terms" /><div className="grid gap-x-8 px-5 pb-4 md:grid-cols-2">
        <KV rows={[["Management fee", `${f.mgmtFee}% a year`], ["Performance fee", f.perfFee ? `${f.perfFee}% above a ${f.hurdle}% hurdle` : "None"], ["Minimum", aed(f.minInvest)], ["Dealing", f.dealing]]} />
        <KV rows={[["Who can invest", f.eligibility], ["Administrator", orgs.find((o) => o.id === f.adminId)?.name], ["Custody", orgs.find((o) => o.id === f.custodianId)?.name], ["Sharia supervision", f.shariaBoard]]} />
      </div></Card>
      {holding && <Card className="mt-5 flex items-center justify-between p-5"><span><span className="block text-[13px] text-muted">You hold</span><span className="text-[20px] font-bold tabular">{num(holding.units)} units</span></span><span className="text-end"><span className="block text-[20px] font-bold tabular">{aed(holding.value)}</span><span className={cn("text-[13px] font-semibold", holding.gain >= 0 ? "text-success" : "text-danger")}>{aed(holding.gain, { sign: true })}</span></span></Card>}
      <Sheet open={open} onOpenChange={setOpen} title={`Subscribe to ${f.short}`} sub={`Units at the next NAV · ${f.dealing}`} footer={<Button full size="lg" icon="fingerprint" disabled={amt < f.minInvest} onClick={() => {
        if (amt > wallet) topUp(me.id, amt - wallet, me.residency === "overseas" ? "Bank transfer" : "Aani", "Funding for a fund subscription");
        placeOrder({ personId: me.id, assetId: f.id, kind: "subscribe", venue: "fund", units: Math.round(amt / f.nav), price: f.nav });
        setOpen(false); toast.success("Subscription received", { description: "Apex allots your units at the next NAV." }); go("c.portfolio");
      }}>Subscribe {aed(amt)}</Button>}>
        <Field label="Amount (AED)" hint={`Minimum ${aed(f.minInvest)}`}><Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
        <Card className="mt-4 p-4"><MoneyLine label="Indicative units" value={num(Math.round(amt / f.nav))} /><MoneyLine label="Subscription fee" value="None" /><MoneyLine strong label="Paid from" value={me.residency === "overseas" ? "International transfer to Apex" : "Wallet, topped up by Aani"} /></Card>
      </Sheet>
    </div>
  );
}

/* -------------------------------- Portfolio -------------------------------- */

export function Portfolio() {
  const me = usePersona();
  const holdings = useHoldings(me.id);
  const orders = useOS((s) => s.orders.filter((o) => o.personId === me.id));
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const cancel = useOS((s) => s.cancelOrder);
  const [tab, setTab] = React.useState<"holdings" | "income" | "orders">("holdings");
  const value = sum(holdings, (h) => h.value);
  const cost = sum(holdings, (h) => h.cost);
  const tokenVal = sum(holdings.filter((h) => h.token), (h) => h.value);
  const income = holdings.filter((h) => h.token).flatMap((h) => h.token!.distributions.map((d) => ({ date: d.date, amount: d.perToken * h.units, name: h.symbol })));
  const byMonth = Array.from({ length: 8 }, (_, i) => sum(income.filter((x) => Math.floor((Date.now() - new Date(x.date).getTime()) / (30 * 864e5)) === 7 - i), (x) => x.amount));
  return (
    <div>
      <PageHeader title="Portfolio" sub="Tokens, fund units and the income they pay." />
      <div className="grid gap-3 md:grid-cols-4">
        <Card className="p-4 md:col-span-2">
          <div className="text-[13px] font-medium text-muted">Total value</div>
          <div className="mt-1 text-[32px] font-bold tabular tracking-[-0.03em]">{aed(value)}</div>
          <div className={cn("text-[13px] font-semibold", value >= cost ? "text-success" : "text-danger")}>{aed(value - cost, { sign: true })} since you invested</div>
        </Card>
        <Card className="p-4"><div className="text-[13px] font-medium text-muted">Property tokens</div><div className="mt-1 text-[22px] font-bold tabular">{aed(tokenVal, { compact: true })}</div><div className="text-[12px] text-subtle">{holdings.filter((h) => h.token).length} properties</div></Card>
        <Card className="p-4"><div className="text-[13px] font-medium text-muted">Funds</div><div className="mt-1 text-[22px] font-bold tabular">{aed(value - tokenVal, { compact: true })}</div><div className="text-[12px] text-subtle">{holdings.filter((h) => h.fund).length} funds</div></Card>
      </div>
      <Segmented value={tab} onChange={setTab} className="my-5" options={[{ value: "holdings", label: "Holdings", count: holdings.length }, { value: "income", label: "Income" }, { value: "orders", label: "Orders", count: orders.length }]} />
      {tab === "holdings" && (holdings.length ? (
        <Card className="divide-y divide-[var(--border)]">
          {holdings.map((h) => (
            <button key={h.assetId} type="button" onClick={() => go(h.token ? "c.asset" : "c.fund", h.assetId)} className="flex w-full items-center gap-3 px-4 py-3.5 text-start hover:bg-surface-2">
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-[12px] text-[12px] font-bold", h.token ? "bg-gold-soft text-gold-ink" : "bg-brand-soft text-brand-ink")}>{h.token ? h.symbol : "FUND"}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{h.name}</span><span className="block text-[12px] text-muted">{num(h.units)} {h.token ? "tokens" : "units"} · cost {aed(h.cost)}</span></span>
              <span className="text-end"><span className="block text-[15px] font-semibold tabular">{aed(h.value)}</span><span className={cn("block text-[12px] font-semibold", h.gain >= 0 ? "text-success" : "text-danger")}>{aed(h.gain, { sign: true })}</span></span>
            </button>
          ))}
        </Card>
      ) : <Card><Empty icon="chart-pie" title="No holdings yet" text="Start from AED 500 in a DLD-registered property." action={<Button onClick={() => go("c.invest")}>Explore offers</Button>} /></Card>)}
      {tab === "income" && (
        <Card>
          <CardHeader icon="calendar-check" title="Income received" sub="Rent paid by Kaizen to your wallet, by month" action={<span className="text-[15px] font-semibold tabular">{aed(sum(income, (x) => x.amount))}</span>} />
          <div className="px-5 pb-5"><Bars data={byMonth} labels={byMonth.map((_, i) => new Date(Date.now() - (7 - i) * 30 * 864e5).toLocaleDateString("en-GB", { month: "short" }))} format={(v) => aed(v)} color="var(--amlak-gold)" /></div>
        </Card>
      )}
      {tab === "orders" && (
        <Card className="divide-y divide-[var(--border)]">
          {orders.map((o) => {
            const t = tokens.find((x) => x.id === o.assetId);
            const fd = funds.find((x) => x.id === o.assetId);
            const c = useOS.getState().cases.find((x) => x.data?.orderId === o.id);
            return (
              <div key={o.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                <span className="grid size-10 place-items-center rounded-[12px] bg-surface-3"><Icon name={o.kind === "sell" ? "arrow-up-right" : "arrow-down-left"} className="size-[18px]" /></span>
                <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{o.kind === "subscribe" ? "Subscribe" : o.kind === "sell" ? "Sell" : "Buy"} {t?.symbol ?? fd?.short}</span><span className="block text-[12px] text-muted">{o.ref} · {num(o.units)} at AED {o.price.toFixed(2)} · {ago(o.at)}</span></span>
                <span className="text-end"><span className="block text-[14px] font-semibold tabular">{aed(o.amount)}</span><Badge tone={o.status === "settled" || o.status === "filled" ? "success" : o.status === "cancelled" ? "neutral" : o.status === "open" ? "info" : "warning"}>{o.status === "open" ? "On the market" : o.status === "pending" ? "Settling" : o.status === "settled" ? "Settled" : o.status}</Badge></span>
                <span className="flex gap-1">
                  {c && <Button size="sm" variant="ghost" onClick={() => go("case", c.id)}>Track</Button>}
                  {o.status === "open" && <Button size="sm" variant="outline" onClick={() => { cancel(o.id); toast("Order cancelled"); }}>Cancel</Button>}
                </span>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
