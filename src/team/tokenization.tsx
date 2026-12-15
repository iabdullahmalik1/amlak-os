import * as React from "react";
import { parseTermSheet, readPdfText, sampleTermSheet, type TermSheet } from "@/lib/autofill";
import { sound } from "@/lib/sound";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import type { Property, PropertyType, TokenAsset } from "@/os/types";
import { go } from "@/lib/router";
import { makePdf, aedText, dateText } from "@/lib/pdf";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, OrgLogo, Photo, Toggle } from "@/ui/kit";
import { Bar, DataTable, Drawer, ModuleHeader, Pairs, Panel, StatusDot, Tabs, aedK, useTab } from "./ui";

/* Tokenization desk: the pipeline from submission to a live token, the asset wizard, offerings, the register and rent distributions. */

const STAGES: TokenAsset["status"][] = ["Submitted", "Due diligence", "Approved", "Offer open", "Funded", "Live"];
const CHECKS: [string, string, string][] = [
  ["title", "Title and encumbrances", "Dubai REST: owner matches, no mortgage or caveat"],
  ["kyb", "Owner and beneficial owners", "World-Check screening and identity verified"],
  ["valuation", "Independent valuation", "RICS valuer from the DLD panel"],
  ["manage", "Management agreement", "Kaizen AMS: rent collection, upkeep, reserve"],
  ["sharia", "Sharia structure", "Holders own a share of the property; rent shared pro rata"],
  ["offer", "Offer document", "Compliance approves the key facts and risks"],
];
const pct = (n: number) => `${n.toFixed(1)}%`;

export function Tokenization() {
  const tokens = useOS((s) => s.tokens);
  const holdings = useOS((s) => s.holdings);
  const [tab, setTab] = useTab<"pipeline" | "offers" | "register" | "income">("pipeline");
  const [open, setOpen] = React.useState<string | null>(null);
  const [wizard, setWizard] = React.useState(false);
  const live = tokens.filter((t) => t.status === "Live" || t.status === "Funded");
  const offers = tokens.filter((t) => t.status === "Offer open");
  const aum = live.reduce((a, t) => a + t.supply * t.lastPrice, 0);
  const raised = [...live, ...offers].reduce((a, t) => a + t.sold * t.price, 0);
  const holders = new Set(holdings.filter((h) => h.kind === "token" && h.units > 0).map((h) => h.personId)).size;
  const paid12 = live.reduce((a, t) => a + t.distributions.slice(-12).reduce((x, d) => x + d.perToken * t.sold, 0), 0);
  return (
    <div>
      <ModuleHeader icon="coins" title="Assets and offers" kpis={[
        ["Tokenized value", aedK(aum), `${live.length} properties trading`], ["Raised to date", aedK(raised), `${tokens.reduce((a, t) => a + t.investors, 0).toLocaleString("en-US")} investments`],
        ["Offers open", offers.length, offers.map((t) => t.symbol).join(", ") || "None"], ["In pipeline", tokens.filter((t) => STAGES.indexOf(t.status) < 3).length, "Submitted to approved"],
        ["Holders", holders.toLocaleString("en-US"), "Unique accounts"], ["Rent paid, 12 months", aedK(paid12), "To token holders"],
      ]} actions={<Button icon="plus" onClick={() => setWizard(true)}>Offer shares in a property</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[["pipeline", "Pipeline", tokens.length], ["offers", "Offerings", offers.length], ["register", "Register"], ["income", "Rent distributions"]]} />
      {tab === "pipeline" && <Pipeline onOpen={setOpen} />}
      {tab === "offers" && <Offerings onOpen={setOpen} />}
      {tab === "register" && <Register />}
      {tab === "income" && <Distributions />}
      <AssetDrawer id={open} onClose={() => setOpen(null)} />
      <Wizard open={wizard} onClose={() => setWizard(false)} onDone={(id) => { setWizard(false); setOpen(id); }} />
    </div>
  );
}

/* --------------------------------- Pipeline -------------------------------- */

