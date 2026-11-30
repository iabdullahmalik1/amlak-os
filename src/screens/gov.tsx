import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona, useRole, tasksFor } from "@/os/store";
import { SERIES } from "@/os/seed";
import type { TokenAsset } from "@/os/types";
import { aed, ago, cn, compact, date, dateShort, dateTime, greeting, num, pct, sum } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Bars, Button, Card, CardHeader, Empty, KV, OrgLogo, PageHeader, Progress, Section, Segmented, Sheet, Sparkline, Stat, Table } from "@/ui/kit";
import { CaseList } from "@/ui/domain";
import type { ScreenProps } from "./shared";

const last = (a: number[]) => a[a.length - 1];

function useRegulator() {
  const role = useRole();
  const orgs = useOS((s) => s.orgs);
  return { role, org: orgs.find((o) => o.id === role.key) };
}

/* --------------------------------- Overview --------------------------------- */

export function GovHome() {
  const { role, org } = useRegulator();
  const me = usePersona();
  const cases = useOS((s) => s.cases);
  const people = useOS((s) => s.people);
  const tokens = useOS((s) => s.tokens);
  const listings = useOS((s) => s.listings);
  const events = useOS((s) => s.events);
  const tasks = tasksFor(role, cases, people);
  const live = tokens.filter((t) => t.status === "Live" || t.status === "Funded");
  const intro: Record<string, string> = {
    dld: "Registrations, listing permits and the property token register, as filed by Amlak OS through the DLD connection.",
    vara: "Token issuance, the resale market and client assets under the VARA rulebooks, with surveillance alerts as they are raised.",
    cbuae: "Home and rent finance arranged through Amlak with partner banks, consumer protection data and Open Finance consents.",
  };
  const kpis: Record<string, React.ReactNode> = {
    dld: (
      <>
        <Stat label="Token certificates issued" value={live.length} icon="stamp" sub="property token ownership" />
        <Stat label="Token transfers recorded" value={num(4812)} icon="arrow-left-right" tone="info" sub="since launch" />
        <Stat label="Listings with valid permit" value="99.2%" icon="badge-check" tone="success" sub={`${num(last(SERIES.listings))} live`} />
        <Stat label="Waiting for DLD" value={tasks.length} icon="inbox" tone="gold" sub="certificates and registrations" />
      </>
    ),
    vara: (
      <>
        <Stat label="Tokens under supervision" value={tokens.filter((t) => t.status !== "Submitted").length} icon="coins" tone="gold" />
        <Stat label="Raised in primary offers" value={aed(sum(tokens, (t) => t.sold * t.price), { compact: true })} icon="trending-up" />
        <Stat label="Resale volume, month" value={`AED ${last(SERIES.resale)}M`} icon="repeat" tone="info" />
        <Stat label="Open surveillance alerts" value="1" icon="triangle-alert" tone="warning" sub="under review by Amlak" />
      </>
    ),
    cbuae: (
      <>
        <Stat label="Financing arranged, month" value={`AED ${last(SERIES.financing)}M`} icon="landmark" />
        <Stat label="Within LTV limits" value="100%" icon="shield-check" tone="success" sub="checked before routing" />
        <Stat label="Median debt burden" value="31.8%" icon="gauge" tone="info" sub="limit 50%" />
        <Stat label="Complaints open" value="3" icon="message-square" tone="warning" sub="median 4.1 days to resolve" />
      </>
    ),
  };
  return (
    <div>
      <PageHeader eyebrow={<span className="inline-flex items-center gap-2"><OrgLogo org={org} size={20} />{org?.name}</span>} title={greeting(me.name)} sub={intro[role.key]} actions={<Button variant="outline" icon="file-text" onClick={() => go("g.reports")}>Reports</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{kpis[role.key]}</div>

      {role.key === "dld" && (
        <Section title="Waiting for DLD" sub="Certificates and registrations raised by Amlak OS">
          <CaseList cases={tasks} columns={3} empty="Nothing waiting. Requests arrive the moment Amlak OS files them." />
        </Section>
      )}

      <div className="mt-7 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        {role.key === "cbuae" ? <FinancingByBank /> : role.key === "vara" ? <OffersCard /> : (
          <Card>
            <CardHeader icon="badge-check" title="Listing checks" sub="Every listing is checked against the permit and title before it goes live" />
            <div className="grid grid-cols-2 gap-3 px-5 pb-5 md:grid-cols-4">
              {[["Licence", 99.8], ["Permit", 99.2], ["Title", 99.6], ["Photos", 98.7]].map(([k, v]) => <div key={k as string} className="rounded-[14px] bg-surface-2 p-3 hairline"><div className="text-[12px] text-muted">{k}</div><div className="text-[20px] font-bold tabular">{v}%</div><Progress value={v as number} thin tone="success" className="mt-2" /></div>)}
            </div>
            <div className="border-t border-[var(--border)] px-5 py-3 text-[13px] text-muted">{listings.filter((l) => l.status === "checks").length} listings are held for review by the Amlak portal team; the agent sees the reason on each.</div>
          </Card>
        )}
        <Card>
          <CardHeader icon="activity" title="Filed with you" sub="As it happens" />
          <div className="max-h-[360px] divide-y divide-[var(--border)] overflow-y-auto scrollbar-thin">
            {events.filter((e) => role.key === "cbuae" ? e.business === "financing" : role.key === "vara" ? e.business === "tokenization" || e.business === "liquidity" : e.actors.includes("dld") || e.business === "tokenization").slice(0, 12).map((e) => (
              <div key={e.id} className="flex gap-3 px-5 py-2.5">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", e.tone === "success" ? "bg-success" : e.tone === "warning" ? "bg-warning" : "bg-info")} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">{e.title}</span><span className="block truncate text-[12px] text-muted">{e.detail}</span></span>
                <span className="shrink-0 text-[11.5px] text-subtle">{ago(e.at)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function OffersCard() {
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Offer open" || t.status === "Approved"));
  const properties = useOS((s) => s.properties);
  return (
    <Card>
      <CardHeader icon="coins" title="Primary offers" sub="Open to UAE residents; no investor above 20% of one property" />
      <div className="divide-y divide-[var(--border)]">
        {tokens.map((t) => {
          const p = properties.find((x) => x.id === t.propertyId)!;
          return (
            <div key={t.id} className="flex items-center gap-3 px-5 py-3">
              <span className="w-14 font-mono text-[12.5px] font-bold text-gold-ink">{t.symbol}</span>
              <div className="min-w-0 flex-1"><div className="truncate text-[13.5px] font-semibold">{p.building}</div><Progress value={(t.sold / t.supply) * 100} tone="gold" thin className="mt-1.5" /></div>
              <div className="text-right text-[12.5px]"><div className="font-semibold tabular">{pct((t.sold / t.supply) * 100, 0)}</div><div className="text-muted">{num(t.investors)} investors</div></div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function FinancingByBank() {
  const orgs = useOS((s) => s.orgs);
  const rows: [string, number, number][] = [["ei", 71.2, 4.29], ["dib", 63.4, 4.39], ["adib", 41.8, 4.49], ["mashreq", 37.6, 4.35]];
  return (
    <Card>
      <CardHeader icon="landmark" title="Arranged by bank, month" sub="Each bank is financier of record and decides every application" />
      <div className="space-y-3 px-5 pb-5">
        {rows.map(([id, v, r]) => {
          const o = orgs.find((x) => x.id === id);
          return (
            <div key={id} className="flex items-center gap-3">
              <OrgLogo org={o} size={28} />
              <span className="w-28 truncate text-[13px] font-medium">{o?.short}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-brand" style={{ width: `${(v / 75) * 100}%` }} /></div>
              <span className="w-20 text-right text-[13px] font-semibold tabular">AED {v}M</span>
              <span className="hidden w-14 text-right text-[12px] text-muted tabular sm:block">{r}%</span>
            </div>
          );
        })}
        <div className="pt-1 text-[12px] text-subtle">Median profit rate shown on the right. 3M EIBOR was 4.32% on 9 Nov 2026 (CBUAE).</div>
      </div>
    </Card>
  );
}

/* ------------------------------- Token register ------------------------------ */

export function GovRegister() {
  const tokens = useOS((s) => s.tokens.filter((t) => t.status !== "Submitted" && t.status !== "Due diligence"));
  const properties = useOS((s) => s.properties);
  const holdings = useOS((s) => s.holdings);
  const [open, setOpen] = React.useState<TokenAsset | null>(null);
  return (
    <div>
      <PageHeader title="Property token register" sub="Each token is a share of a title registered with DLD. Ctrl Alt keeps the register on the XRP Ledger; Amlak OS reconciles it with the DLD record every hour." actions={<Button variant="outline" icon="download" onClick={() => toast.success("Register exported", { description: "Holders, units and certificates as at now." })}>Export</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Registered properties" value={tokens.length} icon="building-2" />
        <Stat label="Holders" value={num(sum(tokens, (t) => t.investors))} icon="users" tone="info" />
        <Stat label="Value at issue" value={aed(sum(tokens, (t) => t.supply * t.price), { compact: true })} icon="coins" tone="gold" />
        <Stat label="Breaks against DLD" value="0" icon="check" tone="success" sub="last reconciled 11 min ago" />
      </div>
      <Card className="mt-5">
        <Table head={["Token", "Property", "Certificate", "Supply", "Holders", "Largest holder", "Status"]}>
          {tokens.map((t) => {
            const p = properties.find((x) => x.id === t.propertyId)!;
            const top = Math.max(0, ...holdings.filter((h) => h.assetId === t.id).map((h) => h.units));
            return (
              <tr key={t.id} className="cursor-pointer" onClick={() => setOpen(t)}>
                <td className="font-mono font-semibold">{t.symbol}</td>
                <td><div className="font-semibold">{p.building}</div><div className="text-[12px] text-muted">{p.community}</div></td>
                <td className="font-mono text-[12px]">{t.dldCertificate ?? <span className="font-sans text-muted">On funding</span>}</td>
                <td className="tabular">{num(t.supply)}</td>
                <td className="tabular">{num(t.investors)}</td>
                <td className="tabular">{t.investors ? pct(Math.max((top / t.supply) * 100, 1.2), 1) : ""}</td>
                <td><Badge tone={t.status === "Live" ? "success" : t.status === "Offer open" ? "gold" : "info"}>{t.status === "Live" ? "Trading" : t.status}</Badge></td>
              </tr>
            );
          })}
        </Table>
      </Card>
      {open && <HoldersSheet t={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function HoldersSheet({ t, onClose }: { t: TokenAsset; onClose: () => void }) {
  const holdings = useOS((s) => s.holdings.filter((h) => h.assetId === t.id));
  const people = useOS((s) => s.people);
  const properties = useOS((s) => s.properties);
  const p = properties.find((x) => x.id === t.propertyId)!;
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={`${t.symbol} · ${p.building}`} sub={t.dldCertificate ? `Certificate ${t.dldCertificate}` : "Certificate issued when the offer funds"} wide>
      <KV rows={[["Title", `${p.community}, plot and unit as registered`], ["Supply", `${num(t.supply)} tokens at AED ${t.price}`], ["Issuer", "Amlak Property Tokens SPV"], ["Register", "Ctrl Alt on the XRP Ledger, Ripple Custody"], ["Rules", "UAE residents only; 20% cap per holder"]]} />
      <div className="mt-5 text-[13px] font-semibold">Holders on the platform</div>
      <div className="mt-2 divide-y divide-[var(--border)] rounded-[14px] hairline">
        {holdings.length ? holdings.map((h) => {
          const per = people.find((x) => x.id === h.personId);
          return (
            <div key={h.personId} className="flex items-center gap-3 px-4 py-2.5">
              <Avatar person={per} size={28} />
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{per?.name}</span>
              <span className="text-[13px] tabular">{num(h.units)}</span>
              <span className="w-14 text-right text-[12px] text-muted tabular">{pct((h.units / t.supply) * 100, 2)}</span>
            </div>
          );
        }) : <div className="p-4 text-[13px] text-muted">No holders yet.</div>}
      </div>
    </Sheet>
  );
}

/* ---------------------------- Listings and permits --------------------------- */

export function GovPermits() {
  const listings = useOS((s) => s.listings);
  const properties = useOS((s) => s.properties);
  const orgs = useOS((s) => s.orgs);
  const [tab, setTab] = React.useState<"held" | "live">("held");
  const rows = listings.filter((l) => (tab === "held" ? l.status === "checks" || l.status === "rejected" : l.status === "live")).slice(0, 30);
  const C = ({ ok }: { ok: boolean }) => (ok ? <Icon name="circle-check" className="size-4 text-success" /> : <Icon name="circle-x" className="size-4 text-danger" />);
  return (
    <div>
      <PageHeader title="Listings and permits" sub="Each advert carries its DLD advertising permit. Amlak checks the broker licence, permit, title and photos before it goes live." />
      <Segmented value={tab} onChange={setTab} className="mb-4" options={[{ value: "held", label: "Held or returned", count: listings.filter((l) => l.status === "checks" || l.status === "rejected").length }, { value: "live", label: "Live", count: listings.filter((l) => l.status === "live").length }]} />
      <Card>
        <Table head={["Listing", "Agency", "Permit", "Licence", "Permit check", "Title", "Photos", "Note"]}>
          {rows.map((l) => {
            const p = properties.find((x) => x.id === l.propertyId)!;
            const a = orgs.find((o) => o.id === l.agencyId);
            return (
              <tr key={l.id}>
                <td><div className="font-semibold">{p.building}</div><div className="text-[12px] text-muted">{l.purpose === "sale" ? aed(l.price, { compact: true }) : `${aed(l.price, { compact: true })} a year`}</div></td>
                <td><div className="flex items-center gap-2"><OrgLogo org={a} size={22} /><span className="truncate">{a?.short}</span></div></td>
                <td className="font-mono text-[12px]">{l.permit}</td>
                <td><C ok={l.checks.licence} /></td>
                <td><C ok={l.checks.permit} /></td>
                <td><C ok={l.checks.title} /></td>
                <td><C ok={l.checks.media} /></td>
                <td className="max-w-[240px] truncate text-[12.5px] text-muted">{l.flag ?? (l.status === "live" ? `Live since ${dateShort(l.createdAt)}` : "")}</td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </div>
  );
}

/* --------------------------------- Reports ---------------------------------- */

const REPORTS: Record<string, { t: string; period: string; at: number; status: "Received" | "Accepted" | "Queried" }[]> = {
  dld: [
    { t: "Weekly token register report", period: "Week 48, 2026", at: 1, status: "Received" },
    { t: "Weekly token register report", period: "Week 47, 2026", at: 8, status: "Accepted" },
    { t: "Monthly listings and permit return", period: "October 2026", at: 29, status: "Accepted" },
    { t: "Ejari registrations through Amlak", period: "October 2026", at: 30, status: "Accepted" },
  ],
  vara: [
    { t: "Monthly return: issuance, market and client assets", period: "October 2026", at: 20, status: "Accepted" },
    { t: "Market surveillance summary", period: "October 2026", at: 20, status: "Accepted" },
    { t: "Client money reconciliation, Zand", period: "Week 48, 2026", at: 1, status: "Received" },
    { t: "Incident notice: XRPL validator latency", period: "14 Nov 2026", at: 16, status: "Queried" },
  ],
  cbuae: [
    { t: "Finance company return", period: "October 2026", at: 15, status: "Accepted" },
    { t: "Consumer protection: complaints and outcomes", period: "Q3 2026", at: 45, status: "Accepted" },
    { t: "Open Finance consent statistics", period: "October 2026", at: 15, status: "Received" },
    { t: "AML and sanctions screening summary", period: "Q3 2026", at: 45, status: "Accepted" },
  ],
};

export function GovReports() {
  const { role } = useRegulator();
  const rows = REPORTS[role.key] ?? REPORTS.dld;
  return (
    <div>
      <PageHeader title="Reports" sub="Filed by Amlak OS from the ledger and the registers, signed off by the Amlak MLRO or the responsible officer." />
      <Card>
        <Table head={["Report", "Period", "Filed", "Status", ""]}>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="font-semibold">{r.t}</td>
              <td>{r.period}</td>
              <td className="text-muted">{date(new Date(Date.now() - r.at * 864e5).toISOString())}</td>
              <td><Badge tone={r.status === "Accepted" ? "success" : r.status === "Queried" ? "warning" : "info"}>{r.status}</Badge></td>
              <td className="text-right"><Button size="sm" variant="outline" icon="file-text" onClick={() => toast(`${r.t}`, { description: `${r.period}. Opened in the secure viewer.` })}>Open</Button></td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}

/* ------------------------------- Resale market ------------------------------- */

export function GovMarket() {
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Live"));
  const orders = useOS((s) => s.orders.filter((o) => o.venue === "secondary"));
  const properties = useOS((s) => s.properties);
  return (
    <div>
      <PageHeader title="Resale market" sub="Trading inside a daily band of 5% either side of the reference price, with a licensed liquidity provider quoting both sides and settlement of cash against tokens." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Volume, month" value={`AED ${last(SERIES.resale)}M`} icon="repeat" />
        <Stat label="Trades, month" value={num(3164)} icon="arrow-left-right" tone="info" />
        <Stat label="Band breaches" value="0" icon="shield-check" tone="success" sub="orders outside the band are refused" />
        <Stat label="Halts this year" value="2" icon="pause" tone="warning" sub="both under 40 minutes" />
      </div>
      <Section title="Monthly volume" sub="AED millions">
        <Card className="p-5"><Bars data={SERIES.resale.slice(-12)} labels={SERIES.months.slice(-12)} height={150} format={(n) => n.toFixed(1)} color="var(--amlak-gold)" /></Card>
      </Section>
      <div className="mt-7 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader icon="triangle-alert" title="Surveillance" />
          <div className="divide-y divide-[var(--border)]">
            {[
              ["Possible wash pattern, BLM", "Two accounts trading back and forth on 26 Nov. Amlak froze both pending review.", "warning", 4],
              ["Large order, MG1", "Single buy of 8% of supply, within the 20% cap. Checked and cleared.", "success", 9],
              ["Halt, BRJ", "Trading halted for 32 minutes after a price move at the band edge; resumed with notice.", "success", 41],
            ].map(([t, d, tone, at]) => (
              <div key={t as string} className="flex gap-3 px-5 py-3"><Icon name={tone === "warning" ? "triangle-alert" : "circle-check"} className={cn("mt-0.5 size-4 shrink-0", tone === "warning" ? "text-warning" : "text-success")} /><div className="min-w-0 flex-1"><div className="text-[13.5px] font-semibold">{t}</div><div className="text-[12.5px] text-muted">{d}</div></div><span className="shrink-0 text-[11.5px] text-subtle">{at} days ago</span></div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader icon="list" title="Latest trades" />
          <div className="divide-y divide-[var(--border)]">
            {orders.slice(0, 7).map((o) => {
              const t = tokens.find((x) => x.id === o.assetId);
              const p = properties.find((x) => x.id === t?.propertyId);
              return <div key={o.id} className="flex items-center gap-3 px-5 py-2.5 text-[13px]"><span className="w-12 font-mono font-semibold">{t?.symbol}</span><span className="min-w-0 flex-1 truncate text-muted">{p?.building}</span><span className="tabular">{num(o.units)} at {o.price.toFixed(2)}</span><span className="w-16 text-right text-[11.5px] text-subtle">{ago(o.at)}</span></div>;
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* --------------------------------- Financing -------------------------------- */

export function GovFinancing() {
  const pools = useOS((s) => s.pools);
  const ltv = [4, 11, 19, 27, 31, 8];
  return (
    <div>
      <PageHeader title="Financing" sub="Amlak checks affordability and loan-to-value before any bank sees an application. Each bank decides and funds as financier of record." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Arranged since launch" value={`AED ${num(sum(SERIES.financing, (v) => v))}M`} icon="landmark" />
        <Stat label="Accounts serviced" value={num(sum(pools, (p) => p.accounts))} icon="users" tone="info" sub="across the pools" />
        <Stat label="Arrears over 30 days" value="0.4%" icon="triangle-alert" tone="warning" />
        <Stat label="Declined at Amlak checks" value="7.9%" icon="shield-check" tone="success" sub="over the debt burden or LTV limit" />
      </div>
      <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card className="p-5">
          <div className="text-[14.5px] font-semibold">Loan-to-value at approval</div>
          <div className="text-[12.5px] text-muted">Share of financings. Limit for a first home under AED 5M: 80% for residents, 85% for nationals.</div>
          <div className="mt-4"><Bars data={ltv} labels={["≤50", "50 to 60", "60 to 70", "70 to 75", "75 to 80", "80 to 85"]} height={150} format={(n) => `${n}%`} /></div>
        </Card>
        <FinancingByBank />
      </div>
      <Section title="Pools">
        <Card>
          <Table head={["Pool", "Structure", "Financed", "Accounts", "Arrears", "Sharia"]}>
            {pools.map((p) => <tr key={p.id}><td className="font-semibold">{p.name}</td><td className="text-muted">{p.structure}</td><td className="tabular">{aed(p.financed, { compact: true })}</td><td className="tabular">{num(p.accounts)}</td><td className="tabular">{pct(p.arrears)}</td><td><Badge tone={p.shariaApproved ? "success" : "warning"}>{p.shariaApproved ? "Approved" : "In review"}</Badge></td></tr>)}
          </Table>
        </Card>
      </Section>
    </div>
  );
}

/* -------------------------------- Consents ---------------------------------- */

export function GovConsents() {
  const consents = useOS((s) => s.consents);
  const orgs = useOS((s) => s.orgs);
  const people = useOS((s) => s.people);
  return (
    <div>
      <PageHeader title="Open Finance consents" sub="Customers share bank and payroll data with a named party, for one purpose, for a set time. They can withdraw it at any moment from the Amlak app." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active consents" value={num(48210)} icon="shield-check" />
        <Stat label="Proof only, no raw data" value="62%" icon="eye-off" tone="success" sub="income band or balance proof" />
        <Stat label="Withdrawn by customers" value="3.1%" icon="undo-2" tone="info" sub="last 90 days" />
        <Stat label="Median duration" value="30 days" icon="timer" />
      </div>
      <Section title="Recent consents" sub="Names shown to the regulator under the supervisory access agreement">
        <Card>
          <Table head={["Customer", "Shared with", "Purpose", "Data", "Granted", "Expires", "Status"]}>
            {consents.map((c) => {
              const o = orgs.find((x) => x.id === c.orgId);
              const p = people.find((x) => x.id === c.personId);
              return (
                <tr key={c.id}>
                  <td><div className="flex items-center gap-2"><Avatar person={p} size={24} /><span className="truncate">{p?.name}</span></div></td>
                  <td><div className="flex items-center gap-2"><OrgLogo org={o} size={22} /><span className="truncate">{o?.short}</span></div></td>
                  <td className="max-w-[220px] truncate">{c.purpose}</td>
                  <td className="max-w-[200px] truncate text-muted">{c.proof ? "Proof only" : c.data}</td>
                  <td className="text-muted">{dateShort(c.grantedAt)}</td>
                  <td className="text-muted">{dateShort(c.expiresAt)}</td>
                  <td><Badge tone={c.status === "active" ? "success" : c.status === "used" ? "neutral" : "warning"}>{c.status}</Badge></td>
                </tr>
              );
            })}
          </Table>
        </Card>
      </Section>
    </div>
  );
}

