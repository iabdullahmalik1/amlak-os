import * as React from "react";
import { toast } from "sonner";
import { useOS, useRole, usePersona, canAct, roleForActive, activeStep } from "@/os/store";
import { JOURNEYS, CONNECTORS } from "@/os/journeys";
import type { Case, Listing, Property, TokenAsset, Org, Person } from "@/os/types";
import { aed, ago, cn, compact, dateTime, num, pct } from "@/lib/utils";
import { go } from "@/lib/router";
import { switchRole } from "@/shell/presenter";
import { Icon } from "./icon";
import { Avatar, Badge, Button, Card, Field, Input, OrgLogo, Photo, Progress, Sheet, Select } from "./kit";

export const BUSINESS_META = {
  os: { label: "Amlak OS", icon: "layers", tone: "dark" as const },
  portal: { label: "Portal", icon: "house", tone: "brand" as const },
  financing: { label: "Financing", icon: "landmark", tone: "info" as const },
  tokenization: { label: "Tokenization", icon: "coins", tone: "gold" as const },
  investment: { label: "Investment", icon: "chart-pie", tone: "success" as const },
  liquidity: { label: "Liquidity", icon: "repeat", tone: "warning" as const },
};

/** Name and mark of any party: a person id or an org id. */
export function useParty(id?: string): { name: string; sub?: string; person?: Person; org?: Org } {
  const person = useOS((s) => s.people.find((p) => p.id === id));
  const org = useOS((s) => s.orgs.find((o) => o.id === id));
  const personOrg = useOS((s) => s.orgs.find((o) => o.id === person?.orgId));
  if (person) return { name: person.name, sub: personOrg?.short ?? person.title, person, org: personOrg };
  if (org) return { name: org.short ?? org.name, sub: org.name, org };
  if (id === "os") return { name: "Amlak OS", sub: "Automatic" };
  return { name: id ?? "Not assigned" };
}

export function PartyMark({ id, size = 28 }: { id?: string; size?: number }) {
  const p = useParty(id);
  if (p.person) return <Avatar person={p.person} size={size} />;
  if (p.org) return <OrgLogo org={p.org} size={size} />;
  return <span className="grid shrink-0 place-items-center rounded-full bg-deep text-[#ead567]" style={{ width: size, height: size }}><Icon name="layers" className="size-3.5" /></span>;
}

const ACTOR_LABEL: Record<string, string> = {
  customer: "Customer", landlord: "Owner", agent: "Agent", os: "Amlak OS", bank: "Bank", valuer: "Valuer", trustee: "Trustee", dld: "Dubai Land Department",
  developer: "Developer", issuer: "Issuer", compliance: "Amlak compliance", sharia: "Sharia committee", financing: "Amlak financing desk", tokenization: "Amlak tokenization desk",
  fundmgr: "Fund manager", fundadmin: "Fund administrator", pm: "Property manager", employer: "Employer", takaful: "Takaful provider", escrow: "Escrow bank", telco: "Telco",
  liquidity: "Liquidity desk", investor: "Investor", vara: "VARA", treasury: "Amlak treasury", supplier: "Supplier", consultant: "Project consultant", portal: "Amlak portal team",
};

/** Who owns a step on this case: a named party where the case has one. */
export function stepOwner(c: Case, actor: string): string | undefined {
  const P = c.parties as Record<string, string | undefined>;
  if (actor === "os") return "os";
  if (actor === "dld") return "dld";
  if (actor === "vara") return "vara";
  if (["financing", "tokenization", "compliance", "sharia", "portal", "fundmgr", "treasury", "liquidity"].includes(actor)) return "amlak";
  if (actor === "bank" && !P.bank) return undefined;
  return P[actor];
}

/* ------------------------------ Journey track ------------------------------ */

