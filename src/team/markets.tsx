import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS } from "@/os/store";
import { MAKER_ID, MM_DEFAULT, intraday, useBook, useNow, useQuote, useTape, type Level } from "@/os/market";
import type { TokenAsset } from "@/os/types";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, Toggle } from "@/ui/kit";
import { DataTable, ModuleHeader, Panel, Tabs, aedK, useTab } from "./ui";

/* Resale market desk: live book and tape per token, the liquidity provider's quoting engine, halts, price bands,
   inventory and fills. The same engine prices the customer app, so every change here shows there at once. */

const STAFF = "p_arjun";

export function Markets({ who = "desk" }: { who?: "desk" | "lp" }) {
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Live" || t.status === "Funded"));
  const [sel, setSel] = React.useState(tokens[0]?.id);
  const [tab, setTab] = useTab<"book" | "orders" | "inventory" | "surveillance">("book");
  const t = tokens.find((x) => x.id === sel) ?? tokens[0];
  const orders = useOS((s) => s.orders.filter((o) => o.venue === "secondary"));
  const halted = useOS((s) => s.market.halted);
  const holdings = useOS((s) => s.holdings.filter((h) => h.personId === MAKER_ID && h.kind === "token"));
  const cash = useOS((s) => s.wallets[MAKER_ID] ?? 0);
  const open = orders.filter((o) => o.status === "open");
  const today = orders.filter((o) => o.status === "settled" && Date.now() - Date.parse(o.at) < 864e5);
  const allTokens = useOS((s) => s.tokens);
  const inv = holdings.reduce((a, h) => a + h.units * (allTokens.find((x) => x.id === h.assetId)?.lastPrice ?? 0), 0);
  const cost = holdings.reduce((a, h) => a + h.cost, 0);
  if (!t) return null;
  return (
    <div>
      <ModuleHeader icon="candlestick-chart" title={who === "lp" ? "Market making" : "Markets"} kpis={[
        ["Tokens trading", tokens.length - halted.length, halted.length ? `${halted.length} halted` : "None halted"],
        ["Open customer orders", open.filter((o) => o.personId !== MAKER_ID).length, aedK(open.reduce((a, o) => a + o.units * o.price, 0))],
        ["Fills today", today.length, aedK(today.reduce((a, o) => a + o.amount, 0))],
        ["Maker inventory", aedK(inv), `${holdings.reduce((a, h) => a + h.units, 0).toLocaleString("en-US")} tokens`],
        ["Unrealised P&L", <span key="p" className={inv - cost >= 0 ? "text-brand-ink" : "text-danger"}>{inv - cost >= 0 ? "+" : ""}{aedK(inv - cost)}</span>, `${((inv / Math.max(1, cost) - 1) * 100).toFixed(2)}% on cost`],
        ["Maker cash", aedK(cash), "Al Mal Capital account"],
      ]} actions={<Badge tone="success" dot>Market open · 24/7</Badge>} />

      <TokenStrip tokens={tokens} sel={t.id} onSel={setSel} />
      <Tabs value={tab} onChange={setTab} tabs={[["book", "Book and quotes"], ["orders", "Customer orders", open.filter((o) => o.personId !== MAKER_ID).length], ["inventory", "Inventory and P&L"], ...(who === "lp" ? [] : [["surveillance", "Surveillance", 3] as ["surveillance", string, number]])]} />
      {tab === "book" && <BookView t={t} lp={who === "lp"} />}
      {tab === "orders" && <OrdersView />}
      {tab === "inventory" && <InventoryView />}
      {tab === "surveillance" && <Surveillance />}
    </div>
  );
}

