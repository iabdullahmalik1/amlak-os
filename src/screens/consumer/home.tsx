import * as React from "react";
import { useOS, usePersona, useRole, canAct } from "@/os/store";
import { aed, ago, cn, greeting, num, pct, sum } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Badge, Button, Card, CardHeader, LinkBtn, OrgLogo, Photo, Progress, Section, Sparkline } from "@/ui/kit";
import { CaseCard, ListingCard, TokenCard } from "@/ui/domain";
import { JOURNEYS } from "@/os/journeys";
import type { ScreenProps } from "../shared";

export function useMyCases() {
  const me = usePersona();
  const cases = useOS((s) => s.cases);
  return React.useMemo(() => cases.filter((c) => c.parties.customer === me.id || c.parties.landlord === me.id), [cases, me.id]);
}

export function useHoldings(personId: string) {
  const holdings = useOS((s) => s.holdings);
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  return React.useMemo(() => holdings.filter((h) => h.personId === personId && h.units > 0).map((h) => {
    const t = tokens.find((x) => x.id === h.assetId);
    const f = funds.find((x) => x.id === h.assetId);
    const price = t ? (t.status === "Live" ? t.lastPrice : t.price) : f?.nav ?? 0;
    const value = h.units * price;
    return { ...h, token: t, fund: f, price, value, gain: value - h.cost, name: t?.name ?? f?.name ?? h.assetId, symbol: t?.symbol ?? f?.short ?? "" };
  }), [holdings, tokens, funds, personId]);
}

export function ConsumerHome(props: ScreenProps) {
  const role = useRole();
  if (role.key === "tenant") return <TenantHome />;
  if (role.key === "landlord") return <OwnerHome />;
  if (role.key === "investor" || role.key === "overseas") return <InvestorHome />;
  return <BuyerHome {...props} />;
}

