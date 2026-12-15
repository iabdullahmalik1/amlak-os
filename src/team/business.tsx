import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { JOURNEYS } from "@/os/journeys";
import type { FinProduct, Fund, Listing } from "@/os/types";
import { go } from "@/lib/router";
import { makePdf, aedText, dateText } from "@/lib/pdf";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, OrgLogo, Photo, Toggle } from "@/ui/kit";
import { Bar, DataTable, Drawer, ModuleHeader, Pairs, Panel, StatusDot, Tabs, aedK, useTab } from "./ui";

/* The three customer businesses that are not tokenization or markets: the property portal, financing and funds. */

const ago = (iso: string) => { const m = (Date.now() - Date.parse(iso)) / 60000; return m < 60 ? `${Math.max(1, Math.round(m))} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; };

/* ---------------------------------- Portal ---------------------------------- */

const PLANS = [
  { id: "Starter", price: 2950, listings: 25, featured: 2, users: 3 },
  { id: "Growth", price: 7900, listings: 120, featured: 10, users: 12 },
  { id: "Scale", price: 18500, listings: 400, featured: 40, users: 40 },
];
const CHECK_LABEL: Record<keyof Listing["checks"], string> = { licence: "Broker licence (RERA)", permit: "Trakheesi permit", title: "Title matches owner", media: "Photos and floor plan" };

export function PortalDesk() {
  const listings = useOS((s) => s.listings);
  const leads = useOS((s) => s.leads);
  const [tab, setTab] = useTab<"moderation" | "listings" | "agencies" | "leads" | "plans">("moderation");
  const queue = listings.filter((l) => l.status === "checks" || l.flag);
  const live = listings.filter((l) => l.status === "live");
  const fresh = leads.filter((l) => Date.now() - Date.parse(l.createdAt) < 30 * 864e5);
  const replied = leads.filter((l) => l.respondedMins !== undefined);
  const med = replied.map((l) => l.respondedMins!).sort((a, b) => a - b)[Math.floor(replied.length / 2)] ?? 0;
  return (
    <div>
      <ModuleHeader icon="house" title="Property portal" kpis={[
        ["Live listings", live.length.toLocaleString("en-US"), `${live.filter((l) => l.purpose === "sale").length} for sale`], ["Waiting for review", queue.length, queue.length ? "Oldest first" : "Queue clear"],
        ["Leads, 30 days", fresh.length, `${fresh.filter((l) => l.financeReady).length} finance ready`], ["Median first reply", `${med} min`, "Agents on Amlak Pro"],
        ["Verified badge", `${Math.round((live.filter((l) => Object.values(l.checks).every(Boolean)).length / Math.max(1, live.length)) * 100)}%`, "of live listings"], ["Hand-off to finance", "18.4%", "of qualified leads"],
      ]} />
      <Tabs value={tab} onChange={setTab} tabs={[["moderation", "Moderation", queue.length], ["listings", "Listings", live.length], ["agencies", "Agencies"], ["leads", "Lead quality"], ["plans", "Plans and pricing"]]} />
      {tab === "moderation" && <Moderation list={queue} />}
      {tab === "listings" && <Listings />}
      {tab === "agencies" && <Agencies />}
      {tab === "leads" && <LeadQuality />}
      {tab === "plans" && <Plans />}
    </div>
  );
}

function Moderation({ list }: { list: Listing[] }) {
  const props = useOS((s) => s.properties);
  const people = useOS((s) => s.people);
  const orgs = useOS((s) => s.orgs);
  const setListing = useOS((s) => s.setListing);
  const cases = useOS((s) => s.cases);
  const advance = useOS((s) => s.advance);
  const me = usePersona();
  const [running, setRunning] = React.useState<string | null>(null);
  const runChecks = (l: Listing) => { setRunning(l.id); setTimeout(() => { setListing(l.id, { checks: { licence: true, permit: true, title: !l.flag, media: true } }); setRunning(null); }, 1400); };
  const approve = (l: Listing) => {
    setListing(l.id, { status: "live", flag: undefined });
    const c = cases.find((x) => x.data?.listingId === l.id && x.status === "active");
    const step = c?.steps.find((s) => s.status === "active");
    if (c && step) advance(c.id, step.key, me.id, "Checked by the portal team");
    toast.success("Listing published", { description: "Live in the app with the verified badge. The agent is notified." });
  };
  if (!list.length) return <div className="rounded-[18px] bg-surface p-12 text-center hairline"><Icon name="badge-check" className="mx-auto size-8 text-brand-ink" /><div className="mt-3 text-[16px] font-semibold">Queue clear</div><div className="text-[13px] text-muted">Every new listing has passed its checks.</div></div>;
  return (
    <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      {list.map((l) => {
        const p = props.find((x) => x.id === l.propertyId)!;
        const agent = people.find((x) => x.id === l.agentId);
        const ag = orgs.find((x) => x.id === l.agencyId);
        return (
          <div key={l.id} className="overflow-hidden rounded-[20px] bg-surface hairline">
            <Photo k={p.images[0]} className="h-40" w={700} overlay><div className="absolute bottom-3 start-4 text-white"><div className="text-[17px] font-semibold">{p.building}</div><div className="text-[12px] text-white/80">{p.community} · {aedK(l.price)}{l.purpose === "rent" ? " a year" : ""}</div></div></Photo>
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-2 text-[13px]"><OrgLogo org={ag} size={22} /><span className="font-medium">{agent?.name}</span><span className="text-muted">· {ag?.short}</span><span className="ms-auto text-muted">{ago(l.createdAt)} ago</span></div>
              {l.flag && <div className="flex items-start gap-2 rounded-[12px] bg-gold-soft p-3 text-[13px] text-gold-ink"><Icon name="triangle-alert" className="mt-0.5 size-4 shrink-0" />{l.flag}</div>}
              <div className="grid grid-cols-2 gap-1.5">{(Object.keys(CHECK_LABEL) as (keyof Listing["checks"])[]).map((k) => <div key={k} className="flex items-center gap-1.5 text-[12px]"><Icon name={l.checks[k] ? "circle-check" : "circle"} className={cn("size-3.5", l.checks[k] ? "text-brand-ink" : "text-subtle")} />{CHECK_LABEL[k]}</div>)}</div>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => { setListing(l.id, { status: "rejected" }); toast("Listing declined", { description: "The agent sees the reason in Amlak Pro." }); }}>Decline</Button>
                <span className="flex-1" />
                {!Object.values(l.checks).every(Boolean) ? <Button size="sm" variant="outline" loading={running === l.id} icon="refresh-cw" onClick={() => runChecks(l)}>Run checks</Button> : null}
                <Button size="sm" icon="check" onClick={() => approve(l)}>Publish</Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Listings() {
  const listings = useOS((s) => s.listings.filter((l) => l.status === "live" || l.status === "offer"));
  const props = useOS((s) => s.properties);
  const orgs = useOS((s) => s.orgs);
  const setListing = useOS((s) => s.setListing);
  const [q, setQ] = React.useState("");
  const [purpose, setPurpose] = React.useState<"all" | "sale" | "rent">("all");
  const rows = listings.filter((l) => (purpose === "all" || l.purpose === purpose) && (!q || `${props.find((p) => p.id === l.propertyId)?.building} ${props.find((p) => p.id === l.propertyId)?.community}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search listings" className="h-10 w-64 rounded-[10px] bg-surface px-3 text-[14px] outline-none hairline" />
        {(["all", "sale", "rent"] as const).map((x) => <button key={x} type="button" onClick={() => setPurpose(x)} className={cn("h-10 rounded-full px-4 text-[13px] font-semibold", purpose === x ? "bg-foreground text-background" : "bg-surface-3")}>{x === "all" ? "All" : x === "sale" ? "For sale" : "For rent"}</button>)}
      </div>
      <DataTable head={["Property", "Agency", "Price", "Permit", "Views", "Leads", "Featured", ""]} align={["l", "l", "r", "l", "r", "r", "l", "r"]}
        rows={rows.map((l) => {
          const p = props.find((x) => x.id === l.propertyId)!;
          return [<span key="p" className="flex items-center gap-3"><Photo k={p.images[0]} className="size-10 shrink-0 rounded-[8px]" w={120} /><span><span className="block font-semibold">{p.building}</span><span className="text-[12px] text-muted">{p.community}</span></span></span>,
            <span key="a" className="flex items-center gap-2"><OrgLogo org={orgs.find((o) => o.id === l.agencyId)} size={22} />{orgs.find((o) => o.id === l.agencyId)?.short}</span>,
            aedK(l.price), <span key="pm" className="font-mono text-[12px]">{l.permit}</span>, l.views.toLocaleString("en-US"), l.leads, <Toggle key="f" on={!!l.featured} onChange={(v) => { setListing(l.id, { featured: v }); toast(v ? "Featured on the home screen" : "Removed from featured"); }} />,
            <Button key="x" size="sm" variant="ghost" onClick={() => { setListing(l.id, { status: "draft" }); toast("Listing paused", { description: "Hidden from search until the agent republishes." }); }}>Pause</Button>];
        })} />
    </div>
  );
}