function Pipeline({ onOpen }: { onOpen: (id: string) => void }) {
  const tokens = useOS((s) => s.tokens);
  const props = useOS((s) => s.properties);
  return (
    <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-3 2xl:grid-cols-6">
      {STAGES.map((st) => {
        const list = tokens.filter((t) => t.status === st);
        return (
          <div key={st} className="min-w-[230px] rounded-[18px] bg-surface-2 p-2.5 hairline">
            <div className="mb-2 flex items-center justify-between px-1.5"><span className="text-[13px] font-semibold">{st}</span><span className="rounded-full bg-surface-3 px-2 text-[12px] font-semibold tabular text-muted">{list.length}</span></div>
            <div className="space-y-2">
              {list.map((t) => {
                const p = props.find((x) => x.id === t.propertyId);
                const done = Object.keys(t.checks ?? {}).length;
                return (
                  <motion.button key={t.id} layout type="button" onClick={() => onOpen(t.id)} className="w-full overflow-hidden rounded-[14px] bg-surface text-start shadow-1 hairline transition-shadow hover:shadow-2">
                    {p && <Photo k={p.images[0]} className="h-20" w={400} />}
                    <div className="p-3">
                      <div className="flex items-center gap-2"><span className="rounded-[6px] bg-brand-soft px-1.5 text-[11px] font-bold text-brand-ink">{t.symbol}</span><span className="truncate text-[13px] font-semibold">{p?.building}</span></div>
                      <div className="mt-1 text-[12px] text-muted">{aedK(t.supply * t.price)} · net {pct(t.netYield)}</div>
                      {st === "Offer open" && <Bar className="mt-2" value={t.sold / t.supply} />}
                      {st === "Due diligence" && <div className="mt-2 text-[12px] text-muted">{done} of {CHECKS.length} checks cleared</div>}
                    </div>
                  </motion.button>
                );
              })}
              {!list.length && <div className="rounded-[14px] border border-dashed border-[var(--border)] p-4 text-center text-[12px] text-subtle">None</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Offerings({ onOpen }: { onOpen: (id: string) => void }) {
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Offer open" || t.status === "Approved" || t.status === "Funded"));
  const props = useOS((s) => s.properties);
  return (
    <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      {tokens.map((t) => {
        const p = props.find((x) => x.id === t.propertyId);
        const days = t.closesAt ? Math.ceil((Date.parse(t.closesAt) - Date.now()) / 864e5) : 0;
        return (
          <button key={t.id} type="button" onClick={() => onOpen(t.id)} className="overflow-hidden rounded-[20px] bg-surface text-start hairline transition-shadow hover:shadow-2">
            {p && <Photo k={p.images[0]} className="h-36" w={700} overlay><div className="absolute bottom-3 start-4 text-white"><div className="text-[12px] font-semibold opacity-80">{t.symbol} · {p.community}</div><div className="text-[18px] font-bold">{p.building}</div></div></Photo>}
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between"><Badge tone={t.status === "Offer open" ? "success" : t.status === "Funded" ? "brand" : "gold"} dot>{t.status === "Offer open" ? `Open · ${Math.max(0, days)} days left` : t.status === "Funded" ? "Funded, trading soon" : t.opensAt ? `Opens ${dateText(t.opensAt)}` : "Ready to mint"}</Badge><span className="text-[13px] font-semibold tabular">{aedK(t.supply * t.price)}</span></div>
              <Bar value={t.sold / t.supply} />
              <div className="grid grid-cols-3 text-[12px]"><div><div className="text-muted">Raised</div><div className="font-semibold tabular">{aedK(t.sold * t.price)}</div></div><div><div className="text-muted">Investors</div><div className="font-semibold tabular">{t.investors}</div></div><div><div className="text-muted">Net yield</div><div className="font-semibold tabular">{pct(t.netYield)}</div></div></div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------- Register --------------------------------- */

function Register() {
  const tokens = useOS((s) => s.tokens.filter((t) => t.sold > 0));
  const [sel, setSel] = React.useState(tokens[0]?.id);
  const t = tokens.find((x) => x.id === sel) ?? tokens[0];
  const holdings = useOS((s) => s.holdings.filter((h) => h.assetId === t?.id && h.units > 0));
  const people = useOS((s) => s.people);
  if (!t) return null;
  const named = holdings.reduce((a, h) => a + h.units, 0);
  const others = Math.max(0, t.sold - named);
  const rows = [...holdings].sort((a, b) => b.units - a.units);
  const pdf = () => makePdf({
    file: `${t.symbol}-register-${new Date().toISOString().slice(0, 10)}.pdf`, title: `${t.symbol} token register`, subtitle: t.name, label: "Register extract",
    meta: [["Issuer", "Ctrl Alt, on the XRP Ledger"], ["DLD certificate", t.dldCertificate ?? "Pending"], ["Supply", t.supply.toLocaleString("en-US")], ["As at", dateText(new Date())]],
    sections: [{ heading: "Holders", table: { head: ["Holder", "Tokens", "Share", "Cost"], align: ["l", "r", "r", "r"], rows: [...rows.map((h) => [people.find((p) => p.id === h.personId)?.name ?? h.personId, h.units.toLocaleString("en-US"), pct((h.units / t.supply) * 100), aedText(h.cost)]), ["Other verified holders", others.toLocaleString("en-US"), pct((others / t.supply) * 100), ""]], total: ["Total", t.sold.toLocaleString("en-US"), pct((t.sold / t.supply) * 100), ""] } }],
    footer: "Register reconciled with the XRP Ledger and the Dubai Land Department token certificate.",
  });
  return (
    <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
      <div className="space-y-1.5">{tokens.map((x) => <button key={x.id} type="button" onClick={() => setSel(x.id)} className={cn("flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-start text-[14px]", x.id === t.id ? "bg-brand text-white" : "hover:bg-surface-2")}><span className="font-bold">{x.symbol}</span><span className={cn("ms-auto text-[12px] tabular", x.id === t.id ? "text-white/75" : "text-muted")}>{x.investors} holders</span></button>)}</div>
      <div>
        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[["Supply", t.supply.toLocaleString("en-US")], ["Issued", t.sold.toLocaleString("en-US")], ["Holders", t.investors.toLocaleString("en-US")], ["Ledger address", <span key="a" className="font-mono text-[12px]">{t.address.slice(0, 10)}…</span>]].map(([k, v], i) => <div key={i} className="rounded-[14px] bg-surface p-3 hairline"><div className="text-[12px] text-muted">{k}</div><div className="text-[17px] font-semibold tabular">{v}</div></div>)}
        </div>
        <div className="mb-3 flex items-center gap-2"><Badge tone="success" dot>Ledger, register and DLD agree</Badge><span className="me-auto text-[12px] text-muted">Reconciled 4 minutes ago</span><Button size="sm" variant="outline" icon="file-down" onClick={pdf}>Register PDF</Button></div>
        <DataTable head={["Holder", "Residency", "Tokens", "Share", "Cost", "Value"]} align={["l", "l", "r", "r", "r", "r"]}
          rows={[...rows.map((h) => { const p = people.find((x) => x.id === h.personId); return [<span key="n" className="flex items-center gap-2"><Avatar person={p} size={24} />{p?.name ?? h.personId}</span>, p?.residency === "overseas" ? "Overseas" : "UAE resident", h.units.toLocaleString("en-US"), pct((h.units / t.supply) * 100), aedK(h.cost), aedK(h.units * t.lastPrice)]; }),
            [<span key="o" className="text-muted">Other verified holders</span>, "", others.toLocaleString("en-US"), pct((others / t.supply) * 100), "", aedK(others * t.lastPrice)]]} />
      </div>
    </div>
  );
}

/* ------------------------------- Distributions ------------------------------- */

function Distributions() {
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Live"));
  const props = useOS((s) => s.properties);
  const run = useOS((s) => s.runDistribution);
  const me = usePersona();
  const [busy, setBusy] = React.useState<string | null>(null);
  return (
    <div className="space-y-4">
      <DataTable head={["Token", "Rent collected", "Service charge", "Management", "Reserve", "To holders", "Per token", "Last paid", ""]} align={["l", "r", "r", "r", "r", "r", "r", "l", "r"]}
        rows={tokens.map((t) => {
          const p = props.find((x) => x.id === t.propertyId)!;
          const rent = p.rent / 12, sc = (p.serviceCharge * p.area) / 12, mgmt = rent * 0.05, res = rent * 0.03;
          const net = rent - sc - mgmt - res;
          const per = Math.round((net / t.supply) * 1000) / 1000;
          const last = t.distributions[t.distributions.length - 1];
          const paidThisMonth = last && new Date(last.date).getMonth() === new Date().getMonth() && new Date(last.date).getFullYear() === new Date().getFullYear();
          return [<span key="s" className="font-semibold">{t.symbol}</span>, aedK(rent), `−${aedK(sc)}`, `−${aedK(mgmt)}`, `−${aedK(res)}`, <span key="n" className="font-semibold">{aedK(net)}</span>, `AED ${per.toFixed(3)}`, last ? dateText(last.date) : "None",
            paidThisMonth ? <Badge key="b" tone="success">Paid this month</Badge> : <Button key="b" size="sm" loading={busy === t.id} onClick={() => { setBusy(t.id); setTimeout(() => { const r = run(t.id, per, me.id); setBusy(null); toast.success(`${t.symbol}: AED ${r.total.toLocaleString("en-US")} paid to holders`, { description: `${r.holders} wallets credited now. Statements updated.` }); }, 900); }}>Pay holders</Button>];
        })} />
      <p className="text-[12px] text-muted">Kaizen AMS collects rent into the property account at Zand. The desk pays holders monthly after service charge, a 5% management fee and a 3% maintenance reserve. Customers see the credit in their wallet as it lands.</p>
    </div>
  );
}

/* -------------------------------- Asset drawer ------------------------------- */

function AssetDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const t = useOS((s) => s.tokens.find((x) => x.id === id));
  const p = useOS((s) => s.properties.find((x) => x.id === t?.propertyId));
  const owner = useOS((s) => s.people.find((x) => x.id === p?.ownerId));
  const update = useOS((s) => s.updateToken);
  const log = useOS((s) => s.log);
  const [minting, setMinting] = React.useState(-1);
  React.useEffect(() => setMinting(-1), [id]);
  if (!t || !p) return <Drawer open={false} onOpenChange={onClose} title=""><div /></Drawer>;
  const checks = t.checks ?? {};
  const idx = STAGES.indexOf(t.status);
  const allClear = CHECKS.every(([k]) => checks[k]);
  const minted = !!t.dldCertificate;
  const clear = (k: string) => update(t.id, { checks: { ...checks, [k]: new Date().toISOString() } }, `${CHECKS.find((c) => c[0] === k)?.[1]} cleared`);
  const MINT = ["Issuer account set on the XRP Ledger", "Transfer rules: verified holders only", `Minting ${t.supply.toLocaleString("en-US")} tokens to treasury`, "Custody with Ripple Custody", "DLD records the token certificate"];
  const mint = () => {
    setMinting(0);
    MINT.forEach((_, i) => setTimeout(() => setMinting(i + 1), 900 * (i + 1)));
    setTimeout(() => { update(t.id, { dldCertificate: `PTOC-2026-${String(400000 + (t.supply % 99991)).padStart(6, "0")}`, checks: { ...checks, mint: new Date().toISOString() } }, "tokens minted and certificate recorded"); toast.success(`${t.symbol} minted`, { description: "Ledger, register and DLD agree." }); }, 900 * (MINT.length + 1));
  };
  const actions: Record<TokenAsset["status"], React.ReactNode> = {
    Submitted: <Button full icon="play" onClick={() => update(t.id, { status: "Due diligence" }, "due diligence started")}>Start due diligence</Button>,
    "Due diligence": <Button full icon="badge-check" disabled={!allClear} onClick={() => update(t.id, { status: "Approved" }, "approved for issuance")}>{allClear ? "Approve for issuance" : `Clear ${CHECKS.filter(([k]) => !checks[k]).length} checks to approve`}</Button>,
    Approved: minted ? <Button full icon="log-in" onClick={() => update(t.id, { status: "Offer open", opensAt: new Date().toISOString(), closesAt: new Date(Date.now() + 21 * 864e5).toISOString() }, "offer opened to eligible investors")}>Open the offer to investors</Button> : <Button full icon="coins" loading={minting >= 0} onClick={mint}>Mint {t.supply.toLocaleString("en-US")} tokens</Button>,
    "Offer open": (
      <div className="flex gap-2">
        <Button variant="outline" icon="calendar-clock" onClick={() => update(t.id, { closesAt: new Date(Date.parse(t.closesAt ?? new Date().toISOString()) + 7 * 864e5).toISOString() }, "offer extended by 7 days")}>Extend 7 days</Button>
        <Button className="flex-1" icon="lock" onClick={() => { update(t.id, { status: "Funded", closesAt: new Date().toISOString() }, `offer closed at ${Math.round((t.sold / t.supply) * 100)}% subscribed`); log({ title: `${t.symbol} escrow released to the property SPV`, detail: `${aedText(t.sold * t.price)} from Zand escrow.`, tone: "success", actors: ["escrow", "tokenization", "treasury"], business: "tokenization" }); }}>Close the offer</Button>
      </div>
    ),
    Funded: <Button full icon="candlestick-chart" onClick={() => update(t.id, { status: "Live", lastPrice: t.price, history: Array(12).fill(t.price) }, "now trading on the resale market")}>Start trading on the resale market</Button>,
    Live: <div className="flex gap-2"><Button variant="outline" icon="candlestick-chart" onClick={() => { onClose(); go("o.liquidity"); }}>Open in Markets</Button><Button className="flex-1" icon="banknote" onClick={() => { onClose(); go("o.tokenization", undefined, { tab: "income" }); }}>Rent distributions</Button></div>,
  };
  return (
    <Drawer open={!!id} onOpenChange={(o) => !o && onClose()} width={720} title={<span className="flex items-center gap-2.5"><span className="rounded-[8px] bg-brand-soft px-2 py-0.5 text-[14px] font-bold text-brand-ink">{t.symbol}</span>{p.building}</span>} sub={`${p.community} · ${p.type}, ${p.beds ? `${p.beds} bed, ` : ""}${p.area.toLocaleString("en-US")} sq ft`} footer={actions[t.status]}>
      <div className="mb-5 flex items-center gap-1">
        {STAGES.map((s, i) => <React.Fragment key={s}><div className="flex flex-col items-center gap-1"><span className={cn("grid size-7 place-items-center rounded-full text-[12px] font-bold", i < idx ? "bg-brand text-white" : i === idx ? "bg-brand-soft text-brand-ink ring-2 ring-brand" : "bg-surface-3 text-muted")}>{i < idx ? <Icon name="check" className="size-3.5" /> : i + 1}</span><span className={cn("whitespace-nowrap text-[11px]", i === idx ? "font-semibold" : "text-muted")}>{s}</span></div>{i < STAGES.length - 1 && <span className={cn("mb-4 h-0.5 flex-1 rounded-full", i < idx ? "bg-brand" : "bg-surface-3")} />}</React.Fragment>)}
      </div>
      <Photo k={p.images[0]} className="mb-5 h-44 rounded-[16px]" w={900} />
      {t.status === "Offer open" && (
        <Panel className="mb-5" title="Offer">
          <div className="mb-2 flex items-baseline justify-between"><span className="text-[24px] font-bold tabular">{aedK(t.sold * t.price)}</span><span className="text-[13px] text-muted">of {aedK(t.supply * t.price)}</span></div>
          <Bar value={t.sold / t.supply} />
          <div className="mt-3 grid grid-cols-3 text-[13px]"><div><div className="text-muted">Investors</div><div className="font-semibold">{t.investors}</div></div><div><div className="text-muted">Closes</div><div className="font-semibold">{t.closesAt ? dateText(t.closesAt) : "Open"}</div></div><div><div className="text-muted">Escrow</div><div className="font-semibold">Zand</div></div></div>
        </Panel>
      )}
      {(t.status === "Due diligence" || t.status === "Submitted") && (
        <Panel className="mb-5" title="Issuance checks" action={<span className="text-[12px] text-muted">{Object.keys(checks).filter((k) => CHECKS.some((c) => c[0] === k)).length} of {CHECKS.length}</span>} pad={false}>
          {CHECKS.map(([k, label, sub]) => (
            <div key={k} className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-3 last:border-0">
              <span className={cn("grid size-7 place-items-center rounded-full", checks[k] ? "bg-brand text-white" : "bg-surface-3 text-muted")}><Icon name={checks[k] ? "check" : "circle"} className="size-3.5" /></span>
              <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{label}</div><div className="text-[12px] text-muted">{checks[k] ? `Cleared ${dateText(checks[k])}` : sub}</div></div>
              {!checks[k] && t.status === "Due diligence" && <Button size="sm" variant="outline" onClick={() => clear(k)}>Clear</Button>}
            </div>
          ))}
        </Panel>
      )}
      {t.status === "Approved" && (
        <Panel className="mb-5" title="Minting" pad={false}>
          {MINT.map((m, i) => {
            const st = minted || minting > i ? "done" : minting === i ? "doing" : "todo";
            return <div key={m} className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-3 text-[14px] last:border-0"><span className={cn("grid size-7 place-items-center rounded-full", st === "done" ? "bg-brand text-white" : "bg-surface-3 text-muted")}>{st === "doing" ? <span className="size-3.5 animate-spin rounded-full border-2 border-brand border-t-transparent" /> : <Icon name={st === "done" ? "check" : "circle"} className="size-3.5" />}</span><span className={st === "todo" ? "text-muted" : ""}>{m}</span></div>;
          })}
        </Panel>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Pairs rows={[["Property value", aedK(p.value)], ["Supply", `${t.supply.toLocaleString("en-US")} at AED ${t.price}`], ["Gross yield", pct(t.grossYield)], ["Net yield", pct(t.netYield)], ["Minimum", `AED ${t.minInvest.toLocaleString("en-US")}`], ["Cap per investor", `${t.maxShare}%`], ["Eligibility", t.residentsOnly ? "UAE residents" : "Residents and overseas"]]} />
        <Pairs rows={[["Owner", owner?.name ?? "Sponsor SPV"], ["Title deed", p.titleDeed], ["Makani", p.makani], ["Issuer", "Ctrl Alt"], ["Ledger", "XRP Ledger"], ["Manager", "Kaizen AMS"], ["DLD certificate", t.dldCertificate ?? "After minting"]]} />
      </div>
    </Drawer>
  );
}

/* ----------------------------------- Wizard ---------------------------------- */

type Tpl = "unit" | "building" | "offplan" | "commercial";
const TEMPLATES: { id: Tpl; title: string; text: string; icon: string; price: number; min: number }[] = [
  { id: "unit", title: "Residential unit", text: "One ready, rented home. Holders share the rent and the value.", icon: "house", price: 100, min: 2000 },
  { id: "building", title: "Whole building", text: "Every unit in one title, managed as one rental pool.", icon: "building-2", price: 100, min: 5000 },
  { id: "offplan", title: "Off-plan tranche", text: "Units in a registered project, escrowed to stage certificates.", icon: "hard-hat", price: 100, min: 5000 },
  { id: "commercial", title: "Office or warehouse", text: "Leased commercial space with a corporate tenant.", icon: "factory", price: 500, min: 10000 },
];
const STEPS = ["Template", "Property", "Economics", "Investors", "Token", "Offer", "Review"];

type Draft = {
  tpl: Tpl; propertyId?: string; fresh: boolean;
  np: { community: string; building: string; type: PropertyType; beds: number; area: number; value: number; rent: number; titleDeed: string; makani: string; serviceCharge: number };
  titleChecked: boolean; valuer: string; valuation: number; price: number; mgmt: number; reserve: number; growth: number;
  residentsOnly: boolean; min: number; cap: number; symbol: string; whitelist: boolean; opensIn: number; days: number; sponsor: number; featured: boolean;
};

function Wizard({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (id: string) => void }) {
  const props = useOS((s) => s.properties);
  const tokens = useOS((s) => s.tokens);
  const people = useOS((s) => s.people);
  const me = usePersona();
  const st = useOS();
  const free = props.filter((p) => p.status === "Ready" && !tokens.some((t) => t.propertyId === p.id));
  const blank = (): Draft => ({ tpl: "unit", fresh: false, np: { community: "Dubai Marina", building: "", type: "Apartment", beds: 2, area: 1250, value: 2800000, rent: 175000, titleDeed: "", makani: "", serviceCharge: 18 }, titleChecked: false, valuer: "valustrat", valuation: 0, price: 100, mgmt: 5, reserve: 3, growth: 4.5, residentsOnly: true, min: 2000, cap: 20, symbol: "", whitelist: true, opensIn: 3, days: 21, sponsor: 10, featured: true });
  const [d, setD] = React.useState<Draft>(blank);
  const [step, setStep] = React.useState(0);
  const [checking, setChecking] = React.useState(false);
  const [q, setQ] = React.useState("");
  React.useEffect(() => { if (open) { setD(blank()); setStep(0); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const [filled, setFilled] = React.useState<{ from: string; n: number } | null>(null);
  const [undo, setUndo] = React.useState<Draft | null>(null);
  React.useEffect(() => { if (open) { setFilled(null); setUndo(null); } }, [open]);
  const applySheet = (ts: TermSheet, from: string) => {
    setUndo(d);
    const np = { ...d.np };
    if (ts.building) np.building = ts.building;
    if (ts.community) np.community = ts.community;
    if (ts.type && ["Apartment", "Villa", "Townhouse", "Penthouse", "Office"].includes(ts.type)) np.type = ts.type as PropertyType;
    if (ts.beds !== undefined) np.beds = ts.beds;
    if (ts.area) np.area = ts.area;
    if (ts.value) np.value = ts.value;
    if (ts.rent) np.rent = ts.rent;
    if (ts.serviceCharge) np.serviceCharge = ts.serviceCharge;
    if (ts.titleDeed) np.titleDeed = ts.titleDeed;
    if (ts.makani) np.makani = ts.makani;
    const patch: Partial<Draft> = { np, titleChecked: false };
    if (ts.building) { patch.fresh = true; patch.propertyId = undefined; }
    if (ts.valuer) patch.valuer = ts.valuer;
    if (ts.valuation) patch.valuation = ts.valuation;
    if (ts.price) patch.price = ts.price;
    if (ts.min) patch.min = ts.min;
    if (ts.cap) patch.cap = Math.min(20, ts.cap);
    if (ts.mgmt !== undefined) patch.mgmt = ts.mgmt;
    if (ts.reserve !== undefined) patch.reserve = ts.reserve;
    if (ts.growth !== undefined) patch.growth = ts.growth;
    if (ts.days) patch.days = ts.days;
    set(patch);
    const n = Object.keys(ts).length;
    setFilled({ from, n });
    if (n) { sound("success"); if (step === 0) setStep(1); } else toast("No terms found in that file", { description: "Use a term sheet or valuation with labelled fields, or try the sample." });
  };
  const p: Pick<Property, "community" | "building" | "type" | "beds" | "area" | "value" | "rent" | "serviceCharge" | "titleDeed" | "makani"> & { ownerId?: string; images: string[] } | undefined = d.fresh ? { ...d.np, images: ["c13"] } : props.find((x) => x.id === d.propertyId);
  const value = d.valuation || p?.value || 0;
  const supply = Math.round(value / d.price);
  const costs = p ? p.serviceCharge * p.area + p.rent * (d.mgmt + d.reserve) / 100 : 0;
  const gross = p && value ? (p.rent / value) * 100 : 0;
  const net = p && value ? ((p.rent - costs) / value) * 100 : 0;
  const sym = d.symbol || (p ? autoSymbol(p.building) : "");
  const ok = [true, !!p && (d.fresh ? !!d.np.building && !!d.np.titleDeed : true) && d.titleChecked, value > 0 && net > 0, d.min > 0 && d.cap > 0, sym.length >= 2 && !tokens.some((t) => t.symbol === sym), d.days >= 7, true][step];
  const checkTitle = () => { setChecking(true); setTimeout(() => { setChecking(false); set({ titleChecked: true, valuation: d.valuation || Math.round((p?.value ?? 0) * 1.012 / 1000) * 1000 }); }, 1300); };

  const submit = () => {
    if (!p) return;
    const prop = d.fresh ? st.addProperty({ ...d.np, title: `${d.np.beds ? `${d.np.beds} bed ` : ""}${d.np.type.toLowerCase()} in ${d.np.building}`, baths: Math.max(1, d.np.beds), status: "Ready", images: ["c13", "i1", "i7"], amenities: ["Pool", "Gym", "Covered parking"] }) : props.find((x) => x.id === d.propertyId)!;
    const tok = st.addToken({
      propertyId: prop.id, name: prop.title ?? `${prop.building}, ${prop.community}`, symbol: sym, supply, price: d.price, sold: Math.round(supply * d.sponsor / 100), investors: d.sponsor ? 1 : 0, status: "Submitted",
      grossYield: Math.round(gross * 10) / 10, netYield: Math.round(net * 10) / 10, appreciation: d.growth, minInvest: d.min, maxShare: d.cap, issuerId: "ctrlalt", managerId: "kaizen",
      address: `r${sym}${"Pq4Wn8Kd2Hs6Lv9Tx3Bm7Fc1Gz5Rj".slice(0, 25 - sym.length)}`, lastPrice: d.price, history: [d.price], distributions: [], residentsOnly: d.residentsOnly,
      opensAt: new Date(Date.now() + d.opensIn * 864e5).toISOString(), closesAt: new Date(Date.now() + (d.opensIn + d.days) * 864e5).toISOString(), template: d.tpl,
      checks: { title: new Date().toISOString() },
    });
    const c = st.createCase("tokenize", `${sym}, ${prop.building}`, { landlord: prop.ownerId ?? "p_ahmed", issuer: "ctrlalt", valuer: "p_marcus", pm: "p_elena" }, { propertyId: prop.id, amount: value, data: { tokenId: tok.id } }, 1);
    st.addApproval({ kind: "Token terms", title: `${sym} token terms and fees`, detail: `${supply.toLocaleString("en-US")} tokens at AED ${d.price}, net ${net.toFixed(1)}%, cap ${d.cap}% per investor.`, business: "tokenization", ref: c.ref, makerId: me.id, checker: ["tokenization", "exec"], amount: value, caseId: c.id });
    st.addApproval({ kind: "Sharia structure", title: `${sym} co-ownership structure`, detail: "Holders own a share of the property through the SPV; rent shared pro rata; no guaranteed return.", business: "tokenization", ref: c.ref, makerId: me.id, checker: ["sharia"], caseId: c.id });
    st.addApproval({ kind: "Offer document", title: `${sym} offer document`, detail: `${d.residentsOnly ? "UAE residents" : "Residents and overseas investors"}, from AED ${d.min.toLocaleString("en-US")}.`, business: "tokenization", ref: c.ref, makerId: me.id, checker: ["compliance"], caseId: c.id });
    toast.success(`${sym} submitted`, { description: `Case ${c.ref} opened. Three approvals sent to the checkers.` });
    onDone(tok.id);
  };

  const owner = people.find((x) => x.id === p?.ownerId);
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} width={980} title="Offer shares in a property" sub={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}
      footer={<div className="flex items-center gap-2"><Button variant="ghost" onClick={() => (step ? setStep(step - 1) : onClose())}>{step ? "Back" : "Cancel"}</Button><span className="me-auto" />{step < STEPS.length - 1 ? <Button iconRight="arrow-right" disabled={!ok} onClick={() => setStep(step + 1)}>Continue</Button> : <Button icon="send" onClick={submit}>Submit for approval</Button>}</div>}>
      <FillBar tokens={tokens} filled={filled} onUndo={() => { if (undo) setD(undo); setFilled(null); }} onSheet={(ts, from) => applySheet(ts, from)} onCopy={(id) => {
        const t = tokens.find((x) => x.id === id); if (!t) return;
        setUndo(d);
        set({ tpl: (t.template as Tpl) ?? d.tpl, price: t.price, min: t.minInvest, cap: t.maxShare, residentsOnly: t.residentsOnly ?? d.residentsOnly, growth: t.appreciation ?? d.growth });
        setFilled({ from: `${t.symbol} terms`, n: 6 });
      }} />
      <div className="mb-6 flex gap-1.5">{STEPS.map((s, i) => <button key={s} type="button" disabled={i > step} onClick={() => setStep(i)} className="flex-1 text-start"><span className={cn("block h-1 rounded-full", i <= step ? "bg-brand" : "bg-surface-3")} /><span className={cn("mt-1.5 block text-[12px]", i === step ? "font-semibold" : "text-muted")}>{s}</span></button>)}</div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}>
          {step === 0 && (
            <div className="grid gap-3 md:grid-cols-2">
              {TEMPLATES.map((x) => (
                <button key={x.id} type="button" onClick={() => set({ tpl: x.id, price: x.price, min: x.min })} className={cn("rounded-[18px] p-5 text-start transition-shadow hairline", d.tpl === x.id ? "bg-brand-soft ring-2 ring-brand" : "bg-surface hover:shadow-2")}>
                  <span className="grid size-11 place-items-center rounded-[14px] bg-brand text-white"><Icon name={x.icon} className="size-5" /></span>
                  <div className="mt-3 text-[16px] font-semibold">{x.title}</div><div className="mt-1 text-[13px] text-muted">{x.text}</div>
                  <div className="mt-3 text-[12px] text-muted">Token AED {x.price} · minimum AED {x.min.toLocaleString("en-US")}</div>
                </button>
              ))}
            </div>
          )}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex gap-2"><button type="button" onClick={() => set({ fresh: false, titleChecked: false })} className={cn("h-10 rounded-full px-4 text-[14px] font-semibold", !d.fresh ? "bg-foreground text-background" : "bg-surface-3")}>From the Amlak register</button><button type="button" onClick={() => set({ fresh: true, titleChecked: false, propertyId: undefined })} className={cn("h-10 rounded-full px-4 text-[14px] font-semibold", d.fresh ? "bg-foreground text-background" : "bg-surface-3")}>New property</button></div>
              {!d.fresh ? (
                <>
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by building or community" className="h-11 w-full rounded-[12px] bg-surface px-3.5 text-[15px] outline-none hairline" />
                  <div className="grid max-h-[360px] gap-2 overflow-y-auto md:grid-cols-2 scrollbar-thin">
                    {free.filter((x) => !q || `${x.building} ${x.community}`.toLowerCase().includes(q.toLowerCase())).map((x) => (
                      <button key={x.id} type="button" onClick={() => set({ propertyId: x.id, titleChecked: false, valuation: 0 })} className={cn("flex items-center gap-3 rounded-[14px] p-2 text-start hairline", d.propertyId === x.id ? "bg-brand-soft ring-2 ring-brand" : "bg-surface hover:bg-surface-2")}>
                        <Photo k={x.images[0]} className="size-14 shrink-0 rounded-[10px]" w={200} />
                        <div className="min-w-0"><div className="truncate text-[14px] font-semibold">{x.building}</div><div className="truncate text-[12px] text-muted">{x.community} · {x.type} · {aedK(x.value)}</div></div>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="grid gap-3 md:grid-cols-3">
                  {([["Building", "building"], ["Community", "community"], ["Title deed number", "titleDeed"], ["Makani number", "makani"]] as const).map(([l, k]) => <Text key={k} label={l} value={String(d.np[k])} onChange={(v) => set({ np: { ...d.np, [k]: v }, titleChecked: false })} />)}
                  <label className="block"><span className="mb-1 block text-[13px] text-muted">Type</span><select value={d.np.type} onChange={(e) => set({ np: { ...d.np, type: e.target.value as PropertyType } })} className="h-11 w-full rounded-[12px] bg-surface px-3 text-[15px] outline-none hairline">{(["Apartment", "Villa", "Townhouse", "Penthouse", "Office"] as const).map((x) => <option key={x}>{x}</option>)}</select></label>
                  {([["Bedrooms", "beds"], ["Area, sq ft", "area"], ["Owner's value, AED", "value"], ["Annual rent, AED", "rent"], ["Service charge, AED per sq ft", "serviceCharge"]] as const).map(([l, k]) => <Num key={k} label={l} value={d.np[k]} onChange={(v) => set({ np: { ...d.np, [k]: v } })} />)}
                </div>
              )}
              {p && (
                <div className="rounded-[16px] bg-surface-2 p-4 hairline">
                  <div className="flex items-center gap-3"><OrgLogo org={{ name: "Dubai Land Department", short: "DLD", logo: "x-dubai-land-department" }} size={36} /><div className="flex-1"><div className="text-[14px] font-semibold">Title check with Dubai REST</div><div className="text-[12px] text-muted">{d.titleChecked ? "Checked just now" : "Owner, encumbrances and disputes"}</div></div>{!d.titleChecked && <Button size="sm" loading={checking} onClick={checkTitle}>Check title</Button>}{d.titleChecked && <Badge tone="success" icon="check">Clear</Badge>}</div>
                  {d.titleChecked && <Pairs className="mt-3" rows={[["Registered owner", owner?.name ?? "Owner on record, verified"], ["Title deed", p.titleDeed || "Issued"], ["Mortgage", "None registered"], ["Caveats or disputes", "None"], ["Service charges (Mollak)", "Paid to date"]]} />}
                </div>
              )}
            </div>
          )}
          {step === 2 && p && (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="block"><span className="mb-1 block text-[13px] text-muted">Valuer</span><select value={d.valuer} onChange={(e) => set({ valuer: e.target.value })} className="h-11 w-full rounded-[12px] bg-surface px-3 text-[15px] outline-none hairline"><option value="valustrat">ValuStrat</option><option value="cavendish">Cavendish Maxwell</option><option value="kf">Knight Frank</option></select></label>
                  <Num label="Valuation, AED" value={value} onChange={(v) => set({ valuation: v })} />
                  <Num label="Token price, AED" value={d.price} onChange={(v) => set({ price: Math.max(1, v) })} />
                  <Num label="Management fee, % of rent" value={d.mgmt} onChange={(v) => set({ mgmt: v })} />
                  <Num label="Maintenance reserve, % of rent" value={d.reserve} onChange={(v) => set({ reserve: v })} />
                  <Num label="Value growth assumption, % a year" value={d.growth} onChange={(v) => set({ growth: v })} />
                </div>
                <p className="text-[12px] text-muted">The growth figure is shown to investors as an assumption, sourced to the valuer's report, never as a promise.</p>
              </div>
              <div className="rounded-[18px] bg-[#04130f] p-5 text-white">
                <div className="text-[13px] text-white/60">Supply</div><div className="text-[30px] font-bold tabular">{supply.toLocaleString("en-US")}</div>
                <div className="mt-4 space-y-2 text-[14px]">
                  {[["Annual rent", aedK(p.rent)], ["Service charge", `−${aedK(p.serviceCharge * p.area)}`], ["Management and reserve", `−${aedK(p.rent * (d.mgmt + d.reserve) / 100)}`], ["To holders a year", aedK(p.rent - costs)]].map(([k, v]) => <div key={k} className="flex justify-between"><span className="text-white/60">{k}</span><span className="tabular">{v}</span></div>)}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4"><div><div className="text-[12px] text-white/60">Gross yield</div><div className="text-[20px] font-bold tabular">{pct(gross)}</div></div><div><div className="text-[12px] text-white/60">Net yield</div><div className="text-[20px] font-bold tabular text-[#4fd18e]">{pct(net)}</div></div></div>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="grid gap-4 md:grid-cols-2">
              <Choice title="Who can invest" on={d.residentsOnly} onChange={(v) => set({ residentsOnly: v })} yes="UAE residents with Emirates ID" no="UAE residents and overseas investors, verified with passport and address" />
              <Choice title="Transfers" on={d.whitelist} onChange={(v) => set({ whitelist: v })} yes="Verified Amlak accounts only" no="Any verified account at a licensed platform" />
              <Num label="Minimum investment, AED" value={d.min} onChange={(v) => set({ min: v })} />
              <Num label="Cap per investor, % of supply" value={d.cap} onChange={(v) => set({ cap: Math.min(20, v) })} />
              <div className="md:col-span-2 rounded-[16px] bg-surface-2 p-4 text-[13px] text-muted hairline">Every investor completes Amlak verification before buying: identity, liveness, screening and a suitability check. Overseas investors also confirm their tax residency for CRS reporting.</div>
            </div>
          )}
          {step === 4 && (
            <div className="grid gap-4 md:grid-cols-2">
              <Text label="Symbol" value={sym} onChange={(v) => set({ symbol: v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5) })} />
              {tokens.some((t) => t.symbol === sym) && <div className="self-end pb-3 text-[13px] text-danger">That symbol is in use.</div>}
              <Pairs className="md:col-span-2" rows={[["Ledger", "XRP Ledger, mainnet"], ["Issuer", "Ctrl Alt, VARA licensed"], ["Custody", "Ripple Custody, segregated per asset"], ["Decimals", "None: whole tokens only"], ["Transfer rules", d.whitelist ? "Authorised holders only" : "Licensed platforms"], ["Record", "DLD token certificate per issue"]]} />
            </div>
          )}
          {step === 5 && (
            <div className="grid gap-4 md:grid-cols-2">
              <Num label="Opens in, days" value={d.opensIn} onChange={(v) => set({ opensIn: v })} />
              <Num label="Open for, days" value={d.days} onChange={(v) => set({ days: v })} />
              <Num label="Owner or sponsor keeps, % of supply" value={d.sponsor} onChange={(v) => set({ sponsor: Math.min(49, v) })} />
              <label className="flex items-center justify-between rounded-[14px] bg-surface px-4 hairline"><span className="text-[14px] font-medium">Feature in the Amlak app</span><Toggle on={d.featured} onChange={(v) => set({ featured: v })} /></label>
              <div className="md:col-span-2 rounded-[16px] bg-surface-2 p-4 text-[13px] text-muted hairline">Money is held at Zand in an escrow account named for this offer. If the offer closes under 60% subscribed, everyone is refunded in full within two working days.</div>
            </div>
          )}
          {step === 6 && p && (
            <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
              <div className="overflow-hidden rounded-[18px] bg-surface hairline"><Photo k={p.images[0]} className="h-40" w={600} /><div className="p-4"><div className="text-[12px] font-bold text-brand-ink">{sym}</div><div className="text-[17px] font-semibold">{p.building}</div><div className="text-[13px] text-muted">{p.community}</div><div className="mt-3 flex gap-4 text-[13px]"><span><b className="tabular">{pct(net)}</b> net</span><span>From <b>AED {d.min.toLocaleString("en-US")}</b></span></div></div></div>
              <div className="space-y-3">
                <Pairs rows={[["Template", TEMPLATES.find((x) => x.id === d.tpl)!.title], ["Valuation", `${aedK(value)} by ${({ valustrat: "ValuStrat", cavendish: "Cavendish Maxwell", kf: "Knight Frank" } as Record<string, string>)[d.valuer]}`], ["Supply", `${supply.toLocaleString("en-US")} tokens at AED ${d.price}`], ["Net yield", pct(net)], ["Investors", d.residentsOnly ? "UAE residents" : "Residents and overseas"], ["Cap per investor", `${d.cap}%`], ["Offer", `Opens in ${d.opensIn} days, for ${d.days} days`], ["Sponsor keeps", `${d.sponsor}%`]]} />
                <div className="rounded-[14px] bg-surface-2 p-4 text-[13px] hairline"><div className="mb-2 font-semibold">On submit</div>{["Case opened on the tokenize journey", "Token terms to the tokenization lead and an executive", "Structure to the Sharia supervisory board", "Offer document to compliance", "Valuer and property manager tasks sent to their hubs"].map((x) => <div key={x} className="flex items-center gap-2 py-0.5 text-muted"><StatusDot tone="green" />{x}</div>)}</div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </Drawer>
  );
}

function FillBar({ tokens, filled, onSheet, onCopy, onUndo }: { tokens: { id: string; symbol: string; name: string }[]; filled: { from: string; n: number } | null; onSheet: (t: TermSheet, from: string) => void; onCopy: (id: string) => void; onUndo: () => void }) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [reading, setReading] = React.useState(false);
  const read = async (f?: File) => {
    if (!f) return;
    setReading(true);
    try { onSheet(parseTermSheet(await readPdfText(f)), f.name); }
    catch { toast.error("That file could not be read", { description: "Try a text PDF rather than a scan." }); }
    finally { setReading(false); }
  };
  return (
    <div className="mb-5 rounded-[16px] border border-dashed border-[var(--border-strong)] bg-surface-2 p-3"
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void read(e.dataTransfer.files?.[0]); }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="me-1 flex items-center gap-2 text-[13px] font-semibold"><span className="grid size-8 place-items-center rounded-[10px] bg-brand-soft text-brand-ink"><Icon name="wand-sparkles" className="size-4" /></span>Fill faster</span>
        <input ref={ref} type="file" accept="application/pdf,.pdf,.txt" className="hidden" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ""; }} />
        <Button size="sm" icon="file-up" loading={reading} onClick={() => ref.current?.click()}>Import a white paper or term sheet</Button>
        <select value="" onChange={(e) => e.target.value && onCopy(e.target.value)} className="h-8 max-w-[230px] rounded-full bg-surface px-3 text-[13px] font-semibold outline-none hairline" aria-label="Copy terms from an existing offer">
          <option value="">Copy terms from…</option>
          {tokens.map((t) => <option key={t.id} value={t.id}>{t.symbol}, {t.name}</option>)}
        </select>
        <Button size="sm" variant="ghost" icon="sparkles" onClick={() => onSheet(parseTermSheet(SAMPLE_TEXT), "the sample term sheet")}>Use the sample</Button>
        <a href={`${import.meta.env.BASE_URL}samples/Property%20Share%20white%20paper%2C%20Downtown%20Views%20II.pdf`} download className="ms-auto text-[12.5px] font-semibold text-brand-ink">Sample white paper</a>
        <button type="button" onClick={() => void sampleTermSheet()} className="text-[12.5px] font-semibold text-brand-ink">Sample term sheet</button>
      </div>
      <AnimatePresence>{filled && filled.n > 0 && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
          <div className="mt-2.5 flex items-center gap-2 rounded-[10px] bg-success-soft px-3 py-2 text-[12.5px] text-success"><Icon name="circle-check" className="size-4" /><span className="flex-1">Filled {filled.n} fields from {filled.from}. Check each step before you submit.</span><button type="button" onClick={onUndo} className="font-semibold underline-offset-2 hover:underline">Undo</button></div>
        </motion.div>
      )}</AnimatePresence>
      {!filled && <div className="mt-1.5 ps-10 text-[12px] text-muted">Drop a PDF here. It is read in this browser and never uploaded.</div>}
    </div>
  );
}

const SAMPLE_TEXT = ["Building  Delphine Tower", "Community  Dubai Marina", "Type  Apartment, 2 bed", "Built-up area  1,340 sq ft", "Title deed number  TD-2026-118407", "Makani number  16728 94031", "Service charge  19 AED per sq ft", "Valuer  ValuStrat", "Market value  AED 2,950,000", "Annual rent  AED 182,000", "Management fee  5% of rent", "Maintenance reserve  3% of rent", "Growth assumption  4% a year", "Token price  AED 100", "Minimum investment  AED 500", "Cap per investor  15% of supply", "Offer period  21 days"].join("\n");

/** Three letters from the building name, plus its number: Marina Gate 1 gives MGA1, Cayan Tower gives CAY. */
function autoSymbol(building: string) {
  const words = building.replace(/[^A-Za-z ]/g, " ").split(" ").filter((w) => w.length > 1 && !/^(the|of|at|by)$/i.test(w));
  const base = words.length >= 3 ? words.slice(0, 3).map((w) => w[0]).join("") : words.length === 2 ? words[0].slice(0, 2) + words[1][0] : (words[0] ?? "AST").slice(0, 3);
  return (base.toUpperCase() + (building.match(/\d+/)?.[0] ?? "")).slice(0, 5);
}

function Text({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <label className="block"><span className="mb-1 block text-[13px] text-muted">{label}</span><input value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-full rounded-[12px] bg-surface px-3.5 text-[15px] outline-none hairline focus:ring-2 focus:ring-brand/30" /></label>;
}
function Num({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return <label className="block"><span className="mb-1 block text-[13px] text-muted">{label}</span><input inputMode="decimal" value={value ? value.toLocaleString("en-US") : ""} onChange={(e) => onChange(Number(e.target.value.replace(/[^\d.]/g, "")) || 0)} className="h-11 w-full rounded-[12px] bg-surface px-3.5 text-[15px] tabular outline-none hairline focus:ring-2 focus:ring-brand/30" /></label>;
}
function Choice({ title, on, onChange, yes, no }: { title: string; on: boolean; onChange: (v: boolean) => void; yes: string; no: string }) {
  return (
    <div className="rounded-[16px] bg-surface p-4 hairline">
      <div className="mb-2 text-[14px] font-semibold">{title}</div>
      {[[true, yes], [false, no]].map(([v, l]) => <button key={String(v)} type="button" onClick={() => onChange(v as boolean)} className="flex w-full items-start gap-3 rounded-[10px] px-2 py-2 text-start text-[14px] hover:bg-surface-2"><span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2", on === v ? "border-brand" : "border-[var(--border-strong,#c7cdc9)]")}>{on === v && <span className="size-2.5 rounded-full bg-brand" />}</span>{l as string}</button>)}
    </div>
  );
}