function Greeting({ sub }: { sub: string }) {
  const me = usePersona();
  return (
    <div className="mb-5">
      <div className="text-[13.5px] font-medium text-muted">{new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</div>
      <h1 className="text-[30px] font-bold tracking-[-0.03em] md:text-[34px]">{greeting(me.name)}</h1>
      <p className="mt-1 text-[14.5px] text-muted">{sub}</p>
    </div>
  );
}

/* ---------------------------------- Buyer --------------------------------- */

function BuyerHome(_: ScreenProps) {
  const me = usePersona();
  const role = useRole();
  const people = useOS((s) => s.people);
  const cases = useMyCases();
  const listings = useOS((s) => s.listings);
  const properties = useOS((s) => s.properties);
  const saved = useOS((s) => s.saved[me.id] ?? []);
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Offer open"));
  const buy = cases.find((c) => c.journey === "buy" && c.status === "active");
  const fin = cases.find((c) => c.journey === "homefin" && c.status === "active");
  const p = properties.find((x) => x.id === buy?.propertyId);
  const offers = fin?.finance?.offers.filter((o) => o.status === "offered") ?? [];
  const best = [...offers].sort((a, b) => a.monthly - b.monthly)[0];
  const orgs = useOS((s) => s.orgs);
  const myTasks = cases.filter((c) => c.status === "active" && canAct(role, c, people));
  const wallet = useOS((s) => s.wallets[me.id] ?? 0);
  const steps = [...(buy?.steps ?? []), ...(fin?.steps ?? [])];
  const doneN = steps.filter((s) => s.status === "done").length;

  return (
    <div>
      <Greeting sub={myTasks.length ? `You have ${myTasks.length} step${myTasks.length > 1 ? "s" : ""} to take on your home.` : "Everything on your home is moving."} />

      {buy && p && (
        <Card className="overflow-hidden">
          <div className="grid md:grid-cols-[1.1fr_1fr]">
            <Photo k={p.images[0]} className="aspect-[16/10] md:aspect-auto md:min-h-[300px]" w={1000} overlay>
              <div className="absolute left-4 top-4 flex gap-1.5"><Badge tone="dark" icon="house">Your next home</Badge></div>
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white/70">{p.community}</div>
                <div className="text-[22px] font-bold tracking-[-0.02em]">{p.title}</div>
                <div className="mt-0.5 text-[14px] text-white/80">{aed(buy.amount ?? p.value)} · {p.beds} bed · {num(p.area)} sq ft</div>
              </div>
            </Photo>
            <div className="flex flex-col p-5">
              <div className="flex items-center justify-between"><span className="text-[13px] font-semibold text-muted">Purchase and finance</span><span className="text-[13px] font-semibold tabular">{doneN} of {steps.length} steps</span></div>
              <Progress value={(doneN / Math.max(1, steps.length)) * 100} className="mt-2" />
              <div className="mt-4 space-y-2.5">
                {[buy, fin].filter(Boolean).map((c) => {
                  const i = c!.steps.findIndex((s) => s.status === "active");
                  const st = JOURNEYS[c!.journey].steps[i];
                  const mine = canAct(role, c!, people);
                  return (
                    <button key={c!.id} type="button" onClick={() => go("case", c!.id)} className={cn("flex w-full items-center gap-3 rounded-[14px] p-3 text-left transition", mine ? "bg-gold-soft ring-1 ring-[color-mix(in_oklab,var(--amlak-gold)_40%,transparent)]" : "bg-surface-2 hairline hover:bg-surface-3")}>
                      <span className="grid size-9 place-items-center rounded-[11px] bg-surface hairline"><Icon name={JOURNEYS[c!.journey].icon} className="size-[18px] text-brand-ink" /></span>
                      <span className="min-w-0 flex-1"><span className="block text-[12px] font-medium text-muted">{JOURNEYS[c!.journey].name}</span><span className="block truncate text-[14px] font-semibold">{st?.label}</span></span>
                      {mine ? <Badge tone="gold">Your step</Badge> : <Icon name="chevron-right" className="size-4 text-subtle" />}
                    </button>
                  );
                })}
              </div>
              {best && (
                <div className="mt-auto pt-4">
                  <div className="rounded-[16px] bg-deep p-4 text-white">
                    <div className="flex items-center justify-between text-[12.5px] text-white/60"><span>{offers.length} offers ready</span><span>lowest monthly</span></div>
                    <div className="mt-1 flex items-end justify-between gap-3">
                      <div className="flex items-center gap-2.5"><OrgLogo org={orgs.find((o) => o.id === best.bankId)} size={32} /><span className="text-[14px] font-semibold">{orgs.find((o) => o.id === best.bankId)?.short}<span className="block text-[12px] font-normal text-white/60">{best.rate.toFixed(2)}% fixed {best.fixedYears} years</span></span></div>
                      <span className="text-[22px] font-bold tabular text-[#ead567]">{aed(best.monthly)}</span>
                    </div>
                    <Button variant="gold" full className="mt-3" onClick={() => go("case", fin!.id)} iconRight="arrow-right">Compare and choose</Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-muted"><Icon name="shield-check" className="size-4 text-brand-ink" /> Verified budget</div>
          <div className="mt-2 text-[24px] font-bold tabular tracking-[-0.02em]">{aed(2400000)}</div>
          <p className="mt-1 text-[12.5px] text-muted">Proven once through Open Finance with Lean. Agents see the proof, never your statements.</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-muted"><Icon name="calculator" className="size-4 text-brand-ink" /> What you can finance</div>
          <div className="mt-2 text-[24px] font-bold tabular tracking-[-0.02em]">{aed(1880000)}</div>
          <p className="mt-1 text-[12.5px] text-muted">80% of the price as a resident first-time buyer, within half your income for all instalments.</p>
        </Card>
        <Card className="p-4" onClick={() => go("c.wallet")}>
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-muted"><Icon name="wallet" className="size-4 text-brand-ink" /> Wallet</div>
          <div className="mt-2 text-[24px] font-bold tabular tracking-[-0.02em]">{aed(wallet)}</div>
          <p className="mt-1 text-[12.5px] text-muted">Held for you at Zand in a client money account. Instant top-ups with Aani.</p>
        </Card>
      </div>

      <Section title="Saved homes" action={<LinkBtn onClick={() => go("c.explore")}>Explore</LinkBtn>}>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 scrollbar-none md:mx-0 md:grid md:grid-cols-3 md:px-0">
          {saved.map((id) => listings.find((l) => l.id === id)).filter(Boolean).map((l) => (
            <div key={l!.id} className="w-[78%] shrink-0 snap-start md:w-auto"><ListingCard listing={l!} property={properties.find((x) => x.id === l!.propertyId)!} onOpen={() => go("c.property", l!.id)} /></div>
          ))}
        </div>
      </Section>

      <Section title="When you move in" sub="Booked once, with your consent, from the same app">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { org: "dewa", t: "DEWA moved to your name", d: "Activated with your Ejari or title number." },
            { org: "eand", t: "Home internet on day one", d: "e& installs on the day you choose." },
            { org: "salama", t: "Home takaful", d: "Property and contents cover from Salama." },
          ].map((x) => <ServiceTile key={x.org} orgId={x.org} title={x.t} text={x.d} />)}
        </div>
      </Section>

      <Section title="Own a share of a home" sub="DLD-registered property tokens from AED 2,000, for residents with Emirates ID" action={<LinkBtn onClick={() => go("c.invest")}>All offers</LinkBtn>}>
        <div className="grid gap-3 md:grid-cols-2">{tokens.slice(0, 2).map((t) => <TokenCard key={t.id} t={t} onOpen={() => go("c.asset", t.id)} />)}</div>
      </Section>

      <MarketFacts />
    </div>
  );
}

export function ServiceTile({ orgId, title, text, action, onClick }: { orgId: string; title: string; text: string; action?: string; onClick?: () => void }) {
  const org = useOS((s) => s.orgs.find((o) => o.id === orgId));
  return (
    <Card className="p-4" onClick={onClick}>
      <OrgLogo org={org} size={38} />
      <div className="mt-3 text-[14.5px] font-semibold">{title}</div>
      <p className="mt-0.5 text-[12.5px] text-muted">{text}</p>
      {action && <div className="mt-3 text-[13px] font-semibold text-brand-ink">{action}</div>}
    </Card>
  );
}

export function MarketFacts() {
  return (
    <Section title="Dubai in 2025" sub="Dubai Land Department, Annual Data Review 2025">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["AED 917B", "Real estate transactions"], ["270,328", "Transactions registered"], ["193,100", "Property investors"], ["1.38M", "Tenancy contracts in Ejari"]].map(([v, l]) => (
          <Card key={l} className="p-4"><div className="text-[22px] font-bold tracking-[-0.02em] tabular">{v}</div><div className="mt-0.5 text-[12.5px] text-muted">{l}</div></Card>
        ))}
      </div>
    </Section>
  );
}

/* ---------------------------------- Tenant -------------------------------- */

function TenantHome() {
  const me = usePersona();
  const cases = useMyCases();
  const role = useRole();
  const people = useOS((s) => s.people);
  const listings = useOS((s) => s.listings);
  const properties = useOS((s) => s.properties);
  const rent = cases.find((c) => c.journey === "rent");
  const plan = cases.find((c) => c.journey === "rentfin");
  const movein = cases.find((c) => c.journey === "movein");
  const p = properties.find((x) => x.id === rent?.propertyId);
  const tasks = cases.filter((c) => c.status === "active" && canAct(role, c, people));
  const monthly = Math.round(((rent?.amount ?? 82000) * 1.049) / 12);
  return (
    <div>
      <Greeting sub={tasks.length ? `${tasks.length} step${tasks.length > 1 ? "s" : ""} left before you get your keys.` : "Your new home is on its way."} />
      {p && rent && (
        <Card className="overflow-hidden">
          <div className="grid md:grid-cols-[1fr_1fr]">
            <Photo k={p.images[0]} className="aspect-[16/10] md:aspect-auto md:min-h-[280px]" w={900} overlay>
              <div className="absolute bottom-4 left-4 text-white"><div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white/70">{p.community}</div><div className="text-[21px] font-bold">{p.title}</div><div className="text-[13.5px] text-white/80">{aed(rent.amount ?? 0)} a year</div></div>
            </Photo>
            <div className="p-5">
              <div className="text-[13px] font-semibold text-muted">Your move</div>
              <div className="mt-3 space-y-2.5">
                {[rent, plan, movein].filter(Boolean).map((c) => <MiniStep key={c!.id} caseId={c!.id} />)}
              </div>
              <div className="mt-4 rounded-[16px] bg-brand-soft p-4">
                <div className="text-[12.5px] font-semibold text-brand-ink">Monthly rent instead of cheques</div>
                <div className="mt-1 flex items-end justify-between"><span className="text-[26px] font-bold tabular tracking-[-0.02em]">{aed(monthly)}<span className="text-[13px] font-medium text-muted"> a month</span></span><Badge tone="brand">Ijara plan</Badge></div>
                <p className="mt-1 text-[12.5px] text-muted">Dubai Islamic Bank pays your landlord for the year. You pay monthly. On-time payments build your credit profile.</p>
              </div>
            </div>
          </div>
        </Card>
      )}
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <ServiceTile orgId="bayzat" title="Salary proof through your employer" text="Your payroll confirms a salary band. Payslips stay private." />
        <ServiceTile orgId="eand" title="Internet on moving day" text="e& connects your home on the day you choose." action="Choose a slot" onClick={() => movein && go("case", movein.id)} />
        <ServiceTile orgId="dewa" title="DEWA in your name" text="Moved with your Ejari number, no visit needed." />
      </div>
      <Section title="Saved rentals" action={<LinkBtn onClick={() => go("c.explore", undefined, { purpose: "rent" })}>Explore rentals</LinkBtn>}>
        <div className="grid gap-3 md:grid-cols-3">
          {listings.filter((l) => l.purpose === "rent" && l.status === "live").slice(0, 3).map((l) => <ListingCard key={l.id} listing={l} property={properties.find((x) => x.id === l.propertyId)!} onOpen={() => go("c.property", l.id)} />)}
        </div>
      </Section>
    </div>
  );
}

function MiniStep({ caseId }: { caseId: string }) {
  const c = useOS((s) => s.cases.find((x) => x.id === caseId))!;
  const role = useRole();
  const people = useOS((s) => s.people);
  const i = c.steps.findIndex((s) => s.status === "active");
  const st = JOURNEYS[c.journey].steps[i];
  const mine = canAct(role, c, people);
  const doneN = c.steps.filter((s) => s.status === "done").length;
  return (
    <button type="button" onClick={() => go("case", c.id)} className={cn("flex w-full items-center gap-3 rounded-[14px] p-3 text-left transition", mine ? "bg-gold-soft ring-1 ring-[color-mix(in_oklab,var(--amlak-gold)_40%,transparent)]" : "bg-surface-2 hairline hover:bg-surface-3")}>
      <span className="relative grid size-10 place-items-center">
        <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--surface-3)" strokeWidth="3" /><circle cx="18" cy="18" r="15" fill="none" stroke={c.status === "done" ? "var(--success)" : "var(--brand)"} strokeWidth="3" strokeDasharray={`${(doneN / c.steps.length) * 94.2} 94.2`} strokeLinecap="round" /></svg>
        <Icon name={c.status === "done" ? "check" : JOURNEYS[c.journey].icon} className="size-4 text-brand-ink" />
      </span>
      <span className="min-w-0 flex-1"><span className="block text-[12px] font-medium text-muted">{JOURNEYS[c.journey].name}</span><span className="block truncate text-[14px] font-semibold">{c.status === "done" ? "Complete" : st?.label}</span></span>
      {mine ? <Badge tone="gold">Your step</Badge> : <span className="text-[11.5px] text-subtle">{ago(c.updatedAt)}</span>}
    </button>
  );
}

