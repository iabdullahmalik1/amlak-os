import * as React from "react";
import { useOS, useRole, canAct, activeStep } from "@/os/store";
import { JOURNEYS, CONNECTORS } from "@/os/journeys";
import type { Case } from "@/os/types";
import { aed, ago, cn, date, dateTime, num, pct } from "@/lib/utils";
import { go, back } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Badge, Button, Card, CardHeader, Empty, KV, OrgLogo, PageHeader, Photo, Progress } from "@/ui/kit";
import { BUSINESS_META, JourneyTrack, PartyMark, useParty, StepAction } from "@/ui/domain";

export type ScreenProps = { param?: string; query: URLSearchParams };

const PARTY_LABEL: Record<string, string> = {
  customer: "Customer", landlord: "Owner", agent: "Agent", agency: "Agency", bank: "Bank", valuer: "Valuer", trustee: "Registration trustee", developer: "Developer",
  issuer: "Issuer", pm: "Property manager", takaful: "Takaful", employer: "Employer", escrow: "Escrow bank", telco: "Telco", supplier: "Supplier",
  fundmgr: "Fund manager", fundadmin: "Fund administrator", investor: "Investor", consultant: "Project consultant",
};

function PartyRow({ role, id }: { role: string; id: string }) {
  const p = useParty(id);
  return (
    <div className="flex items-center gap-3 py-2.5">
      <PartyMark id={id} size={34} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] font-semibold">{p.name}</div>
        <div className="truncate text-[12px] text-muted">{PARTY_LABEL[role] ?? role}{p.sub && p.sub !== p.name ? ` · ${p.sub}` : ""}</div>
      </div>
    </div>
  );
}