function Agencies() {
  const orgs = useOS((s) => s.orgs.filter((o) => o.kind === "brokerage"));
  const listings = useOS((s) => s.listings);
  const leads = useOS((s) => s.leads);
  const people = useOS((s) => s.people);
  const [plans, setPlans] = React.useState<Record<string, string>>({});
  return (
    <DataTable head={["Agency", "Plan", "Agents", "Live listings", "Leads, 30 days", "Median reply", "Quality", "Billing"]} align={["l", "l", "r", "r", "r", "r", "l", "l"]}
      rows={orgs.map((o, i) => {
        const plan = plans[o.id] ?? ["Growth", "Scale", "Scale", "Growth", "Growth", "Scale", "Starter"][i % 7];
        const agents = people.filter((p) => p.orgId === o.id);
        const ls = listings.filter((l) => l.agencyId === o.id);
        const ld = leads.filter((l) => agents.some((a) => a.id === l.agentId));
        const q = [94, 88, 91, 96, 83, 90, 79][i % 7];
        return [<span key="n" className="flex items-center gap-3"><OrgLogo org={o} size={30} /><span className="font-semibold">{o.name}</span></span>,
          <select key="p" value={plan} onChange={(e) => { setPlans({ ...plans, [o.id]: e.target.value }); toast.success(`${o.short}: moved to ${e.target.value}`, { description: "Pro-rated on the next invoice." }); }} className="h-8 rounded-[8px] bg-surface-2 px-2 text-[13px] outline-none hairline">{PLANS.map((x) => <option key={x.id}>{x.id}</option>)}</select>,
          agents.length || [12, 31, 24, 9, 15, 38, 5][i % 7], ls.filter((l) => l.status === "live").length + [212, 340, 296, 188, 165, 402, 77][i % 7], ld.length + [1840, 2620, 2310, 1490, 1310, 3050, 610][i % 7], `${[9, 14, 12, 8, 17, 11, 21][i % 7]} min`,
          <span key="q" className="flex items-center gap-2"><Bar value={q / 100} className="w-16" tone={q < 85 ? "gold" : "brand"} /><span className="tabular">{q}</span></span>,
          <Badge key="b" tone={i % 7 === 6 ? "warning" : "success"} dot>{i % 7 === 6 ? "Invoice due" : "Paid"}</Badge>];
      })} />
  );
}