/* ---------------------------------- Owner --------------------------------- */

function OwnerHome() {
  const me = usePersona();
  const role = useRole();
  const people = useOS((s) => s.people);
  const properties = useOS((s) => s.properties.filter((p) => p.ownerId === me.id));
  const tenancies = useOS((s) => s.tenancies.filter((t) => t.landlordId === me.id));
  const cases = useMyCases();
  const holdings = useHoldings(me.id);
  const tasks = cases.filter((c) => c.status === "active" && canAct(role, c, people));
  const value = sum(properties, (p) => p.value);
  const income = sum(tenancies.filter((t) => t.status !== "ended"), (t) => t.rent);
  return (
    <div>
      <Greeting sub={tasks.length ? tasks.length === 1 ? "One decision is waiting for you." : `${tasks.length} decisions are waiting for you.` : "Your homes are rented and earning."} />
      <div className="grid gap-3 md:grid-cols-4">
        <BigStat label="Homes owned" value={String(properties.length)} sub="Registered with DLD" icon="building" />
        <BigStat label="Market value" value={aed(value, { compact: true })} sub="Property Monitor estimates" icon="trending-up" />
        <BigStat label="Rent a year" value={aed(income, { compact: true })} sub={`${tenancies.length} tenancies in Ejari`} icon="key-round" />
        <BigStat label="Tokens and funds" value={aed(sum(holdings, (h) => h.value), { compact: true })} sub={`${holdings.length} holdings`} icon="coins" />
      </div>
      {tasks.length > 0 && (
        <Section title="Waiting for you">
          <div className="grid gap-3 md:grid-cols-2">{tasks.map((c) => <CaseCard key={c.id} c={c} />)}</div>
        </Section>
      )}
      <Section title="Your homes" action={<LinkBtn onClick={() => go("c.owner")}>Manage</LinkBtn>}>
        <div className="grid gap-3 md:grid-cols-2">
          {properties.map((p) => {
            const t = tenancies.find((x) => x.propertyId === p.id);
            const c = cases.find((x) => x.propertyId === p.id && x.status === "active");
            return (
              <Card key={p.id} className="flex gap-3 p-3" onClick={() => go("c.owner", p.id)}>
                <Photo k={p.images[0]} className="size-[88px] shrink-0 rounded-[14px]" w={300} />
                <div className="min-w-0 flex-1 py-0.5">
                  <div className="truncate text-[14.5px] font-semibold">{p.building}</div>
                  <div className="truncate text-[12.5px] text-muted">{p.community} · {p.beds} bed</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {t ? <Badge tone={t.status === "renewal" ? "warning" : "success"} dot>{t.status === "renewal" ? "Renewal due" : "Rented"}</Badge> : <Badge tone="neutral">Vacant</Badge>}
                    {c && <Badge tone={c.journey === "tokenize" ? "gold" : "info"}>{JOURNEYS[c.journey].name}</Badge>}
                  </div>
                </div>
                <div className="shrink-0 text-right"><div className="text-[14px] font-semibold tabular">{aed(p.value, { compact: true })}</div><div className="text-[11.5px] text-muted">{t ? `${aed(t.rent, { compact: true })} rent` : ""}</div></div>
              </Card>
            );
          })}
        </div>
      </Section>
      <Section title="Raise cash from part of a home and keep the rest" sub="Tokenize through the DLD Real Estate Tokenization Project. Keep a share and the rest is sold to residents in small amounts.">
        <Card className="overflow-hidden">
          <div className="grid items-center gap-0 md:grid-cols-[1fr_1.2fr]">
            <Photo k="c6" className="aspect-[16/9] md:aspect-auto md:h-full md:min-h-[220px]" w={900} />
            <div className="p-5">
              <div className="flex items-center gap-2"><OrgLogo org={useOS.getState().orgs.find((o) => o.id === "ctrlalt")} size={30} /><OrgLogo org={useOS.getState().orgs.find((o) => o.id === "dld")} size={30} /><OrgLogo org={useOS.getState().orgs.find((o) => o.id === "kaizen")} size={30} /></div>
              <div className="mt-3 text-[17px] font-semibold">Shoreline Apartments is in valuation</div>
              <p className="mt-1 text-[13.5px] text-muted">ValuStrat values the home, Amlak sets the terms, the Sharia committee and compliance approve, Ctrl Alt mints the tokens and DLD records the certificate. Kaizen manages the home and pays income monthly.</p>
              <Button className="mt-4" variant="secondary" iconRight="arrow-right" onClick={() => { const c = cases.find((x) => x.journey === "tokenize"); if (c) go("case", c.id); }}>Follow the journey</Button>
            </div>
          </div>
        </Card>
      </Section>
    </div>
  );
}

