import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona, useRole, canAct, tasksFor } from "@/os/store";
import { aed, ago, cn, date, greeting, num, pct, sum } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Bars, Button, Card, CardHeader, Empty, Field, Input, KV, OrgLogo, PageHeader, Photo, Progress, Section, Segmented, Select, Sheet, Stat, Table } from "@/ui/kit";
import { CaseCard, CaseList, PartyMark, PartyName } from "@/ui/domain";
import type { ScreenProps } from "./shared";
import { JOURNEYS } from "@/os/journeys";

function useDev() {
  const me = usePersona();
  const role = useRole();
  const devId = role.key === "developer" ? me.orgId! : undefined;
  const projects = useOS((s) => s.projects.filter((p) => !devId || p.developerId === devId));
  const cases = useOS((s) => s.cases.filter((c) => (devId ? c.parties.developer === devId || c.parties.landlord === devId : c.parties.consultant === me.orgId)));
  return { me, role, devId, projects, cases };
}

export function DevHome() {
  const { me, role, projects, cases } = useDev();
  const people = useOS((s) => s.people);
  const all = useOS((s) => s.cases);
  const org = useOS((s) => s.orgs.find((o) => o.id === me.orgId));
  const tasks = tasksFor(role, all, people);
  const units = sum(projects, (p) => p.units);
  const sold = sum(projects, (p) => p.sold);
  const escrow = sum(projects, (p) => p.escrowBalance);
  return (
    <div>
      <PageHeader eyebrow={<span className="inline-flex items-center gap-2"><OrgLogo org={org} size={20} />{org?.name}</span>} title={greeting(me.name)} sub="Sales, Oqood registrations, escrow releases, construction finance and tokenization for your projects." actions={<Button icon="plus" onClick={() => go("d.tokenize")}>Tokenize units</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Units sold" value={`${num(sold)} of ${num(units)}`} icon="building-2" sub={pct((sold / units) * 100, 0)} />
        <Stat label="Sales via Amlak, 30 days" value="AED 38.4M" icon="trending-up" tone="success" sub="22 units, 9 agencies" />
        <Stat label="Escrow balance" value={aed(escrow, { compact: true })} icon="vault" tone="info" />
        <Stat label="Waiting for you" value={tasks.length} icon="inbox" tone="gold" />
      </div>
      {tasks.length > 0 && <Section title="Waiting for you"><CaseList cases={tasks} columns={3} /></Section>}
      <Section title="Projects" action={<Button size="sm" variant="ghost" onClick={() => go("d.projects")}>All</Button>}>
        <div className="grid gap-4 md:grid-cols-2">{projects.map((p) => <ProjectCard key={p.id} id={p.id} />)}</div>
      </Section>
      <Section title="Recent activity">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{cases.slice(0, 6).map((c) => <CaseCard key={c.id} c={c} />)}</div>
      </Section>
    </div>
  );
}

function ProjectCard({ id }: { id: string }) {
  const p = useOS((s) => s.projects.find((x) => x.id === id))!;
  const dev = useOS((s) => s.orgs.find((o) => o.id === p.developerId));
  return (
    <Card className="overflow-hidden" onClick={() => go("d.projects", p.id)}>
      <Photo k={p.image} className="aspect-[16/8]" w={900} overlay>
        <div className="absolute left-3 top-3 flex gap-1.5"><Badge tone="dark">Handover {p.handover}</Badge>{p.tokenized && <Badge tone="gold">Tokens</Badge>}</div>
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white"><div><div className="text-[18px] font-semibold">{p.name}</div><div className="text-[12.5px] text-white/75">{p.community}</div></div><OrgLogo org={dev} size={30} /></div>
      </Photo>
      <div className="grid grid-cols-3 gap-3 p-4 text-[12px]">
        <div><div className="text-subtle">Sold</div><div className="text-[15px] font-semibold tabular">{pct((p.sold / p.units) * 100, 0)}</div></div>
        <div><div className="text-subtle">Built</div><div className="text-[15px] font-semibold tabular">{p.progress}%</div></div>
        <div><div className="text-subtle">From</div><div className="text-[15px] font-semibold tabular">{aed(p.priceFrom, { compact: true })}</div></div>
      </div>
      <div className="px-4 pb-4"><Progress value={p.progress} tone="gold" thin /></div>
    </Card>
  );
}

export function Projects({ param }: ScreenProps) {
  const { projects } = useDev();
  const p = projects.find((x) => x.id === param);
  const orgs = useOS((s) => s.orgs);
  if (!p) return (
    <div>
      <PageHeader title="Projects" sub="Registered with DLD, each with its own RERA escrow account." />
      <div className="grid gap-4 md:grid-cols-2">{projects.map((x) => <ProjectCard key={x.id} id={x.id} />)}</div>
    </div>
  );
  const avail = p.units - p.sold - p.reserved;
  const floors = Array.from({ length: 10 }, (_, f) => Array.from({ length: 8 }, (_, u) => {
    const k = (f * 8 + u) * 37 % 100;
    return k < (p.sold / p.units) * 100 ? "sold" : k < ((p.sold + p.reserved) / p.units) * 100 ? "reserved" : "available";
  }));
  return (
    <div>
      <button type="button" onClick={() => go("d.projects")} className="mb-3 inline-flex items-center gap-1 text-[13.5px] font-semibold text-muted hover:text-foreground"><Icon name="chevron-left" className="size-4" /> Projects</button>
      <Card className="overflow-hidden">
        <Photo k={p.image} className="h-[220px]" w={1600} overlay><div className="absolute bottom-5 left-5 text-white"><div className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-white/70">{p.community} · {orgs.find((o) => o.id === p.developerId)?.short}</div><div className="text-[28px] font-bold">{p.name}</div><div className="text-[13.5px] text-white/80">Handover {p.handover} · {p.plan}</div></div></Photo>
        <div className="grid grid-cols-2 gap-4 p-5 md:grid-cols-5">
          {[["Units", num(p.units)], ["Sold", num(p.sold)], ["Reserved", num(p.reserved)], ["Available", num(avail)], ["Escrow", aed(p.escrowBalance, { compact: true })]].map(([k, v]) => <div key={k}><div className="text-[12px] text-muted">{k}</div><div className="text-[20px] font-bold tabular">{v}</div></div>)}
        </div>
      </Card>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader icon="building-2" title="Inventory" sub="Levels 1 to 10 shown. Reservations hold for 72 hours." />
          <div className="space-y-1 px-5 pb-5">
            {floors.map((row, f) => (
              <div key={f} className="flex items-center gap-1"><span className="w-8 text-[11px] text-subtle">L{10 - f}</span>{row.map((st, u) => <span key={u} className={cn("h-6 flex-1 rounded-[6px]", st === "sold" ? "bg-brand" : st === "reserved" ? "bg-amlak-gold" : "bg-surface-3 hairline")} title={st} />)}</div>
            ))}
            <div className="mt-3 flex gap-4 text-[12px] text-muted"><span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-brand" />Sold</span><span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-amlak-gold" />Reserved</span><span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-surface-3 hairline" />Available</span></div>
          </div>
        </Card>
        <Card>
          <CardHeader icon="vault" title="Escrow and stages" sub={`Escrow bank: ${orgs.find((o) => o.id === p.escrowBankId)?.name}. Releases need a consultant certificate.`} />
          <div className="space-y-3 px-5 pb-5">
            {p.milestones.map((m) => (
              <div key={m.name} className="flex items-center gap-3">
                <span className={cn("grid size-8 place-items-center rounded-full", m.certified ? "bg-success-soft text-success" : p.progress >= m.pct - 25 && p.progress < m.pct ? "bg-gold-soft text-gold-ink" : "bg-surface-3 text-subtle")}><Icon name={m.certified ? "check" : "hard-hat"} className="size-4" /></span>
                <div className="min-w-0 flex-1"><div className="text-[13.5px] font-semibold">{m.name}</div><div className="text-[12px] text-muted">at {m.pct}% complete</div></div>
                <span className="text-right text-[13px] tabular">{m.released ? aed(m.released, { compact: true }) : m.certified ? "Certified" : p.progress >= m.pct - 25 && p.progress < m.pct ? "In progress" : ""}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function DevSales() {
  const { cases, role } = useDev();
  const people = useOS((s) => s.people);
  const sales = cases.filter((c) => c.journey === "offplan");
  const mine = sales.filter((c) => c.status === "active" && canAct(role, c, people));
  return (
    <div>
      <PageHeader title="Sales and Oqood" sub="Reservations from agencies and buyers on Amlak, registered in Oqood against the project. Deposits go only into the project escrow." />
      {mine.length > 0 && <Section title="Register in Oqood" className="mt-0"><CaseList cases={mine} columns={2} /></Section>}
      <Section title="All sales">
        <Card>
          <Table head={["Unit", "Buyer", "Agency", "Price", "Stage", "Updated"]}>
            {sales.map((c) => {
              const i = c.steps.findIndex((s) => s.status === "active");
              return (
                <tr key={c.id} className="cursor-pointer" onClick={() => go("case", c.id)}>
                  <td className="font-semibold">{c.title}</td>
                  <td><div className="flex items-center gap-2"><PartyMark id={c.parties.customer} size={24} /><PartyName id={c.parties.customer} /></div></td>
                  <td><PartyName id={c.parties.agent} /></td>
                  <td className="font-semibold tabular">{aed(c.amount ?? 0)}</td>
                  <td>{c.status === "done" ? <Badge tone="success">Registered</Badge> : <Badge tone="gold">{JOURNEYS.offplan.steps[i]?.label}</Badge>}</td>
                  <td className="text-muted">{ago(c.updatedAt)}</td>
                </tr>
              );
            })}
          </Table>
        </Card>
      </Section>
    </div>
  );
}

export function DevFinance() {
  const { cases, projects } = useDev();
  const so = useOS((s) => s.supplierOrders);
  const orgs = useOS((s) => s.orgs);
  const fin = cases.filter((c) => c.journey === "devfin" || c.journey === "supplier");
  return (
    <div>
      <PageHeader title="Construction finance" sub="Istisna'a stage funding and early payment for suppliers, released only on certified stages and confirmed deliveries." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Facility" value="AED 250M" icon="landmark" sub="Construction Istisna'a Pool 2026-1" />
        <Stat label="Drawn" value="AED 96M" icon="arrow-down-left" tone="info" />
        <Stat label="Suppliers paid early" value={aed(sum(so.filter((o) => o.status.startsWith("paid")), (o) => o.amount), { compact: true })} icon="truck" tone="success" />
        <Stat label="Profit rate" value="6.2%" icon="percent" tone="gold" sub="Tranche A, DIB" />
      </div>
      <Section title="Stage funding and supply"><CaseList cases={fin} columns={2} /></Section>
      <Section title="Supplier orders">
        <Card>
          <Table head={["Item", "Project", "Supplier", "Amount", "Stage", "Status"]}>
            {so.map((o) => <tr key={o.id}><td className="font-semibold">{o.item}</td><td>{projects.find((p) => p.id === o.projectId)?.name ?? ""}</td><td><div className="flex items-center gap-2"><OrgLogo org={orgs.find((x) => x.id === o.supplierId)} size={24} />{orgs.find((x) => x.id === o.supplierId)?.short}</div></td><td className="font-semibold tabular">{aed(o.amount, { compact: true })}</td><td className="text-muted">{o.stage}</td><td><Badge tone={o.status.startsWith("paid") ? "success" : o.status === "confirmed" ? "info" : "warning"}>{o.status}</Badge></td></tr>)}
          </Table>
        </Card>
      </Section>
    </div>
  );
}

export function DevTokenize() {
  const { me, devId, cases } = useDev();
  const createCase = useOS((s) => s.createCase);
  const properties = useOS((s) => s.properties.filter((p) => p.status === "Ready"));
  const [open, setOpen] = React.useState(false);
  const [pid, setPid] = React.useState("pr22");
  const tk = cases.filter((c) => c.journey === "tokenize");
  return (
    <div>
      <PageHeader title="Tokenize" sub="Sell completed units in small shares to UAE residents through the DLD Real Estate Tokenization Project. Ctrl Alt issues; DLD records the certificate; Kaizen manages." actions={<Button icon="plus" variant="gold" onClick={() => setOpen(true)}>Submit units</Button>} />
      <div className="grid gap-3 md:grid-cols-3">
        {[["Sell completed stock at full value", "Residents buy from AED 2,000. You keep the units you do not offer."], ["Paid when the offer closes", "Investor cash is held in escrow at Zand and released to you after DLD records the certificate."], ["Your buyers, your brand", "Show the offer to your own customer list; Amlak handles onboarding, KYC and servicing."]].map(([t, d]) => <Card key={t} className="p-4"><div className="text-[14px] font-semibold">{t}</div><p className="mt-1 text-[12.5px] text-muted">{d}</p></Card>)}
      </div>
      <Section title="Your submissions">{tk.length ? <CaseList cases={tk} columns={3} /> : <Card><Empty icon="coins" title="No units submitted yet" text="Submit completed units to start due diligence." action={<Button onClick={() => setOpen(true)}>Submit units</Button>} /></Card>}</Section>
      <Sheet open={open} onOpenChange={setOpen} title="Submit units for tokenization" footer={<Button full size="lg" variant="gold" icon="send" onClick={() => {
        const p = properties.find((x) => x.id === pid)!;
        const c = createCase("tokenize", p.title, { landlord: devId ?? me.id, valuer: "valustrat", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: p.id, amount: p.value });
        setOpen(false); toast.success("Submitted", { description: "Amlak OS verifies the company and its owners, then ValuStrat values the unit." }); go("case", c.id);
      }}>Submit</Button>}>
        <Field label="Unit" hint="Completed units with a title deed in the company's name."><Select value={pid} onChange={(e) => setPid(e.target.value)}>{properties.map((p) => <option key={p.id} value={p.id}>{p.title}, {p.community}</option>)}</Select></Field>
        <Card className="mt-4 p-4"><KV rows={[["Documents", "Title deed, trade licence, board resolution"], ["Valuer", "ValuStrat, from the DLD register"], ["Issuer", "Ctrl Alt, VARA licensed"], ["Manager", "Kaizen AMS"]]} /></Card>
      </Sheet>
    </div>
  );
}

export function DevBrokers() {
  const orgs = useOS((s) => s.orgs.filter((o) => o.kind === "brokerage"));
  const vals = [11, 9, 7, 6, 5, 4, 3];
  return (
    <div>
      <PageHeader title="Broker channel" sub="Agencies selling your projects on Amlak, with commission released automatically when the Oqood registration completes." />
      <Card>
        <Table head={["Agency", "Units sold, 90 days", "Value", "Commission due", "Status"]}>
          {orgs.map((o, i) => <tr key={o.id}><td><div className="flex items-center gap-3"><OrgLogo org={o} size={30} /><span className="font-semibold">{o.name}</span></div></td><td className="tabular">{vals[i] ?? 2}</td><td className="tabular">{aed((vals[i] ?? 2) * 1680000, { compact: true })}</td><td className="font-semibold tabular">{aed((vals[i] ?? 2) * 1680000 * 0.04, { compact: true })}</td><td><Badge tone="success" dot>Active</Badge></td></tr>)}
        </Table>
      </Card>
    </div>
  );
}