export function JourneyTrack({ c, compact: small }: { c: Case; compact?: boolean }) {
  const def = JOURNEYS[c.journey];
  const role = useRole();
  const people = useOS((s) => s.people);
  const mine = canAct(role, c, people);
  const handover = roleForActive(c, people);
  const [acting, setActing] = React.useState(false);
  return (
    <ol className="relative">
      {def.steps.map((s, i) => {
        const st = c.steps[i];
        const owner = stepOwner(c, s.actor);
        const isActive = st.status === "active";
        const done = st.status === "done";
        return (
          <li key={s.key} className="relative flex gap-3 pb-4 last:pb-0">
            {i < def.steps.length - 1 && <span className={cn("absolute left-[13px] top-7 w-[2px] rounded-full", done ? "bg-brand" : "bg-surface-3")} style={{ bottom: 0 }} />}
            <span className={cn("relative z-[1] mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-bold",
              done ? "bg-brand text-brand-fg" : isActive ? "bg-amlak-gold text-deep ring-4 ring-[color-mix(in_oklab,var(--amlak-gold)_25%,transparent)]" : "bg-surface-3 text-subtle")}>
              {done ? <Icon name="check" className="size-3.5" strokeWidth={3} /> : isActive && s.auto ? <span className="size-3 animate-spin rounded-full border-2 border-deep border-r-transparent" /> : i + 1}
            </span>
            <div className={cn("min-w-0 flex-1", isActive && !small && "rounded-[16px] bg-gold-soft/60 p-3 -mt-1 ring-1 ring-[color-mix(in_oklab,var(--amlak-gold)_35%,transparent)]")}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className={cn("text-[14px] font-semibold leading-snug", !done && !isActive && "text-muted")}>{s.label}</span>
                {s.connector && <Badge tone="neutral" icon="cable" className="h-5 text-[10.5px]">{CONNECTORS[s.connector].short}</Badge>}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted">
                {owner && owner !== "os" ? <span className="inline-flex items-center gap-1.5"><PartyMark id={owner === "amlak" ? "amlak" : owner} size={16} />{owner === "amlak" ? ACTOR_LABEL[s.actor] : <PartyName id={owner} />}</span> : <span>{ACTOR_LABEL[s.actor]}</span>}
                {st.at && (done || isActive) && <span>· {done ? ago(st.at) : `since ${ago(st.at)}`}</span>}
              </div>
              {!small && (isActive || done) && <p className="mt-1 text-[12.5px] leading-snug text-subtle">{s.rule}</p>}
              {isActive && !small && !s.auto && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {mine ? (
                    <Button size="sm" variant="primary" icon="arrow-right" onClick={() => setActing(true)}>{s.action ?? "Complete step"}</Button>
                  ) : handover ? (
                    <>
                      <span className="text-[12.5px] text-muted">Waiting for {handover.label.toLowerCase()}</span>
                      <Button size="sm" variant="outline" icon="arrow-left-right" onClick={() => switchRole(handover.key, "case", c.id)}>Open as {handover.label}</Button>
                    </>
                  ) : <span className="text-[12.5px] text-muted">Waiting for {ACTOR_LABEL[s.actor].toLowerCase()}</span>}
                </div>
              )}
              {isActive && s.auto && !small && <div className="mt-1.5 text-[12px] font-medium text-gold-ink">Running now on Amlak OS…</div>}
            </div>
          </li>
        );
      })}
      <StepAction c={c} open={acting} onOpenChange={setActing} />
    </ol>
  );
}

export function PartyName({ id }: { id?: string }) {
  return <>{useParty(id).name}</>;
}

/* ------------------------------- Step actions ------------------------------ */