export function BigStat({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-[12.5px] font-semibold text-muted"><Icon name={icon} className="size-4 text-brand-ink" />{label}</div>
      <div className="mt-2 text-[24px] font-bold tabular tracking-[-0.025em]">{value}</div>
      {sub && <div className="mt-0.5 text-[12px] text-muted">{sub}</div>}
    </Card>
  );
}

/* --------------------------------- Investor ------------------------------- */

function InvestorHome() {
  const me = usePersona();
  const role = useRole();
  const holdings = useHoldings(me.id);
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const wallet = useOS((s) => s.wallets[me.id] ?? 0);
  const orders = useOS((s) => s.orders.filter((o) => o.personId === me.id && (o.status === "open" || o.status === "pending")));
  const cases = useMyCases();
  const value = sum(holdings, (h) => h.value);
  const cost = sum(holdings, (h) => h.cost);
  const income = sum(holdings.filter((h) => h.token), (h) => sum(h.token!.distributions.slice(-6), (d) => d.perToken) * h.units);
  const overseas = me.residency === "overseas";
  const series = React.useMemo(() => Array.from({ length: 30 }, (_, i) => cost + (value - cost) * (i / 29) + Math.sin(i / 2.4) * value * 0.004), [cost, value]);
  const offplan = cases.find((c) => c.journey === "offplan" && c.status === "active");
  return (
    <div>
      <Greeting sub={overseas ? "Investing in Dubai from London, with every record in one place." : "Your property portfolio, income and orders."} />
      <Card className="relative overflow-hidden bg-deep text-white">
        <div className="aurora opacity-40" />
        <div className="relative grid gap-4 p-5 md:grid-cols-[1fr_auto] md:p-6">
          <div>
            <div className="text-[13px] font-medium text-white/60">Portfolio value</div>
            <div className="mt-1 text-[38px] font-bold tabular tracking-[-0.035em] md:text-[44px]">{aed(value)}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px]">
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold", value >= cost ? "bg-[#2fa36b]/25 text-[#7fe0ad]" : "bg-red-500/20 text-red-300")}><Icon name="trending-up" className="size-3.5" />{aed(value - cost, { sign: true })} · {pct(((value - cost) / Math.max(1, cost)) * 100)}</span>
              {income > 0 && <span className="text-white/60">{aed(income)} income in 6 months</span>}
            </div>
          </div>
          <div className="flex gap-2 md:flex-col">
            <Button variant="gold" icon="plus" onClick={() => go("c.invest")}>Invest</Button>
            <Button variant="white" icon="wallet" onClick={() => go("c.wallet")} className="!bg-white/10 !text-white hover:!bg-white/15">{aed(wallet, { compact: true })}</Button>
          </div>
        </div>
        <Sparkline data={series} color="#DFC42B" height={70} className="relative -mb-1" />
      </Card>

      {offplan && (
        <Section title="Your off-plan purchase">
          <CaseCard c={offplan} />
        </Section>
      )}

      <Section title="Holdings" action={<LinkBtn onClick={() => go("c.portfolio")}>Portfolio</LinkBtn>}>
        <Card className="divide-y divide-[var(--border)]">
          {holdings.map((h) => {
            const p = h.token ? useOS.getState().properties.find((x) => x.id === h.token!.propertyId) : undefined;
            return (
              <button key={h.assetId} type="button" onClick={() => go(h.token ? "c.asset" : "c.fund", h.assetId)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2">
                <Photo k={p?.images[0] ?? h.fund?.image ?? "c1"} className="size-11 shrink-0 rounded-[12px]" w={200} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{h.token ? h.token.name : h.fund?.name}</span><span className="block text-[12px] text-muted">{num(h.units)} {h.token ? `${h.symbol} tokens` : "units"} · AED {h.price.toFixed(2)}</span></span>
                <span className="text-right"><span className="block text-[14px] font-semibold tabular">{aed(h.value)}</span><span className={cn("block text-[12px] font-semibold tabular", h.gain >= 0 ? "text-success" : "text-danger")}>{h.gain >= 0 ? "+" : ""}{pct((h.gain / Math.max(1, h.cost)) * 100)}</span></span>
              </button>
            );
          })}
        </Card>
      </Section>

      {orders.length > 0 && (
        <Section title="Orders in progress">
          <div className="grid gap-3 md:grid-cols-2">
            {orders.map((o) => {
              const t = tokens.find((x) => x.id === o.assetId);
              const f = funds.find((x) => x.id === o.assetId);
              return (
                <Card key={o.id} className="flex items-center gap-3 p-4">
                  <span className="grid size-10 place-items-center rounded-[12px] bg-gold-soft text-gold-ink"><Icon name={o.kind === "sell" ? "arrow-up-right" : "arrow-down-left"} className="size-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{o.kind === "subscribe" ? "Subscription" : o.kind === "sell" ? "Sell order" : "Buy order"} · {t?.symbol ?? f?.short}</span><span className="block text-[12px] text-muted">{num(o.units)} at AED {o.price.toFixed(2)} · {o.ref}</span></span>
                  <Badge tone={o.status === "open" ? "info" : "warning"}>{o.status === "open" ? "On the market" : "Settling"}</Badge>
                </Card>
              );
            })}
          </div>
        </Section>
      )}

      <Section title={overseas ? "Open to investors abroad" : "Open offers"} sub={overseas ? "DLD property tokens are for UAE residents with Emirates ID. Funds and whole homes are open to you." : "Subscribe before each offer closes"} action={<LinkBtn onClick={() => go("c.invest")}>See all</LinkBtn>}>
        {overseas ? (
          <div className="grid gap-3 md:grid-cols-2">
            {funds.filter((f) => f.openToOverseas).map((f) => (
              <Card key={f.id} className="overflow-hidden" onClick={() => go("c.fund", f.id)}>
                <Photo k={f.image} className="aspect-[16/7]" w={800} overlay><div className="absolute bottom-3 left-4 text-white"><div className="text-[16px] font-semibold">{f.name}</div><div className="text-[12.5px] text-white/75">{f.dealing}</div></div></Photo>
                <div className="grid grid-cols-3 gap-2 p-4 text-[12px]"><div><div className="text-subtle">NAV</div><div className="text-[14px] font-semibold tabular">AED {f.nav.toFixed(2)}</div></div><div><div className="text-subtle">Income</div><div className="text-[14px] font-semibold">{pct(f.distYield)}</div></div><div><div className="text-subtle">Minimum</div><div className="text-[14px] font-semibold tabular">{aed(f.minInvest, { compact: true })}</div></div></div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">{tokens.filter((t) => t.status === "Offer open").map((t) => <TokenCard key={t.id} t={t} onOpen={() => go("c.asset", t.id)} />)}</div>
        )}
      </Section>
    </div>
  );
}
