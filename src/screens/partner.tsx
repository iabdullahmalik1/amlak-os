import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona, useRole, canAct, tasksFor } from "@/os/store";
import { JOURNEYS } from "@/os/journeys";
import type { Case } from "@/os/types";
import { aed, ago, cn, date, dateTime, greeting, num, pct, sum } from "@/lib/utils";
import { go } from "@/lib/router";
import { bankRate, rankBanks } from "@/lib/finance";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Bars, Button, Card, CardHeader, Dot, Empty, Field, Input, KV, OrgLogo, PageHeader, Photo, Progress, Section, Segmented, Sheet, Sparkline, Stat, Table } from "@/ui/kit";
import { CaseCard, CaseList, PartyMark, PartyName } from "@/ui/domain";
import type { ScreenProps } from "./shared";

function useMyOrg() {
  const me = usePersona();
  const org = useOS((s) => s.orgs.find((o) => o.id === me.orgId));
  return { me, org, orgId: me.orgId ?? "" };
}

/** Cases where my organisation is a party. */
function useOrgCases() {
  const { orgId } = useMyOrg();
  const cases = useOS((s) => s.cases);
  return React.useMemo(() => cases.filter((c) => Object.values(c.parties).includes(orgId) || c.finance?.offers.some((o) => o.bankId === orgId)), [cases, orgId]);
}

function CaseTable({ cases, empty = "Nothing waiting" }: { cases: Case[]; empty?: string }) {
  const role = useRole();
  const people = useOS((s) => s.people);
  if (!cases.length) return <Card><Empty icon="inbox" title={empty} /></Card>;
  return (
    <Card>
      <Table head={["Journey", "Customer", "Amount", "Step", "Updated", ""]}>
        {cases.map((c) => {
          const i = c.steps.findIndex((s) => s.status === "active");
          const st = JOURNEYS[c.journey].steps[i];
          const mine = canAct(role, c, people);
          return (
            <tr key={c.id} className="cursor-pointer" onClick={() => go("case", c.id)}>
              <td><div className="font-semibold">{c.title}</div><div className="text-[12px] text-muted">{JOURNEYS[c.journey].name} · {c.ref}</div></td>
              <td>{c.parties.customer ? <div className="flex items-center gap-2"><PartyMark id={c.parties.customer} size={24} /><PartyName id={c.parties.customer} /></div> : c.parties.developer ? <div className="flex items-center gap-2"><PartyMark id={c.parties.developer} size={24} /><PartyName id={c.parties.developer} /></div> : c.parties.landlord ? <PartyName id={c.parties.landlord} /> : null}</td>
              <td className="font-semibold tabular">{c.amount ? aed(c.amount, { compact: true }) : ""}</td>
              <td>{c.status === "done" ? <Badge tone="success">Complete</Badge> : <span className={cn("text-[13px]", mine && "font-semibold")}>{st?.label}</span>}</td>
              <td className="text-muted">{ago(c.updatedAt)}</td>
              <td className="text-end">{mine ? <Badge tone="gold" dot>Your step</Badge> : <Icon name="chevron-right" className="ms-auto size-4 text-subtle" />}</td>
            </tr>
          );
        })}
      </Table>
    </Card>
  );
}

/* ---------------------------------- Home ----------------------------------- */

/** Six months of work through Amlak OS and the service level, shown before the first case completes here. */
function PartnerPulse({ seed }: { seed: string }) {
  const h = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0);
  const vol = Array.from({ length: 6 }, (_, i) => 18 + ((h * (i + 3)) % 23) + i * 4);
  const months = Array.from({ length: 6 }, (_, i) => new Date(new Date().getFullYear(), new Date().getMonth() - 5 + i, 1).toLocaleDateString("en-GB", { month: "short" }));
  return (
    <div className="space-y-4 p-5">
      <Bars data={vol} labels={months} height={110} format={(n) => String(n)} />
      <div className="grid grid-cols-3 gap-2 text-[13px]">
        {[["Requests handled", String(vol.reduce((a, b) => a + b, 0))], ["Median turnaround", `${1 + (h % 3)}.${h % 10} days`], ["Within service level", `${94 + (h % 5)}%`]].map(([k, v]) => <div key={k} className="rounded-[12px] bg-surface-2 p-3 hairline"><div className="text-muted">{k}</div><div className="text-[17px] font-bold tabular">{v}</div></div>)}
      </div>
      <div className="flex items-start gap-2 rounded-[12px] bg-brand-soft/60 p-3 text-[13px] text-brand-ink"><Icon name="sparkles" className="mt-0.5 size-4 shrink-0" />Amlak AI: requests rise at month end, when transfers and payouts cluster. Clearing new requests within a day keeps you in the top band for routing.</div>
    </div>
  );
}