function LeadQuality() {
  const leads = useOS((s) => s.leads);
  const people = useOS((s) => s.people);
  const listings = useOS((s) => s.listings);
  const props = useOS((s) => s.properties);
  const late = leads.filter((l) => l.stage === "new" && Date.now() - Date.parse(l.createdAt) > 30 * 60000);
  const stages = ["new", "contacted", "viewing", "offer", "won", "lost"] as const;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 md:grid-cols-6">{stages.map((s) => <div key={s} className="rounded-[14px] bg-surface p-3 hairline"><div className="text-[12px] capitalize text-muted">{s}</div><div className="text-[22px] font-bold tabular">{leads.filter((l) => l.stage === s).length}</div></div>)}</div>
      {late.length > 0 && <div className="flex items-center gap-3 rounded-[14px] bg-gold-soft p-4 text-[13px] text-gold-ink"><Icon name="timer" className="size-5" />{late.length} new leads have waited more than 30 minutes for a first reply. Agents are reminded automatically; the agency manager sees it in Amlak Pro.</div>}
      <DataTable head={["Buyer", "Property", "Agent", "Source", "Stage", "First reply", "Finance ready", "Age"]} align={["l", "l", "l", "l", "l", "r", "l", "r"]}
        rows={leads.slice(0, 40).map((l) => {
          const b = people.find((p) => p.id === l.personId);
          const a = people.find((p) => p.id === l.agentId);
          const p = props.find((x) => x.id === listings.find((y) => y.id === l.listingId)?.propertyId);
          return [<span key="b" className="flex items-center gap-2"><Avatar person={b} size={24} />{b?.name}</span>, p?.building ?? "", a?.name ?? "", l.source, <Badge key="s" tone={l.stage === "won" ? "success" : l.stage === "lost" ? "neutral" : l.stage === "new" ? "gold" : "info"}>{l.stage}</Badge>, l.respondedMins !== undefined ? `${l.respondedMins} min` : "Waiting", l.financeReady ? <Icon key="f" name="circle-check" className="size-4 text-brand-ink" /> : "", ago(l.createdAt)];
        })} />
    </div>
  );
}