export function StepAction({ c, open, onOpenChange }: { c: Case; open: boolean; onOpenChange: (o: boolean) => void }) {
  const a = activeStep(c);
  const me = usePersona();
  const role = useRole();
  const advance = useOS((s) => s.advance);
  const issueOffer = useOS((s) => s.issueOffer);
  const acceptOffer = useOS((s) => s.acceptOffer);
  const orgs = useOS((s) => s.orgs);
  const property = useOS((s) => s.properties.find((p) => p.id === c.propertyId));
  const [note, setNote] = React.useState("");
  const [rate, setRate] = React.useState("4.39");
  const [fixed, setFixed] = React.useState("3");
  const [fee, setFee] = React.useState("0.5");
  const [value, setValue] = React.useState(() => String(property?.value ?? c.amount ?? 0));
  const [pickBank, setPickBank] = React.useState<string>("");
  const [busy, setBusy] = React.useState(false);
  if (!a) return null;
  const key = `${c.journey}.${a.def.key}`;
  const offers = c.finance?.offers.filter((o) => o.status === "offered") ?? [];
  const myOrg = me.orgId;

  const done = (msg: string) => { setBusy(false); onOpenChange(false); setNote(""); toast.success(msg, { description: `${c.title} · ${c.ref}` }); };
  const run = () => {
    setBusy(true);
    setTimeout(() => {
      if (key === "homefin.offers") { issueOffer(c.id, role.all ? "dib" : myOrg!, parseFloat(rate), parseInt(fixed), parseFloat(fee)); return done("Offer sent to the customer"); }
      if (key === "homefin.choose") { const b = pickBank || offers[0]?.bankId; if (b) acceptOffer(c.id, b, me.id); return done(`Offer from ${orgs.find((o) => o.id === b)?.short} accepted`); }
      advance(c.id, a.def.key, me.id, note || (key.endsWith("valuation") ? `Market value ${aed(parseFloat(value))}` : undefined));
      done(`${a.def.label}: done`);
    }, 650);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={a.def.action ?? a.def.label} sub={`${c.title} · ${c.ref}`}
      footer={<Button full size="lg" loading={busy} onClick={run} disabled={key === "homefin.choose" && !offers.length} icon={a.def.connector === "uaepass" ? "fingerprint" : "check"}>{a.def.connector === "uaepass" ? "Confirm with UAE Pass" : a.def.action ?? "Confirm"}</Button>}>
      <div className="space-y-4">
        <div className="rounded-[16px] bg-surface p-4 hairline">
          <div className="text-[13px] font-semibold">{a.def.label}</div>
          <p className="mt-1 text-[13px] text-muted">{a.def.rule}</p>
          {a.def.connector && <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-surface-3 px-2.5 py-1 text-[12px] font-medium"><Icon name="cable" className="size-3.5" /> Runs through {CONNECTORS[a.def.connector].name}</div>}
        </div>
        {key === "homefin.offers" && (
          <div className="grid grid-cols-3 gap-3">
            <Field label="Profit rate %"><Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
            <Field label="Fixed years"><Select value={fixed} onChange={(e) => setFixed(e.target.value)}>{["1", "2", "3", "5"].map((y) => <option key={y}>{y}</option>)}</Select></Field>
            <Field label="Fee %"><Input inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} /></Field>
            <div className="col-span-3 rounded-[14px] bg-brand-soft p-3 text-[13px] text-brand-ink">
              Monthly payment about <b className="tabular">{aed(c.finance ? Math.round((c.finance.amount * (parseFloat(rate) / 1200)) / (1 - Math.pow(1 + parseFloat(rate) / 1200, -c.finance.tenorYears * 12))) : 0)}</b> on {aed(c.finance?.amount ?? 0)} over {c.finance?.tenorYears} years.
            </div>
          </div>
        )}
        {key === "homefin.choose" && (
          <div className="space-y-2">
            {offers.map((o) => {
              const org = orgs.find((x) => x.id === o.bankId);
              const on = (pickBank || offers[0]?.bankId) === o.bankId;
              return (
                <button key={o.bankId} type="button" onClick={() => setPickBank(o.bankId)} className={cn("flex w-full items-center gap-3 rounded-[16px] p-3 text-left transition", on ? "bg-brand-soft ring-2 ring-brand" : "bg-surface hairline")}>
                  <OrgLogo org={org} size={36} />
                  <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{org?.short}</span><span className="block text-[12.5px] text-muted">{o.rate.toFixed(2)}% fixed {o.fixedYears} years · fee {o.fee}%</span></span>
                  <span className="text-right"><span className="block text-[15px] font-semibold tabular">{aed(o.monthly)}</span><span className="block text-[11.5px] text-muted">a month</span></span>
                </button>
              );
            })}
          </div>
        )}
        {key.endsWith(".valuation") && (
          <Field label="Market value (AED)" hint="RICS Red Book basis. Comparable sales from DLD and Property Monitor attached."><Input inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
        )}
        {!["homefin.offers", "homefin.choose"].includes(key) && (
          <Field label="Note for the record" hint="Visible to every party on this journey."><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" /></Field>
        )}
        <p className="text-[12px] text-subtle">Signed by {me.name}{me.orgId ? `, ${orgs.find((o) => o.id === me.orgId)?.short}` : ""}. The step, its time and its evidence go to the audit log.</p>
      </div>
    </Sheet>
  );
}

/* --------------------------------- Case card -------------------------------- */