/** One journey, as every party sees it. */
export function CaseScreen({ param }: ScreenProps) {
  const c = useOS((s) => s.cases.find((x) => x.id === param));
  const role = useRole();
  const people = useOS((s) => s.people);
  const property = useOS((s) => s.properties.find((p) => p.id === c?.propertyId));
  const ledger = useOS((s) => s.ledger.filter((l) => c && (l.memo.includes(c.ref) || (c.amount && Math.abs(l.amount - c.amount) < 1))).slice(0, 6));
  const orgs = useOS((s) => s.orgs);
  const [acting, setActing] = React.useState(false);
  if (!c) return <Empty icon="route" title="Journey not found" text="It may have been restored to the starting records." action={<Button variant="outline" onClick={() => go(role.nav[0].id)}>Go home</Button>} />;
  const def = JOURNEYS[c.journey];
  const a = activeStep(c);
  const mine = canAct(role, c, people);
  const doneN = c.steps.filter((s) => s.status === "done").length;
  const meta = BUSINESS_META[def.business];

  return (
    <div>
      <button type="button" onClick={() => back(role.nav[0].id)} className="mb-3 inline-flex items-center gap-1 text-[13.5px] font-semibold text-muted hover:text-foreground"><Icon name="chevron-left" className="size-4" /> Back</button>
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            {property && <Photo k={property.images[0]} className="h-36 md:h-44" overlay><div className="absolute bottom-3 left-4 text-white"><div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white/70">{property.community}</div><div className="text-[18px] font-semibold">{property.title}</div></div></Photo>}
            <div className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={meta.tone === "dark" ? "neutral" : meta.tone} icon={meta.icon}>{meta.label}</Badge>
                <Badge tone="neutral">{c.ref}</Badge>
                {c.status === "done" ? <Badge tone="success" icon="circle-check">Complete</Badge> : mine ? <Badge tone="gold" dot>Your step</Badge> : <Badge tone="info" dot>In progress</Badge>}
              </div>
              <h1 className="mt-2.5 text-[24px] font-bold tracking-[-0.025em] md:text-[28px]">{def.name}: {c.title}</h1>
              <div className="mt-1 text-[13.5px] text-muted">Started {date(c.createdAt)} · updated {ago(c.updatedAt)}{c.amount ? ` · ${aed(c.amount)}` : ""}</div>
              <div className="mt-4 flex items-center gap-3">
                <Progress value={(doneN / c.steps.length) * 100} tone={c.status === "done" ? "success" : "brand"} />
                <span className="shrink-0 text-[12.5px] font-semibold tabular text-muted">{doneN} of {c.steps.length}</span>
              </div>
              {a && mine && !a.def.auto && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-gold-soft p-3.5 ring-1 ring-[color-mix(in_oklab,var(--amlak-gold)_35%,transparent)]">
                  <div className="min-w-0"><div className="text-[13px] font-semibold text-gold-ink">Your step now</div><div className="text-[14.5px] font-semibold">{a.def.label}</div></div>
                  <Button icon="arrow-right" onClick={() => setActing(true)}>{a.def.action ?? "Complete"}</Button>
                </div>
              )}
            </div>
          </Card>

          {c.finance && <OffersCard c={c} />}

          <Card>
            <CardHeader icon="route" title="Journey" sub="Every party sees the same steps and the same record." />
            <div className="px-5 pb-5"><JourneyTrack c={c} /></div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader icon="users" title="Parties" sub="Each connects once to Amlak OS" />
            <div className="divide-y divide-[var(--border)] px-5 pb-3">
              {Object.entries(c.parties).filter(([, v]) => v).map(([k, v]) => <PartyRow key={k} role={k} id={v!} />)}
            </div>
          </Card>
          {property && (
            <Card>
              <CardHeader icon="house" title="Property record" sub="One record, shared by every party" />
              <div className="px-5 pb-4">
                <KV rows={[["Title deed", property.titleDeed], ["Makani", property.makani], ["Area", `${num(property.area)} sq ft`], ["Market value", aed(property.value)], ["Service charge", `AED ${property.serviceCharge} a sq ft`]]} />
              </div>
            </Card>
          )}
          <Card>
            <CardHeader icon="cable" title="Connections used" />
            <div className="flex flex-wrap gap-1.5 px-5 pb-5">
              {[...new Set(def.steps.map((s) => s.connector).filter(Boolean))].map((k) => <Badge key={k} tone="neutral" icon="cable">{CONNECTORS[k!].name}</Badge>)}
            </div>
          </Card>
          {ledger.length > 0 && (
            <Card>
              <CardHeader icon="book-open" title="Money movements" />
              <div className="divide-y divide-[var(--border)] px-5 pb-3">
                {ledger.map((l) => <div key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]"><span className="min-w-0"><span className="block truncate font-medium">{l.memo}</span><span className="text-[11.5px] text-muted">{l.rail} · {dateTime(l.at)}</span></span><span className="shrink-0 font-semibold tabular">{aed(l.amount)}</span></div>)}
              </div>
            </Card>
          )}
          <Card>
            <CardHeader icon="file-text" title="Documents" />
            <div className="space-y-1 px-3 pb-3">
              {docsFor(c).map((d) => (
                <div key={d} className="flex items-center gap-3 rounded-[12px] px-2 py-2 hover:bg-surface-3">
                  <span className="grid size-8 place-items-center rounded-[10px] bg-surface-3"><Icon name="file-check" className="size-4 text-muted" /></span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{d}</span>
                  <Icon name="download" className="size-4 text-subtle" />
                </div>
              ))}
            </div>
          </Card>
          <div className="px-1 text-[11.5px] leading-relaxed text-subtle">{orgs.find((o) => o.id === "dld")?.name} remains the record of title. Amlak OS holds references and evidence.</div>
        </div>
      </div>
      <StepAction c={c} open={acting} onOpenChange={setActing} />
    </div>
  );
}

function docsFor(c: Case): string[] {
  const m: Record<string, string[]> = {
    buy: ["Form F (MOU), signed", "Title deed copy", "Developer NOC", "Trakheesi permit"],
    rent: ["Unified tenancy contract", "Ejari certificate", "Salary band proof"],
    homefin: ["Indicative offer", "Consent record", "Valuation report", "Final offer letter", "Takaful certificate"],
    rentfin: ["Ijara plan terms", "Salary band proof", "Payment schedule"],
    tokenize: ["Title deed and owner documents", "Valuation report", "Token terms v1.2", "Sharia pronouncement", "Offer document"],
    invest: ["Order confirmation", "Key information document"],
    resale: ["Trade confirmation"],
    fund: ["Subscription form", "Fund factsheet", "Statement of units"],
    offplan: ["Sale and purchase agreement", "Oqood certificate", "Payment plan"],
    devfin: ["Istisna'a agreement", "Stage certificate", "Escrow statement"],
    supplier: ["Purchase order", "Delivery note", "Murabaha agreement"],
    plug: ["Partner terms", "Data sharing agreement", "Sandbox test report"],
    movein: ["Ejari number", "Installation booking"],
    list: ["Trakheesi permit", "Owner authority (Form A)", "Photo set"],
  };
  return m[c.journey] ?? [];
}

function OffersCard({ c }: { c: Case }) {
  const orgs = useOS((s) => s.orgs);
  const f = c.finance!;
  const best = f.offers.filter((o) => o.status === "offered" || o.status === "accepted").sort((a, b) => a.monthly - b.monthly)[0];
  return (
    <Card>
      <CardHeader icon="landmark" title="Finance offers" sub={`${aed(f.amount)} · ${f.tenorYears} years · ${pct((f.amount / f.price) * 100, 0)} of the price · income ${aed(f.income)} a month`} />
      <div className="grid gap-2 px-5 pb-5 sm:grid-cols-2">
        {f.offers.length === 0 && <div className="col-span-2 rounded-[14px] bg-surface-3 p-4 text-[13px] text-muted">Offers appear here as each bank answers. Requests go out when the financing desk routes the application.</div>}
        {f.offers.map((o) => {
          const org = orgs.find((x) => x.id === o.bankId);
          return (
            <div key={o.bankId} className={cn("rounded-[16px] p-3.5 hairline", o.status === "accepted" ? "bg-brand-soft ring-2 ring-brand" : o === best ? "bg-surface ring-1 ring-[color-mix(in_oklab,var(--amlak-gold)_45%,transparent)]" : "bg-surface")}>
              <div className="flex items-center gap-2.5">
                <OrgLogo org={org} size={32} />
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{org?.short}</span>
                <Badge tone={o.status === "accepted" ? "success" : o.status === "offered" ? "brand" : o.status === "requested" ? "warning" : "neutral"}>{o.status === "requested" ? "Waiting" : o.status === "offered" ? (o === best ? "Lowest monthly" : "Offered") : o.status === "accepted" ? "Accepted" : "Not taken"}</Badge>
              </div>
              {o.status !== "requested" ? (
                <div className="mt-3 grid grid-cols-3 gap-2 text-[12px]">
                  <div><div className="text-subtle">Profit rate</div><div className="text-[14px] font-semibold tabular">{o.rate.toFixed(2)}%</div></div>
                  <div><div className="text-subtle">Fixed</div><div className="text-[14px] font-semibold">{o.fixedYears} years</div></div>
                  <div><div className="text-subtle">Monthly</div><div className="text-[14px] font-semibold tabular">{aed(o.monthly)}</div></div>
                </div>
              ) : <div className="mt-3 text-[12.5px] text-muted">The bank is reviewing the application.</div>}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/** Property record seen from a workspace (agent, valuer, bank, regulator). */
export function PropertyScreen({ param }: ScreenProps) {
  const p = useOS((s) => s.properties.find((x) => x.id === param));
  const role = useRole();
  const cases = useOS((s) => s.cases.filter((c) => c.propertyId === param));
  const listings = useOS((s) => s.listings.filter((l) => l.propertyId === param));
  if (!p) return <Empty title="Property not found" />;
  return (
    <div>
      <button type="button" onClick={() => back(role.nav[0].id)} className="mb-3 inline-flex items-center gap-1 text-[13.5px] font-semibold text-muted hover:text-foreground"><Icon name="chevron-left" className="size-4" /> Back</button>
      <PageHeader eyebrow={p.community} title={p.title} sub={`${p.type} · ${num(p.area)} sq ft · ${p.status}${p.handover ? `, handover ${p.handover}` : ""}`} />
      <div className="grid gap-3 md:grid-cols-3">
        {p.images.map((k, i) => <Photo key={k + i} k={k} className="aspect-[4/3] rounded-[18px]" w={800} />)}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card><CardHeader icon="file-text" title="Record" /><div className="px-5 pb-4"><KV rows={[["Title deed", p.titleDeed], ["Makani", p.makani], ["Market value", aed(p.value)], ["Annual rent", aed(p.rent)], ["Gross yield", pct((p.rent / p.value) * 100)], ["Service charge", `AED ${p.serviceCharge} a sq ft`], ["View", p.view ?? "Not stated"]]} /></div></Card>
        <Card><CardHeader icon="route" title="Journeys on this property" /><div className="space-y-2 px-5 pb-5">{cases.length ? cases.map((c) => <button key={c.id} type="button" onClick={() => go("case", c.id)} className="flex w-full items-center justify-between gap-3 rounded-[12px] bg-surface-2 px-3 py-2.5 text-left text-[13px] hairline hover:bg-surface-3"><span className="font-semibold">{JOURNEYS[c.journey].name}</span><span className="text-muted">{c.ref}</span></button>) : <div className="text-[13px] text-muted">No open journeys.</div>}{listings.map((l) => <div key={l.id} className="text-[12.5px] text-muted">Listed for {l.purpose} at {aed(l.price)} · permit {l.permit}</div>)}</div></Card>
      </div>
    </div>
  );
}