function TokenStrip({ tokens, sel, onSel }: { tokens: TokenAsset[]; sel: string; onSel: (id: string) => void }) {
  const halted = useOS((s) => s.market.halted);
  return (
    <div className="fade-x mb-5 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
      {tokens.map((t) => {
        const prev = t.history[t.history.length - 2] ?? t.lastPrice;
        const ch = (t.lastPrice / prev - 1) * 100;
        return (
          <button key={t.id} type="button" onClick={() => onSel(t.id)} className={cn("min-w-[150px] shrink-0 rounded-[14px] px-3.5 py-2.5 text-start transition-colors hairline", sel === t.id ? "bg-brand text-white" : "bg-surface hover:bg-surface-2")}>
            <div className="flex items-center gap-2 text-[13px] font-bold">{t.symbol}{halted.includes(t.id) && <span className={cn("rounded px-1 text-[10px] font-bold", sel === t.id ? "bg-white/20" : "bg-gold-soft text-gold-ink")}>HALTED</span>}</div>
            <div className="mt-0.5 flex items-baseline gap-2 tabular"><span className="text-[17px] font-semibold">{t.lastPrice.toFixed(2)}</span><span className={cn("text-[12px] font-semibold", sel === t.id ? "text-white/80" : ch >= 0 ? "text-brand-ink" : "text-danger")}>{ch >= 0 ? "+" : ""}{ch.toFixed(2)}%</span></div>
          </button>
        );
      })}
    </div>
  );
}