export function CaseCard({ c, className }: { c: Case; className?: string }) {
  const def = JOURNEYS[c.journey];
  const a = activeStep(c);
  const doneN = c.steps.filter((s) => s.status === "done").length;
  const role = useRole();
  const people = useOS((s) => s.people);
  const mine = canAct(role, c, people);
  const meta = BUSINESS_META[def.business];
  return (
    <Card onClick={() => go("case", c.id)} className={cn("p-4", className)}>
      <div className="flex items-start gap-3">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-[12px]", c.status === "done" ? "bg-success-soft text-success" : "bg-brand-soft text-brand-ink")}><Icon name={c.status === "done" ? "circle-check" : def.icon} className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[14.5px] font-semibold">{c.title}</span>
          </div>
          <div className="mt-0.5 text-[12.5px] text-muted">{def.name} · {c.ref}</div>
        </div>
        {mine ? <Badge tone="gold" dot>Your step</Badge> : <Badge tone={meta.tone === "dark" ? "neutral" : meta.tone}>{meta.label}</Badge>}
      </div>
      <Progress value={(doneN / c.steps.length) * 100} thin className="mt-3.5" tone={c.status === "done" ? "success" : "brand"} />
      <div className="mt-2 flex items-center justify-between gap-2 text-[12.5px]">
        <span className="min-w-0 truncate text-muted">{c.status === "done" ? "Complete" : <>Next: <span className="font-medium text-foreground">{a?.def.label}</span></>}</span>
        <span className="shrink-0 text-subtle">{ago(c.updatedAt)}</span>
      </div>
    </Card>
  );
}

/* ------------------------------ Property cards ----------------------------- */