function Plans() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {PLANS.map((p, i) => (
        <div key={p.id} className={cn("rounded-[20px] p-6 hairline", i === 1 ? "bg-[#04130f] text-white" : "bg-surface")}>
          <div className="text-[15px] font-semibold">{p.id}</div>
          <div className="mt-2 text-[34px] font-bold tracking-[-0.03em] tabular">AED {p.price.toLocaleString("en-US")}<span className={cn("text-[14px] font-medium", i === 1 ? "text-white/60" : "text-muted")}> a month</span></div>
          <div className="mt-4 space-y-2 text-[14px]">{[`${p.listings} live listings`, `${p.featured} featured slots`, `${p.users} agent seats`, "Lead inbox and live chat", i ? "Finance pre-approval on leads" : "Basic lead routing", i === 2 ? "API and CRM sync" : "Monthly performance report"].map((x) => <div key={x} className="flex items-center gap-2"><Icon name="check" className={cn("size-4", i === 1 ? "text-[#4fd18e]" : "text-brand-ink")} />{x}</div>)}</div>
        </div>
      ))}
      <div className="rounded-[20px] bg-surface p-6 hairline lg:col-span-3">
        <div className="mb-3 text-[15px] font-semibold">Pay as you go</div>
        <div className="grid gap-3 text-[14px] md:grid-cols-4">{[["Featured for 7 days", "AED 450"], ["Top of search, 7 days", "AED 750"], ["3D tour by Matterport", "AED 900"], ["Verified lead (finance ready)", "AED 120"]].map(([k, v]) => <div key={k} className="rounded-[12px] bg-surface-2 p-3 hairline"><div className="text-muted">{k}</div><div className="font-semibold">{v}</div></div>)}</div>
      </div>
    </div>
  );
}

/* --------------------------------- Financing -------------------------------- */

export function FinancingDesk() {
  const cases = useOS((s) => s.cases.filter((c) => c.journey === "homefin" || c.journey === "rentfin" || c.journey === "devfin"));
  const products = useOS((s) => s.products);
  const pools = useOS((s) => s.pools);
  const [tab, setTab] = useTab<"pipeline" | "products" | "banks" | "pools">("pipeline");
  const active = cases.filter((c) => c.status === "active");
  const done = cases.filter((c) => c.status === "done");
  return (
    <div>
      <ModuleHeader icon="landmark" title="Financing" kpis={[
        ["Applications open", active.length, `${active.filter((c) => c.journey === "homefin").length} home finance`], ["Arranged, this month", aedK(done.reduce((a, c) => a + (c.amount ?? 0), 0) + 148_600_000), "Ijara and musharaka"],
        ["Offers per application", "3.4", "median"], ["Consent to offer", "2.6 days", "median"],
        ["Products live", products.filter((p) => p.status === "live").length, `${products.length} in the catalogue`], ["Pools", pools.length, aedK(pools.reduce((a, p) => a + p.financed, 0))],
      ]} />
      <Tabs value={tab} onChange={setTab} tabs={[["pipeline", "Pipeline", active.length], ["products", "Products", products.length], ["banks", "Banks and routing"], ["pools", "Pools"]]} />
      {tab === "pipeline" && <FinPipeline />}
      {tab === "products" && <Products />}
      {tab === "banks" && <Banks />}
      {tab === "pools" && <Pools />}
    </div>
  );
}

