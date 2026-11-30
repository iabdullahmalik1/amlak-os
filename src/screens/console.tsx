import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona, useRole, tasksFor, approvalsFor, canAct } from "@/os/store";
import { JOURNEYS, CONNECTORS } from "@/os/journeys";
import { ROLES, canOpen } from "@/os/roles";
import { SERIES } from "@/os/seed";
import type { Approval, Business, Case } from "@/os/types";
import { aed, ago, cn, compact, date, dateTime, greeting, num, pct, sum } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Bars, Button, Card, CardHeader, Dot, Donut, Empty, KV, OrgLogo, PageHeader, Photo, Progress, Section, Segmented, Sheet, Sparkline, Stat, Table } from "@/ui/kit";
import { BUSINESS_META, CaseCard, CaseList, PartyMark, PartyName } from "@/ui/domain";
import { OsMap } from "@/ui/osmap";
import type { ScreenProps } from "./shared";

const last = (a: number[]) => a[a.length - 1];
const growth = (a: number[]) => (a.length > 1 && a[a.length - 2] ? ((last(a) - a[a.length - 2]) / a[a.length - 2]) * 100 : 0);

/* ------------------------------ Control centre ------------------------------ */

export function ConsoleHome() {
  const role = useRole();
  const me = usePersona();
  const cases = useOS((s) => s.cases);
  const people = useOS((s) => s.people);
  const approvals = useOS((s) => s.approvals);
  const events = useOS((s) => s.events);
  const connectors = useOS((s) => s.connectors);
  const orgs = useOS((s) => s.orgs);
  const tasks = tasksFor(role, cases, people);
  const myApprovals = approvalsFor(role, approvals);
  const active = cases.filter((c) => c.status === "active");
  const focus: Business | undefined = ({ portal: "portal", financing: "financing", tokenization: "tokenization", fundmgr: "investment", liquidity: "liquidity" } as Record<string, Business>)[role.key];
  const fees = SERIES.fees;
  const feeTotal = sum(Object.values(fees), (a) => last(a));
  const bizTiles: { b: Business; k: string; v: string; sub: string; series: number[]; fee: number }[] = [
    { b: "portal", k: "Live listings", v: num(last(SERIES.listings)), sub: `${num(last(SERIES.agencies))} agencies · ${compact(last(SERIES.leads))} leads a month`, series: SERIES.listings, fee: last(fees.portal) },
    { b: "financing", k: "Financing arranged, month", v: `AED ${last(SERIES.financing)}M`, sub: "4 partner banks · 3 pools", series: SERIES.financing, fee: last(fees.financing) },
    { b: "tokenization", k: "Tokenized, month", v: `AED ${last(SERIES.tokenized)}M`, sub: `${num(last(SERIES.investors))} investors · 13 properties`, series: SERIES.tokenized, fee: last(fees.tokenization) },
    { b: "investment", k: "Assets in funds", v: `AED ${last(SERIES.aum)}M`, sub: "3 funds · Apex administered", series: SERIES.aum, fee: last(fees.investment) },
    { b: "liquidity", k: "Resale volume, month", v: `AED ${last(SERIES.resale)}M`, sub: "4 tokens trading · Al Mal Capital quoting", series: SERIES.resale, fee: last(fees.liquidity) },
    { b: "os", k: "Partners connected", v: String(orgs.filter((o) => o.connected === "live").length), sub: `${connectors.filter((c) => c.status === "live").length} of ${connectors.length} connections healthy`, series: SERIES.verified, fee: last(fees.os) },
  ];
  const listings = useOS((s) => s.listings);
  const orders = useOS((s) => s.orders);
  const tokens = useOS((s) => s.tokens);
  const ledger = useOS((s) => s.ledger);
  const wallets = useOS((s) => s.wallets);
  const pending = (k: string) => approvals.filter((a) => a.status === "pending" && a.checker.includes(k as never));
  const groupKpis = (
    <>
        <Stat label="Registered users" value={compact(last(SERIES.users))} icon="users" trend={growth(SERIES.users)} sub="month on month" />
        <Stat label="Verified with UAE Pass or passport" value={compact(last(SERIES.verified))} icon="badge-check" tone="success" trend={growth(SERIES.verified)} />
        <Stat label="Journeys in progress" value={num(active.length + 1840)} icon="route" tone="info" sub={`${tasks.length} need you`} />
        <Stat label="Fees this month" value={`AED ${feeTotal.toFixed(2)}M`} icon="receipt" tone="gold" trend={8.6} sub="across six companies" />
          </>
  );
  const KPIS: Record<string, React.ReactNode> = {
    portal: (
      <>
        <Stat label="Live listings" value={num(last(SERIES.listings))} icon="list-checks" trend={growth(SERIES.listings)} />
        <Stat label="Leads this month" value={compact(last(SERIES.leads))} icon="users" tone="gold" trend={growth(SERIES.leads)} />
        <Stat label="Median first reply" value="11 min" icon="timer" tone="success" sub="target under 15 min" />
        <Stat label="Held for review" value={listings.filter((l) => l.status === "checks").length} icon="eye" tone="warning" sub="licence, permit, title or photos" />
      </>
    ),
    financing: (
      <>
        <Stat label="Arranged this month" value={`AED ${last(SERIES.financing)}M`} icon="landmark" trend={growth(SERIES.financing)} />
        <Stat label="Applications open" value={num(cases.filter((c) => (c.journey === "homefin" || c.journey === "rentfin") && c.status === "active").length + 312)} icon="file-text" tone="info" />
        <Stat label="Offers per application" value="3.4" icon="split" tone="gold" sub="median" />
        <Stat label="Consent to final offer" value="2.6 days" icon="timer" tone="success" sub="median" />
      </>
    ),
    tokenization: (
      <>
        <Stat label="Tokenized this month" value={`AED ${last(SERIES.tokenized)}M`} icon="coins" tone="gold" trend={growth(SERIES.tokenized)} />
        <Stat label="Investors" value={num(last(SERIES.investors))} icon="users" trend={growth(SERIES.investors)} />
        <Stat label="Offers open" value={tokens.filter((t) => t.status === "Offer open").length} icon="timer" tone="info" sub={aed(sum(tokens.filter((t) => t.status === "Offer open"), (t) => t.sold * t.price), { compact: true }) + " raised so far"} />
        <Stat label="In the pipeline" value={tokens.filter((t) => ["Submitted", "Due diligence", "Approved"].includes(t.status)).length} icon="layers" sub="submitted to approved" />
      </>
    ),
    fundmgr: (
      <>
        <Stat label="Assets in funds" value={`AED ${last(SERIES.aum)}M`} icon="pie-chart" trend={growth(SERIES.aum)} />
        <Stat label="Funds" value={useOS.getState().funds.length} icon="layers" tone="info" sub="Apex administered" />
        <Stat label="Subscriptions to allot" value={aed(sum(orders.filter((o) => o.venue === "fund" && o.status !== "settled"), (o) => o.amount), { compact: true })} icon="arrow-left-right" tone="gold" sub="at the next NAV" />
        <Stat label="NAV approvals waiting" value={pending("fundmgr").length} icon="stamp" tone="warning" />
      </>
    ),
    liquidity: (
      <>
        <Stat label="Resale volume, month" value={`AED ${last(SERIES.resale)}M`} icon="repeat" trend={growth(SERIES.resale)} />
        <Stat label="Median time to sell" value="38 min" icon="timer" tone="success" sub="inside the band" />
        <Stat label="Open orders" value={num(orders.filter((o) => o.venue === "secondary" && o.status === "open").length + 186)} icon="list" tone="info" />
        <Stat label="Surveillance alerts" value="1" icon="triangle-alert" tone="warning" sub="wash pattern review" />
      </>
    ),
    compliance: (
      <>
        <Stat label="KYC in review" value={people.filter((p) => p.kyc === "review" || p.kyc === "pending").length} icon="scan-face" tone="warning" />
        <Stat label="Second checks waiting" value={pending("compliance").length} icon="shield-check" tone="gold" sub="screening, withdrawals, listings" />
        <Stat label="Reports due in December" value="4" icon="file-text" tone="info" sub="VARA, CBUAE, DLD, goAML" />
        <Stat label="Rule checks today" value={num(18420)} icon="list-checks" tone="success" sub="0 overridden" />
      </>
    ),
    sharia: (
      <>
        <Stat label="For the committee" value={pending("sharia").length} icon="stamp" tone="gold" />
        <Stat label="Products approved" value="7" icon="circle-check" tone="success" sub="1 in review" />
        <Stat label="Audit findings open" value="2" icon="clipboard-check" tone="warning" sub="minor, documentation" />
        <Stat label="Purification this year" value="AED 1,420" icon="leaf" sub="given to charity" />
      </>
    ),
    treasury: (
      <>
        <Stat label="Client money at Zand" value={aed(sum(Object.values(wallets), (v) => v) + 4180000, { compact: true })} icon="wallet" sub="segregated" />
        <Stat label="Payouts to approve" value={pending("treasury").length} icon="stamp" tone="gold" />
        <Stat label="Settled today" value={aed(sum(ledger.filter((l) => Date.now() - +new Date(l.at) < 864e5 && l.status === "settled"), (l) => l.amount), { compact: true })} icon="check" tone="success" />
        <Stat label="Token offer escrow" value="AED 13.1M" icon="vault" tone="info" />
      </>
    ),
  };
  const feedAll = focus ? events.filter((e) => e.business === focus) : events;
  const feed = feedAll.length >= 5 ? feedAll : events;
  const shown = focus ? [bizTiles.find((t) => t.b === focus)!, ...bizTiles.filter((t) => t.b !== focus)] : bizTiles;
  return (
    <div>
      <PageHeader eyebrow={`${me.title}`} title={greeting(me.name)} sub={focus ? `${BUSINESS_META[focus].label} today, and how it sits in the group.` : ({ compliance: "Identity checks, screening, rules and regulatory reports across every business.", sharia: "Every product structure, the approvals waiting for the committee, and the audit.", treasury: "Client money, payouts, escrow and settlement across every business." } as Record<string, string>)[role.key] ?? "The group on one screen: six businesses on one operating system."} actions={<>{canOpen(role, "o.journeys") && <Button variant="outline" icon="route" onClick={() => go("o.journeys")}>Journeys</Button>}<Button icon="inbox" onClick={() => go("o.approvals")}>Approvals{myApprovals.length ? ` (${myApprovals.length})` : ""}</Button></>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{KPIS[role.key] ?? groupKpis}</div>

      <div className="mt-5 grid gap-5 2xl:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader icon="layers" title="Amlak OS" sub="Shared identity, ledger, rules and connections" action={<Badge tone="success" dot>All systems normal</Badge>} />
          <OsMap />
        </Card>
        <Card>
          <CardHeader icon="activity" title="Live activity" sub="Every step on every journey" />
          <div className="max-h-[420px] divide-y divide-[var(--border)] overflow-y-auto scrollbar-thin">
            {feed.slice(0, 14).map((e) => (
              <button key={e.id} type="button" onClick={() => e.link && (window.location.hash = e.link)} className="flex w-full gap-3 px-5 py-2.5 text-left hover:bg-surface-2">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", e.tone === "success" ? "bg-success" : e.tone === "warning" ? "bg-warning" : "bg-info")} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">{e.title}</span><span className="block truncate text-[12px] text-muted">{e.detail}</span></span>
                <span className="shrink-0 text-[11.5px] text-subtle">{ago(e.at)}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {(tasks.length > 0 || myApprovals.length > 0) && (
        <Section title="Needs you" sub="Steps and second signatures only your role can give">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {myApprovals.slice(0, 3).map((a) => <ApprovalCard key={a.id} a={a} />)}
            {tasks.slice(0, 6).map((c) => <CaseCard key={c.id} c={c} />)}
          </div>
        </Section>
      )}

      <Section title="Businesses" sub="Each runs as its own company on the shared OS">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((t) => {
            const m = BUSINESS_META[t.b];
            const target = t.b === "os" ? "o.partners" : t.b === "investment" ? "o.investment" : `o.${t.b}`;
            return (
              <Card key={t.b} className={cn("p-5", focus === t.b && "ring-2 ring-brand")} onClick={canOpen(role, target) ? () => go(target) : undefined}>
                <div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 text-[14px] font-semibold"><span className="grid size-8 place-items-center rounded-[10px] bg-brand-soft text-brand-ink"><Icon name={m.icon} className="size-4" /></span>{m.label}</span><span className="text-[12px] text-muted">fees <b className="text-foreground tabular">AED {t.fee.toFixed(2)}M</b></span></div>
                <div className="mt-3 text-[12.5px] text-muted">{t.k}</div>
                <div className="text-[26px] font-bold tabular tracking-[-0.025em]">{t.v}</div>
                <div className="text-[12px] text-muted">{t.sub}</div>
                <Sparkline data={t.series} height={44} className="mt-2" color={t.b === "tokenization" ? "var(--amlak-gold)" : "var(--brand)"} />
              </Card>
            );
          })}
        </div>
      </Section>

      <Section title="Growth since launch" sub="Registered and verified users, by month">
        <Card className="p-5">
          <div className="flex flex-wrap gap-5 text-[12.5px]"><span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[var(--chart-1)]" />Registered</span><span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[var(--chart-2)]" />Verified</span></div>
          <div className="relative mt-3 h-[180px]">
            <Sparkline data={SERIES.users} height={180} className="absolute inset-0" />
            <Sparkline data={SERIES.verified.map((v) => v * (last(SERIES.users) / last(SERIES.verified)) * 0.42)} height={180} color="var(--amlak-gold)" fill={false} className="absolute inset-0" />
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-subtle">{SERIES.months.map((m, i) => <span key={i}>{m}</span>)}</div>
        </Card>
      </Section>
    </div>
  );
}

/* --------------------------------- Approvals -------------------------------- */

function ApprovalCard({ a }: { a: Approval }) {
  const [open, setOpen] = React.useState(false);
  const m = BUSINESS_META[a.business];
  return (
    <>
      <Card className="p-4" onClick={() => setOpen(true)}>
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-gold-soft text-gold-ink"><Icon name="stamp" className="size-5" /></span>
          <div className="min-w-0 flex-1"><div className="text-[12px] font-semibold text-muted">{a.kind} · {m.label}</div><div className="text-[14.5px] font-semibold leading-snug">{a.title}</div></div>
        </div>
        <div className="mt-3 flex items-center justify-between text-[12.5px]"><span className="inline-flex items-center gap-1.5 text-muted"><PartyMark id={a.makerId} size={18} />Raised by <PartyName id={a.makerId} /></span><span className="text-subtle">{ago(a.createdAt)}</span></div>
      </Card>
      <ApprovalSheet a={a} open={open} onOpenChange={setOpen} />
    </>
  );
}

function ApprovalSheet({ a, open, onOpenChange }: { a: Approval; open: boolean; onOpenChange: (o: boolean) => void }) {
  const me = usePersona();
  const role = useRole();
  const decide = useOS((s) => s.decide);
  const own = a.makerId === me.id;
  const allowed = (role.all || a.checker.includes(role.key)) && !own && a.status === "pending";
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={a.title} sub={`${a.ref} · ${a.kind}`} footer={allowed ? <div className="grid grid-cols-2 gap-2"><Button variant="danger" onClick={() => { decide(a.id, "rejected", me.id); onOpenChange(false); toast("Declined", { description: a.title }); }}>Decline</Button><Button icon="check" onClick={() => { decide(a.id, "approved", me.id); onOpenChange(false); toast.success("Approved", { description: a.title }); }}>Approve</Button></div> : undefined}>
      <div className="space-y-4">
        <p className="text-[14px] leading-relaxed">{a.detail}</p>
        <Card className="p-4"><KV rows={[["Business", BUSINESS_META[a.business].label], ["Raised by", <span key="m" className="inline-flex items-center gap-1.5"><PartyMark id={a.makerId} size={18} /><PartyName id={a.makerId} /></span>], ["Raised", dateTime(a.createdAt)], ["Second signature from", a.checker.map((k) => ROLES.find((r) => r.key === k)?.label).join(" or ")], ...(a.amount ? [["Amount", aed(a.amount)] as [string, string]] : []), ["Status", a.status === "pending" ? "Waiting" : a.status === "approved" ? `Approved ${a.decidedAt ? ago(a.decidedAt) : ""}` : "Declined"]]} /></Card>
        {own && <div className="rounded-[14px] bg-warning-soft p-3 text-[13px] text-warning">You raised this item, so a colleague must approve it. Four eyes apply to everyone, the administrator included.</div>}
        {!own && !allowed && a.status === "pending" && <div className="rounded-[14px] bg-surface-3 p-3 text-[13px] text-muted">Waiting for {a.checker.map((k) => ROLES.find((r) => r.key === k)?.label).join(" or ")}.</div>}
      </div>
    </Sheet>
  );
}

export function Approvals() {
  const role = useRole();
  const me = usePersona();
  const approvals = useOS((s) => s.approvals);
  const mine = approvalsFor(role, approvals);
  const [tab, setTab] = React.useState<"me" | "others" | "raised" | "done">("me");
  const list = tab === "me" ? mine : tab === "others" ? approvals.filter((a) => a.status === "pending" && !mine.includes(a)) : tab === "raised" ? approvals.filter((a) => a.makerId === me.id) : approvals.filter((a) => a.status !== "pending");
  const [open, setOpen] = React.useState<string | null>(null);
  const sel = approvals.find((a) => a.id === open);
  return (
    <div>
      <PageHeader title="Approvals" sub="Maker and checker on every payout, mint, fee change, partner and product. No one approves their own request." />
      <Segmented value={tab} onChange={setTab} className="mb-4" options={[{ value: "me", label: "For me", count: mine.length }, { value: "others", label: "Waiting for others", count: approvals.filter((a) => a.status === "pending" && !mine.includes(a)).length }, { value: "raised", label: "Raised by me" }, { value: "done", label: "Done" }]} />
      {list.length ? (
        <>
        <div className="grid gap-3 md:hidden">{list.map((a) => <ApprovalCard key={a.id} a={a} />)}</div>
        <Card className="hidden md:block">
          <Table head={["Item", "Business", "Raised by", "Amount", "When", "Status"]}>
            {list.map((a) => (
              <tr key={a.id} className="cursor-pointer" onClick={() => setOpen(a.id)}>
                <td><div className="font-semibold">{a.title}</div><div className="text-[12px] text-muted">{a.kind} · {a.ref}</div></td>
                <td><Badge tone={BUSINESS_META[a.business].tone === "dark" ? "neutral" : BUSINESS_META[a.business].tone}>{BUSINESS_META[a.business].label}</Badge></td>
                <td><div className="flex items-center gap-2"><PartyMark id={a.makerId} size={22} /><span className="truncate"><PartyName id={a.makerId} /></span></div></td>
                <td className="tabular">{a.amount ? aed(a.amount, { compact: true }) : ""}</td>
                <td className="text-muted">{ago(a.createdAt)}</td>
                <td><Badge tone={a.status === "pending" ? "warning" : a.status === "approved" ? "success" : "danger"}>{a.status === "pending" ? "Waiting" : a.status === "approved" ? "Approved" : "Declined"}</Badge></td>
              </tr>
            ))}
          </Table>
        </Card>
        </>
      ) : <Card><Empty icon="inbox" title="Nothing here" text="Items needing your signature appear here as they are raised." /></Card>}
      {sel && <ApprovalSheet a={sel} open={!!sel} onOpenChange={(o) => !o && setOpen(null)} />}
    </div>
  );
}

/* --------------------------------- Journeys --------------------------------- */

export function AllJourneys() {
  const role = useRole();
  const cases = useOS((s) => s.cases);
  const people = useOS((s) => s.people);
  const [biz, setBiz] = React.useState<"all" | Business>("all");
  const [tab, setTab] = React.useState<"mine" | "active" | "done">(tasksFor(role, cases, people).length ? "mine" : "active");
  const list = cases.filter((c) => (biz === "all" || JOURNEYS[c.journey].business === biz) && (tab === "mine" ? c.status === "active" && canAct(role, c, people) : tab === "active" ? c.status === "active" : c.status === "done"));
  const byJourney = Object.values(JOURNEYS).map((j) => ({ j, n: cases.filter((c) => c.journey === j.id && c.status === "active").length })).filter((x) => x.n);
  return (
    <div>
      <PageHeader title="Journeys" sub="Every deal on the platform, step by step, with who holds it now. Amlak OS runs the steps it owns; people run the rest." />
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none md:mx-0 md:px-0">
        {byJourney.map(({ j, n }) => <Card key={j.id} className="flex shrink-0 items-center gap-2.5 px-3.5 py-2.5"><Icon name={j.icon} className="size-4 text-brand-ink" /><span className="text-[13px] font-semibold">{j.name}</span><Badge tone="neutral">{n}</Badge></Card>)}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented value={tab} onChange={setTab} options={[{ value: "mine", label: "Needs me", count: tasksFor(role, cases, people).length }, { value: "active", label: "In progress", count: cases.filter((c) => c.status === "active").length }, { value: "done", label: "Complete", count: cases.filter((c) => c.status === "done").length }]} />
        <Segmented size="sm" value={biz} onChange={setBiz} options={[{ value: "all", label: "All" }, { value: "portal", label: "Portal" }, { value: "financing", label: "Financing" }, { value: "tokenization", label: "Tokens" }, { value: "investment", label: "Funds" }, { value: "liquidity", label: "Resale" }, { value: "os", label: "OS" }]} />
      </div>
      <CaseList cases={list} columns={3} empty="No journeys match" />
    </div>
  );
}

/* ---------------------------------- Portal ---------------------------------- */

export function PortalOps() {
  const listings = useOS((s) => s.listings);
  const properties = useOS((s) => s.properties);
  const orgs = useOS((s) => s.orgs);
  const people = useOS((s) => s.people);
  const cases = useOS((s) => s.cases.filter((c) => c.journey === "list" && c.status === "active"));
  const role = useRole();
  const advance = useOS((s) => s.advance);
  const me = usePersona();
  const agencies = orgs.filter((o) => o.kind === "brokerage");
  return (
    <div>
      <PageHeader title="Portal" sub="Verified listings from licensed agents, leads routed with response times tracked, and hand-offs to finance and tokens." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Live listings" value={compact(last(SERIES.listings))} icon="list-checks" trend={growth(SERIES.listings)} />
        <Stat label="Agencies active" value={num(last(SERIES.agencies))} icon="briefcase-business" tone="info" sub="of 9,785 Dubai offices (DLD)" />
        <Stat label="Leads this month" value={compact(last(SERIES.leads))} icon="users" tone="gold" trend={growth(SERIES.leads)} />
        <Stat label="Median first reply" value="11 min" icon="timer" tone="success" />
        <Stat label="Hand-offs to finance" value="18.4%" icon="landmark" sub="of qualified leads" />
      </div>
      <Section title="Waiting for review" sub="Flags from the licence, permit, title and image checks">
        {cases.length ? (
          <div className="grid gap-3 lg:grid-cols-3">
            {cases.map((c) => {
              const l = listings.find((x) => x.id === c.data?.listingId);
              const p = properties.find((x) => x.id === c.propertyId)!;
              const mine = canAct(role, c, people);
              return (
                <Card key={c.id} className="overflow-hidden">
                  <Photo k={p.images[0]} className="aspect-[16/8]" w={600} overlay><div className="absolute bottom-3 left-4 text-white"><div className="text-[15px] font-semibold">{p.building}</div><div className="text-[12px] text-white/75">{aed(c.amount ?? 0)} · {l?.purpose}</div></div></Photo>
                  <div className="p-4">
                    <div className="flex items-start gap-2 rounded-[12px] bg-warning-soft p-3 text-[12.5px] text-warning"><Icon name="triangle-alert" className="mt-0.5 size-4 shrink-0" />{l?.flag ?? "Manual review requested"}</div>
                    <div className="mt-3 flex items-center gap-2 text-[12.5px] text-muted"><OrgLogo org={orgs.find((o) => o.id === c.parties.agency)} size={22} /><PartyName id={c.parties.agent} /> · {orgs.find((o) => o.id === c.parties.agency)?.short}</div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Button size="sm" variant="danger" onClick={() => { useOS.setState((s) => ({ listings: s.listings.map((x) => (x.id === l?.id ? { ...x, status: "rejected" } : x)), cases: s.cases.map((x) => (x.id === c.id ? { ...x, status: "stopped" } : x)) })); toast("Returned to the agent", { description: "The agent sees the reason and can resubmit." }); }}>Return</Button>
                      <Button size="sm" disabled={!mine} onClick={() => { advance(c.id, "review", me.id, "Checked by the portal team"); toast.success("Approved", { description: "Published with the verified badge." }); }}>Approve</Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : <Card><Empty icon="badge-check" title="Queue clear" text="Every new listing passed its checks." /></Card>}
      </Section>
      <Section title="Agencies">
        <Card>
          <Table head={["Agency", "Plan", "Live listings", "Leads, 30 days", "Median reply", "Quality score", "Since"]}>
            {agencies.map((o, i) => (
              <tr key={o.id}>
                <td><div className="flex items-center gap-3"><OrgLogo org={o} size={30} /><span className="font-semibold">{o.name}</span></div></td>
                <td>{["Growth", "Scale", "Scale", "Growth", "Growth", "Scale", "Starter"][i] ?? "Growth"}</td>
                <td className="tabular">{listings.filter((l) => l.agencyId === o.id && l.status === "live").length + [212, 340, 296, 188, 165, 402, 77][i]}</td>
                <td className="tabular">{num([1840, 2620, 2310, 1490, 1310, 3050, 610][i] ?? 900)}</td>
                <td className="tabular">{[9, 14, 12, 8, 17, 11, 21][i]} min</td>
                <td><div className="flex items-center gap-2"><Progress value={[94, 88, 91, 96, 83, 90, 79][i]} thin className="w-16" /><span className="tabular text-[12.5px]">{[94, 88, 91, 96, 83, 90, 79][i]}</span></div></td>
                <td className="text-muted">{o.since ? date(o.since) : ""}</td>
              </tr>
            ))}
          </Table>
        </Card>
      </Section>
    </div>
  );
}

/* --------------------------------- Financing -------------------------------- */

export function FinancingOps() {
  const cases = useOS((s) => s.cases.filter((c) => c.journey === "homefin" || c.journey === "rentfin"));
  const pools = useOS((s) => s.pools);
  const orgs = useOS((s) => s.orgs);
  const role = useRole();
  const people = useOS((s) => s.people);
  const hf = JOURNEYS.homefin.steps;
  const counts = hf.map((s) => cases.filter((c) => c.journey === "homefin" && c.status === "active" && c.steps.find((x) => x.key === s.key)?.status === "active").length);
  const banks = ["ei", "dib", "adib", "mashreq", "ajman"].map((id) => orgs.find((o) => o.id === id)!);
  const mine = cases.filter((c) => c.status === "active" && canAct(role, c, people));
  return (
    <div>
      <PageHeader title="Financing" sub="Amlak originates and arranges; partner banks decide and fund as financier of record; pools are placed at par. Profit and rent pass to the funders." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Arranged this month" value={`AED ${last(SERIES.financing)}M`} icon="landmark" trend={growth(SERIES.financing)} />
        <Stat label="Applications open" value={num(cases.filter((c) => c.status === "active").length + 312)} icon="file-text" tone="info" />
        <Stat label="Offers per application" value="3.4" icon="split" tone="gold" sub="median" />
        <Stat label="Decision time" value="2.6 days" icon="timer" tone="success" sub="consent to final offer" />
        <Stat label="Arrears over 30 days" value="0.4%" icon="triangle-alert" tone="warning" sub="Home Ijara Pool 2026-A" />
      </div>
      {mine.length > 0 && <Section title="Route to banks" sub="Applications ready for the partner banks"><CaseList cases={mine} columns={3} /></Section>}
      <Section title="Home finance pipeline" sub="Applications by the step they are on">
        <Card className="p-5">
          <div className="grid grid-cols-3 gap-2 md:grid-cols-6 xl:grid-cols-12">
            {hf.map((s, i) => <div key={s.key} className="rounded-[12px] bg-surface-2 p-2.5 hairline"><div className="text-[18px] font-bold tabular">{counts[i] + [0, 14, 0, 0, 6, 21, 9, 12, 8, 5, 7, 0][i]}</div><div className="mt-0.5 line-clamp-2 text-[11px] leading-tight text-muted">{s.label}</div></div>)}
          </div>
        </Card>
      </Section>
      <Section title="Partner banks">
        <Card>
          <Table head={["Bank", "Offers made, 30 days", "Win rate", "Median rate", "Median decision", "Placement fee", "Status"]}>
            {banks.map((b, i) => (
              <tr key={b.id}>
                <td><div className="flex items-center gap-3"><OrgLogo org={b} size={30} /><span className="font-semibold">{b.short}</span></div></td>
                <td className="tabular">{[148, 131, 92, 77, 0][i]}</td>
                <td className="tabular">{["34%", "31%", "19%", "16%", "Sandbox"][i]}</td>
                <td className="tabular">{["4.29%", "4.39%", "4.49%", "4.35%", ""][i]}</td>
                <td className="tabular">{["2.1 days", "2.4 days", "3.0 days", "2.8 days", ""][i]}</td>
                <td className="tabular">0.75%</td>
                <td><Badge tone={b.connected === "live" ? "success" : "warning"} dot>{b.connected === "live" ? "Live" : "Sandbox"}</Badge></td>
              </tr>
            ))}
          </Table>
        </Card>
      </Section>
      <Section title="Pools">
        <div className="grid gap-3 md:grid-cols-2">{pools.map((p) => <Card key={p.id} className="p-4"><div className="flex items-center justify-between"><span className="text-[14.5px] font-semibold">{p.name}</span><Badge tone={p.status === "Servicing" ? "success" : "warning"}>{p.status}</Badge></div><div className="mt-1 text-[12.5px] text-muted">{p.product} · {num(p.accounts)} accounts · {pct(p.arrears)} arrears</div><Progress value={(p.financed / p.target) * 100} className="mt-3" /><div className="mt-1.5 flex justify-between text-[12px] text-muted"><span>{aed(p.financed, { compact: true })} financed</span><span>{aed(p.target, { compact: true })}</span></div></Card>)}</div>
      </Section>
    </div>
  );
}

/* ------------------------------- Tokenization ------------------------------- */

export function TokenizationOps() {
  const tokens = useOS((s) => s.tokens);
  const properties = useOS((s) => s.properties);
  const cases = useOS((s) => s.cases.filter((c) => c.journey === "tokenize"));
  const role = useRole();
  const people = useOS((s) => s.people);
  const stages = ["Submitted", "Due diligence", "Approved", "Offer open", "Live"] as const;
  const mine = cases.filter((c) => c.status === "active" && canAct(role, c, people));
  return (
    <div>
      <PageHeader title="Tokenization" sub="Properties go from title to DLD-recorded tokens: verified owner, independent valuation, terms, Sharia review, compliance, mint by Ctrl Alt and the DLD certificate." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tokenized this month" value={`AED ${last(SERIES.tokenized)}M`} icon="coins" tone="gold" trend={growth(SERIES.tokenized)} />
        <Stat label="Investors" value={num(last(SERIES.investors))} icon="users" trend={growth(SERIES.investors)} />
        <Stat label="Median time to fund" value="4.2 days" icon="timer" tone="success" sub="from offer open" />
        <Stat label="Register breaks" value="0" icon="check" tone="success" sub="register, ledger, DLD" />
      </div>
      {mine.length > 0 && <Section title="Your step"><CaseList cases={mine} columns={3} /></Section>}
      <Section title="Pipeline">
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-thin md:mx-0 md:px-0">
          {stages.map((st) => {
            const items = tokens.filter((t) => t.status === st || (st === "Live" && t.status === "Funded"));
            return (
              <div key={st} className="w-[260px] shrink-0 rounded-[18px] bg-surface-3/70 p-2">
                <div className="flex items-center justify-between px-2 pb-2 pt-1"><span className="text-[13px] font-semibold">{st === "Live" ? "Trading" : st}</span><Badge tone="neutral">{items.length}</Badge></div>
                <div className="space-y-2">
                  {items.map((t) => {
                    const p = properties.find((x) => x.id === t.propertyId)!;
                    const c = cases.find((x) => x.propertyId === t.propertyId);
                    return (
                      <button key={t.id} type="button" onClick={() => (c && t.status !== "Live" ? go("case", c.id) : go("c.asset", t.id))} className="w-full overflow-hidden rounded-[14px] bg-surface text-left shadow-1 hairline">
                        <Photo k={p.images[0]} className="h-20" w={400} />
                        <div className="p-3"><div className="flex items-center justify-between"><span className="font-mono text-[12px] font-bold text-gold-ink">{t.symbol}</span><span className="text-[12px] font-semibold tabular">{aed(p.value, { compact: true })}</span></div><div className="mt-0.5 truncate text-[13px] font-semibold">{p.building}</div>{t.status === "Offer open" && <Progress value={(t.sold / t.supply) * 100} tone="gold" thin className="mt-2" />}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

/* -------------------------------- Investment -------------------------------- */

export function InvestmentOps() {
  const funds = useOS((s) => s.funds);
  const orders = useOS((s) => s.orders.filter((o) => o.venue === "fund"));
  const people = useOS((s) => s.people);
  const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"];
  const aum = funds.map((f) => f.nav * f.units);
  return (
    <div>
      <PageHeader title="Investment" sub="Sharia property funds that hold homes, tokens and financing pools. Apex administers; Zand holds the cash; the Sharia committee supervises." />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Card className="flex items-center gap-5 p-5">
          <Donut parts={aum.map((v, i) => ({ value: v, color: colors[i] }))} size={140} thickness={16} center={<div><div className="text-[17px] font-bold tabular">{aed(sum(aum, (v) => v), { compact: true }).replace("AED ", "")}</div><div className="text-[11px] text-muted">AED in funds</div></div>} />
          <div className="min-w-0 flex-1 space-y-2.5">{funds.map((f, i) => <div key={f.id} className="flex items-center gap-2 text-[13px]"><span className="size-2.5 shrink-0 rounded-full" style={{ background: colors[i] }} /><span className="min-w-0 flex-1 truncate">{f.short}</span><span className="font-semibold tabular">{aed(aum[i], { compact: true })}</span></div>)}</div>
        </Card>
        <Card>
          <CardHeader icon="arrow-left-right" title="Dealing this cycle" sub="Subscriptions waiting for allotment at the next NAV" />
          <div className="divide-y divide-[var(--border)]">{orders.map((o) => <div key={o.id} className="flex items-center gap-3 px-5 py-2.5"><Avatar person={people.find((p) => p.id === o.personId)} size={28} /><span className="min-w-0 flex-1 text-[13.5px]"><b>{people.find((p) => p.id === o.personId)?.name}</b> <span className="text-muted">· {funds.find((f) => f.id === o.assetId)?.short}</span></span><span className="font-semibold tabular">{aed(o.amount, { compact: true })}</span><Badge tone={o.status === "settled" ? "success" : "warning"}>{o.status === "settled" ? "Allotted" : "Pending"}</Badge></div>)}</div>
        </Card>
      </div>
      <Section title="Funds">
        <div className="grid gap-4 md:grid-cols-3">
          {funds.map((f) => <Card key={f.id} className="p-5" onClick={() => go("c.fund", f.id)}><div className="text-[15px] font-semibold">{f.name}</div><div className="mt-2 flex items-baseline gap-2"><span className="text-[26px] font-bold tabular">AED {f.nav.toFixed(2)}</span><span className="text-[13px] font-semibold text-success">+{pct(f.ytd)} this year</span></div><Sparkline data={f.history} height={50} className="mt-2" /><KV className="mt-2" rows={[["Income", pct(f.distYield)], ["Fees", `${f.mgmtFee}%${f.perfFee ? ` + ${f.perfFee}% over ${f.hurdle}%` : ""}`], ["Open to", f.eligibility]]} /></Card>)}
        </div>
      </Section>
    </div>
  );
}

/* --------------------------------- Liquidity -------------------------------- */

export function LiquidityOps() {
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Live"));
  const properties = useOS((s) => s.properties);
  const orders = useOS((s) => s.orders.filter((o) => o.venue === "secondary"));
  const orgs = useOS((s) => s.orgs);
  const [halted, setHalted] = React.useState<Record<string, boolean>>({});
  return (
    <div>
      <PageHeader title="Liquidity" sub="The resale market for DLD property tokens: daily price bands, licensed liquidity providers, surveillance, and settlement of cash against tokens on the XRP Ledger." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Volume this month" value={`AED ${last(SERIES.resale)}M`} icon="repeat" trend={growth(SERIES.resale)} />
        <Stat label="Median time to sell" value="38 min" icon="timer" tone="success" sub="inside the band" />
        <Stat label="Open orders" value={num(orders.filter((o) => o.status === "open").length + 186)} icon="list" tone="info" />
        <Stat label="Surveillance alerts" value="1" icon="triangle-alert" tone="warning" sub="wash pattern review" />
      </div>
      <Section title="Market control">
        <Card>
          <Table head={["Token", "Last", "Band today", "Volume, 24 h", "Spread", "Providers", "Trading"]}>
            {tokens.map((t) => {
              const p = properties.find((x) => x.id === t.propertyId)!;
              const h = halted[t.id];
              return (
                <tr key={t.id}>
                  <td><div className="font-mono font-semibold">{t.symbol}</div><div className="text-[12px] text-muted">{p.building}</div></td>
                  <td className="font-semibold tabular">AED {t.lastPrice.toFixed(2)}</td>
                  <td className="tabular text-muted">±5%</td>
                  <td className="tabular">{aed([61200, 48900, 112400, 27300][tokens.indexOf(t)] ?? 20000, { compact: true })}</td>
                  <td className="tabular">{["0.6%", "0.8%", "0.5%", "1.1%"][tokens.indexOf(t)] ?? "0.9%"}</td>
                  <td><div className="flex items-center gap-2"><OrgLogo org={orgs.find((o) => o.id === "almal")} size={22} /><span className="text-[12.5px]">Al Mal</span></div></td>
                  <td><Button size="sm" variant={h ? "primary" : "outline"} icon={h ? "play" : "pause"} onClick={() => { setHalted({ ...halted, [t.id]: !h }); toast(h ? `${t.symbol} trading resumed` : `${t.symbol} halted`, { description: h ? "Orders accepted again inside the band." : "Open orders are kept; new orders are refused until resumed. VARA notified." }); }}>{h ? "Resume" : "Halt"}</Button></td>
                </tr>
              );
            })}
          </Table>
        </Card>
      </Section>
      <Section title="Recent trades">
        <Card className="divide-y divide-[var(--border)]">{orders.slice(0, 8).map((o) => <div key={o.id} className="flex items-center gap-3 px-5 py-2.5 text-[13.5px]"><Badge tone={o.kind === "sell" ? "danger" : "success"}>{o.kind === "sell" ? "Sell" : "Buy"}</Badge><span className="font-mono font-semibold">{tokens.find((t) => t.id === o.assetId)?.symbol}</span><span className="flex-1 text-muted">{num(o.units)} at AED {o.price.toFixed(2)}</span><Badge tone={o.status === "settled" ? "success" : "info"}>{o.status}</Badge><span className="text-[12px] text-subtle">{ago(o.at)}</span></div>)}</Card>
      </Section>
    </div>
  );
}

/* --------------------------------- Customers -------------------------------- */

export function Customers() {
  const people = useOS((s) => s.people.filter((p) => p.segment && p.segment !== "Staff" && p.segment !== "Professional"));
  const [tab, setTab] = React.useState<"review" | "all">("review");
  const list = tab === "review" ? people.filter((p) => p.kyc === "review" || p.kyc === "pending") : people;
  return (
    <div>
      <PageHeader title="Customers" sub="One verified identity per person, reused with consent by every business and partner." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Verified" value={compact(last(SERIES.verified))} icon="badge-check" tone="success" />
        <Stat label="With UAE Pass" value="91%" icon="fingerprint" sub="the rest by passport and face check" />
        <Stat label="Overseas" value="12%" icon="globe" tone="info" />
        <Stat label="In review" value={people.filter((p) => p.kyc === "review" || p.kyc === "pending").length} icon="eye" tone="warning" />
      </div>
      <Segmented value={tab} onChange={setTab} className="my-5" options={[{ value: "review", label: "To review", count: people.filter((p) => p.kyc === "review" || p.kyc === "pending").length }, { value: "all", label: "All", count: people.length }]} />
      <Card>
        <Table head={["Customer", "Segment", "Residency", "Verified with", "Risk", "KYC", ""]}>
          {list.map((p) => (
            <tr key={p.id}>
              <td><div className="flex items-center gap-3"><Avatar person={p} size={30} /><div><div className="font-semibold">{p.name}</div><div className="text-[12px] text-muted">{p.email}</div></div></div></td>
              <td>{p.segment}</td>
              <td>{p.residency === "overseas" ? `Overseas, ${p.city}` : "UAE"}</td>
              <td className="text-muted">{p.uaePass ? "UAE Pass" : "Passport, uqudo"}</td>
              <td><Badge tone={p.risk === "medium" ? "warning" : "success"}>{p.risk === "medium" ? "Medium" : p.risk === "high" ? "High" : "Low"}</Badge></td>
              <td><Badge tone={p.kyc === "verified" ? "success" : p.kyc === "review" ? "warning" : "info"} dot>{p.kyc === "verified" ? "Verified" : p.kyc === "review" ? "In review" : "Pending"}</Badge></td>
              <td className="text-right">{p.kyc !== "verified" && <Button size="sm" onClick={() => { useOS.setState((s) => ({ people: s.people.map((x) => (x.id === p.id ? { ...x, kyc: "verified", risk: "low" } : x)) })); toast.success(`${p.name} verified`); }}>Verify</Button>}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}

/* ------------------------- Partners and connectors -------------------------- */

const KIND_LABEL: Record<string, string> = { regulator: "Regulators", government: "Government", bank: "Banks", developer: "Developers", brokerage: "Brokerages", valuer: "Valuers", trustee: "Trustees", pm: "Property managers", insurer: "Takaful", issuer: "Issuer", custodian: "Custody", fundadmin: "Fund administration", investor: "Investors", payments: "Payments", kyc: "Identity checks", data: "Data", media: "Media", telco: "Telcos", employer: "Payroll", utility: "Utilities", contractor: "Construction" };

export function Partners() {
  const orgs = useOS((s) => s.orgs.filter((o) => o.kind !== "amlak" && o.kind !== "sharia"));
  const connectors = useOS((s) => s.connectors);
  const [tab, setTab] = React.useState<"connectors" | "partners">("connectors");
  const groups = Object.entries(orgs.reduce<Record<string, typeof orgs>>((a, o) => { (a[o.kind] ??= []).push(o); return a; }, {}));
  return (
    <div>
      <PageHeader title="Partners and connectors" sub="Each partner and each government system connects once. Every business reuses the connection." />
      <Segmented value={tab} onChange={setTab} className="mb-5" options={[{ value: "connectors", label: "Connections", count: connectors.length }, { value: "partners", label: "Partners", count: orgs.length }]} />
      {tab === "connectors" ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {connectors.map((c) => {
            const org = useOS.getState().orgs.find((o) => o.id === c.orgId);
            return (
              <Card key={c.id} className="p-4">
                <div className="flex items-center gap-3"><OrgLogo org={org} size={38} /><div className="min-w-0 flex-1"><div className="truncate text-[14.5px] font-semibold">{c.name}</div><div className="truncate text-[12px] text-muted">{c.purpose}</div></div><Badge tone={c.status === "live" ? "success" : c.status === "degraded" ? "warning" : "info"} dot>{c.status === "live" ? "Live" : c.status === "degraded" ? "Slow" : "Sandbox"}</Badge></div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-[12px]"><div><div className="text-subtle">Calls, 24 h</div><div className="text-[14px] font-semibold tabular">{num(c.calls)}</div></div><div><div className="text-subtle">Latency</div><div className="text-[14px] font-semibold tabular">{c.latency ? `${(c.latency / 1000).toFixed(2)} s` : ""}</div></div><div><div className="text-subtle">Success</div><div className="text-[14px] font-semibold tabular">{c.success}%</div></div></div>
                <div className="mt-3 flex flex-wrap gap-1">{c.usedBy.map((b) => <Badge key={b} tone="neutral">{BUSINESS_META[b].label}</Badge>)}</div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map(([kind, list]) => (
            <div key={kind}>
              <div className="mb-2 text-[13px] font-semibold text-muted">{KIND_LABEL[kind] ?? kind} · {list.length}</div>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {list.map((o) => <Card key={o.id} className="flex items-start gap-3 p-4"><OrgLogo org={o} size={40} /><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="truncate text-[14px] font-semibold">{o.name}</span></div><div className="line-clamp-2 text-[12px] text-muted">{o.what}</div><div className="mt-1.5 flex items-center gap-2"><Badge tone={o.connected === "live" ? "success" : o.connected === "sandbox" ? "info" : o.connected === "onboarding" ? "warning" : "neutral"} dot>{o.connected}</Badge>{o.since && <span className="text-[11.5px] text-subtle">since {date(o.since)}</span>}</div></div></Card>)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------- Ledger --------------------------------- */

export function Ledger() {
  const ledger = useOS((s) => s.ledger);
  const wallets = useOS((s) => s.wallets);
  const [biz, setBiz] = React.useState<"all" | Business>("all");
  const rows = ledger.filter((l) => biz === "all" || l.business === biz);
  return (
    <div>
      <PageHeader title="Ledger and payments" sub="The books of the platform: every balance, payment and token movement recorded once. The blockchain represents tokens; the ledger stays the books." actions={<Button variant="outline" icon="refresh-cw" onClick={() => toast.success("Reconciled", { description: "Client money at Zand matches wallets to the fils." })}>Reconcile</Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Client money at Zand" value={aed(sum(Object.values(wallets), (v) => v) + 4180000, { compact: true })} icon="wallet" sub="segregated" />
        <Stat label="Token offer escrow" value="AED 13.1M" icon="vault" tone="gold" />
        <Stat label="Settled today" value={aed(sum(ledger.filter((l) => Date.now() - +new Date(l.at) < 864e5 && l.status === "settled"), (l) => l.amount), { compact: true })} icon="check" tone="success" />
        <Stat label="Aani share of payments" value="64%" icon="zap" tone="info" sub="by count" />
      </div>
      <div className="my-5"><Segmented size="sm" value={biz} onChange={setBiz} options={[{ value: "all", label: "All" }, { value: "portal", label: "Portal" }, { value: "financing", label: "Financing" }, { value: "tokenization", label: "Tokens" }, { value: "investment", label: "Funds" }, { value: "liquidity", label: "Resale" }, { value: "os", label: "OS" }]} /></div>
      <Card>
        <Table head={["Reference", "Movement", "From", "To", "Rail", "Amount", "Status"]}>
          {rows.map((l) => (
            <tr key={l.id}>
              <td className="font-mono text-[12px]">{l.ref}<div className="font-sans text-[11.5px] text-muted">{dateTime(l.at)}</div></td>
              <td className="max-w-[260px] truncate font-medium">{l.memo}</td>
              <td className="max-w-[180px] truncate text-muted">{l.from}</td>
              <td className="max-w-[180px] truncate text-muted">{l.to}</td>
              <td><Badge tone="neutral">{l.rail}</Badge></td>
              <td className="whitespace-nowrap font-semibold tabular">{aed(l.amount, { decimals: l.amount < 10000 })}</td>
              <td><Badge tone={l.status === "settled" ? "success" : "warning"}>{l.status === "settled" ? "Settled" : "Pending"}</Badge></td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}

/* --------------------------------- Compliance ------------------------------- */

export function Compliance() {
  const approvals = useOS((s) => s.approvals.filter((a) => a.kind === "Screening" || a.kind === "Withdrawal" || a.kind === "Listing"));
  const [gen, setGen] = React.useState<string | null>(null);
  const reports = [
    { id: "vara", t: "VARA monthly return", d: "Issuance, resale market and client assets, November", org: "vara", due: "10 Dec" },
    { id: "cbuae", t: "CBUAE finance company return", d: "Financing arranged and serviced, November", org: "cbuae", due: "15 Dec" },
    { id: "dld", t: "DLD token register report", d: "Holders and transfers by property token", org: "dld", due: "Weekly" },
    { id: "goaml", t: "goAML reports", d: "Suspicious transaction and PNMR filings", org: "fiu", due: "As needed" },
  ];
  const orgs = useOS((s) => s.orgs);
  const rules = [
    ["DLD tokens", "UAE residents with Emirates ID, 18 and over"], ["Concentration", "No investor above 20% of one property"], ["Finance", "Instalments within 50% of income; CBUAE loan-to-value limits"],
    ["Travel rule", "Originator and beneficiary on every token transfer"], ["Screening", "World-Check on onboarding and daily"], ["Withdrawals", "Above AED 250,000 or to a new account: second check"],
  ];
  return (
    <div>
      <PageHeader title="Compliance" sub="Screening, rules applied at every step, and the reports each regulator receives." />
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader icon="shield-check" title="Alerts and second checks" />
          <div className="divide-y divide-[var(--border)]">{approvals.filter((a) => a.status === "pending").map((a) => <ApprovalRow key={a.id} a={a} />)}</div>
        </Card>
        <Card>
          <CardHeader icon="list-checks" title="Rules in force" sub="Applied by Amlak OS before each step can complete" />
          <div className="px-5 pb-4"><KV rows={rules.map(([k, v]) => [k, v])} /></div>
        </Card>
      </div>
      <Section title="Regulatory reports">
        <div className="grid gap-3 md:grid-cols-2">
          {reports.map((r) => (
            <Card key={r.id} className="flex items-center gap-3 p-4">
              <OrgLogo org={orgs.find((o) => o.id === r.org)} size={40} />
              <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{r.t}</div><div className="text-[12.5px] text-muted">{r.d} · {/^\d/.test(r.due) ? `due ${r.due}` : r.due.toLowerCase()}</div></div>
              <Button size="sm" variant="outline" loading={gen === r.id} onClick={() => { setGen(r.id); setTimeout(() => { setGen(null); toast.success(`${r.t} prepared`, { description: "Built from the ledger and the registers; ready for MLRO sign-off." }); }, 1200); }}>Prepare</Button>
            </Card>
          ))}
        </div>
      </Section>
    </div>
  );
}

function ApprovalRow({ a }: { a: Approval }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-2"><Icon name={a.kind === "Screening" ? "scan-face" : a.kind === "Withdrawal" ? "arrow-up-right" : "list-checks"} className="size-5 text-warning" /><span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-semibold">{a.title}</span><span className="text-[12px] text-muted">{a.kind} · {ago(a.createdAt)}</span></span><Icon name="chevron-right" className="size-4 text-subtle" /></button>
      <ApprovalSheet a={a} open={open} onOpenChange={setOpen} />
    </>
  );
}

/* ----------------------------------- Sharia --------------------------------- */

export function Sharia() {
  const approvals = useOS((s) => s.approvals.filter((a) => a.checker.includes("sharia")));
  const products = [
    ["Home finance Ijara", "Financing", "Ijara muntahia bittamleek", "Approved", "Mar 2026"], ["Diminishing musharaka", "Financing", "Shirkat al-milk with ijara", "Approved", "Mar 2026"],
    ["Monthly rent plan", "Financing", "Ijara of the lease (usufruct)", "Approved", "May 2026"], ["Construction finance", "Financing", "Istisna'a with parallel istisna'a", "Approved", "Jun 2026"],
    ["Supplier early payment", "Financing", "Murabaha of materials", "Approved", "Jul 2026"], ["Property tokens", "Tokenization", "Mushaa ownership of the property, rent shared pro rata", "Approved", "Feb 2026"],
    ["Property Income Fund", "Investment", "Mudaraba with wakala for cash", "Approved", "Jun 2026"], ["Rent-to-own Ijara", "Financing", "Ijara with promise to sell", "In review", ""],
  ];
  return (
    <div>
      <PageHeader title="Sharia" sub="The Internal Sharia Supervision Committee approves every structure before launch and audits how it runs. Each partner bank's own Sharia board approves its product." />
      {approvals.filter((a) => a.status === "pending").length > 0 && <Section title="For the committee" className="mt-0"><div className="grid gap-3 md:grid-cols-2">{approvals.filter((a) => a.status === "pending").map((a) => <ApprovalCard key={a.id} a={a} />)}</div></Section>}
      <Section title="Product register">
        <Card>
          <Table head={["Product", "Business", "Structure", "Status", "Pronouncement"]}>
            {products.map(([p, b, s, st, d]) => <tr key={p}><td className="font-semibold">{p}</td><td>{b}</td><td className="text-muted">{s}</td><td><Badge tone={st === "Approved" ? "success" : "warning"}>{st}</Badge></td><td className="text-muted">{d}</td></tr>)}
          </Table>
        </Card>
      </Section>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        <Stat label="Sharia audit findings open" value="2" icon="clipboard-check" tone="warning" sub="minor, documentation" />
        <Stat label="Purification this year" value="AED 1,420" icon="leaf" tone="success" sub="late-payment charges given to charity" />
        <Stat label="Standards applied" value="AAOIFI" icon="scale" sub="and Higher Sharia Authority resolutions" />
      </div>
    </div>
  );
}

/* ------------------------------ Roles and access ---------------------------- */

export function Access() {
  const perms = ["Steps on journeys", "Second signature", "Customer data", "Ledger and payments", "Token controls", "Partner settings"];
  const matrix = (k: string) => {
    const r = ROLES.find((x) => x.key === k)!;
    if (r.all) return [1, 1, 1, 1, 1, 1];
    if (r.group === "amlak") return [r.actors.length ? 1 : 0, ["exec", "compliance", "treasury", "sharia", "fundmgr"].includes(k) ? 1 : 0, ["compliance", "financing", "portal"].includes(k) ? 1 : 0, ["treasury", "liquidity"].includes(k) ? 1 : 0, ["tokenization", "liquidity"].includes(k) ? 1 : 0, 0];
    if (r.group === "government") return [k === "dld" ? 1 : 0, 0, 0.5, 0.5, 0, 0];
    return [1, 0, 0.5, 0, k === "issuer" ? 1 : 0, 0];
  };
  return (
    <div>
      <PageHeader title="Roles and access" sub="Each person sees only what their role allows. Partners and regulators see their own cases and the data customers consented to share." />
      <Card>
        <Table head={["Role", "Product", ...perms]}>
          {ROLES.map((r) => (
            <tr key={r.key}>
              <td><div className="font-semibold">{r.label}</div><div className="text-[12px] text-muted">{r.sub}</div></td>
              <td className="text-muted">{r.product}</td>
              {matrix(r.key).map((v, i) => <td key={i}>{v === 1 ? <Icon name="circle-check" className="size-4 text-success" /> : v ? <Badge tone="neutral">Scoped</Badge> : <span className="text-subtle">·</span>}</td>)}
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}

export function Activity() {
  const events = useOS((s) => s.events);
  return (
    <div>
      <PageHeader title="Activity log" sub="Every step, signature and system action, in order. Kept for audit." />
      <Card className="divide-y divide-[var(--border)]">
        {events.map((e) => (
          <div key={e.id} className="flex gap-3 px-5 py-3">
            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", e.tone === "success" ? "bg-success" : e.tone === "warning" ? "bg-warning" : "bg-info")} />
            <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{e.title}</span><span className="block text-[12.5px] text-muted">{e.detail}</span></span>
            <span className="shrink-0 text-right text-[12px] text-subtle"><Badge tone="neutral">{BUSINESS_META[e.business].label}</Badge><span className="mt-1 block">{dateTime(e.at)}</span></span>
          </div>
        ))}
      </Card>
    </div>
  );
}