export function ListingCard({ listing, property, onOpen, compactView }: { listing: Listing; property: Property; onOpen?: () => void; compactView?: boolean }) {
  const me = usePersona();
  const saved = useOS((s) => (s.saved[me.id] ?? []).includes(listing.id));
  const toggle = useOS((s) => s.toggleSave);
  const agency = useOS((s) => s.orgs.find((o) => o.id === listing.agencyId));
  const token = useOS((s) => s.tokens.find((t) => t.propertyId === property.id && (t.status === "Offer open" || t.status === "Live")));
  return (
    <div className="group overflow-hidden rounded-[20px] bg-surface hairline shadow-1 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-2">
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <Photo k={property.images[0]} className={compactView ? "aspect-[16/10]" : "aspect-[4/3]"} w={700} overlay>
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-white/92 px-2 text-[11px] font-bold text-deep backdrop-blur"><Icon name="badge-check" className="size-3.5 text-[#0c653a]" /> Verified</span>
            {listing.tour3d && <span className="inline-flex h-6 items-center gap-1 rounded-full bg-black/45 px-2 text-[11px] font-semibold text-white backdrop-blur"><Icon name="box" className="size-3.5" /> 3D tour</span>}
            {property.status === "Off-plan" && <span className="inline-flex h-6 items-center rounded-full bg-[#DFC42B] px-2 text-[11px] font-bold text-deep">Off-plan · {property.handover}</span>}
            {token && <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[#DFC42B] px-2 text-[11px] font-bold text-deep"><Icon name="coins" className="size-3" /> Tokens</span>}
          </div>
          <div className="absolute inset-x-3 bottom-3 text-white">
            <div className="text-[20px] font-bold tracking-[-0.02em] tabular">{aed(listing.price)}{listing.purpose === "rent" && <span className="text-[13px] font-medium text-white/80"> a year</span>}</div>
          </div>
        </Photo>
      </button>
      <div className="relative p-3.5">
        <button type="button" aria-label={saved ? "Remove from saved" : "Save"} onClick={() => toggle(me.id, listing.id)} className="absolute -top-5 right-3 grid size-10 place-items-center rounded-full bg-surface shadow-2 hairline transition active:scale-90">
          <Icon name="heart" className={cn("size-[18px]", saved ? "fill-[#d1343b] text-[#d1343b]" : "text-muted")} />
        </button>
        <button type="button" onClick={onOpen} className="block w-full text-left">
          <div className="truncate pr-10 text-[14.5px] font-semibold">{property.building}</div>
          <div className="truncate text-[12.5px] text-muted">{property.community}</div>
          <div className="mt-2.5 flex items-center gap-3 text-[12.5px] text-muted">
            <span className="inline-flex items-center gap-1"><Icon name="bed-double" className="size-3.5" />{property.beds === 0 ? "Studio" : property.beds}</span>
            <span className="inline-flex items-center gap-1"><Icon name="bath" className="size-3.5" />{property.baths}</span>
            <span className="inline-flex items-center gap-1"><Icon name="ruler" className="size-3.5" />{num(property.area)} sq ft</span>
            <span className="ml-auto"><OrgLogo org={agency} size={22} /></span>
          </div>
        </button>
      </div>
    </div>
  );
}

export function TokenCard({ t, onOpen }: { t: TokenAsset; onOpen: () => void }) {
  const p = useOS((s) => s.properties.find((x) => x.id === t.propertyId))!;
  const funded = (t.sold / t.supply) * 100;
  return (
    <button type="button" onClick={onOpen} className="group block overflow-hidden rounded-[20px] bg-surface text-left hairline shadow-1 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-2">
      <Photo k={p.images[0]} className="aspect-[16/10]" w={700} overlay>
        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className={cn("inline-flex h-6 items-center rounded-full px-2 text-[11px] font-bold", t.status === "Offer open" ? "bg-[#DFC42B] text-deep" : t.status === "Live" ? "bg-white/92 text-deep" : "bg-black/45 text-white")}>{t.status === "Live" ? "Trading" : t.status}</span>
          <span className="inline-flex h-6 items-center rounded-full bg-black/45 px-2 text-[11px] font-semibold text-white backdrop-blur">{t.symbol}</span>
        </div>
        <div className="absolute inset-x-3 bottom-3 text-white">
          <div className="truncate text-[15px] font-semibold">{p.building}</div>
          <div className="text-[12px] text-white/75">{p.community}</div>
        </div>
      </Photo>
      <div className="p-3.5">
        <div className="grid grid-cols-3 gap-2">
          <Metric label="Net yield" value={pct(t.netYield)} />
          <Metric label={t.status === "Live" ? "Last price" : "Token price"} value={`AED ${t.status === "Live" ? t.lastPrice.toFixed(2) : t.price}`} />
          <Metric label="Property" value={aed(p.value, { compact: true }).replace("AED ", "")} />
        </div>
        {t.status === "Offer open" ? (
          <div className="mt-3"><Progress value={funded} tone="gold" thin /><div className="mt-1.5 flex justify-between text-[11.5px] text-muted"><span>{funded.toFixed(0)}% funded · {num(t.investors)} investors</span><span>{t.closesAt ? `closes ${ago(t.closesAt)}` : ""}</span></div></div>
        ) : t.status === "Live" ? (
          <div className="mt-3 flex items-center justify-between text-[11.5px] text-muted"><span>{num(t.investors)} holders · income monthly</span><span className={cn("font-semibold", t.lastPrice >= 100 ? "text-success" : "text-danger")}>{t.lastPrice >= 100 ? "+" : ""}{(t.lastPrice - 100).toFixed(1)}% since issue</span></div>
        ) : (
          <div className="mt-3 text-[11.5px] text-muted">{t.opensAt ? `Opens ${ago(t.opensAt)}` : "In review"} · from AED {num(t.minInvest)}</div>
        )}
      </div>
    </button>
  );
}

export function Metric({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="truncate text-[11px] font-medium text-subtle">{label}</div>
      <div className="truncate text-[14px] font-semibold tabular">{value}</div>
    </div>
  );
}

/* ---------------------------------- Lists ---------------------------------- */

export function CaseList({ cases, empty = "Nothing here yet", columns = 2 }: { cases: Case[]; empty?: string; columns?: number }) {
  if (!cases.length) return <Card><div className="px-6 py-10 text-center text-[13.5px] text-muted">{empty}</div></Card>;
  return <div className={cn("grid gap-3", columns === 3 ? "md:grid-cols-2 xl:grid-cols-3" : columns === 2 ? "md:grid-cols-2" : "")}>{cases.map((c) => <CaseCard key={c.id} c={c} />)}</div>;
}

export function MoneyLine({ label, value, strong, sub }: { label: React.ReactNode; value: React.ReactNode; strong?: boolean; sub?: React.ReactNode }) {
  return (
    <div className={cn("flex items-start justify-between gap-4 py-2 text-[13.5px]", strong && "border-t border-[var(--border)] pt-3 text-[15px] font-semibold")}>
      <span className={strong ? "" : "text-muted"}>{label}{sub && <span className="block text-[11.5px] text-subtle">{sub}</span>}</span>
      <span className="text-right tabular">{value}</span>
    </div>
  );
}

export function ConnectorChip({ id }: { id: keyof typeof CONNECTORS }) {
  return <Badge tone="neutral" icon="cable">{CONNECTORS[id].short}</Badge>;
}

export const fmtDateTime = dateTime;
export const fmtCompact = compact;
