import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona, useRole, canAct } from "@/os/store";
import type { Lead, LeadStage } from "@/os/types";
import { aed, ago, cn, date, dateTime, greeting, num, pct, sum, time } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Bars, Button, Card, CardHeader, Empty, Field, Input, KV, OrgLogo, PageHeader, Photo, Progress, Section, Segmented, Select, Sheet, Stat, Table, Toggle } from "@/ui/kit";
import { CaseCard, CaseList } from "@/ui/domain";
import type { ScreenProps } from "./shared";

function useAgencyScope() {
  const role = useRole();
  const me = usePersona();
  const people = useOS((s) => s.people);
  const agencyId = me.orgId!;
  const agentIds = role.key === "agency" ? people.filter((p) => p.orgId === agencyId).map((p) => p.id) : [me.id];
  return { role, me, agencyId, agentIds, isAgency: role.key === "agency" };
}

const STAGE_META: Record<LeadStage, { label: string; tone: "info" | "warning" | "gold" | "brand" | "success" | "neutral" }> = {
  new: { label: "New", tone: "info" }, contacted: { label: "Contacted", tone: "warning" }, viewing: { label: "Viewing", tone: "gold" },
  offer: { label: "Offer", tone: "brand" }, won: { label: "Won", tone: "success" }, lost: { label: "Lost", tone: "neutral" },
};

/* ---------------------------------- Home ----------------------------------- */

