import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona, useRole, canAct } from "@/os/store";
import { aed, ago, cn, date, dateTime, num, sum } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, Card, CardHeader, Empty, Field, Input, KV, OrgLogo, PageHeader, Photo, Progress, Section, Segmented, Select, Sheet } from "@/ui/kit";
import { CaseCard, MoneyLine } from "@/ui/domain";
import { JOURNEYS } from "@/os/journeys";
import type { ScreenProps } from "../shared";
import { useMyCases, useHoldings, ServiceTile } from "./home";

/* ---------------------------------- Wallet --------------------------------- */

export function Wallet() {
  const me = usePersona();
  const balance = useOS((s) => s.wallets[me.id] ?? 0);
  const ledger = useOS((s) => s.ledger.filter((l) => l.from === `${me.name} wallet` || l.to === `${me.name} wallet`));
  const topUp = useOS((s) => s.topUp);
  const withdraw = useOS((s) => s.withdraw);
  const [sheet, setSheet] = React.useState<null | "add" | "out">(null);
  const [amount, setAmount] = React.useState("10000");
  const [rail, setRail] = React.useState<"Aani" | "Card" | "Bank transfer">("Aani");
  const overseas = me.residency === "overseas";
  return (
    <div>
      <PageHeader title="Wallet" sub="Your AED balance, held for you at Zand in a segregated client money account." />
      <div className="grid gap-5 lg:grid-cols-[420px_1fr]">
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-[26px] bg-deep p-6 text-white shadow-3">
            <div className="aurora opacity-50" />
            <div className="relative">
              <div className="flex items-center justify-between"><span className="text-[13px] font-medium text-white/60">Available</span><span className="text-[12px] font-semibold text-[#ead567]">AED</span></div>
              <div className="mt-2 text-[40px] font-bold tabular tracking-[-0.035em]">{aed(balance, { decimals: true }).replace("AED ", "")}</div>
              <div className="mt-6 flex items-center justify-between text-[12.5px] text-white/60"><span>{me.name}</span><span>IBAN AE07 0860 0000 0{String(me.id.length * 9137).padStart(4, "0")} 4812</span></div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button size="lg" icon="plus" onClick={() => setSheet("add")}>Add money</Button>
            <Button size="lg" variant="outline" icon="arrow-up-right" onClick={() => setSheet("out")}>Withdraw</Button>
          </div>
          <Card className="p-4 text-[12.5px] leading-relaxed text-muted">
            <div className="mb-2 flex items-center gap-2"><OrgLogo org={useOS.getState().orgs.find((o) => o.id === "zand")} size={26} /><b className="text-foreground">Protected client money</b></div>
            Balances are kept apart from Amlak's own funds and reconciled every day against the bank statement.
          </Card>
        </div>
        <Card>
          <CardHeader icon="history" title="Activity" sub="Every movement, from the platform ledger" />
          {ledger.length ? (
            <div className="divide-y divide-[var(--border)]">
              {ledger.map((l) => {
                const inflow = l.to === `${me.name} wallet`;
                return (
                  <div key={l.id} className="flex items-center gap-3 px-5 py-3">
                    <span className={cn("grid size-10 place-items-center rounded-full", inflow ? "bg-success-soft text-success" : "bg-surface-3 text-muted")}><Icon name={inflow ? "arrow-down-left" : "arrow-up-right"} className="size-[18px]" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{l.memo}</span><span className="block text-[12px] text-muted">{l.rail} · {dateTime(l.at)}{l.status === "pending" ? " · pending" : ""}</span></span>
                    <span className={cn("text-[14.5px] font-semibold tabular", inflow && "text-success")}>{inflow ? "+" : "-"}{aed(l.amount, { decimals: true })}</span>
                  </div>
                );
              })}
            </div>
          ) : <Empty icon="history" title="No activity yet" />}
        </Card>
      </div>
      <Sheet open={sheet === "add"} onOpenChange={(o) => !o && setSheet(null)} title="Add money" footer={<Button full size="lg" icon={rail === "Card" ? "credit-card" : "zap"} onClick={() => { topUp(me.id, parseFloat(amount) || 0, rail, rail === "Aani" ? "Top-up by Aani" : rail === "Card" ? "Top-up by Apple Pay" : "Bank transfer received"); setSheet(null); toast.success(`${aed(parseFloat(amount) || 0)} added`, { description: rail === "Aani" ? "Settled in seconds through Aani." : "Credited to your wallet." }); }}>Add {aed(parseFloat(amount) || 0)}</Button>}>
        <Field label="Amount (AED)"><Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} /></Field>
        <div className="mt-4 space-y-2">
          {([["Aani", "zap", "Instant from any UAE bank", "Free, settles in seconds"], ["Card", "credit-card", "Apple Pay or card", "Checkout.com, 3-D Secure"], ["Bank transfer", "landmark", overseas ? "International transfer in AED or USD" : "Transfer quoting your reference", "One working day"]] as const).map(([v, i, t, d]) => (
            <button key={v} type="button" onClick={() => setRail(v)} className={cn("flex w-full items-center gap-3 rounded-[16px] p-3.5 text-left transition", rail === v ? "bg-brand-soft ring-2 ring-brand" : "bg-surface hairline")}>
              <span className="grid size-10 place-items-center rounded-[12px] bg-surface hairline"><Icon name={i} className="size-5" /></span>
              <span><span className="block text-[14.5px] font-semibold">{t}</span><span className="block text-[12.5px] text-muted">{d}</span></span>
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={sheet === "out"} onOpenChange={(o) => !o && setSheet(null)} title="Withdraw" sub="To your registered bank account" footer={<Button full size="lg" icon="arrow-up-right" disabled={(parseFloat(amount) || 0) > balance} onClick={() => { withdraw(me.id, parseFloat(amount) || 0); setSheet(null); toast.success("Withdrawal sent", { description: "Paid by Aani to your registered account." }); }}>Withdraw {aed(parseFloat(amount) || 0)}</Button>}>
        <Field label="Amount (AED)" hint={`Available ${aed(balance)}. Withdrawals above AED 250,000 or to a new account need a second check.`}><Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} /></Field>
      </Sheet>
    </div>
  );
}

/* --------------------------------- Journeys -------------------------------- */

export function Journeys() {
  const cases = useMyCases();
  const role = useRole();
  const people = useOS((s) => s.people);
  const [tab, setTab] = React.useState<"active" | "done">("active");
  const list = cases.filter((c) => (tab === "active" ? c.status === "active" : c.status === "done"));
  const mine = list.filter((c) => canAct(role, c, people));
  return (
    <div>
      <PageHeader title="My journeys" sub="Every deal you are part of, and the step it is on." />
      <Segmented value={tab} onChange={setTab} className="mb-5" options={[{ value: "active", label: "In progress", count: cases.filter((c) => c.status === "active").length }, { value: "done", label: "Complete", count: cases.filter((c) => c.status === "done").length }]} />
      {mine.length > 0 && tab === "active" && <Section title="Waiting for you" className="mt-0"><div className="grid gap-3 md:grid-cols-2">{mine.map((c) => <CaseCard key={c.id} c={c} />)}</div></Section>}
      <Section title={tab === "active" ? "With others" : "Done"} className={mine.length && tab === "active" ? "" : "mt-0"}>
        {list.filter((c) => !mine.includes(c)).length ? <div className="grid gap-3 md:grid-cols-2">{list.filter((c) => !mine.includes(c)).map((c) => <CaseCard key={c.id} c={c} />)}</div> : <Card><Empty icon="route" title="Nothing here" /></Card>}
      </Section>
    </div>
  );
}

/* ---------------------------------- Profile -------------------------------- */

export function Profile({ param }: ScreenProps) {
  const me = usePersona();
  const consents = useOS((s) => s.consents.filter((c) => c.personId === me.id));
  const orgs = useOS((s) => s.orgs);
  const setConsent = useOS((s) => s.setConsent);
  const [tab, setTab] = React.useState<"identity" | "consents" | "docs">(param === "docs" ? "docs" : "consents");
  return (
    <div>
      <PageHeader title="Identity and data" sub="Verified once, reused with your consent, and recorded each time it is used." />
      <Segmented value={tab} onChange={setTab} className="mb-5" options={[{ value: "consents", label: "Consents", count: consents.filter((c) => c.status === "active").length }, { value: "identity", label: "Identity" }, { value: "docs", label: "Documents" }]} />
      {tab === "identity" && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-center gap-4"><Avatar person={me} size={64} /><div><div className="flex items-center gap-1.5 text-[19px] font-semibold">{me.name}<Icon name="badge-check" className="size-5 text-brand-ink" /></div><div className="text-[13px] text-muted">{me.email}</div></div></div>
            <KV className="mt-4" rows={[["Verified with", me.uaePass ? "UAE Pass, high assurance" : "Passport and face check (uqudo)"], ["Residency", me.residency === "overseas" ? `Overseas, ${me.city}` : "UAE resident"], ["Nationality", me.nationality ?? ""], ["Screening", "Clear, rescreened daily"], ["Member since", date(me.joined)]]} />
          </Card>
          <Card className="p-5">
            <div className="text-[15px] font-semibold">One identity, every service</div>
            <p className="mt-1 text-[13px] text-muted">Banks, agents, the issuer and DLD rely on the same verified identity. Nobody asks you for your Emirates ID twice.</p>
            <div className="mt-4 flex flex-wrap gap-2">{["uaepass", "dib", "ei", "ctrlalt", "dld", "salama"].map((id) => <OrgLogo key={id} org={orgs.find((o) => o.id === id)} size={36} />)}</div>
          </Card>
        </div>
      )}
      {tab === "consents" && (
        <Card className="divide-y divide-[var(--border)]">
          {consents.map((c) => {
            const org = orgs.find((o) => o.id === c.orgId);
            return (
              <div key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <OrgLogo org={org} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[14.5px] font-semibold">{org?.short}{c.proof && <Badge tone="brand" icon="eye-off">Proof only</Badge>}</div>
                  <div className="text-[12.5px] text-muted">{c.purpose}</div>
                  <div className="text-[12px] text-subtle">{c.data} · granted {ago(c.grantedAt)} · until {date(c.expiresAt)}</div>
                </div>
                {c.status === "active" ? <Button size="sm" variant="outline" onClick={() => { setConsent(c.id, "revoked"); toast(`Consent withdrawn from ${org?.short}`); }}>Withdraw</Button> : <Badge tone={c.status === "used" ? "neutral" : "danger"}>{c.status === "used" ? "Used once" : "Withdrawn"}</Badge>}
              </div>
            );
          })}
          {!consents.length && <Empty icon="shield-check" title="No data shared" />}
        </Card>
      )}
      {tab === "docs" && (
        <Card className="divide-y divide-[var(--border)]">
          {["Emirates ID, verified through UAE Pass", "Salary band proof, Bayzat", "Form F (MOU), Park Heights 2", "Indicative finance offers, 4 banks", "Portfolio statement, November", "Tax residency self-certification"].map((d) => (
            <div key={d} className="flex items-center gap-3 px-5 py-3.5"><span className="grid size-9 place-items-center rounded-[10px] bg-surface-3"><Icon name="file-check" className="size-4 text-muted" /></span><span className="min-w-0 flex-1 truncate text-[14px] font-medium">{d}</span><Button size="sm" variant="ghost" icon="download" onClick={() => toast("Download prepared")}>PDF</Button></div>
          ))}
        </Card>
      )}
    </div>
  );
}