export function PartnerHome() {
  const role = useRole();
  const { me, org } = useMyOrg();
  const cases = useOS((s) => s.cases);
  const people = useOS((s) => s.people);
  const orgCases = useOrgCases();
  const tasks = tasksFor(role, cases, people);
  const done = orgCases.filter((c) => c.status === "done");
  const ledger = useOS((s) => s.ledger.filter((l) => org && (l.from.includes(org.short ?? "~") || l.to.includes(org.short ?? "~"))));
  const conn = useOS((s) => s.connectors.find((c) => c.orgId === org?.id));
  const K = KPIS[role.key]?.(orgCases, tasks.length) ?? [];
  return (
    <div>
      <PageHeader eyebrow={<span className="inline-flex items-center gap-2"><OrgLogo org={org} size={20} />{org?.name}</span>} title={greeting(me.name)} sub={INTRO[role.key] ?? "Your work on Amlak OS."} actions={<Button icon="inbox" onClick={() => go(role.nav[1].id)}>{role.nav[1].label}{tasks.length ? ` (${tasks.length})` : ""}</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Waiting for you" value={tasks.length} icon="inbox" tone="gold" sub="steps you can take now" />
        {K.map((k) => <Stat key={k.label} label={k.label} value={k.value} icon={k.icon} tone={k.tone ?? "brand"} sub={k.sub} />)}
      </div>
      <Section title="Waiting for you">
        <CaseList cases={tasks} columns={3} empty="Nothing waiting. New requests arrive here the moment Amlak OS routes them." />
      </Section>
      <div className="mt-7 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader icon="history" title="Recently completed" />
          <div className="divide-y divide-[var(--border)]">
            {done.slice(0, 5).map((c) => <button key={c.id} type="button" onClick={() => go("case", c.id)} className="flex w-full items-center gap-3 px-5 py-3 text-start hover:bg-surface-2"><Icon name="circle-check" className="size-5 text-success" /><span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{c.title}</span><span className="text-[12px] text-muted">{JOURNEYS[c.journey].name} · {c.ref}</span></span><span className="text-[12px] text-subtle">{ago(c.updatedAt)}</span></button>)}
            {!done.length && <PartnerPulse seed={role.key} />}
          </div>
        </Card>
        <Card>
          <CardHeader icon="cable" title="Your connection" action={<Badge tone="success" dot>Live</Badge>} />
          <div className="px-5 pb-5">
            <KV rows={[["Connected since", org?.since ? date(org.since) : "2026"], ["Interface", conn ? conn.name : "Amlak OS partner gateway"], ["Requests, last 24 hours", num(conn?.calls ?? 180 + orgCases.length * 11)], ["Success rate", `${conn?.success ?? 99.8}%`], ["Revenue share", org?.revShare ? (org.revShare < 0.05 ? `${(org.revShare * 100).toFixed(2)}% of financing placed` : `${pct(org.revShare * 100, 0)} of fees on referred business`) : "Per partner terms"]]} />
            <Button className="mt-3" size="sm" variant="outline" icon="arrow-right" onClick={() => go("x.integration")}>Connection details</Button>
          </div>
        </Card>
      </div>
      {ledger.length > 0 && (
        <Section title="Money through Amlak OS">
          <Card className="divide-y divide-[var(--border)]">{ledger.slice(0, 6).map((l) => <div key={l.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[14px]"><span className="min-w-0"><span className="block truncate font-medium">{l.memo}</span><span className="text-[12px] text-muted">{l.from} to {l.to} · {l.rail} · {ago(l.at)}</span></span><span className="font-semibold tabular">{aed(l.amount)}</span></div>)}</Card>
        </Section>
      )}
    </div>
  );
}

const INTRO: Record<string, string> = {
  bank: "Applications arrive complete: verified identity, consented income data, the property record and the valuation. You decide and stay financier of record.",
  valuer: "Valuation jobs from partner banks and the tokenization desk, with the title and comparable sales already attached.",
  trustee: "Transfers and financing registrations ready to book with DLD, with every document and fee confirmed.",
  pm: "Homes you manage for owners and token holders: rent, maintenance and monthly income.",
  consultant: "Stage certificates that release escrow and construction finance.",
  supplier: "Orders linked to certified stages, paid early by a funding partner once delivery is confirmed.",
  takaful: "Property and family takaful bound to financing as each deal reaches the cover step.",
  escrow: "Project escrow, investor cash held until issue, and releases against certified evidence.",
  issuer: "Approved properties ready to mint on the XRP Ledger, and the register you keep in step with DLD.",
  fundadmin: "Dealing, NAV and the investor register for Amlak funds.",
  telco: "Residents moving in who chose your home internet, with the address and the slot.",
  employer: "Salary band proofs requested by employees for rent and finance. Payslips never leave payroll.",
};

type K = { label: string; value: React.ReactNode; icon: string; sub?: string; tone?: "brand" | "gold" | "success" | "info" | "warning" };
const KPIS: Record<string, (cs: Case[], t: number) => K[]> = {
  bank: (cs) => [
    { label: "Financing via Amlak, 30 days", value: aed(sum(cs.filter((c) => c.journey === "homefin" && c.status === "done"), (c) => c.amount ?? 0) + 41800000, { compact: true }), icon: "landmark", sub: "62 accounts" },
    { label: "Offer win rate", value: "38%", icon: "target", tone: "success", sub: "of offers made" },
    { label: "Pool commitments", value: "AED 350M", icon: "layers", tone: "info", sub: "three pools" },
  ],
  valuer: () => [{ label: "Median turnaround", value: "26 h", icon: "timer", tone: "success" }, { label: "Jobs this month", value: "71", icon: "clipboard-check" }, { label: "Variance to sale price", value: "2.1%", icon: "target", tone: "info", sub: "median, last 90 days" }],
  trustee: () => [{ label: "Transfers this month", value: "118", icon: "stamp" }, { label: "Median booking", value: "2 days", icon: "timer", tone: "success", sub: "from NOC to DLD" }, { label: "Fees collected", value: "AED 496K", icon: "receipt", tone: "info" }],
  pm: () => [{ label: "Homes managed", value: "214", icon: "building" }, { label: "Occupancy", value: "96.3%", icon: "key-round", tone: "success" }, { label: "Paid to token holders", value: "AED 412K", icon: "coins", tone: "gold", sub: "this year" }],
  consultant: () => [{ label: "Projects", value: "4", icon: "hard-hat" }, { label: "Certificates this quarter", value: "9", icon: "clipboard-check", tone: "success" }, { label: "Released on certificates", value: "AED 192M", icon: "vault", tone: "info" }],
  supplier: () => [{ label: "Paid early this year", value: "AED 9.6M", icon: "zap", tone: "success" }, { label: "Days saved, median", value: "74", icon: "timer", tone: "info" }, { label: "Open orders", value: "2", icon: "truck" }],
  takaful: () => [{ label: "Policies bound", value: "164", icon: "shield" }, { label: "Bind rate", value: "71%", icon: "target", tone: "success", sub: "of financed homes" }, { label: "Commission paid to Amlak", value: "AED 26K", icon: "receipt", tone: "info", sub: "this year" }],
  escrow: () => [{ label: "Escrow balances", value: "AED 1.40B", icon: "vault" }, { label: "Investor cash held", value: "AED 13.1M", icon: "coins", tone: "gold", sub: "two open token offers" }, { label: "Releases this month", value: "AED 54.8M", icon: "arrow-up-right", tone: "info" }],
  issuer: () => [{ label: "Tokens issued via Amlak", value: "9", icon: "coins" }, { label: "Holders", value: "1,598", icon: "users", tone: "info" }, { label: "Register breaks", value: "0", icon: "check", tone: "success", sub: "three-way reconciled today" }],
  fundadmin: () => [{ label: "Funds administered", value: "3", icon: "chart-pie" }, { label: "Assets", value: "AED 248M", icon: "layers", tone: "info" }, { label: "NAV on time", value: "100%", icon: "check", tone: "success" }],
  telco: () => [{ label: "Installations booked", value: "312", icon: "wifi" }, { label: "Take-up at move-in", value: "34%", icon: "target", tone: "success" }, { label: "Revenue share paid", value: "AED 27K", icon: "receipt", tone: "info", sub: "this year" }],
  employer: () => [{ label: "Employers connected", value: "1,140", icon: "building-2" }, { label: "Proofs this month", value: "486", icon: "badge-check", tone: "success" }, { label: "Median proof time", value: "4 min", icon: "timer", tone: "info" }],
};

/* --------------------------------- Task queue ------------------------------- */

export function PartnerTasks() {
  const role = useRole();
  const cases = useOS((s) => s.cases);
  const people = useOS((s) => s.people);
  const orgCases = useOrgCases();
  const tasks = tasksFor(role, cases, people);
  const [tab, setTab] = React.useState<"now" | "all">("now");
  const item = role.nav[1];
  return (
    <div>
      <PageHeader title={item.label} sub={INTRO[role.key]} />
      <Segmented value={tab} onChange={setTab} className="mb-4" options={[{ value: "now", label: "Waiting for you", count: tasks.length }, { value: "all", label: "All journeys", count: orgCases.length }]} />
      <CaseTable cases={tab === "now" ? tasks : orgCases} />
    </div>
  );
}

/* -------------------------------- Connection -------------------------------- */

export function Integration() {
  const { org } = useMyOrg();
  const role = useRole();
  const [test, setTest] = React.useState<"idle" | "running" | "done">("idle");
  const scopes: Record<string, string[]> = {
    bank: ["applications.read", "offers.write", "decisions.write", "consents.verify", "pools.commit", "servicing.report"],
    valuer: ["jobs.read", "valuations.write", "property.read"], trustee: ["transfers.read", "registrations.write", "documents.read"],
    pm: ["tenancies.read", "collections.write", "distributions.write", "tickets.write"], consultant: ["projects.read", "certificates.write"],
    supplier: ["orders.read", "deliveries.write"], takaful: ["cover.read", "policies.write"], escrow: ["escrow.read", "releases.write", "clientmoney.read"],
    issuer: ["mint.write", "register.read", "register.reconcile", "dld.sync"], fundadmin: ["dealing.write", "nav.write", "register.write"],
    telco: ["movein.read", "installations.write"], employer: ["salary.proof.write"], lp: ["quotes.write", "orders.read", "positions.read"],
  };
  const events = ["case.step.activated", "case.step.completed", "consent.granted", "consent.revoked", "ledger.settled"];
  return (
    <div>
      <PageHeader title="Connection" />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <Card>
            <CardHeader icon="key-round" title="Access" />
            <div className="px-5 pb-5">
              <KV rows={[["Client", `${org?.short?.toLowerCase().replace(/[^a-z]/g, "")}-prod`], ["Environment", "Production, UAE region"], ["Key", "amk_live_••••••••••••7f3a"], ["Rotates", date(new Date(Date.now() + 41 * 864e5).toISOString())]]} />
              <div className="mt-4 text-[13px] font-semibold">Scopes</div>
              <div className="mt-2 flex flex-wrap gap-1.5">{(scopes[role.key] ?? ["cases.read"]).map((s) => <Badge key={s} tone="neutral" className="font-mono">{s}</Badge>)}</div>
            </div>
          </Card>
          <Card>
            <CardHeader icon="send" title="Webhooks" />
            <div className="divide-y divide-[var(--border)]">{events.map((e, i) => <div key={e} className="flex items-center gap-3 px-5 py-2.5 text-[13px]"><Dot tone="success" /><span className="flex-1 font-mono">{e}</span><span className="text-muted">{[412, 388, 96, 4, 520][i]} today</span></div>)}</div>
          </Card>
          <Card>
            <CardHeader icon="database" title="Example event" />
            <pre className="mx-5 mb-5 overflow-x-auto rounded-[14px] bg-deep p-4 text-[12px] leading-relaxed text-[#cfe9dc]">{`{
  "type": "case.step.activated",
  "case": "HF-24074",
  "journey": "homefin",
  "step": "offers",
  "party": "${org?.id}",
  "consent": { "id": "cn4", "purpose": "Home finance offer", "expires": "2027-01-21" },
  "property": { "titleDeed": "0333-2026-11532", "makani": "3191 98211" },
  "at": "${new Date().toISOString()}"
}`}</pre>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-3"><OrgLogo org={org} size={44} /><div><div className="text-[15px] font-semibold">{org?.name}</div><div className="text-[13px] text-muted">{org?.licence ?? org?.what}</div></div></div>
            <div className="mt-4 flex items-center gap-2"><Dot tone="success" pulse /><span className="text-[14px] font-semibold">Live since {org?.since ? date(org.since) : "2026"}</span></div>
            <Button className="mt-4" full variant="outline" icon="refresh-cw" loading={test === "running"} onClick={() => { setTest("running"); setTimeout(() => { setTest("done"); toast.success("42 of 42 contract tests passed", { description: "Sandbox, 1.8 seconds" }); }, 1500); }}>Run sandbox tests</Button>
            {test === "done" && <div className="mt-2 text-center text-[13px] font-medium text-success">All tests passed</div>}
          </Card>
          <Card className="p-5"><div className="text-[14px] font-semibold">Partner terms</div><p className="mt-1 text-[13px] text-muted">One agreement covers the portal, financing, tokenization, investment and liquidity businesses. Data is shared only for the purpose a customer consents to, under the UAE Personal Data Protection Law.</p></Card>
        </div>
      </div>
    </div>
  );
}

export function Statements() {
  const { org } = useMyOrg();
  const ledger = useOS((s) => s.ledger.filter((l) => org && (l.from.includes(org.short ?? "~") || l.to.includes(org.short ?? "~") || l.from.includes(org.name) || l.to.includes(org.name))));
  const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const vals = [12, 18, 21, 26, 31, 37].map((v) => v * 1000 + (org?.name.length ?? 5) * 913);
  return (
    <div>
      <PageHeader title="Statements" actions={<Button variant="outline" icon="download" onClick={() => toast("Statement prepared", { description: "November 2026, PDF and CSV" })}>November statement</Button>} />
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card><CardHeader icon="chart-column" title="Settled each month" /><div className="px-5 pb-5"><Bars data={vals} labels={months} format={(v) => aed(v)} height={160} /></div></Card>
        <Card className="p-5"><KV rows={[["Billing entity", "Amlak OS Platform"], ["Settlement", "Monthly, by the 5th, through the ledger"], ["Currency", "AED"], ["VAT", "5% where applicable, on tax invoices"], ["Disputes", "Raised in the app within 30 days"]]} /></Card>
      </div>
      <Section title="Movements">{ledger.length ? <Card className="divide-y divide-[var(--border)]">{ledger.map((l) => <div key={l.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[14px]"><span className="min-w-0"><span className="block truncate font-medium">{l.memo}</span><span className="text-[12px] text-muted">{l.ref} · {l.rail} · {dateTime(l.at)}</span></span><span className="font-semibold tabular">{aed(l.amount)}</span></div>)}</Card> : <Card><Empty icon="receipt" title="No movements this month" /></Card>}</Section>
    </div>
  );
}

/* ----------------------------------- Bank ----------------------------------- */

export function BankApplications() {
  const orgCases = useOrgCases();
  const role = useRole();
  const people = useOS((s) => s.people);
  const [tab, setTab] = React.useState<"action" | "home" | "rent" | "dev" | "all">("action");
  const rows = orgCases.filter((c) => tab === "all" ? true : tab === "action" ? c.status === "active" && canAct(role, c, people) : tab === "home" ? c.journey === "homefin" : tab === "rent" ? c.journey === "rentfin" : c.journey === "devfin" || c.journey === "supplier");
  return (
    <div>
      <PageHeader title="Applications" />
      <Segmented value={tab} onChange={setTab} className="mb-4" options={[{ value: "action", label: "Needs you", count: orgCases.filter((c) => c.status === "active" && canAct(role, c, people)).length }, { value: "home", label: "Home finance" }, { value: "rent", label: "Monthly rent" }, { value: "dev", label: "Construction and supply" }, { value: "all", label: "All" }]} />
      <CaseTable cases={rows} />
    </div>
  );
}

export function BankPools() {
  const pools = useOS((s) => s.pools);
  const orgs = useOS((s) => s.orgs);
  const { orgId } = useMyOrg();
  const commit = useOS((s) => s.commitTranche);
  const isBank = useRole().group === "finance";
  return (
    <div>
      <PageHeader title="Pools and commitments" sub={isBank ? "Financing originated on Amlak is grouped into pools. Tranches are placed at par with banks and investors before the book is built; you service the accounts as agent under wakala." : "Financing originated on Amlak is grouped into pools of Sharia-compliant home and rent finance. Tranches are placed at par before the book is built, and profit is paid monthly from the rent and instalments."} />
      <div className="space-y-4">
        {pools.map((p) => (
          <Card key={p.id}>
            <CardHeader icon="layers" title={p.name} sub={p.structure} action={<Badge tone={p.status === "Servicing" ? "success" : p.status === "Building" ? "warning" : "info"}>{p.status}</Badge>} />
            <div className="grid gap-4 px-5 pb-4 md:grid-cols-4">
              <div><div className="text-[12px] text-muted">Size</div><div className="text-[18px] font-bold tabular">{aed(p.target, { compact: true })}</div></div>
              <div><div className="text-[12px] text-muted">Financed so far</div><div className="text-[18px] font-bold tabular">{aed(p.financed, { compact: true })}</div><Progress value={(p.financed / p.target) * 100} thin className="mt-1.5" /></div>
              <div><div className="text-[12px] text-muted">Accounts</div><div className="text-[18px] font-bold tabular">{num(p.accounts)}</div></div>
              <div><div className="text-[12px] text-muted">Arrears over 30 days</div><div className="text-[18px] font-bold tabular">{pct(p.arrears)}</div></div>
            </div>
            <div className="border-t border-[var(--border)]">
              {p.tranches.map((t) => {
                const inv = orgs.find((o) => o.id === t.investorId);
                return (
                  <div key={t.name} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <span className="w-24 text-[14px] font-semibold">{t.name}</span>
                    <span className="w-28 text-[14px] tabular">{aed(t.size, { compact: true })}</span>
                    <span className="w-24 text-[14px] tabular text-muted">{t.profit.toFixed(2)}% a year</span>
                    <span className="flex min-w-0 flex-1 items-center gap-2">{inv ? <><OrgLogo org={inv} size={24} /><span className="truncate text-[13px]">{inv.short}</span></> : <span className="text-[13px] text-muted">Open for commitment</span>}</span>
                    {t.status === "open" && t.investorId && t.investorId !== orgId ? <Badge tone="warning">Offered</Badge> : t.status === "open" ? <Button size="sm" onClick={() => { commit(p.id, t.name, orgId); toast.success(`${t.name} committed`, { description: `${aed(t.size)} at ${t.profit}%, placed at par` }); }}>Commit</Button> : <Badge tone={t.status === "funded" ? "success" : "info"}>{t.status === "funded" ? "Funded" : "Committed"}</Badge>}
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* A partner bank's own products on Amlak OS (S2 product session, 16 Dec 2026: the bank's catalogue feeds the
   customer's top three). The bank sets its profit rate per product and sees, on a sample home, where it ranks and
   whether customers see it in their top three. Amlak only matches and refers; the bank decides each application. */
const SAMPLE_PRICE = 2_400_000;
export function BankProducts() {
  const { orgId, org } = useMyOrg();
  const products = useOS((s) => s.products);
  const orgs = useOS((s) => s.orgs);
  const rates = useOS((s) => s.bankRates);
  const setRate = useOS((s) => s.setBankRate);
  const mine = products.filter((p) => p.banks.includes(orgId));
  const others = products.filter((p) => !p.banks.includes(orgId) && p.status !== "draft");
  const [pick, setPick] = React.useState<string | undefined>(() => mine.find((p) => p.id === "fp1")?.id ?? mine[0]?.id);
  const sel = mine.find((p) => p.id === pick);
  const ranked = sel ? rankBanks(sel, SAMPLE_PRICE, orgs, rates) : [];
  const me = ranked.find((r) => r.bank.id === orgId);
  const inTop = (p: (typeof products)[number]) => (rankBanks(p, SAMPLE_PRICE, orgs, rates).find((r) => r.bank.id === orgId)?.rank ?? 9) <= 3;
  return (
    <div>
      <PageHeader title="Products on Amlak" sub={`The finance products ${org?.short ?? "your bank"} offers through Amlak. Your profit rate decides where you appear in the customer's top three on each home. Amlak passes qualified requests; you make the offer after your own checks.`} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Products listed" value={String(mine.length)} icon="layers" />
        <Stat label="In customers' top three" value={`${mine.filter(inTop).length} of ${mine.length}`} icon="trophy" tone="success" />
        <Stat label="Requests, last 30 days" value={num(mine.reduce((a, p) => a + Math.round(p.volume / 9_000_000), 0))} icon="inbox" tone="info" />
        <Stat label="Referral fee to Amlak" value={pct((org?.revShare ?? 0.0075) * 100, 2)} icon="percent" tone="warning" sub="of amount financed, on completion" />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Card>
          <CardHeader icon="list" title="Your products" sub="Tap a product to see how customers see it" />
          <div className="border-t border-[var(--border)]">
            {mine.map((p) => {
              const r = bankRate(p, orgId, rates);
              const top = inTop(p);
              return (
                <div key={p.id} role="button" tabIndex={0} onClick={() => setPick(p.id)} onKeyDown={(e) => e.key === "Enter" && setPick(p.id)} className={cn("flex flex-wrap items-center gap-3 border-b border-[var(--border)] px-5 py-3.5 last:border-0", pick === p.id ? "bg-brand-soft/60" : "hover:bg-surface-3/60")}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-semibold">{p.name}</span>
                    <span className="block text-[12.5px] text-muted">{p.structure} · {p.for} · up to {p.maxLtv}% · {p.tenorMax} {p.tenorMax === 1 ? "year" : "years"}</span>
                  </span>
                  {p.status !== "live" ? <Badge tone="warning">{p.status === "draft" ? "Needs approval" : "Paused"}</Badge> : top ? <Badge tone="success" icon="trophy">Top three</Badge> : <Badge>Not in top three</Badge>}
                  <span className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button type="button" aria-label={`Lower the ${p.name} rate`} onClick={() => setRate(p.id, orgId, r - 0.05)} className="grid size-8 place-items-center rounded-[8px] bg-surface-3 hover:bg-brand-soft"><Icon name="minus" className="size-4" /></button>
                    <span className="w-[64px] text-center text-[15px] font-bold tabular" aria-live="polite">{r.toFixed(2)}%</span>
                    <button type="button" aria-label={`Raise the ${p.name} rate`} onClick={() => setRate(p.id, orgId, r + 0.05)} className="grid size-8 place-items-center rounded-[8px] bg-surface-3 hover:bg-brand-soft"><Icon name="plus" className="size-4" /></button>
                  </span>
                </div>
              );
            })}
          </div>
          {!!others.length && <div className="border-t border-[var(--border)] px-5 py-3 text-[13px] text-muted">Also on Amlak, not yet offered by you: {others.map((p) => p.name).join(", ")}. Ask your Amlak partner manager to add one; each new product needs Amlak's Sharia and compliance sign-off before customers see it.</div>}
        </Card>
        {sel && (
          <Card>
            <CardHeader icon="smartphone" title="What a customer sees" sub={`${sel.name} on a home priced at ${aed(SAMPLE_PRICE, { compact: true })}`} action={me ? <Badge tone={me.rank <= 3 ? "success" : "neutral"}>You rank {me.rank} of {ranked.length}</Badge> : undefined} />
            <div className="space-y-2 px-5 pb-5">
              {ranked.map((r) => (
                <div key={r.bank.id} className={cn("flex items-center gap-3 rounded-[12px] px-3 py-2.5", r.bank.id === orgId ? "bg-brand-soft ring-1 ring-brand/30" : "bg-surface-2", r.rank > 3 && "opacity-55")}>
                  <span className="w-5 text-[13px] font-bold tabular text-muted">{r.rank}</span>
                  <OrgLogo org={r.bank} size={28} />
                  <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{r.bank.short}{r.bank.id === orgId ? " (you)" : ""}</span>
                  <span className="text-[13px] tabular text-muted">{r.rate.toFixed(2)}%</span>
                  <span className="w-[124px] whitespace-nowrap text-end text-[14px] font-semibold tabular">{aed(r.pay)}/mo</span>
                </div>
              ))}
              <div className="pt-1 text-[12.5px] text-muted">Only the first three show on the property page. Rates of other banks are their own published settings. Changes show to customers at once in this prototype; in production they follow your internal approval.</div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

export function BankBook() {
  const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const vals = [18.2, 24.6, 31.9, 36.4, 41.8, 47.3];
  return (
    <div>
      <PageHeader title="Financing book" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Outstanding" value="AED 312M" icon="book-open" />
        <Stat label="Accounts" value="168" icon="users" tone="info" />
        <Stat label="Arrears over 30 days" value="0.4%" icon="triangle-alert" tone="warning" sub="market reference 1.1%" />
        <Stat label="Collected on time" value="99.2%" icon="check" tone="success" sub="by direct debit" />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card><CardHeader icon="chart-column" title="New financing each month" /><div className="px-5 pb-5"><Bars data={vals} labels={months} format={(v) => `AED ${v}M`} height={180} /></div></Card>
        <Card><CardHeader icon="chart-pie" title="By product" /><div className="space-y-3 px-5 pb-5">{[["Ijara", 61], ["Diminishing musharaka", 27], ["Monthly rent", 7], ["Construction", 5]].map(([k, v]) => <div key={k as string}><div className="flex justify-between text-[13px]"><span>{k}</span><span className="font-semibold">{v}%</span></div><Progress value={v as number} className="mt-1.5" thin /></div>)}</div></Card>
      </div>
    </div>
  );
}

/* ----------------------------- Property manager ----------------------------- */

export function ManagedHomes() {
  const tenancies = useOS((s) => s.tenancies.filter((t) => t.managerId === "kaizen"));
  const properties = useOS((s) => s.properties);
  const tokens = useOS((s) => s.tokens);
  return (
    <div>
      <PageHeader title="Managed homes" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tenancies.map((t) => {
          const p = properties.find((x) => x.id === t.propertyId)!;
          const tok = tokens.find((x) => x.id === t.landlordId);
          return (
            <Card key={t.id} className="overflow-hidden">
              <Photo k={p.images[0]} className="aspect-[16/9]" w={600} overlay><div className="absolute left-3 top-3">{tok && <Badge tone="gold" className="!bg-[#DFC42B]">{tok.symbol} · {num(tok.investors)} holders</Badge>}</div><div className="absolute bottom-3 left-4 text-white"><div className="text-[15px] font-semibold">{p.building}</div><div className="text-[12px] text-white/75">{p.community}</div></div></Photo>
              <div className="p-4"><KV rows={[["Rent", `${aed(t.rent)} a year`], ["Plan", t.plan], ["Ejari", t.ejari], ["Lease ends", date(t.end)]]} /><Progress value={(t.paid / t.rent) * 100} className="mt-2" thin /><div className="mt-1 text-[12px] text-muted">{aed(t.paid)} collected</div></div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function Collections() {
  const tenancies = useOS((s) => s.tenancies.filter((t) => t.managerId === "kaizen"));
  const properties = useOS((s) => s.properties);
  const people = useOS((s) => s.people);
  const pay = useOS((s) => s.payRent);
  return (
    <div>
      <PageHeader title="Rent collection" />
      <Card>
        <Table head={["Home", "Tenant", "Plan", "Due this month", "Collected", ""]}>
          {tenancies.map((t) => {
            const p = properties.find((x) => x.id === t.propertyId)!;
            const ten = people.find((x) => x.id === t.tenantId);
            const due = t.plan === "Monthly" ? Math.round(t.rent / 12) : Math.round(t.rent / 4);
            return (
              <tr key={t.id}>
                <td className="font-semibold">{p.building}</td>
                <td><div className="flex items-center gap-2"><Avatar person={ten} size={24} />{ten?.name}</div></td>
                <td>{t.plan}{t.funderId ? <span className="text-muted"> · funded by DIB</span> : ""}</td>
                <td className="font-semibold tabular">{aed(due)}</td>
                <td className="tabular">{pct((t.paid / t.rent) * 100, 0)}</td>
                <td className="text-end"><Button size="sm" variant="outline" onClick={() => { pay(t.id, due); toast.success("Receipt posted", { description: `${aed(due)} for ${p.building}` }); }}>Record receipt</Button></td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </div>
  );
}

export function Distributions() {
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Live"));
  const tenancies = useOS((s) => s.tenancies);
  const properties = useOS((s) => s.properties);
  const approvals = useOS((s) => s.approvals);
  const me = usePersona();
  return (
    <div>
      <PageHeader title="Token income" />
      <div className="grid gap-4 lg:grid-cols-2">
        {tokens.map((t) => {
          const ten = tenancies.find((x) => x.propertyId === t.propertyId);
          const p = properties.find((x) => x.id === t.propertyId)!;
          const rent = Math.round((ten?.rent ?? p.rent) / 12);
          const sc = Math.round((p.serviceCharge * p.area) / 12);
          const mgmt = Math.round(rent * 0.05);
          const reserve = Math.round(rent * 0.03);
          const net = rent - sc - mgmt - reserve;
          const pending = approvals.find((a) => a.kind === "Payout" && a.title.includes(t.symbol) && a.status === "pending");
          return (
            <Card key={t.id} className="p-5">
              <div className="flex items-center justify-between"><div><div className="text-[15px] font-semibold">{p.building}</div><div className="text-[13px] text-muted">{t.symbol} · {num(t.investors)} holders · {num(t.supply)} tokens</div></div><Badge tone={pending ? "warning" : "neutral"}>{pending ? "With treasury" : "December"}</Badge></div>
              <div className="mt-3 text-[14px]">
                {[["Rent collected", rent], ["Service charge (Mollak)", -sc], ["Management, 5%", -mgmt], ["Maintenance reserve, 3%", -reserve]].map(([k, v]) => <div key={k as string} className="flex justify-between py-1"><span className="text-muted">{k}</span><span className="tabular">{aed(v as number)}</span></div>)}
                <div className="mt-1 flex justify-between border-t border-[var(--border)] pt-2 font-semibold"><span>To holders</span><span className="tabular">{aed(net)} · AED {(net / t.supply).toFixed(3)} a token</span></div>
              </div>
              {!pending && <Button className="mt-4" size="sm" icon="send" onClick={() => {
                useOS.setState((s) => ({ approvals: [{ id: `ap${Date.now()}`, ref: `APR-${3400 + (Date.now() % 500)}`, kind: "Payout", title: `Rental distribution, ${t.symbol}, December`, detail: `${aed(net)} to ${num(t.investors)} token holders from the Kaizen collection account.`, business: "tokenization", makerId: me.id, checker: ["treasury"], status: "pending", createdAt: new Date().toISOString(), amount: net }, ...s.approvals] }));
                useOS.getState().log({ title: `Payout file for ${t.symbol} submitted`, detail: `${aed(net)} waiting for treasury release`, tone: "info", actors: ["treasury", "pm"], business: "tokenization" });
                toast.success("Payout file sent to treasury", { description: "Amlak treasury releases it as the second signature." });
              }}>Submit payout file</Button>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function Maintenance() {
  const tickets = useOS((s) => s.tickets);
  const properties = useOS((s) => s.properties);
  const people = useOS((s) => s.people);
  const setTicket = useOS((s) => s.setTicket);
  return (
    <div>
      <PageHeader title="Maintenance" />
      <Card>
        <Table head={["Request", "Home", "Resident", "Raised", "Status", ""]}>
          {tickets.map((t) => (
            <tr key={t.id}>
              <td><div className="font-semibold">{t.title}</div><div className="text-[12px] text-muted">{t.category}{t.vendor ? ` · ${t.vendor}` : ""}</div></td>
              <td>{properties.find((p) => p.id === t.propertyId)?.building}</td>
              <td>{people.find((p) => p.id === t.personId)?.name}</td>
              <td className="text-muted">{ago(t.at)}</td>
              <td><Badge tone={t.status === "done" ? "success" : t.status === "scheduled" ? "info" : "warning"}>{t.status === "open" ? "Open" : t.status === "scheduled" ? "Visit booked" : "Done"}</Badge></td>
              <td className="text-end">{t.status !== "done" && <Button size="sm" variant="outline" onClick={() => { setTicket(t.id, t.status === "open" ? "scheduled" : "done"); toast.success(t.status === "open" ? "Visit booked" : "Closed"); }}>{t.status === "open" ? "Book visit" : "Close"}</Button>}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}

/* ---------------------------------- Escrow ---------------------------------- */

export function EscrowAccounts() {
  const projects = useOS((s) => s.projects.filter((p) => p.escrowBankId === "zand"));
  const orgs = useOS((s) => s.orgs);
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Offer open"));
  return (
    <div>
      <PageHeader title="Escrow accounts" />
      <Section title="Project escrow" className="mt-0">
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-center gap-3"><OrgLogo org={orgs.find((o) => o.id === p.developerId)} size={36} /><div className="min-w-0 flex-1"><div className="text-[15px] font-semibold">{p.name}</div><div className="text-[13px] text-muted">{p.community} · {p.progress}% built</div></div><div className="text-end"><div className="text-[17px] font-bold tabular">{aed(p.escrowBalance, { compact: true })}</div><div className="text-[12px] text-muted">balance</div></div></div>
              <div className="mt-4 space-y-2">{p.milestones.map((m) => <div key={m.name} className="flex items-center gap-2 text-[13px]"><Icon name={m.certified ? "circle-check" : "circle"} className={cn("size-4", m.certified ? "text-success" : "text-subtle")} /><span className="flex-1">{m.name} ({m.pct}%)</span><span className="tabular text-muted">{m.released ? aed(m.released, { compact: true }) : ""}</span></div>)}</div>
            </Card>
          ))}
        </div>
      </Section>
      <Section title="Token offers in escrow">
        <div className="grid gap-4 md:grid-cols-2">{tokens.map((t) => <Card key={t.id} className="flex items-center justify-between p-5"><div><div className="text-[15px] font-semibold">{t.name}</div><div className="text-[13px] text-muted">{t.symbol} · closes {t.closesAt ? ago(t.closesAt) : ""}</div></div><div className="text-end"><div className="text-[17px] font-bold tabular">{aed(t.sold * t.price * 1.02, { compact: true })}</div><div className="text-[12px] text-muted">held for {num(t.investors)} investors</div></div></Card>)}</div>
      </Section>
    </div>
  );
}

/* ---------------------------------- Issuer ---------------------------------- */

export function TokenRegister() {
  const tokens = useOS((s) => s.tokens);
  const holdings = useOS((s) => s.holdings);
  const properties = useOS((s) => s.properties);
  const [run, setRun] = React.useState(false);
  return (
    <div>
      <PageHeader title="Token register" actions={<Button variant="outline" icon="refresh-cw" loading={run} onClick={() => { setRun(true); setTimeout(() => { setRun(false); toast.success("Reconciled: 0 breaks", { description: "Register, ledger and DLD agree for every token." }); }, 1400); }}>Reconcile now</Button>} />
      <Card>
        <Table head={["Token", "Property", "Supply", "Issued", "Holders", "DLD certificate", "Status"]}>
          {tokens.map((t) => {
            const p = properties.find((x) => x.id === t.propertyId)!;
            return (
              <tr key={t.id}>
                <td><div className="font-mono font-semibold">{t.symbol}</div><div className="font-mono text-[11px] text-muted">{t.address.slice(0, 12)}…</div></td>
                <td><div className="font-medium">{p.building}</div><div className="text-[12px] text-muted">{p.community}</div></td>
                <td className="tabular">{num(t.supply)}</td>
                <td className="tabular">{num(t.status === "Live" ? t.supply : t.sold)}</td>
                <td className="tabular">{num(t.investors || holdings.filter((h) => h.assetId === t.id).length)}</td>
                <td className="font-mono text-[12px]">{t.dldCertificate ?? <span className="font-sans text-muted">Pending</span>}</td>
                <td><Badge tone={t.status === "Live" ? "success" : t.status === "Offer open" ? "gold" : "neutral"}>{t.status}</Badge></td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </div>
  );
}

/* -------------------------------- Fund admin -------------------------------- */

export function NavScreen() {
  const funds = useOS((s) => s.funds);
  return (
    <div>
      <PageHeader title="NAV" />
      <div className="grid gap-4 lg:grid-cols-3">
        {funds.map((f) => (
          <Card key={f.id} className="p-5">
            <div className="text-[15px] font-semibold">{f.short}</div>
            <div className="mt-1 text-[28px] font-bold tabular">AED {f.nav.toFixed(2)}</div>
            <div className="text-[13px] text-muted">{num(f.units)} units · {aed(f.nav * f.units, { compact: true })}</div>
            <Sparkline data={f.history} height={70} className="mt-3" />
            <KV className="mt-2" rows={[["Dealing", f.dealing], ["Last NAV", date(f.navDate)], ["Status", "Released"]]} />
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- Institution -------------------------------- */

export function InstitutionHome() {
  const me = usePersona();
  const holdings = useOS((s) => s.holdings.filter((h) => h.personId === me.id));
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const pools = useOS((s) => s.pools);
  const wallet = useOS((s) => s.wallets[me.id] ?? 0);
  const approvals = useOS((s) => s.approvals.filter((a) => a.makerId === me.id && a.status === "pending"));
  const val = (h: (typeof holdings)[number]) => { const t = tokens.find((x) => x.id === h.assetId); const f = funds.find((x) => x.id === h.assetId); return h.units * (t ? t.lastPrice : f?.nav ?? 0); };
  const tok = sum(holdings.filter((h) => h.kind === "token"), val);
  const fnd = sum(holdings.filter((h) => h.kind === "fund"), val);
  const committed = sum(pools.flatMap((p) => p.tranches.filter((t) => t.investorId === me.orgId)), (t) => t.size);
  return (
    <div>
      <PageHeader eyebrow="Al Noura Family Office" title="Overview" actions={<Button icon="layers" onClick={() => go("n.pools")}>Pool tranches</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Property tokens" value={aed(tok, { compact: true })} icon="coins" tone="gold" />
        <Stat label="Funds" value={aed(fnd, { compact: true })} icon="chart-pie" />
        <Stat label="Pool commitments" value={aed(committed, { compact: true })} icon="layers" tone="info" />
        <Stat label="Cash at Zand" value={aed(wallet, { compact: true })} icon="wallet" tone="success" />
      </div>
      {approvals.length > 0 && <Card className="mt-5 flex items-center gap-3 p-4"><Icon name="clock" className="size-5 text-warning" /><span className="flex-1 text-[14px]"><b>{approvals[0].title}</b> is waiting for Amlak treasury and compliance.</span><Badge tone="warning">Second check</Badge></Card>}
      <Section title="Mandate limits">
        <Card className="space-y-4 p-5">
          {[["Single property", 12, 20], ["Tokens in one community", 31, 40], ["Construction finance", 18, 25], ["Cash minimum", 26, 10]].map(([k, v, l]) => <div key={k as string}><div className="flex justify-between text-[13px]"><span>{k}</span><span className="tabular"><b>{v}%</b> <span className="text-muted">limit {l}%</span></span></div><Progress value={((v as number) / (l as number)) * 100 > 100 ? 100 : ((v as number) / (l as number)) * 100} tone={(v as number) > (l as number) && k !== "Cash minimum" ? "danger" : "brand"} className="mt-1.5" thin /></div>)}
        </Card>
      </Section>
      <Section title="Open offers" action={<Button size="sm" variant="ghost" onClick={() => go("c.invest")}>All</Button>}>
        <div className="grid gap-3 md:grid-cols-2">{tokens.filter((t) => t.status === "Offer open").map((t) => <Card key={t.id} className="flex items-center justify-between p-4" onClick={() => go("c.asset", t.id)}><span><span className="block text-[15px] font-semibold">{t.name}</span><span className="text-[13px] text-muted">{t.symbol} · {pct(t.netYield)} net · {pct((t.sold / t.supply) * 100, 0)} subscribed</span></span><Icon name="chevron-right" className="size-4 text-subtle" /></Card>)}</div>
      </Section>
    </div>
  );
}

export function InstitutionPools() {
  return <BankPools />;
}

/* ----------------------------- Liquidity provider --------------------------- */

export function MarketMaking() {
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Live"));
  const orders = useOS((s) => s.orders.filter((o) => o.venue === "secondary" && o.status === "open"));
  const holdings = useOS((s) => s.holdings.filter((h) => h.personId === "p_rami"));
  const people = useOS((s) => s.people);
  const placeOrder = useOS((s) => s.placeOrder);
  const [spread, setSpread] = React.useState<Record<string, number>>({});
  return (
    <div>
      <PageHeader eyebrow="Al Mal Capital" title="Market making" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Inventory value" value={aed(sum(holdings, (h) => h.units * (tokens.find((t) => t.id === h.assetId)?.lastPrice ?? 100)), { compact: true })} icon="layers" />
        <Stat label="Quote uptime today" value="99.4%" icon="activity" tone="success" />
        <Stat label="Filled today" value="AED 184K" icon="repeat" tone="info" sub="31 fills" />
        <Stat label="Spread earned, month" value="AED 21.6K" icon="trending-up" tone="gold" sub="your share after the pool fee" />
      </div>
      <Section title="Your quotes">
        <Card>
          <Table head={["Token", "Last", "Daily band", "Your bid", "Your ask", "Inventory", ""]}>
            {tokens.map((t) => {
              const s = spread[t.id] ?? 0.8;
              const h = holdings.find((x) => x.assetId === t.id);
              return (
                <tr key={t.id}>
                  <td className="font-mono font-semibold">{t.symbol}</td>
                  <td className="tabular">AED {t.lastPrice.toFixed(2)}</td>
                  <td className="tabular text-muted">{(t.lastPrice * 0.95).toFixed(2)} to {(t.lastPrice * 1.05).toFixed(2)}</td>
                  <td className="font-semibold tabular text-success">{(t.lastPrice * (1 - s / 200)).toFixed(2)}</td>
                  <td className="font-semibold tabular text-danger">{(t.lastPrice * (1 + s / 200)).toFixed(2)}</td>
                  <td className="tabular">{num(h?.units ?? 0)}</td>
                  <td className="text-end"><div className="inline-flex items-center gap-1"><Button size="sm" variant="ghost" onClick={() => setSpread({ ...spread, [t.id]: Math.max(0.2, s - 0.2) })}>Tighter</Button><Button size="sm" variant="ghost" onClick={() => setSpread({ ...spread, [t.id]: s + 0.2 })}>Wider</Button></div></td>
                </tr>
              );
            })}
          </Table>
        </Card>
      </Section>
      <Section title="Sell orders from investors">
        <Card className="divide-y divide-[var(--border)]">
          {orders.filter((o) => o.kind === "sell" && o.personId !== "p_rami").map((o) => {
            const t = tokens.find((x) => x.id === o.assetId);
            return (
              <div key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <Avatar person={people.find((p) => p.id === o.personId)} size={30} />
                <span className="min-w-0 flex-1 text-[14px]"><b>{num(o.units)} {t?.symbol}</b> at AED {o.price.toFixed(2)} <span className="text-muted">· {ago(o.at)}</span></span>
                <Button size="sm" onClick={() => {
                  useOS.setState((s) => ({ orders: s.orders.map((x) => (x.id === o.id ? { ...x, status: "pending" as const } : x)) }));
                  placeOrder({ personId: "p_rami", assetId: o.assetId, kind: "buy", venue: "secondary", units: o.units, price: o.price });
                  toast.success("Filled", { description: `${num(o.units)} ${t?.symbol} bought at AED ${o.price.toFixed(2)}` });
                }}>Fill</Button>
              </div>
            );
          })}
          {!orders.some((o) => o.kind === "sell" && o.personId !== "p_rami") && <Empty icon="repeat" title="No sell orders waiting" />}
        </Card>
      </Section>
    </div>
  );
}