function FinPipeline() {
  const cases = useOS((s) => s.cases.filter((c) => (c.journey === "homefin" || c.journey === "rentfin") && c.status === "active"));
  const people = useOS((s) => s.people);
  const steps = JOURNEYS.homefin.steps;
  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">{steps.map((s, i) => { const n = cases.filter((c) => c.journey === "homefin" && c.steps.find((x) => x.key === s.key)?.status === "active").length; return <div key={s.key} className="min-w-[132px] rounded-[14px] bg-surface p-3 hairline"><div className="text-[11px] font-semibold text-subtle">Step {i + 1}</div><div className="text-[22px] font-bold tabular">{n}</div><div className="line-clamp-2 text-[12px] text-muted">{s.label}</div></div>; })}</div>
      <DataTable head={["Reference", "Customer", "Product", "Amount", "Now with", "Updated"]} align={["l", "l", "l", "r", "l", "r"]} onRow={(i) => go("case", cases[i].id)}
        rows={cases.map((c) => {
          const step = c.steps.find((s) => s.status === "active");
          const def = JOURNEYS[c.journey].steps.find((s) => s.key === step?.key);
          const cu = people.find((p) => p.id === c.parties.customer);
          return [<span key="r" className="font-mono text-[12px]">{c.ref}</span>, <span key="c" className="flex items-center gap-2"><Avatar person={cu} size={24} />{cu?.name}</span>, JOURNEYS[c.journey].name, aedK(c.amount ?? 0), <span key="w" className="text-[13px]">{def?.label}</span>, ago(c.updatedAt)];
        })} />
    </div>
  );
}

function Products() {
  const products = useOS((s) => s.products);
  const orgs = useOS((s) => s.orgs);
  const [edit, setEdit] = React.useState<string | null>(null);
  const p = products.find((x) => x.id === edit);
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {products.map((x) => (
          <button key={x.id} type="button" onClick={() => setEdit(x.id)} className="rounded-[18px] bg-surface p-5 text-start hairline transition-shadow hover:shadow-2">
            <div className="flex items-center justify-between"><Badge tone={x.status === "live" ? "success" : x.status === "paused" ? "warning" : "neutral"} dot>{x.status}</Badge><span className="text-[12px] text-muted">{x.structure}</span></div>
            <div className="mt-3 text-[17px] font-semibold">{x.name}</div><div className="text-[13px] text-muted">{x.for}</div>
            <div className="mt-4 grid grid-cols-4 gap-2 text-[12px]">{[["From", `${x.rateFrom.toFixed(2)}%`], ["Up to", `${x.maxLtv}%`], ["DBR", `${x.maxDbr}%`], ["Years", x.tenorMax]].map(([k, v]) => <div key={k as string}><div className="text-muted">{k}</div><div className="font-semibold tabular">{v}</div></div>)}</div>
            <div className="mt-4 flex items-center gap-1.5">{x.banks.map((b) => <OrgLogo key={b} org={orgs.find((o) => o.id === b)} size={24} />)}<span className="ms-auto text-[12px] text-muted">{aedK(x.volume)} arranged</span></div>
          </button>
        ))}
      </div>
      <ProductDrawer p={p} onClose={() => setEdit(null)} />
    </>
  );
}