/* ---------------------------------- Tenant --------------------------------- */

export function MyHome() {
  const me = usePersona();
  const cases = useMyCases();
  const rent = cases.find((c) => c.journey === "rent");
  const plan = cases.find((c) => c.journey === "rentfin");
  const p = useOS((s) => s.properties.find((x) => x.id === rent?.propertyId));
  const tickets = useOS((s) => s.tickets.filter((t) => t.personId === me.id));
  const addTicket = useOS((s) => s.addTicket);
  const [req, setReq] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [cat, setCat] = React.useState("AC");
  const monthly = Math.round(((rent?.amount ?? 82000) * 1.049) / 12);
  const months = Array.from({ length: 12 }, (_, i) => new Date(new Date().getFullYear(), new Date().getMonth() + 1 + i, 1));
  if (!rent || !p) return <Empty icon="key-round" title="No home yet" text="Find a verified rental and apply in minutes." action={<Button onClick={() => go("c.explore", undefined, { purpose: "rent" })}>Explore rentals</Button>} />;
  return (
    <div>
      <PageHeader title="My home" sub={`${p.title}, ${p.community}`} />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <Photo k={p.images[1]} className="h-48" w={1200} overlay><div className="absolute bottom-4 left-5 text-white"><div className="text-[13px] text-white/70">Lease from 1 {new Date(Date.now() + 864e5 * 10).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</div><div className="text-[20px] font-bold">{aed(rent.amount ?? 0)} a year</div></div></Photo>
            <div className="grid gap-3 p-5 sm:grid-cols-3">
              {[rent, plan].filter(Boolean).map((c) => <button key={c!.id} type="button" onClick={() => go("case", c!.id)} className="rounded-[14px] bg-surface-2 p-3 text-left hairline hover:bg-surface-3"><div className="text-[12px] text-muted">{JOURNEYS[c!.journey].name}</div><div className="mt-0.5 text-[13.5px] font-semibold">{c!.status === "done" ? "Complete" : JOURNEYS[c!.journey].steps[c!.steps.findIndex((s) => s.status === "active")]?.label}</div></button>)}
              <div className="rounded-[14px] bg-surface-2 p-3 hairline"><div className="text-[12px] text-muted">Ejari</div><div className="mt-0.5 text-[13.5px] font-semibold">{rent.steps.find((s) => s.key === "ejari")?.status === "done" ? "Registered" : "After signing"}</div></div>
            </div>
          </Card>
          <Card>
            <CardHeader icon="calendar-check" title="Payment plan" sub="Monthly Ijara plan with Dubai Islamic Bank" action={<Badge tone="brand">{aed(monthly)} a month</Badge>} />
            <div className="grid grid-cols-3 gap-2 px-5 pb-5 sm:grid-cols-6">
              {months.map((m, i) => <div key={i} className={cn("rounded-[12px] p-2.5 text-center hairline", i === 0 ? "bg-gold-soft" : "bg-surface")}><div className="text-[11px] font-semibold uppercase text-muted">{m.toLocaleDateString("en-GB", { month: "short" })}</div><div className="text-[12.5px] font-semibold tabular">{aed(monthly, { compact: true })}</div></div>)}
            </div>
          </Card>
          <Card>
            <CardHeader icon="wrench" title="Maintenance" sub="Requests go to the property manager and are tracked to completion" action={<Button size="sm" icon="plus" onClick={() => setReq(true)}>New request</Button>} />
            <div className="divide-y divide-[var(--border)]">
              {tickets.length ? tickets.map((t) => <div key={t.id} className="flex items-center gap-3 px-5 py-3"><Icon name="wrench" className="size-4 text-muted" /><span className="min-w-0 flex-1 text-[14px] font-medium">{t.title}</span><Badge tone={t.status === "done" ? "success" : t.status === "scheduled" ? "info" : "warning"}>{t.status}</Badge></div>) : <div className="px-5 pb-5 text-[13px] text-muted">No requests. Report an issue and choose a visit slot.</div>}
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="p-5">
            <div className="text-[13px] font-semibold text-muted">Credit profile from rent</div>
            <div className="mt-1 text-[24px] font-bold">Building</div>
            <Progress value={18} className="mt-3" />
            <p className="mt-2 text-[12.5px] text-muted">Twelve on-time payments give you a rent record you can share with a bank when you buy. Shared only with your consent.</p>
          </Card>
          <ServiceTile orgId="eand" title="Home internet" text="Installed on moving day by e&." action="Book installation" onClick={() => { const c = cases.find((x) => x.journey === "movein"); if (c) go("case", c.id); }} />
          <ServiceTile orgId="dewa" title="DEWA" text="Moved to your name with the Ejari number." />
          <ServiceTile orgId="orient" title="Contents takaful" text="Cover your belongings from AED 35 a month." />
        </div>
      </div>
      <Sheet open={req} onOpenChange={setReq} title="Report an issue" footer={<Button full size="lg" disabled={!title} onClick={() => { addTicket({ propertyId: p.id, personId: me.id, title, category: cat }); setReq(false); setTitle(""); toast.success("Request sent to the property manager"); }}>Send request</Button>}>
        <Field label="What needs fixing?"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example, kitchen tap is leaking" /></Field>
        <Field label="Category" className="mt-3"><Select value={cat} onChange={(e) => setCat(e.target.value)}>{["AC", "Plumbing", "Electrical", "Handyman", "Pest control", "Access"].map((c) => <option key={c}>{c}</option>)}</Select></Field>
      </Sheet>
    </div>
  );
}

/* ---------------------------------- Owner ---------------------------------- */

export function MyProperties({ param }: ScreenProps) {
  const me = usePersona();
  const properties = useOS((s) => s.properties.filter((p) => p.ownerId === me.id));
  const tenancies = useOS((s) => s.tenancies.filter((t) => t.landlordId === me.id));
  const cases = useMyCases();
  const listings = useOS((s) => s.listings);
  const createCase = useOS((s) => s.createCase);
  const addListing = useOS((s) => s.addListing);
  const [sel, setSel] = React.useState(param ?? properties[0]?.id);
  const [sheet, setSheet] = React.useState<null | "list" | "tokenize">(null);
  const [purpose, setPurpose] = React.useState<"sale" | "rent">("rent");
  const [share, setShare] = React.useState(60);
  const p = properties.find((x) => x.id === sel) ?? properties[0];
  if (!p) return <Empty title="No properties yet" />;
  const t = tenancies.find((x) => x.propertyId === p.id);
  const pc = cases.filter((c) => c.propertyId === p.id);
  const pl = listings.filter((l) => l.propertyId === p.id && l.status === "live");
  return (
    <div>
      <PageHeader title="My properties" sub="Rent, sell or tokenize, with every step and payment in one record." actions={<Button icon="plus" variant="secondary" onClick={() => toast("Add a property", { description: "Enter the title deed number; Amlak OS reads the record from Dubai REST." })}>Add a property</Button>} />
      <div className="-mx-4 mb-5 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-none md:mx-0 md:px-0">
        {properties.map((x) => (
          <button key={x.id} type="button" onClick={() => setSel(x.id)} className={cn("flex w-[240px] shrink-0 items-center gap-3 rounded-[16px] p-2 text-left transition", x.id === p.id ? "bg-surface shadow-2 ring-2 ring-brand" : "bg-surface hairline")}>
            <Photo k={x.images[0]} className="size-14 shrink-0 rounded-[12px]" w={200} />
            <span className="min-w-0"><span className="block truncate text-[13.5px] font-semibold">{x.building}</span><span className="block text-[12px] text-muted">{x.beds} bed · {x.community}</span></span>
          </button>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="grid md:grid-cols-[260px_1fr]">
              <Photo k={p.images[0]} className="aspect-[4/3] md:aspect-auto md:h-full" w={600} />
              <div className="p-5">
                <div className="text-[12.5px] font-semibold text-muted">{p.community}</div>
                <div className="text-[20px] font-bold tracking-[-0.02em]">{p.title}</div>
                <KV className="mt-2" rows={[["Title deed", p.titleDeed], ["Market value", aed(p.value)], ["Service charge", `AED ${num(Math.round(p.serviceCharge * p.area))} a year (Mollak)`], ["Status", t ? `Rented to ${t.plan === "Monthly" ? "a monthly-plan tenant" : "a tenant"} until ${date(t.end)}` : pl.length ? `Listed for ${pl[0].purpose}` : "Vacant"]]} />
              </div>
            </div>
          </Card>
          {pc.length > 0 && <Section title="Journeys on this home" className="mt-0"><div className="grid gap-3 md:grid-cols-2">{pc.map((c) => <CaseCard key={c.id} c={c} />)}</div></Section>}
          {t && (
            <Card>
              <CardHeader icon="key-round" title="Tenancy" sub={`Ejari ${t.ejari}`} action={<Badge tone={t.status === "renewal" ? "warning" : "success"}>{t.status === "renewal" ? "Renewal due" : "Active"}</Badge>} />
              <div className="px-5 pb-5">
                <MoneyLine label="Annual rent" value={aed(t.rent)} />
                <MoneyLine label="Collected so far" value={aed(t.paid)} />
                <MoneyLine label="Payment" value={t.plan} />
                <Progress value={(t.paid / t.rent) * 100} className="mt-2" />
              </div>
            </Card>
          )}
        </div>
        <div className="space-y-3">
          <Card className="p-5">
            <div className="text-[15px] font-semibold">What would you like to do?</div>
            <div className="mt-3 grid gap-2">
              <Button full variant="outline" icon="key-round" onClick={() => { setPurpose("rent"); setSheet("list"); }}>List for rent</Button>
              <Button full variant="outline" icon="house" onClick={() => { setPurpose("sale"); setSheet("list"); }}>List for sale</Button>
              <Button full variant="gold" icon="coins" onClick={() => setSheet("tokenize")}>Tokenize part of it</Button>
            </div>
          </Card>
          <Card className="p-4 text-[12.5px] text-muted"><b className="text-foreground">Rent guarantee.</b> With a monthly-plan tenant, Dubai Islamic Bank pays you the full year upfront.</Card>
        </div>
      </div>
      <Sheet open={sheet === "list"} onOpenChange={(o) => !o && setSheet(null)} title={purpose === "rent" ? "List for rent" : "List for sale"} sub={p.title} footer={<Button full size="lg" icon="send" onClick={() => {
        addListing({ propertyId: p.id, purpose, price: purpose === "rent" ? p.rent : p.value, agentId: "p_zainab", agencyId: "hnh", permit: `71${Date.now() % 100000000}` });
        setSheet(null); toast.success("Sent to haus & haus", { description: "Zainab Malik prepares the permit and photos. Amlak OS checks licence, permit and title before it goes live." });
      }}>Appoint haus & haus</Button>}>
        <p className="text-[13.5px] text-muted">Choose an agency. They apply for the Trakheesi permit under your Form A, shoot the photos and publish on Amlak and other portals.</p>
        <Card className="mt-4 flex items-center gap-3 p-4"><OrgLogo org={useOS.getState().orgs.find((o) => o.id === "hnh")} size={40} /><div className="min-w-0 flex-1"><div className="text-[14.5px] font-semibold">haus & haus</div><div className="text-[12.5px] text-muted">Median {purpose === "rent" ? "21 days to let" : "64 days to sell"} in {p.community}</div></div><Badge tone="brand">Suggested</Badge></Card>
        <Card className="mt-3 p-4"><MoneyLine label={purpose === "rent" ? "Suggested rent" : "Suggested price"} value={aed(purpose === "rent" ? p.rent : p.value)} sub="Property Monitor estimate" /></Card>
      </Sheet>
      <Sheet open={sheet === "tokenize"} onOpenChange={(o) => !o && setSheet(null)} title="Tokenize part of this home" sub={p.title} footer={<Button full size="lg" variant="gold" icon="coins" onClick={() => {
        const c = createCase("tokenize", p.title, { landlord: me.id, valuer: "valustrat", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: p.id, amount: Math.round(p.value * share / 100) });
        setSheet(null); toast.success("Submitted for tokenization", { description: "Amlak OS verifies you and your title, then ValuStrat values the home." }); go("case", c.id);
      }}>Submit for review</Button>}>
        <Field label={`Share to sell: ${share}%`} hint={`You keep ${100 - share}%. You receive about ${aed(Math.round(p.value * share / 100 * 0.97))} after fees when the offer closes.`}>
          <input type="range" min={20} max={100} step={5} value={share} onChange={(e) => setShare(Number(e.target.value))} className="w-full accent-[var(--brand)]" />
        </Field>
        <Card className="mt-4 p-4">
          <div className="text-[13px] font-semibold">The journey</div>
          <ol className="mt-2 space-y-1.5 text-[13px] text-muted">{JOURNEYS.tokenize.steps.map((s, i) => <li key={s.key}>{i + 1}. {s.label}</li>)}</ol>
        </Card>
      </Sheet>
    </div>
  );
}

export function useHoldingsFor(id: string) { return useHoldings(id); }