export function ProHome() {
  const { me, agencyId, agentIds, isAgency, role } = useAgencyScope();
  const leads = useOS((s) => s.leads.filter((l) => agentIds.includes(l.agentId)));
  const listings = useOS((s) => s.listings.filter((l) => l.agencyId === agencyId && (isAgency || l.agentId === me.id)));
  const cases = useOS((s) => s.cases);
  const people = useOS((s) => s.people);
  const properties = useOS((s) => s.properties);
  const org = useOS((s) => s.orgs.find((o) => o.id === agencyId));
  const tasks = cases.filter((c) => c.status === "active" && canAct(role, c, people));
  const viewings = leads.filter((l) => l.stage === "viewing" && l.viewingAt).sort((a, b) => +new Date(a.viewingAt!) - +new Date(b.viewingAt!));
  const hot = leads.filter((l) => (l.stage === "new" || l.stage === "contacted") && l.budgetProof).slice(0, 5);
  const resp = leads.filter((l) => l.respondedMins).map((l) => l.respondedMins!);
  const median = resp.sort((a, b) => a - b)[Math.floor(resp.length / 2)] ?? 0;
  const pipeline = sum(cases.filter((c) => c.status === "active" && c.journey === "buy" && (agentIds.includes(c.parties.agent ?? "") || c.parties.agency === agencyId)), (c) => (c.amount ?? 0) * 0.02);
  return (
    <div>
      <PageHeader eyebrow={org?.name} title={greeting(me.name)} sub={isAgency ? "Your agency on Amlak today: leads, listings, deals and the team." : "Your leads, viewings and deals for today."} actions={<><Button variant="outline" icon="plus" onClick={() => go("p.listings", "new")}>New listing</Button><Button icon="users" onClick={() => go("p.leads")}>Open leads</Button></>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="New leads" value={leads.filter((l) => l.stage === "new").length} icon="users" sub="from verified buyers" />
        <Stat label="Median reply" value={`${median} min`} icon="timer" tone="success" sub="target under 15 min" />
        <Stat label="Viewings booked" value={viewings.length} icon="calendar" tone="gold" />
        <Stat label="Live listings" value={listings.filter((l) => l.status === "live").length} icon="list-checks" tone="info" sub={`${num(sum(listings, (l) => l.views))} views`} />
        <Stat label="Commission in deals" value={aed(pipeline, { compact: true })} icon="handshake" tone="brand" sub="2% of agreed prices" />
      </div>

      {tasks.length > 0 && <Section title="Waiting for you"><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{tasks.map((c) => <CaseCard key={c.id} c={c} />)}</div></Section>}

      <div className="mt-7 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader icon="calendar" title="Upcoming viewings" action={<Button size="sm" variant="ghost" onClick={() => go("p.viewings")}>All</Button>} />
          <div className="divide-y divide-[var(--border)]">
            {viewings.slice(0, 5).map((l) => <LeadRow key={l.id} l={l} showTime />)}
            {!viewings.length && <Empty icon="calendar" title="No viewings booked" />}
          </div>
        </Card>
        <Card>
          <CardHeader icon="sparkles" title="Ready to move" action={<Button size="sm" variant="ghost" onClick={() => go("p.leads")}>Leads</Button>} />
          <div className="divide-y divide-[var(--border)]">{hot.map((l) => <LeadRow key={l.id} l={l} />)}</div>
        </Card>
      </div>

      <Section title="Listings" action={<Button size="sm" variant="ghost" onClick={() => go("p.listings")}>Manage</Button>}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {listings.filter((l) => l.status === "live").slice(0, 4).map((l) => {
            const p = properties.find((x) => x.id === l.propertyId)!;
            return (
              <Card key={l.id} className="overflow-hidden">
                <Photo k={p.images[0]} className="aspect-[16/9]" w={500} overlay><div className="absolute bottom-2.5 left-3 text-white"><div className="text-[14px] font-semibold">{aed(l.price)}{l.purpose === "rent" ? " a year" : ""}</div></div></Photo>
                <div className="p-3.5"><div className="truncate text-[14px] font-semibold">{p.building}</div><div className="mt-1 flex gap-3 text-[12px] text-muted"><span><Icon name="eye" className="me-1 inline size-3.5" />{num(l.views)}</span><span><Icon name="heart" className="me-1 inline size-3.5" />{l.saves}</span><span><Icon name="users" className="me-1 inline size-3.5" />{l.leads}</span></div></div>
              </Card>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

function LeadRow({ l, showTime, onClick }: { l: Lead; showTime?: boolean; onClick?: () => void }) {
  const person = useOS((s) => s.people.find((p) => p.id === l.personId));
  const listing = useOS((s) => s.listings.find((x) => x.id === l.listingId));
  const property = useOS((s) => s.properties.find((p) => p.id === listing?.propertyId));
  return (
    <button type="button" onClick={onClick ?? (() => go("p.leads", l.id))} className="flex w-full items-center gap-3 px-5 py-3 text-start hover:bg-surface-2">
      <Avatar person={person} size={36} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[14px] font-semibold">{person?.name}{l.budgetProof && <Icon name="shield-check" className="size-3.5 text-brand-ink" />}</span>
        <span className="block truncate text-[13px] text-muted">{property?.building} · {listing ? aed(listing.price, { compact: true }) : ""}</span>
      </span>
      {showTime && l.viewingAt ? <span className="text-end text-[13px]"><span className="block font-semibold">{new Date(l.viewingAt).toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })}</span><span className="text-muted">{time(l.viewingAt)}</span></span> : <Badge tone={STAGE_META[l.stage].tone}>{STAGE_META[l.stage].label}</Badge>}
    </button>
  );
}

/* ---------------------------------- Leads ---------------------------------- */

export function Leads({ param }: ScreenProps) {
  const { agentIds, me } = useAgencyScope();
  const leads = useOS((s) => s.leads.filter((l) => agentIds.includes(l.agentId)));
  const setStage = useOS((s) => s.setLeadStage);
  const [open, setOpen] = React.useState<string | undefined>(param);
  const [view, setView] = React.useState<"board" | "list">("board");
  const cols: LeadStage[] = ["new", "contacted", "viewing", "offer", "won"];
  const sel = leads.find((l) => l.id === open);
  return (
    <div>
      <PageHeader title="Leads" actions={<Segmented value={view} onChange={setView} options={[{ value: "board", label: "Board", icon: "layout-grid" }, { value: "list", label: "List", icon: "list" }]} />} />
      {view === "board" ? (
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-3 scrollbar-thin md:mx-0 md:px-0">
          {cols.map((st) => {
            const items = leads.filter((l) => l.stage === st);
            return (
              <div key={st} className="w-[280px] shrink-0 rounded-[18px] bg-surface-3/70 p-2">
                <div className="flex items-center justify-between px-2 pb-2 pt-1"><span className="text-[13px] font-semibold">{STAGE_META[st].label}</span><Badge tone={STAGE_META[st].tone}>{items.length}</Badge></div>
                <div className="space-y-2">{items.map((l) => <LeadCard key={l.id} l={l} onOpen={() => setOpen(l.id)} />)}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="divide-y divide-[var(--border)]">{leads.map((l) => <LeadRow key={l.id} l={l} onClick={() => setOpen(l.id)} />)}</Card>
      )}
      <LeadSheet lead={sel} onClose={() => setOpen(undefined)} onStage={(s) => { if (sel) { setStage(sel.id, s); toast.success(`Moved to ${STAGE_META[s].label}`); } }} meId={me.id} />
    </div>
  );
}

function LeadCard({ l, onOpen }: { l: Lead; onOpen: () => void }) {
  const person = useOS((s) => s.people.find((p) => p.id === l.personId));
  const listing = useOS((s) => s.listings.find((x) => x.id === l.listingId));
  const property = useOS((s) => s.properties.find((p) => p.id === listing?.propertyId));
  return (
    <button type="button" onClick={onOpen} className="w-full rounded-[14px] bg-surface p-3 text-start shadow-1 hairline transition hover:shadow-2">
      <div className="flex items-center gap-2.5"><Avatar person={person} size={30} /><span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{person?.name}</span><span className="block text-[12px] text-muted">{ago(l.createdAt)} · {l.source}</span></span></div>
      <div className="mt-2 truncate text-[13px] font-medium">{property?.building}</div>
      <div className="mt-2 flex flex-wrap gap-1">
        {l.budgetProof && <Badge tone="brand" icon="shield-check">Budget proven</Badge>}
        {l.financeReady && <Badge tone="gold" icon="landmark">Finance ready</Badge>}
        {l.respondedMins !== undefined && <Badge tone="neutral" icon="timer">{l.respondedMins} min</Badge>}
      </div>
    </button>
  );
}

function LeadSheet({ lead, onClose, onStage, meId }: { lead?: Lead; onClose: () => void; onStage: (s: LeadStage) => void; meId: string }) {
  const person = useOS((s) => s.people.find((p) => p.id === lead?.personId));
  const listing = useOS((s) => s.listings.find((x) => x.id === lead?.listingId));
  const property = useOS((s) => s.properties.find((p) => p.id === listing?.propertyId));
  const createCase = useOS((s) => s.createCase);
  const next: Partial<Record<LeadStage, LeadStage>> = { new: "contacted", contacted: "viewing", viewing: "offer", offer: "won" };
  return (
    <Sheet open={!!lead} onOpenChange={(o) => !o && onClose()} title={person?.name ?? "Lead"} sub={property ? `${property.title} · ${listing ? aed(listing.price) : ""}` : undefined}
      footer={lead && next[lead.stage] ? <div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => onStage("lost")}>Mark lost</Button><Button icon="arrow-right" onClick={() => onStage(next[lead.stage]!)}>Move to {STAGE_META[next[lead.stage]!].label}</Button></div> : undefined}>
      {lead && person && property && (
        <div className="space-y-4">
          <div className="flex items-center gap-3"><Avatar person={person} size={54} /><div><div className="text-[16px] font-semibold">{person.name}</div><div className="text-[13px] text-muted">{person.residency === "overseas" ? `Overseas, ${person.city}` : `UAE resident, ${person.city}`} · verified with {person.uaePass ? "UAE Pass" : "passport"}</div></div></div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" icon="phone" onClick={() => toast("Calling through Amlak", { description: "Masked numbers on both sides; the call is logged on the lead." })}>Call</Button>
            <Button variant="outline" icon="message-circle" onClick={() => toast.success("Message sent")}>Message</Button>
          </div>
          <Card className="p-4">
            <KV rows={[["Stage", <Badge key="s" tone={STAGE_META[lead.stage].tone}>{STAGE_META[lead.stage].label}</Badge>], ["Budget", lead.budgetProof ? "Proven, above the asking price" : "Not shared yet"], ["Finance", lead.financeReady ? "Pre-qualified through Amlak" : "Not started"], ["First reply", lead.respondedMins !== undefined ? `${lead.respondedMins} minutes` : "Waiting"], ["Source", lead.source], ["Viewing", lead.viewingAt ? dateTime(lead.viewingAt) : "Not booked"]]} />
          </Card>
          <Card className="p-4">
            <div className="text-[14px] font-semibold">Hand off to finance</div>
            <p className="mt-1 text-[13px] text-muted">Send the buyer to the Amlak financing marketplace. You stay on the deal and see each step; the bank decides.</p>
            <Button className="mt-3" size="sm" variant="secondary" icon="landmark" onClick={() => {
              const amount = Math.round((listing?.price ?? property.value) * 0.8);
              const c = createCase("homefin", `Home finance for ${property.building}`, { customer: person.id, agent: meId, valuer: "valustrat", trustee: "conveyance", takaful: "salama" }, { propertyId: property.id, amount, finance: { product: "Home finance Ijara", amount, price: listing?.price ?? property.value, tenorYears: 25, income: person.income ?? 40000, offers: [] } });
              toast.success("Finance referral sent", { description: `${c.ref}. The buyer gives consent in the Amlak app.` });
            }}>Refer to finance</Button>
          </Card>
        </div>
      )}
    </Sheet>
  );
}

/* --------------------------------- Listings -------------------------------- */

export function ProListings({ param }: ScreenProps) {
  const { me, agencyId, isAgency } = useAgencyScope();
  const listings = useOS((s) => s.listings.filter((l) => l.agencyId === agencyId && (isAgency || l.agentId === me.id)));
  const properties = useOS((s) => s.properties);
  const people = useOS((s) => s.people);
  const addListing = useOS((s) => s.addListing);
  const [tab, setTab] = React.useState<"live" | "checks" | "all">("live");
  const [create, setCreate] = React.useState(param === "new");
  const [pid, setPid] = React.useState("pr24");
  const [purpose, setPurpose] = React.useState<"sale" | "rent">("sale");
  const [price, setPrice] = React.useState("1850000");
  const [permit, setPermit] = React.useState("7105184420");
  const rows = listings.filter((l) => (tab === "all" ? true : tab === "checks" ? l.status === "checks" || l.status === "rejected" : l.status === "live" || l.status === "offer"));
  return (
    <div>
      <PageHeader title={isAgency ? "Listings" : "My listings"} actions={<Button icon="plus" onClick={() => setCreate(true)}>New listing</Button>} />
      <Segmented value={tab} onChange={setTab} className="mb-4" options={[{ value: "live", label: "Live", count: listings.filter((l) => l.status === "live").length }, { value: "checks", label: "In checks", count: listings.filter((l) => l.status === "checks" || l.status === "rejected").length }, { value: "all", label: "All", count: listings.length }]} />
      <Card>
        <Table head={["Property", "Price", "Permit", "Agent", "Views", "Leads", "Status"]}>
          {rows.map((l) => {
            const p = properties.find((x) => x.id === l.propertyId)!;
            const a = people.find((x) => x.id === l.agentId);
            return (
              <tr key={l.id}>
                <td><div className="flex items-center gap-3"><Photo k={p.images[0]} className="size-11 shrink-0 rounded-[10px]" w={160} /><div className="min-w-0"><div className="truncate font-semibold">{p.building}</div><div className="text-[12px] text-muted">{p.community} · {l.purpose === "sale" ? "Sale" : "Rent"}</div></div></div></td>
                <td className="font-semibold tabular">{aed(l.price)}</td>
                <td className="tabular text-muted">{l.permit}</td>
                <td><div className="flex items-center gap-2"><Avatar person={a} size={24} /><span className="truncate">{a?.name.split(" ")[0]}</span></div></td>
                <td className="tabular">{num(l.views)}</td>
                <td className="tabular">{l.leads}</td>
                <td><Badge tone={l.status === "live" ? "success" : l.status === "checks" ? "warning" : l.status === "rejected" ? "danger" : "neutral"} dot>{l.status === "checks" ? "In checks" : l.status === "live" ? "Live" : l.status === "rejected" ? "Taken down" : l.status}</Badge></td>
              </tr>
            );
          })}
        </Table>
        {!rows.length && <Empty icon="list-checks" title="Nothing here" />}
      </Card>
      <Sheet open={create} onOpenChange={setCreate} title="New listing" sub="Checked against Dubai REST and Trakheesi before publishing" footer={<Button full size="lg" icon="send" onClick={() => {
        addListing({ propertyId: pid, purpose, price: parseInt(price) || 0, agentId: me.id === "p_lucas" ? "p_zainab" : me.id, agencyId, permit });
        setCreate(false); setTab("checks"); toast.success("Submitted for checks", { description: "Licence, permit and title are checked automatically. Flags go to the Amlak portal team." });
      }}>Submit for checks</Button>}>
        <div className="space-y-3">
          <Field label="Property" hint="Read from the DLD record. Title and owner come with it."><Select value={pid} onChange={(e) => setPid(e.target.value)}>{properties.filter((p) => p.status === "Ready").map((p) => <option key={p.id} value={p.id}>{p.title}, {p.community}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="For"><Select value={purpose} onChange={(e) => setPurpose(e.target.value as "sale" | "rent")}><option value="sale">Sale</option><option value="rent">Rent</option></Select></Field>
            <Field label="Price (AED)"><Input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
          </div>
          <Field label="Trakheesi permit number" hint="Issued by DLD against the owner's Form A."><Input value={permit} onChange={(e) => setPermit(e.target.value)} /></Field>
          <Card className="p-4"><div className="text-[13px] font-semibold">Photos and 3D</div><p className="mt-1 text-[13px] text-muted">12 photos from the last shoot are attached. Book a Matterport capture for a 3D tour from your plan credits.</p></Card>
        </div>
      </Sheet>
    </div>
  );
}

/* --------------------------------- Viewings -------------------------------- */

export function Viewings() {
  const { agentIds } = useAgencyScope();
  const leads = useOS((s) => s.leads.filter((l) => agentIds.includes(l.agentId) && l.viewingAt));
  const days = Array.from({ length: 6 }, (_, i) => new Date(Date.now() + i * 864e5));
  return (
    <div>
      <PageHeader title="Viewings" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {days.map((d) => {
          const items = leads.filter((l) => new Date(l.viewingAt!).toDateString() === d.toDateString());
          return (
            <Card key={d.toDateString()}>
              <CardHeader title={d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })} sub={`${items.length} viewing${items.length === 1 ? "" : "s"}`} icon="calendar" />
              <div className="divide-y divide-[var(--border)]">{items.length ? items.map((l) => <LeadRow key={l.id} l={l} showTime />) : <div className="px-5 pb-5 text-[13px] text-muted">Free</div>}</div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------- Deals ---------------------------------- */

export function Deals() {
  const { agentIds, agencyId, role } = useAgencyScope();
  const people = useOS((s) => s.people);
  const cases = useOS((s) => s.cases.filter((c) => (c.parties.agent && agentIds.includes(c.parties.agent)) || c.parties.agency === agencyId));
  const [tab, setTab] = React.useState<"active" | "done">("active");
  const mine = cases.filter((c) => c.status === "active" && canAct(role, c, people));
  const list = cases.filter((c) => c.status === (tab === "active" ? "active" : "done") && !mine.includes(c));
  return (
    <div>
      <PageHeader title="Deals" />
      {mine.length > 0 && <Section title="Your step" className="mt-0"><CaseList cases={mine} columns={3} /></Section>}
      <Segmented value={tab} onChange={setTab} className="mt-6" options={[{ value: "active", label: "In progress", count: cases.filter((c) => c.status === "active").length - mine.length }, { value: "done", label: "Closed", count: cases.filter((c) => c.status === "done").length }]} />
      <div className="mt-4"><CaseList cases={list} columns={3} empty="No deals here" /></div>
    </div>
  );
}

/* ------------------------------- Performance -------------------------------- */

export function Performance() {
  const { agentIds, isAgency } = useAgencyScope();
  const leads = useOS((s) => s.leads.filter((l) => agentIds.includes(l.agentId)));
  const weeks = [38, 44, 41, 52, 49, 58, 63, 61, 70, 74, 69, 81];
  const funnel: [string, number][] = [["Leads", 100], ["Contacted", 86], ["Viewing", 41], ["Offer", 14], ["Closed", 6.2]];
  return (
    <div>
      <PageHeader title="Performance" sub={isAgency ? "The agency against the targets you set on Amlak." : "Your numbers this quarter."} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Leads this quarter" value={num(weeks.reduce((a, b) => a + b, 0))} icon="users" trend={18.4} sub="vs last quarter" />
        <Stat label="Lead to viewing" value="41%" icon="calendar" tone="gold" trend={6.1} />
        <Stat label="Median first reply" value="9 min" icon="timer" tone="success" trend={-22} sub="faster" />
        <Stat label="Commission closed" value="AED 1.42M" icon="handshake" tone="brand" trend={12.7} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card><CardHeader icon="chart-column" title="Leads per week" /><div className="px-5 pb-5"><Bars data={weeks} labels={weeks.map((_, i) => `W${i + 1}`)} format={(v) => `${v} leads`} height={180} /></div></Card>
        <Card>
          <CardHeader icon="filter" title="From lead to close" />
          <div className="space-y-3 px-5 pb-5">
            {funnel.map(([k, v]) => <div key={k}><div className="flex justify-between text-[13px]"><span className="font-medium">{k}</span><span className="font-semibold tabular">{v}%</span></div><Progress value={v} tone={k === "Closed" ? "success" : "brand"} className="mt-1.5" /></div>)}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* -------------------------------- Oversight -------------------------------- */

/* The brokerage supervisor's view (S2 product session, 16 Dec 2026): how leads are shared out, which ones have
   waited too long, and the RERA items that put the brokerage at risk: broker cards, advertising permits and
   listing agreements. The supervisor can move a lead to another agent; the move is logged for Amlak's team. */
const RULES = [
  { id: "round", title: "Share leads evenly", detail: "Round robin across agents on shift, skipping anyone marked away." },
  { id: "area", title: "By community", detail: "Each agent covers set communities; leads follow the listing's area." },
  { id: "finance", title: "Finance-ready buyers first", detail: "Buyers with a pre-approval go to senior agents; others share evenly." },
] as const;
const SLA_MIN = 15;
function minsSince(iso: string) { return Math.max(0, Math.round((Date.now() - +new Date(iso)) / 60000)); }
function waited(m: number) { return m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; }

export function Oversight() {
  const { agencyId, agentIds } = useAgencyScope();
  const people = useOS((s) => s.people);
  const allLeads = useOS((s) => s.leads);
  const listings = useOS((s) => s.listings.filter((l) => l.agencyId === agencyId));
  const properties = useOS((s) => s.properties);
  const assign = useOS((s) => s.assignLead);
  const agents = people.filter((p) => agentIds.includes(p.id) && p.title !== undefined && !/Director|Manager/.test(p.title ?? ""));
  const leads = allLeads.filter((l) => agentIds.includes(l.agentId));
  const [rule, setRule] = React.useState<string>(() => { try { return localStorage.getItem("amlak-agency.rule") ?? "round"; } catch { return "round"; } });
  const [auto, setAuto] = React.useState<boolean>(() => { try { return localStorage.getItem("amlak-agency.auto") === "1"; } catch { return false; } });
  const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };
  const late = leads.filter((l) => l.stage === "new" && !l.respondedMins).map((l) => ({ l, m: minsSince(l.createdAt) })).filter((x) => x.m > SLA_MIN).sort((a, b) => b.m - a.m);
  const load = agents.map((a) => ({ a, open: leads.filter((l) => l.agentId === a.id && (l.stage === "new" || l.stage === "contacted")).length }));
  const lightest = [...load].sort((x, y) => x.open - y.open)[0]?.a;
  const noPermit = listings.filter((l) => !l.checks.permit);
  const live = listings.filter((l) => l.status === "live");
  const brn = agents.map((a, i) => ({ a, days: [212, 26, 143, 9][i % 4] }));
  return (
    <div>
      <PageHeader title="Oversight" sub="How leads reach your agents, the ones waiting too long, and the RERA items that need you this week." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={`No reply after ${SLA_MIN} min`} value={String(late.length)} icon="timer" tone={late.length ? "warning" : "success"} sub="new leads" />
        <Stat label="Finance-ready buyers waiting" value={String(leads.filter((l) => l.financeReady && (l.stage === "new" || l.stage === "contacted")).length)} icon="badge-check" tone="success" />
        <Stat label="Listings without a valid permit" value={String(noPermit.length)} icon="stamp" tone={noPermit.length ? "warning" : "success"} sub={`of ${listings.length} listings`} />
        <Stat label="Broker cards renewing in 30 days" value={String(brn.filter((b) => b.days <= 30).length)} icon="id-card" tone="info" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader icon="timer" title="Waiting too long" sub={`New leads with no reply after ${SLA_MIN} minutes, longest first`} />
          {late.length ? (
            <Table head={["Buyer", "Home", "Agent", "Waiting", "Move to"]}>
              {late.slice(0, 8).map(({ l, m }) => {
                const buyer = people.find((p) => p.id === l.personId);
                const listing = listings.find((x) => x.id === l.listingId);
                const prop = properties.find((p) => p.id === listing?.propertyId);
                const agent = people.find((p) => p.id === l.agentId);
                return (
                  <tr key={l.id}>
                    <td><div className="font-semibold">{buyer?.name ?? "Buyer"}</div><div className="text-[12px] text-muted">{l.financeReady ? "Pre-approved" : l.budgetProof ? "Budget shown" : "Not yet qualified"}</div></td>
                    <td className="max-w-[160px] truncate text-muted">{prop?.building ?? "Listing"}</td>
                    <td>{agent?.name.split(" ")[0] ?? "Unassigned"}</td>
                    <td className="tabular"><Badge tone={m > 240 ? "warning" : "neutral"}>{waited(m)}</Badge></td>
                    <td>
                      <Select className="min-w-[168px]" aria-label={`Move ${buyer?.name ?? "this lead"} to another agent`} value="" onChange={(e) => { if (!e.target.value) return; assign(l.id, e.target.value); toast.success("Lead moved", { description: `${people.find((p) => p.id === e.target.value)?.name} has it now. The buyer sees no change.` }); }}>
                        <option value="">Choose agent</option>
                        {agents.filter((a) => a.id !== l.agentId).map((a) => <option key={a.id} value={a.id}>{a.name}{a.id === lightest?.id ? " (lightest load)" : ""}</option>)}
                      </Select>
                    </td>
                  </tr>
                );
              })}
            </Table>
          ) : <Empty icon="circle-check" title="Every new lead has a reply" />}
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader icon="route" title="How new leads are shared" />
            <div className="space-y-2 px-5 pb-4">
              {RULES.map((r) => (
                <button key={r.id} type="button" onClick={() => { setRule(r.id); save("amlak-agency.rule", r.id); }} className={cn("flex w-full items-start gap-3 rounded-[12px] p-3 text-start ring-1 transition-colors", rule === r.id ? "bg-brand-soft ring-brand/40" : "ring-[var(--border)] hover:bg-surface-2")}>
                  <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full ring-2", rule === r.id ? "ring-brand" : "ring-gray-7")}>{rule === r.id && <span className="size-2 rounded-full bg-brand" />}</span>
                  <span><span className="block text-[14px] font-semibold">{r.title}</span><span className="block text-[12.5px] text-muted">{r.detail}</span></span>
                </button>
              ))}
              <label className="flex items-center justify-between gap-3 rounded-[12px] p-3 ring-1 ring-[var(--border)]">
                <span><span className="block text-[14px] font-semibold">Move unanswered leads automatically</span><span className="block text-[12.5px] text-muted">After {SLA_MIN} minutes without a reply, to the agent with the lightest load.</span></span>
                <Toggle on={auto} onChange={(v) => { setAuto(v); save("amlak-agency.auto", v ? "1" : "0"); }} />
              </label>
            </div>
          </Card>
          <Card>
            <CardHeader icon="users-round" title="Open leads by agent" />
            <div className="space-y-3 px-5 pb-5">
              {load.map(({ a, open }) => (
                <div key={a.id} className="flex items-center gap-3">
                  <Avatar person={a} size={28} />
                  <span className="w-28 truncate text-[13.5px] font-medium">{a.name}</span>
                  <Progress value={Math.min(100, open * 12)} className="flex-1" tone={open > 6 ? "warning" : "brand"} />
                  <span className="w-6 text-end text-[13px] font-semibold tabular">{open}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader icon="shield-check" title="RERA checks" sub="Items that would stop a listing or a deal" />
        <Table head={["Item", "Status", "What to do"]}>
          {noPermit.slice(0, 4).map((l) => (
            <tr key={l.id}><td><div className="font-semibold">{properties.find((p) => p.id === l.propertyId)?.building ?? l.id}</div><div className="text-[12px] text-muted">Listing {l.id}</div></td><td><Badge tone="warning">Advertising permit pending</Badge></td><td className="text-muted">Hidden from the portal until Trakheesi issues the permit</td></tr>
          ))}
          {brn.filter((b) => b.days <= 30).map(({ a, days }) => (
            <tr key={a.id}><td><div className="font-semibold">{a.name}</div><div className="text-[12px] text-muted">Broker card</div></td><td><Badge tone={days <= 14 ? "warning" : "info"}>Renews in {days} days</Badge></td><td className="text-muted">Renew on Dubai REST; listings pause if the card lapses</td></tr>
          ))}
          <tr><td><div className="font-semibold">{live.length} live listings</div><div className="text-[12px] text-muted">Form A on file</div></td><td><Badge tone="success">In order</Badge></td><td className="text-muted">Checked against the Madmoun permit on each listing</td></tr>
        </Table>
      </Card>
    </div>
  );
}

/* ----------------------------------- Team ---------------------------------- */

export function Team() {
  const { agencyId } = useAgencyScope();
  const people = useOS((s) => s.people.filter((p) => p.orgId === agencyId));
  const leads = useOS((s) => s.leads);
  const listings = useOS((s) => s.listings);
  return (
    <div>
      <PageHeader title="Team" actions={<Button icon="plus" variant="outline" onClick={() => toast("Invitation sent", { description: "The agent signs in with UAE Pass; their broker card is read from Dubai REST." })}>Invite agent</Button>} />
      <Card>
        <Table head={["Agent", "Broker card", "Listings", "Leads", "Median reply", "Status"]}>
          {people.map((p, i) => (
            <tr key={p.id}>
              <td><div className="flex items-center gap-3"><Avatar person={p} size={34} /><div><div className="font-semibold">{p.name}</div><div className="text-[12px] text-muted">{p.title}</div></div></div></td>
              <td className="tabular text-muted">BRN {41200 + i * 317}</td>
              <td className="tabular">{listings.filter((l) => l.agentId === p.id).length}</td>
              <td className="tabular">{leads.filter((l) => l.agentId === p.id).length}</td>
              <td className="tabular">{[7, 11, 14][i % 3]} min</td>
              <td><Badge tone="success" dot>Active</Badge></td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}

/* ---------------------------------- Billing -------------------------------- */

const PLANS = [
  { id: "starter", name: "Starter", price: 2950, items: ["10 live listings", "Lead inbox and routing", "Verified badge", "Basic insights"] },
  { id: "growth", name: "Growth", price: 7900, items: ["50 live listings", "CRM and team pipeline", "Finance hand-off with commission tracking", "12 3D captures a year"] },
  { id: "scale", name: "Scale", price: 14500, items: ["Unlimited listings", "API and feed import", "Developer project campaigns", "Priority placement"] },
];
export function Billing() {
  const { agencyId } = useAgencyScope();
  const invoices = useOS((s) => s.invoices.filter((i) => i.orgId === agencyId));
  const listings = useOS((s) => s.listings.filter((l) => l.agencyId === agencyId && l.status === "live"));
  return (
    <div>
      <PageHeader title="Plan and billing" />
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <Card key={p.id} className={cn("p-5", p.id === "growth" && "ring-2 ring-brand")}>
            <div className="flex items-center justify-between"><span className="text-[16px] font-semibold">{p.name}</span>{p.id === "growth" && <Badge tone="brand">Your plan</Badge>}</div>
            <div className="mt-2 text-[28px] font-bold tabular">{aed(p.price)}<span className="text-[13px] font-medium text-muted"> a month</span></div>
            <ul className="mt-3 space-y-2 text-[13px]">{p.items.map((x) => <li key={x} className="flex gap-2"><Icon name="check" className="mt-0.5 size-4 text-brand-ink" />{x}</li>)}</ul>
            {p.id === "growth" ? <div className="mt-4"><div className="flex justify-between text-[13px] text-muted"><span>Live listings</span><span className="font-semibold tabular text-foreground">{listings.length} of 50</span></div><Progress value={(listings.length / 50) * 100} className="mt-1.5" thin /></div> : <Button className="mt-4" full variant={p.id === "scale" ? "primary" : "outline"} onClick={() => toast("Plan change requested", { description: "Takes effect from the next billing date." })}>{p.id === "scale" ? "Upgrade" : "Switch"}</Button>}
          </Card>
        ))}
      </div>
      <Section title="Invoices">
        <Card>
          <Table head={["Period", "Item", "Amount", "Status", ""]}>
            {invoices.map((i) => <tr key={i.id}><td className="font-medium">{i.period}</td><td className="text-muted">{i.item}</td><td className="font-semibold tabular">{aed(i.amount)}</td><td><Badge tone={i.status === "paid" ? "success" : "warning"}>{i.status === "paid" ? "Paid" : "Due 5 Dec"}</Badge></td><td className="text-end"><Button size="sm" variant="ghost" icon="download" onClick={() => toast("Tax invoice prepared")}>PDF</Button></td></tr>)}
          </Table>
        </Card>
      </Section>
    </div>
  );
}