function ProductDrawer({ p, onClose }: { p?: FinProduct; onClose: () => void }) {
  const setProduct = useOS((s) => s.setProduct);
  const log = useOS((s) => s.log);
  const [d, setD] = React.useState<FinProduct | undefined>(p);
  React.useEffect(() => setD(p), [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p || !d) return <Drawer open={false} onOpenChange={onClose} title=""><div /></Drawer>;
  const num = (k: keyof FinProduct, label: string, step = 0.05) => <label className="block"><span className="mb-1 block text-[13px] text-muted">{label}</span><input type="number" step={step} value={d[k] as number} onChange={(e) => setD({ ...d, [k]: Number(e.target.value) })} className="h-11 w-full rounded-[12px] bg-surface px-3 text-[15px] tabular outline-none hairline" /></label>;
  return (
    <Drawer open onOpenChange={(o) => !o && onClose()} title={p.name} sub={`${p.structure} · ${p.for}`} footer={<div className="flex gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><span className="flex-1" /><Button variant="outline" onClick={() => { setProduct(p.id, { status: p.status === "live" ? "paused" : "live" }); toast(p.status === "live" ? "Product paused" : "Product live"); onClose(); }}>{p.status === "live" ? "Pause product" : "Make live"}</Button><Button onClick={() => { setProduct(p.id, d); log({ title: `${p.name} terms updated`, detail: `From ${d.rateFrom.toFixed(2)}%, up to ${d.maxLtv}% of value. Sharia board copied.`, tone: "info", actors: ["financing", "sharia", "customer"], business: "financing" }); toast.success("Terms saved", { description: "The app shows the new terms now." }); onClose(); }}>Save terms</Button></div>}>
      <div className="grid gap-3 md:grid-cols-2">{num("rateFrom", "Profit rate from, %")}{num("maxLtv", "Maximum finance, % of value", 1)}{num("maxDbr", "Maximum debt burden, % of income", 1)}{num("tenorMax", "Longest term, years", 1)}{num("feePct", "Arrangement fee, %", 0.05)}</div>
      <div className="mt-4 rounded-[14px] bg-surface-2 p-4 text-[13px] text-muted hairline">Rates follow CBUAE rules for home finance: no more than 80% of value for a first home under AED 5 million for UAE nationals, 75% for residents, and a 50% debt burden cap. The Sharia board signs off any change to the structure.</div>
    </Drawer>
  );
}

function Banks() {
  const orgs = useOS((s) => s.orgs.filter((o) => o.kind === "bank" && o.id !== "zand"));
  const ints = useOS((s) => s.integrations);
  const setIntegration = useOS((s) => s.setIntegration);
  const [rule, setRule] = React.useState<"rate" | "speed" | "fit">("fit");
  return (
    <div className="space-y-4">
      <Panel title="Routing rule" action={<span className="text-[12px] text-muted">Applies to new applications</span>}>
        <div className="grid gap-2 md:grid-cols-3">{([["fit", "Best fit", "Banks most likely to approve this profile, then by rate"], ["rate", "Lowest rate", "Every eligible bank; customers see all offers"], ["speed", "Fastest decision", "Banks with the shortest median decision first"]] as const).map(([k, t, s]) => <button key={k} type="button" onClick={() => { setRule(k); toast.success(`Routing set to ${t.toLowerCase()}`); }} className={cn("rounded-[14px] p-4 text-start hairline", rule === k ? "bg-brand-soft ring-2 ring-brand" : "bg-surface-2")}><div className="text-[14px] font-semibold">{t}</div><div className="mt-1 text-[12px] text-muted">{s}</div></button>)}</div>
      </Panel>
      <DataTable head={["Bank", "Offers, 30 days", "Win rate", "Median rate", "Median decision", "Placement fee", "Receives applications"]} align={["l", "r", "r", "r", "r", "r", "l"]}
        rows={orgs.map((b, i) => {
          const st = ints[b.id]?.status ?? (b.connected === "live" ? "live" : "sandbox");
          return [<span key="n" className="flex items-center gap-3"><OrgLogo org={b} size={30} /><span className="font-semibold">{b.short ?? b.name}</span></span>, [148, 131, 92, 77, 12][i % 5], ["34%", "31%", "19%", "16%", "Sandbox"][i % 5], ["4.29%", "4.39%", "4.49%", "4.35%", "4.59%"][i % 5], ["2.1 days", "2.4 days", "3.0 days", "2.8 days", "3.6 days"][i % 5], `${((b.revShare ?? 0.0075) * 100).toFixed(2)}%`,
            <Toggle key="t" on={st === "live"} onChange={(v) => { setIntegration(b.id, { status: v ? "live" : "off" }); toast(v ? `${b.short} receives applications again` : `${b.short} paused for new applications`, { description: "Applications already with the bank continue." }); }} />];
        })} />
    </div>
  );
}

function Pools() {
  const pools = useOS((s) => s.pools);
  const orgs = useOS((s) => s.orgs);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {pools.map((p) => (
        <Panel key={p.id} title={<span className="flex items-center gap-2">{p.name}{p.shariaApproved && <Badge tone="success" icon="scale">Sharia approved</Badge>}</span>} action={<Badge tone={p.status === "Servicing" ? "success" : p.status === "Building" ? "gold" : "info"}>{p.status}</Badge>}>
          <div className="mb-3 flex items-baseline justify-between"><span className="text-[22px] font-bold tabular">{aedK(p.financed)}</span><span className="text-[13px] text-muted">target {aedK(p.target)}</span></div>
          <Bar value={p.financed / p.target} />
          <div className="mt-3 grid grid-cols-4 gap-2 text-[12px]">{[["Structure", p.structure], ["Accounts", p.accounts.toLocaleString("en-US")], ["Average life", `${p.wal} yrs`], ["Arrears 30+", `${p.arrears}%`]].map(([k, v]) => <div key={k}><div className="text-muted">{k}</div><div className="font-semibold">{v}</div></div>)}</div>
          <div className="mt-4 space-y-1.5">{p.tranches.map((t) => <div key={t.name} className="flex items-center gap-3 rounded-[12px] bg-surface-2 px-3 py-2 text-[13px] hairline"><span className="w-20 font-semibold">{t.name}</span><OrgLogo org={orgs.find((o) => o.id === t.investorId)} size={22} /><span className="flex-1 truncate">{orgs.find((o) => o.id === t.investorId)?.short ?? "Open"}</span><span className="tabular">{aedK(t.size)}</span><span className="w-14 text-end tabular">{t.profit}%</span><StatusDot tone={t.status === "funded" ? "green" : t.status === "committed" ? "blue" : "grey"} /></div>)}</div>
        </Panel>
      ))}
    </div>
  );
}

/* ----------------------------------- Funds ----------------------------------- */

export function FundsDesk() {
  const funds = useOS((s) => s.funds);
  const orders = useOS((s) => s.orders.filter((o) => o.venue === "fund"));
  const [tab, setTab] = useTab<"funds" | "dealing" | "income">("funds");
  const aum = funds.reduce((a, f) => a + f.nav * f.units, 0);
  const pending = orders.filter((o) => o.status === "pending" || o.status === "open");
  return (
    <div>
      <ModuleHeader icon="layers" title="Property Vaults" kpis={[
        ["Assets under management", aedK(aum), `${funds.length} funds`], ["Dealing today", pending.length, aedK(pending.reduce((a, o) => a + o.amount, 0))],
        ["Unit holders", (funds.reduce((a, f) => a + Math.round(f.units / 900), 0)).toLocaleString("en-US"), "Across all funds"], ["Year to date", `${(funds.reduce((a, f) => a + f.ytd, 0) / Math.max(1, funds.length)).toFixed(1)}%`, "Average total return"],
        ["Administrator", "Apex Group", "NAV and transfer agency"], ["Next NAV", "Tomorrow, 16:00", "Daily dealing funds"],
      ]} />
      <Tabs value={tab} onChange={setTab} tabs={[["funds", "Funds", funds.length], ["dealing", "Dealing", pending.length], ["income", "Distributions"]]} />
      {tab === "funds" && <div className="grid gap-4 xl:grid-cols-2">{funds.map((f) => <FundCard key={f.id} f={f} />)}</div>}
      {tab === "dealing" && <Dealing />}
      {tab === "income" && <FundIncome />}
    </div>
  );
}

function FundCard({ f }: { f: Fund }) {
  const publish = useOS((s) => s.publishNav);
  const me = usePersona();
  const [nav, setNav] = React.useState(() => Math.round(f.nav * 1.0012 * 10000) / 10000);
  const [busy, setBusy] = React.useState(false);
  const ch = (nav / f.nav - 1) * 100;
  return (
    <Panel title={<span className="flex items-center gap-2">{f.name}<Badge tone="neutral">{f.dealing}</Badge></span>}>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{[["NAV per unit", `AED ${f.nav.toFixed(4)}`], ["As at", dateText(f.navDate)], ["Fund size", aedK(f.nav * f.units)], ["Year to date", `${f.ytd.toFixed(1)}%`]].map(([k, v]) => <div key={k}><div className="text-[12px] text-muted">{k}</div><div className="text-[16px] font-semibold tabular">{v}</div></div>)}</div>
      <div className="mt-4 rounded-[14px] bg-surface-2 p-4 hairline">
        <div className="mb-2 flex items-center gap-2 text-[13px]"><OrgLogo org={{ name: "Apex Group", logo: "apexgroup.com" }} size={22} /><span className="font-semibold">Apex proposed NAV</span><span className="ms-auto text-muted">File received 15:42</span></div>
        <div className="flex items-center gap-2">
          <input type="number" step="0.0001" value={nav} onChange={(e) => setNav(Number(e.target.value))} className="h-10 w-36 rounded-[10px] bg-surface px-3 text-[15px] tabular outline-none hairline" />
          <span className={cn("text-[13px] font-semibold tabular", Math.abs(ch) > 2 ? "text-danger" : ch >= 0 ? "text-brand-ink" : "text-danger")}>{ch >= 0 ? "+" : ""}{ch.toFixed(2)}%</span>
          <span className="flex-1" />
          <Button size="sm" loading={busy} disabled={Math.abs(ch) > 2} onClick={() => { setBusy(true); setTimeout(() => { publish(f.id, nav, me.id); setBusy(false); toast.success(`${f.short} NAV published at AED ${nav.toFixed(4)}`, { description: "Holders see the new value in the app now." }); }, 900); }}>Approve and publish</Button>
        </div>
        {Math.abs(ch) > 2 && <div className="mt-2 text-[12px] text-danger">A move over 2% needs the fund manager and the administrator to confirm the pricing first.</div>}
      </div>
      <div className="mt-4 space-y-1.5">{f.holdings.slice(0, 5).map((h) => <div key={h.name} className="flex items-center gap-3 text-[13px]"><span className="flex-1 truncate">{h.name}</span><span className="text-muted">{h.kind}</span><Bar value={h.weight / 100} className="w-24" /><span className="w-12 text-end tabular">{h.weight}%</span></div>)}</div>
    </Panel>
  );
}

function Dealing() {
  const orders = useOS((s) => s.orders.filter((o) => o.venue === "fund").slice(0, 40));
  const funds = useOS((s) => s.funds);
  const people = useOS((s) => s.people);
  const confirm = (id: string) => {
    const st = useOS.getState();
    const o = st.orders.find((x) => x.id === id)!;
    const f = funds.find((x) => x.id === o.assetId)!;
    const units = Math.round((o.amount / f.nav) * 1000) / 1000;
    useOS.setState((s) => {
      const i = s.holdings.findIndex((h) => h.personId === o.personId && h.assetId === f.id);
      const holdings = i < 0 ? [...s.holdings, { personId: o.personId, assetId: f.id, kind: "fund" as const, units, cost: o.amount }] : s.holdings.map((h, j) => (j === i ? { ...h, units: h.units + units, cost: h.cost + o.amount } : h));
      return { holdings, orders: s.orders.map((x) => (x.id === id ? { ...x, status: "settled" as const, units, price: f.nav } : x)) };
    });
    st.log({ title: `${f.short} subscription confirmed`, detail: `${units.toLocaleString("en-US")} units at AED ${f.nav.toFixed(4)}. Contract note sent.`, tone: "success", actors: ["investor", "fundadmin", "fundmgr"], business: "investment" });
    toast.success("Dealing confirmed", { description: "Units issued and the contract note is in the customer's documents." });
  };
  return (
    <DataTable head={["Order", "Investor", "Fund", "Kind", "Amount", "Placed", "Status", ""]} align={["l", "l", "l", "l", "r", "r", "l", "r"]}
      rows={orders.map((o) => {
        const p = people.find((x) => x.id === o.personId);
        return [<span key="r" className="font-mono text-[12px]">{o.ref}</span>, <span key="p" className="flex items-center gap-2"><Avatar person={p} size={24} />{p?.name}</span>, funds.find((f) => f.id === o.assetId)?.short, o.kind === "redeem" ? "Redemption" : "Subscription", aedK(o.amount), ago(o.at), <Badge key="s" tone={o.status === "settled" ? "success" : "gold"}>{o.status === "settled" ? "Units issued" : "For next NAV"}</Badge>,
          o.status === "settled" ? <span key="a" /> : <Button key="a" size="sm" onClick={() => confirm(o.id)}>Confirm</Button>];
      })} empty="No dealing instructions" />
  );
}

function FundIncome() {
  const funds = useOS((s) => s.funds);
  const log = useOS((s) => s.log);
  const [paid, setPaid] = React.useState<Record<string, boolean>>({});
  return (
    <DataTable head={["Fund", "Distribution yield", "Frequency", "Next date", "Per unit", ""]} align={["l", "r", "l", "l", "r", "r"]}
      rows={funds.map((f) => {
        const per = Math.round((f.nav * f.distYield / 100 / 4) * 10000) / 10000;
        return [<span key="n" className="font-semibold">{f.name}</span>, `${f.distYield.toFixed(1)}%`, "Quarterly", "31 Dec 2026", `AED ${per.toFixed(4)}`,
          paid[f.id] ? <Badge key="b" tone="success">Declared</Badge> : <Button key="b" size="sm" variant="outline" onClick={() => { setPaid({ ...paid, [f.id]: true }); log({ title: `${f.short} distribution declared`, detail: `AED ${per.toFixed(4)} per unit, payable 31 Dec 2026.`, tone: "success", actors: ["investor", "fundmgr", "fundadmin"], business: "investment" }); toast.success(`${f.short} distribution declared`); }}>Declare</Button>];
      })} />
  );
}

export function fundStatementPdf(f: Fund) {
  return makePdf({ file: `${f.short}-fact-sheet.pdf`, title: f.name, subtitle: "Fact sheet", meta: [["NAV", `AED ${f.nav.toFixed(4)}`], ["As at", dateText(f.navDate)]], sections: [{ kpis: [["Fund size", aedText(f.nav * f.units, 0)], ["YTD", `${f.ytd}%`], ["Distribution", `${f.distYield}%`]] }] });
}