function BookView({ t, lp }: { t: TokenAsset; lp?: boolean }) {
  const book = useBook(t, 8);
  const tape = useTape(t, 22);
  const now = useNow(4000);
  const band = useOS((s) => s.market.band[t.id] ?? 10);
  const p = useOS((s) => s.properties.find((x) => x.id === t.propertyId));
  const series = React.useMemo(() => intraday(t, now, 90), [t, Math.floor(now / 60000)]);
  const last = tape[0]?.price ?? t.lastPrice;
  const max = Math.max(...book.asks.map((l) => l.units), ...book.bids.map((l) => l.units), 1);
  return (
    <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_340px_320px]">
      <Panel className="lg:col-span-2 2xl:col-span-1" title={<span className="flex items-center gap-2">{t.symbol}<span className="font-normal text-muted">{p?.building ?? t.name}</span></span>} action={<span className="flex items-center gap-3 text-[13px] tabular"><span className="font-bold">{last.toFixed(2)}</span><span className="text-muted">Band ±{band}% · {(t.lastPrice * (1 - band / 100)).toFixed(2)} to {(t.lastPrice * (1 + band / 100)).toFixed(2)}</span></span>}>
        <PriceChart data={series} band={[t.lastPrice * (1 - band / 100), t.lastPrice * (1 + band / 100)]} halted={book.halted} />
        <div className="mt-4 grid grid-cols-2 gap-3 text-[13px] md:grid-cols-4">
          {[["Best bid", book.bids[0]?.price.toFixed(2) ?? "None"], ["Best ask", book.asks[0]?.price.toFixed(2) ?? "None"], ["Spread", book.spread ? `${book.spread.toFixed(2)} (${(book.spread / t.lastPrice * 1e4).toFixed(0)} bp)` : "None"], ["Token holders", t.investors.toLocaleString("en-US")]].map(([k, v]) => <div key={k} className="rounded-[12px] bg-surface-2 px-3 py-2 hairline"><div className="text-muted">{k}</div><div className="font-semibold tabular">{v}</div></div>)}
        </div>
        <QuoteEngine t={t} lp={lp} />
      </Panel>
      <Panel title="Order book" pad={false} action={book.halted ? <Badge tone="warning">Halted</Badge> : <Badge tone="success" dot>Live</Badge>}>
        <div className="grid grid-cols-[1fr_1fr_auto] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted"><span>Price</span><span className="text-end">Tokens</span><span className="w-16 text-end">Who</span></div>
        <div className="flex flex-col-reverse">{book.asks.map((l, i) => <BookRow key={`a${i}${l.price}`} l={l} side="ask" max={max} t={t} />)}</div>
        <div className="flex items-center justify-between border-y border-[var(--border)] bg-surface-2 px-4 py-2 text-[13px]"><span className="font-bold tabular">{last.toFixed(2)}</span><span className="text-muted">Spread {book.spread.toFixed(2)}</span></div>
        <div>{book.bids.map((l, i) => <BookRow key={`b${i}${l.price}`} l={l} side="bid" max={max} t={t} />)}</div>
        {book.halted && <div className="p-4 text-center text-[13px] text-muted">New orders are refused while trading is halted. Resting orders are kept.</div>}
      </Panel>
      <Panel title="Trades" pad={false} action={<span className="text-[12px] text-muted">Settled on the XRP Ledger</span>}>
        <div className="grid grid-cols-[1fr_1fr_auto] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted"><span>Price</span><span className="text-end">Tokens</span><span className="w-16 text-end">Time</span></div>
        <div className="max-h-[520px] overflow-y-auto scrollbar-thin">
          <AnimatePresence initial={false}>
            {tape.map((x) => (
              <motion.div key={`${x.at}${x.price}`} layout initial={{ backgroundColor: x.side === "buy" ? "rgb(31 164 99 / 0.18)" : "rgb(229 72 77 / 0.16)" }} animate={{ backgroundColor: "rgb(0 0 0 / 0)" }} transition={{ duration: 1.4 }} className="grid grid-cols-[1fr_1fr_auto] px-4 py-1.5 text-[13px] tabular">
                <span className={cn("font-semibold", x.side === "buy" ? "text-brand-ink" : "text-danger")}>{x.price.toFixed(2)}{x.real && <span className="ms-1.5 rounded bg-surface-3 px-1 text-[10px] font-bold text-muted">CLIENT</span>}</span>
                <span className="text-end">{x.units}</span>
                <span className="w-16 text-end text-muted">{new Date(x.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </Panel>
    </div>
  );
}

function BookRow({ l, side, max, t }: { l: Level; side: "ask" | "bid"; max: number; t: TokenAsset }) {
  const fill = useOS((s) => s.fillOrder);
  const who = useOS((s) => (l.who ? s.people.find((p) => p.id === l.who) : undefined));
  const client = l.orderId && !l.own;
  return (
    <div className="group relative grid grid-cols-[1fr_1fr_auto] items-center px-4 py-1.5 text-[13px] tabular">
      <span aria-hidden className={cn("absolute inset-y-0.5 end-0 rounded-s-[4px]", side === "ask" ? "bg-danger/10" : "bg-brand/10")} style={{ width: `${(l.units / max) * 100}%` }} />
      <span className={cn("relative font-semibold", side === "ask" ? "text-danger" : "text-brand-ink")}>{l.price.toFixed(2)}</span>
      <span className="relative text-end">{l.units.toLocaleString("en-US")}</span>
      <span className="relative flex w-16 justify-end">
        {client ? (
          <button type="button" title={`Fill ${who?.name ?? "client"} from inventory`} onClick={() => { fill(l.orderId!, MAKER_ID); toast.success(`${t.symbol}: filled ${l.units} for ${who?.name ?? "client"} at ${l.price.toFixed(2)}`, { description: "Delivery versus payment on the XRP Ledger. The customer sees it now." }); }} className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white opacity-90 hover:opacity-100">Fill</button>
        ) : <span className="text-[11px] font-semibold text-muted">{l.own ? "Al Mal" : "Client"}</span>}
      </span>
    </div>
  );
}

function PriceChart({ data, band, halted }: { data: number[]; band: [number, number]; halted: boolean }) {
  const W = 760, H = 240;
  const lo = Math.min(...data, band[0] + (band[1] - band[0]) * 0.35), hi = Math.max(...data, band[1] - (band[1] - band[0]) * 0.35);
  const y = (v: number) => H - 10 - ((v - lo) / (hi - lo || 1)) * (H - 20);
  const x = (i: number) => (i / (data.length - 1)) * W;
  const path = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const up = data[data.length - 1] >= data[0];
  const col = halted ? "var(--muted)" : up ? "var(--brand)" : "var(--danger)";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[240px] w-full" preserveAspectRatio="none" style={{ direction: "ltr" }}>
      <defs><linearGradient id="pc" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={col} stopOpacity="0.22" /><stop offset="1" stopColor={col} stopOpacity="0" /></linearGradient></defs>
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="var(--border)" strokeDasharray="2 4" />)}
      {band.map((b, i) => y(b) > 0 && y(b) < H && <g key={i}><line x1="0" x2={W} y1={y(b)} y2={y(b)} stroke="var(--amlak-gold, #dfc42b)" strokeDasharray="6 4" /><text x={W - 4} y={y(b) - 4} textAnchor="end" className="fill-[var(--muted)] text-[11px]">{i ? "Upper band" : "Lower band"} {b.toFixed(2)}</text></g>)}
      <path d={`${path}L${W},${H}L0,${H}Z`} fill="url(#pc)" />
      <path d={path} fill="none" stroke={col} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <circle cx={x(data.length - 1)} cy={y(data[data.length - 1])} r="4" fill={col}><animate attributeName="r" values="4;7;4" dur="1.6s" repeatCount="indefinite" /></circle>
    </svg>
  );
}

function QuoteEngine({ t, lp }: { t: TokenAsset; lp?: boolean }) {
  const q = useQuote(t.id);
  const setQuote = useOS((s) => s.setQuote);
  const setMarket = useOS((s) => s.setMarket);
  const market = useOS((s) => s.market);
  const log = useOS((s) => s.log);
  const halted = market.halted.includes(t.id);
  const band = market.band[t.id] ?? 10;
  const pos = useOS((s) => s.holdings.find((h) => h.personId === MAKER_ID && h.assetId === t.id)?.units ?? 0);
  const halt = () => {
    setMarket({ halted: halted ? market.halted.filter((x) => x !== t.id) : [...market.halted, t.id] });
    log({ title: halted ? `${t.symbol} trading resumed` : `${t.symbol} trading halted`, detail: halted ? "Orders accepted again inside the price band." : "New orders refused, resting orders kept. VARA incident notice prepared.", tone: halted ? "success" : "warning", actors: ["liquidity", "compliance", "investor"], business: "liquidity" });
    toast(halted ? `${t.symbol} trading resumed` : `${t.symbol} halted`, { description: halted ? "Customers can trade again." : "The customer app shows the halt now." });
  };
  return (
    <div className="mt-5 rounded-[16px] bg-surface-2 p-4 hairline">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="me-auto"><div className="text-[15px] font-semibold">Quoting engine</div><div className="text-[12px] text-muted">Al Mal Capital quotes both sides. Position {pos.toLocaleString("en-US")} {t.symbol}.</div></div>
        <Toggle on={q.auto} onChange={(v) => { setQuote(t.id, { auto: v }); toast(v ? "Auto quote on" : "Auto quote off", { description: v ? "Quotes refresh around every trade." : "Maker quotes withdrawn from the book." }); }} label="Auto quote" />
        {lp ? (halted ? <Badge tone="warning">Halted by Amlak</Badge> : null) : <Button size="sm" variant={halted ? "primary" : "outline"} icon={halted ? "play" : "octagon-pause"} onClick={halt}>{halted ? "Resume trading" : "Halt trading"}</Button>}
      </div>
      <div className={cn("grid gap-4 md:grid-cols-2", lp ? "xl:grid-cols-4" : "xl:grid-cols-5")}>
        <Slider label="Spread" value={q.spread} min={0.2} max={2} step={0.05} fmt={(v) => `${v.toFixed(2)} AED`} onChange={(v) => setQuote(t.id, { spread: v })} />
        <Slider label="Levels each side" value={q.levels} min={1} max={6} step={1} fmt={(v) => String(v)} onChange={(v) => setQuote(t.id, { levels: v })} />
        <Slider label="Size at top" value={q.size} min={20} max={600} step={10} fmt={(v) => `${v} tokens`} onChange={(v) => setQuote(t.id, { size: v })} />
        <Slider label="Lean" value={q.skew} min={-1} max={1} step={0.05} fmt={(v) => (v === 0 ? "Neutral" : `${v > 0 ? "+" : ""}${v.toFixed(2)} AED`)} onChange={(v) => setQuote(t.id, { skew: v })} />
        {!lp && <Slider label="Price band" value={band} min={2} max={20} step={1} fmt={(v) => `±${v}%`} onChange={(v) => setMarket({ band: { ...market.band, [t.id]: v } })} />}
      </div>
      {(q.spread !== MM_DEFAULT.spread || q.skew !== 0 || q.size !== MM_DEFAULT.size || q.levels !== MM_DEFAULT.levels) && <button type="button" onClick={() => setQuote(t.id, { ...MM_DEFAULT, auto: q.auto })} className="mt-3 text-[12px] font-semibold text-brand-ink">Reset to the agreed quote</button>}
    </div>
  );
}

function Slider({ label, value, min, max, step, fmt, onChange }: { label: string; value: number; min: number; max: number; step: number; fmt: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between text-[12px]"><span className="text-muted">{label}</span><span className="font-semibold tabular">{fmt(value)}</span></span>
      <input type="range" className="amlak-range w-full" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function OrdersView() {
  const orders = useOS((s) => s.orders.filter((o) => o.venue === "secondary" && o.personId !== MAKER_ID && (o.status === "open" || Date.now() - Date.parse(o.at) < 7 * 864e5)));
  const people = useOS((s) => s.people);
  const tokens = useOS((s) => s.tokens);
  const fill = useOS((s) => s.fillOrder);
  const cancel = useOS((s) => s.cancelOrder);
  return (
    <DataTable head={["Order", "Customer", "Token", "Side", "Tokens", "Price", "Value", "Status", ""]} align={["l", "l", "l", "l", "r", "r", "r", "l", "r"]}
      rows={orders.map((o) => {
        const p = people.find((x) => x.id === o.personId);
        const t = tokens.find((x) => x.id === o.assetId);
        return [
          <span key="r" className="font-mono text-[12px]">{o.ref}</span>,
          <span key="c" className="flex items-center gap-2"><Avatar person={p} size={24} />{p?.name}</span>,
          t?.symbol, <Badge key="s" tone={o.kind === "sell" ? "danger" : "success"}>{o.kind === "sell" ? "Sell" : "Buy"}</Badge>,
          o.units.toLocaleString("en-US"), o.price.toFixed(2), aedK(o.units * o.price),
          <Badge key="st" tone={o.status === "open" ? "info" : o.status === "settled" ? "success" : "neutral"}>{o.status === "open" ? "Resting" : o.status === "settled" ? "Filled" : o.status}</Badge>,
          o.status === "open" ? <span key="a" className="flex justify-end gap-1.5"><Button size="sm" onClick={() => { fill(o.id, MAKER_ID); toast.success(`${o.ref} filled from inventory`); }}>Fill</Button><Button size="sm" variant="ghost" onClick={() => { cancel(o.id); toast(`${o.ref} cancelled`, { description: "The customer is notified in the app." }); }}>Cancel</Button></span> : <span key="a" />,
        ];
      })} empty="No customer orders this week" />
  );
}

function InventoryView() {
  const holdings = useOS((s) => s.holdings.filter((h) => h.personId === MAKER_ID && h.kind === "token"));
  const tokens = useOS((s) => s.tokens);
  const fills = useOS((s) => s.orders.filter((o) => o.counterparty === MAKER_ID && o.status === "settled"));
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <DataTable head={["Token", "Position", "Average cost", "Last", "Value", "Unrealised", "Limit used"]} align={["l", "r", "r", "r", "r", "r", "l"]}
        rows={holdings.map((h) => {
          const t = tokens.find((x) => x.id === h.assetId)!;
          const v = h.units * t.lastPrice;
          const pl = v - h.cost;
          const lim = Math.min(1, h.units / (t.supply * 0.1));
          return [<span key="t" className="font-semibold">{t.symbol}</span>, h.units.toLocaleString("en-US"), (h.cost / Math.max(1, h.units)).toFixed(2), t.lastPrice.toFixed(2), aedK(v), <span key="p" className={pl >= 0 ? "text-brand-ink" : "text-danger"}>{pl >= 0 ? "+" : ""}{aedK(pl)}</span>,
            <span key="l" className="flex items-center gap-2"><span className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-3"><span className={cn("block h-full rounded-full", lim > 0.8 ? "bg-danger" : lim > 0.5 ? "bg-amlak-gold" : "bg-brand")} style={{ width: `${lim * 100}%` }} /></span><span className="text-[12px] text-muted">{Math.round(lim * 100)}% of 10% cap</span></span>];
        })} />
      <Panel title="Fills against customers" pad={false}>
        {fills.length ? fills.slice(0, 12).map((o) => {
          const t = tokens.find((x) => x.id === o.assetId);
          return <div key={o.id} className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-3 text-[13px] last:border-0"><Icon name={o.kind === "sell" ? "arrow-down-left" : "arrow-up-right"} className={cn("size-4", o.kind === "sell" ? "text-brand-ink" : "text-danger")} /><span className="flex-1">{o.kind === "sell" ? "Bought" : "Sold"} {o.units} {t?.symbol}</span><span className="tabular text-muted">{o.price.toFixed(2)}</span></div>;
        }) : <div className="p-6 text-center text-[13px] text-muted">Fills from the customer app appear here as they happen.</div>}
      </Panel>
    </div>
  );
}

function Surveillance() {
  const rows: [string, string, string, "warning" | "info" | "success", string][] = [
    ["Order at band edge", "MG1 sell 300 at 99.10, 8.6% under last. Held for review before it can rest.", "Open", "warning", "2 min ago"],
    ["Same beneficial owner both sides", "Two accounts in one household traded BRJ within 4 minutes. No price impact. Linked accounts noted.", "Reviewed", "info", "1 h ago"],
    ["Quote outside agreed spread", "Al Mal quoted 1.20 on JVC2 for 6 minutes against a 1.00 maximum. Spread restored automatically.", "Closed", "success", "Yesterday"],
  ];
  return (
    <div className="space-y-3">
      {rows.map(([title, detail, st, tone, at]) => (
        <div key={title} className="flex items-start gap-4 rounded-[16px] bg-surface p-4 hairline">
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-[12px]", tone === "warning" ? "bg-gold-soft text-gold-ink" : tone === "info" ? "bg-surface-3" : "bg-brand-soft text-brand-ink")}><Icon name={tone === "warning" ? "triangle-alert" : tone === "info" ? "eye" : "check"} className="size-[18px]" /></span>
          <div className="min-w-0 flex-1"><div className="text-[15px] font-semibold">{title}</div><div className="mt-0.5 text-[13px] text-muted">{detail}</div></div>
          <div className="text-end"><Badge tone={tone}>{st}</Badge><div className="mt-1 text-[12px] text-muted">{at}</div></div>
        </div>
      ))}
      <p className="pt-2 text-[12px] text-muted">Rules: price band per token, maximum spread per the market making agreement, linked account checks, and a 10% position cap for the liquidity provider. Breaches open a case for the MLRO.</p>
    </div>
  );
}

export const LiquidityProvider = () => <Markets who="lp" />;
export { STAFF as MARKETS_STAFF };
