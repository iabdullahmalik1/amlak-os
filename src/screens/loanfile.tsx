import * as React from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { JOURNEYS } from "@/os/journeys";
import type { Case, Person, Property } from "@/os/types";
import { aed, ago, cn, date, dateTime, num } from "@/lib/utils";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, OrgLogo, Photo, Segmented, Sheet } from "@/ui/kit";
import type { ScreenProps } from "./shared";

/* The bank's side of home finance: a queue of files and one loan file per applicant, with the decision beside it. */

const EMPLOYERS = ["Emirates Group", "ADNOC Distribution", "Majid Al Futtaim", "Dubai Health Authority", "PwC Middle East", "Mubadala", "du", "Etihad Rail"];
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) % 100003; return h; };
const instalment = (p: number, rate: number, years: number) => { const r = rate / 1200; const n = years * 12; return r ? (p * r) / (1 - Math.pow(1 + r, -n)) : p / n; };

/** What the bank's credit team reads off each file. */
function credit(c: Case, person?: Person) {
  const f = c.finance!;
  const h = hash(c.id + (person?.id ?? ""));
  const commitments = 1800 + (h % 6) * 650;
  const rate = f.offers.find((o) => o.status === "accepted")?.rate || 4.39;
  const inst = instalment(f.amount, rate, f.tenorYears);
  return {
    ltv: f.amount / f.price, income: f.income, commitments, inst, rate,
    dbr: (inst + commitments) / f.income,
    score: 690 + (h % 110), employer: EMPLOYERS[h % EMPLOYERS.length], tenure: 2 + (h % 9),
    salaries: Array.from({ length: 6 }, (_, i) => Math.round(f.income * (i === 3 ? 1.12 : 1) / 10) * 10),
  };
}

const stepOf = (c: Case) => c.steps.find((s) => s.status === "active");

/** Where a file stands for this bank. */
function standing(c: Case, orgId: string) {
  const st = stepOf(c);
  const mine = c.finance?.offers.find((o) => o.bankId === orgId);
  if (c.status === "done") return { label: "Funded", tone: "success" as const, needs: false };
  if (st?.key === "offers" && mine?.status === "requested") return { label: "Offer requested", tone: "gold" as const, needs: true };
  if (st?.key === "approval" && c.parties.bank === orgId) return { label: "Final approval", tone: "gold" as const, needs: true };
  if (st?.key === "choose") return { label: mine?.status === "offered" ? "Customer comparing" : "Offer requested", tone: mine?.status === "offered" ? "info" as const : "gold" as const, needs: mine?.status === "requested" };
  if (st?.key === "valuation") return { label: "With valuer", tone: "neutral" as const, needs: false };
  if (st?.key === "takaful") return { label: "Takaful", tone: "neutral" as const, needs: false };
  if (st?.key === "register") return { label: "Registration", tone: "brand" as const, needs: false };
  return { label: JOURNEYS[c.journey].steps.find((s) => s.key === st?.key)?.label ?? "", tone: "neutral" as const, needs: false };
}

function useBankFiles() {
  const me = usePersona();
  const orgId = me.orgId ?? "";
  const cases = useOS((s) => s.cases);
  return { orgId, files: React.useMemo(() => cases.filter((c) => c.journey === "homefin" && c.finance && (c.parties.bank === orgId || c.finance.offers.some((o) => o.bankId === orgId))), [cases, orgId]) };
}

export function BankQueue() {
  const { orgId, files } = useBankFiles();
  const people = useOS((s) => s.people);
  const properties = useOS((s) => s.properties);
  const other = useOS((s) => s.cases.filter((c) => c.journey !== "homefin" && Object.values(c.parties).includes(orgId)));
  const [tab, setTab] = React.useState<"decide" | "progress" | "funded" | "other">("decide");
  const rows = files.map((c) => ({ c, person: people.find((p) => p.id === c.parties.customer), property: properties.find((p) => p.id === c.propertyId), s: standing(c, orgId) }));
  const shown = rows.filter((r) => (tab === "decide" ? r.s.needs : tab === "progress" ? !r.s.needs && r.c.status === "active" : r.c.status === "done"));
  const book = rows.filter((r) => r.c.status === "active").reduce((a, r) => a + (r.c.finance?.amount ?? 0), 0);
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end gap-x-8 gap-y-3">
        <h1 className="me-auto text-[28px] font-bold tracking-[-0.025em]">Applications</h1>
        {[["To decide", String(rows.filter((r) => r.s.needs).length)], ["In progress", aed(book, { compact: true })], ["Median decision", "5h 40m"], ["Offer win rate", "38%"]].map(([k, v]) => (
          <div key={k}><div className="text-[12px] text-muted">{k}</div><div className="text-[20px] font-bold tabular">{v}</div></div>
        ))}
      </div>
      <Segmented className="mb-4" value={tab} onChange={setTab} options={[{ value: "decide", label: "To decide", count: rows.filter((r) => r.s.needs).length }, { value: "progress", label: "In progress" }, { value: "funded", label: "Funded" }, { value: "other", label: "Rent and construction", count: other.length }]} />
      {tab === "other" ? (
        <div className="overflow-hidden rounded-[18px] bg-surface hairline">
          {other.map((c, i) => (
            <button key={c.id} type="button" onClick={() => go("case", c.id)} className={cn("flex w-full items-center gap-4 px-5 py-3.5 text-start hover:bg-surface-2", i > 0 && "border-t border-[var(--border)]")}>
              <span className="grid size-9 place-items-center rounded-[10px] bg-surface-3"><Icon name={JOURNEYS[c.journey].icon} className="size-[18px]" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{c.title}</span><span className="block text-[12px] text-muted">{JOURNEYS[c.journey].name} · {c.ref}</span></span>
              <span className="text-[14px] font-semibold tabular">{c.amount ? aed(c.amount, { compact: true }) : ""}</span>
              <span className="w-20 text-end text-[12px] text-muted">{ago(c.updatedAt)}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[18px] bg-surface hairline">
          <table className="w-full min-w-[880px] text-[13px]">
            <thead><tr className="border-b border-[var(--border)] text-start text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{["Applicant", "Property", "Amount", "LTV", "DBR", "AECB", "Status", ""].map((h) => <th key={h} className="px-4 py-3 text-start font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {shown.map(({ c, person, property, s }) => {
                const k = credit(c, person);
                return (
                  <tr key={c.id} onClick={() => go("b.file", c.id)} className="cursor-pointer border-b border-[var(--border)] last:border-0 hover:bg-surface-2">
                    <td className="px-4 py-3"><div className="flex items-center gap-2.5"><Avatar person={person} size={32} /><div><div className="font-semibold">{person?.name}</div><div className="text-[12px] text-muted">{c.ref}</div></div></div></td>
                    <td className="px-4 py-3"><div className="font-medium">{property?.building}</div><div className="text-[12px] text-muted">{property?.community}</div></td>
                    <td className="px-4 py-3 font-semibold tabular">{aed(c.finance!.amount, { compact: true })}</td>
                    <td className="px-4 py-3 tabular"><Ratio v={k.ltv} cap={0.8} /></td>
                    <td className="px-4 py-3 tabular"><Ratio v={k.dbr} cap={0.5} /></td>
                    <td className="px-4 py-3 font-semibold tabular">{k.score}</td>
                    <td className="px-4 py-3"><Badge tone={s.tone} dot={s.needs}>{s.label}</Badge></td>
                    <td className="px-4 py-3 text-end text-[12px] text-muted">{ago(c.updatedAt)}</td>
                  </tr>
                );
              })}
              {!shown.length && <tr><td colSpan={8} className="px-4 py-12 text-center text-muted">Nothing here</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Ratio({ v, cap }: { v: number; cap: number }) {
  const warn = v > cap * 0.92;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative h-1.5 w-12 overflow-hidden rounded-full bg-surface-3"><span className={cn("absolute inset-y-0 start-0 rounded-full", warn ? "bg-warning" : "bg-brand")} style={{ width: `${Math.min(100, (v / cap) * 100)}%` }} /></span>
      <span className={cn("font-semibold", warn && "text-warning")}>{(v * 100).toFixed(0)}%</span>
    </span>
  );
}

/* --------------------------------- Loan file -------------------------------- */

export function LoanFile({ param }: ScreenProps) {
  const { orgId } = useBankFiles();
  const c = useOS((s) => s.cases.find((x) => x.id === param));
  const person = useOS((s) => s.people.find((p) => p.id === c?.parties.customer));
  const property = useOS((s) => s.properties.find((p) => p.id === c?.propertyId));
  const orgs = useOS((s) => s.orgs);
  const [tab, setTab] = React.useState<"overview" | "income" | "property" | "documents" | "history">("overview");
  if (!c || !c.finance) return <div className="py-20 text-center text-muted">File not found</div>;
  const k = credit(c, person);
  const s = standing(c, orgId);
  const agent = useOS.getState().people.find((p) => p.id === c.parties.agent);
  return (
    <div>
      <button type="button" onClick={() => go("b.applications")} className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-foreground"><Icon name="chevron-left" className="size-4 rtl:rotate-180" />Applications</button>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Avatar person={person} size={56} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-[26px] font-bold tracking-[-0.025em]">{person?.name}</h1><Badge tone={s.tone} dot={s.needs}>{s.label}</Badge></div>
          <div className="text-[13px] text-muted">{c.ref} · Home finance Ijara · {aed(c.finance.amount)} over {c.finance.tenorYears} years{agent ? ` · Introduced by ${agent.name}` : ""}</div>
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="Loan to value" value={`${(k.ltv * 100).toFixed(0)}%`} sub="Limit 80%" pct={k.ltv / 0.8} />
            <Tile label="Debt burden" value={`${(k.dbr * 100).toFixed(1)}%`} sub="Limit 50%" pct={k.dbr / 0.5} />
            <Tile label="AECB score" value={String(k.score)} sub={k.score >= 750 ? "Very good" : k.score >= 700 ? "Good" : "Fair"} pct={(k.score - 300) / 600} />
            <Tile label="Monthly salary" value={aed(k.income)} sub={`${k.employer}`} />
          </div>
          <Segmented className="mt-5" value={tab} onChange={setTab} options={[{ value: "overview", label: "Overview" }, { value: "income", label: "Income" }, { value: "property", label: "Property" }, { value: "documents", label: "Documents" }, { value: "history", label: "History" }]} />
          <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="mt-4">
            {tab === "overview" && <Overview c={c} person={person} property={property} k={k} />}
            {tab === "income" && <Income k={k} />}
            {tab === "property" && <PropertyTab c={c} property={property} />}
            {tab === "documents" && <Documents c={c} />}
            {tab === "history" && (
              <div className="rounded-[18px] bg-surface p-5 hairline">
                {c.steps.map((st, i) => {
                  const def = JOURNEYS.homefin.steps[i];
                  return (
                    <div key={st.key} className="relative flex gap-3 pb-4 last:pb-0">
                      {i < c.steps.length - 1 && <span className="absolute start-[11px] top-6 h-[calc(100%-16px)] w-px bg-[var(--border)]" />}
                      <span className={cn("relative z-10 grid size-6 shrink-0 place-items-center rounded-full", st.status === "done" ? "bg-brand text-white" : st.status === "active" ? "bg-amlak-gold text-deep" : "bg-surface-3 text-subtle")}><Icon name={st.status === "done" ? "check" : "circle"} className="size-3" strokeWidth={3} /></span>
                      <div className="min-w-0 flex-1"><div className={cn("text-[14px]", st.status === "waiting" ? "text-muted" : "font-semibold")}>{def?.label}</div>{st.at && <div className="text-[12px] text-muted">{dateTime(st.at)}</div>}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
        <Decision c={c} person={person} property={property} k={k} orgId={orgId} bankName={orgs.find((o) => o.id === orgId)?.name ?? ""} />
      </div>
    </div>
  );
}

function Tile({ label, value, sub, pct }: { label: string; value: string; sub: string; pct?: number }) {
  const warn = pct !== undefined && pct > 0.92 && label !== "AECB score";
  return (
    <div className="rounded-[16px] bg-surface p-4 hairline">
      <div className="text-[12px] text-muted">{label}</div>
      <div className={cn("mt-1 text-[22px] font-bold tabular", warn && "text-warning")}>{value}</div>
      {pct !== undefined && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3"><motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, pct * 100)}%` }} transition={{ duration: 0.8, ease: [0.2, 0, 0, 1] }} className={cn("h-full rounded-full", warn ? "bg-warning" : "bg-brand")} /></div>}
      <div className="mt-1.5 truncate text-[12px] text-subtle">{sub}</div>
    </div>
  );
}

type K = ReturnType<typeof credit>;

function Overview({ c, person, property, k }: { c: Case; person?: Person; property?: Property; k: K }) {
  const checks: [string, string, string, boolean][] = [
    ["Identity", person?.uaePass ? "UAE Pass, Emirates ID" : "Passport and face match, uqudo", "fingerprint", true],
    ["Sanctions and PEP", "LSEG World-Check, no match", "shield-check", true],
    ["Credit report", `AECB, score ${k.score}, no defaults`, "gauge", true],
    ["Salary", `Open Finance, ${k.employer}, 6 months`, "banknote", true],
    ["Title", `DLD, ${property?.titleDeed ?? ""}`, "landmark", true],
    ["Valuation", c.steps.find((s) => s.key === "valuation")?.status === "done" ? `${aed(c.finance!.price)}, on price` : "Instructed", "ruler", c.steps.find((s) => s.key === "valuation")?.status === "done"],
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-[18px] bg-surface p-5 hairline">
        <div className="mb-3 text-[14px] font-semibold">Applicant</div>
        {[["Nationality", person?.nationality ?? ""], ["Residency", person?.residency === "overseas" ? "Non-resident" : "UAE resident"], ["Employer", k.employer], ["Time in role", `${k.tenure} years`], ["Mobile", person?.phone ?? ""], ["First home", c.id.length % 2 ? "Yes" : "No"]].filter(([, b]) => b).map(([a, b]) => <div key={a} className="flex justify-between border-b border-[var(--border)] py-2 text-[13px] last:border-0"><span className="text-muted">{a}</span><span className="font-medium">{b}</span></div>)}
      </div>
      <div className="rounded-[18px] bg-surface p-5 hairline">
        <div className="mb-3 text-[14px] font-semibold">Checks</div>
        <div className="space-y-2.5">
          {checks.map(([a, b, i, ok]) => (
            <div key={a} className="flex items-center gap-3">
              <span className={cn("grid size-8 place-items-center rounded-[10px]", ok ? "bg-brand-soft text-brand-ink" : "bg-gold-soft text-gold-ink")}><Icon name={i} className="size-4" /></span>
              <div className="min-w-0 flex-1"><div className="text-[13px] font-semibold">{a}</div><div className="truncate text-[12px] text-muted">{b}</div></div>
              <Icon name={ok ? "circle-check" : "clock"} className={cn("size-[18px]", ok ? "text-brand-ink" : "text-gold-ink")} />
            </div>
          ))}
        </div>
      </div>
      {property && (
        <div className="overflow-hidden rounded-[18px] bg-surface hairline lg:col-span-2">
          <div className="grid md:grid-cols-[240px_1fr]">
            <Photo k={property.images[0]} className="h-[160px] md:h-full" w={600} />
            <div className="grid grid-cols-2 gap-4 p-5 md:grid-cols-3">
              {[["Property", property.building], ["Community", property.community], ["Type", `${property.beds ? `${property.beds} bed ` : "Studio "}${property.type.toLowerCase()}`], ["Area", `${num(property.area)} sq ft`], ["Price", aed(c.finance!.price)], ["Finance", aed(c.finance!.amount)]].map(([a, b]) => <div key={a}><div className="text-[12px] text-muted">{a}</div><div className="text-[14px] font-semibold">{b}</div></div>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Income({ k }: { k: K }) {
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - 5 + i); return d.toLocaleDateString("en-GB", { month: "short" }); });
  const max = Math.max(...k.salaries);
  const debits: [string, number][] = [["Car finance, Emirates NBD", Math.round(k.commitments * 0.55)], ["Credit card minimum, Mashreq", Math.round(k.commitments * 0.3)], ["Personal finance, ADCB", k.commitments - Math.round(k.commitments * 0.55) - Math.round(k.commitments * 0.3)]];
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-[18px] bg-surface p-5 hairline">
        <div className="flex items-baseline justify-between"><div className="text-[14px] font-semibold">Salary credits</div><div className="text-[12px] text-muted">Open Finance, read on consent</div></div>
        <div className="mt-5 flex h-[160px] items-end gap-3">
          {k.salaries.map((v, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="text-[11px] font-semibold tabular text-muted">{(v / 1000).toFixed(1)}k</span>
              <motion.span initial={{ height: 0 }} animate={{ height: `${(v / max) * 120}px` }} transition={{ delay: i * 0.05, duration: 0.5 }} className={cn("w-full rounded-t-[8px]", i === 3 ? "bg-amlak-gold" : "bg-brand")} />
              <span className="text-[11px] text-subtle">{months[i]}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-6 border-t border-[var(--border)] pt-3 text-[13px]"><span><span className="text-muted">Average </span><b className="tabular">{aed(k.income)}</b></span><span><span className="text-muted">Variance </span><b>Bonus in month 4</b></span></div>
      </div>
      <div className="rounded-[18px] bg-surface p-5 hairline">
        <div className="text-[14px] font-semibold">Monthly commitments</div>
        <div className="mt-3 space-y-2">{debits.map(([a, b]) => <div key={a} className="flex justify-between text-[13px]"><span className="text-muted">{a}</span><span className="font-semibold tabular">{aed(b)}</span></div>)}</div>
        <div className="mt-3 flex justify-between border-t border-[var(--border)] pt-3 text-[13px]"><span className="text-muted">This finance</span><span className="font-semibold tabular">{aed(Math.round(k.inst))}</span></div>
        <div className="mt-1 flex justify-between text-[14px]"><span className="font-semibold">Debt burden</span><span className="font-bold tabular">{(k.dbr * 100).toFixed(1)}%</span></div>
      </div>
    </div>
  );
}

function PropertyTab({ c, property }: { c: Case; property?: Property }) {
  const valuer = useOS((s) => s.orgs.find((o) => o.id === c.parties.valuer));
  const valued = c.steps.find((s) => s.key === "valuation")?.status === "done";
  if (!property) return null;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="overflow-hidden rounded-[18px] bg-surface hairline"><Photo k={property.images[0]} className="h-[220px]" w={900} /><div className="grid grid-cols-2 gap-3 p-5">{property.images.slice(1, 3).map((im) => <Photo key={im} k={im} className="h-[90px] rounded-[10px]" w={400} />)}</div></div>
      <div className="space-y-4">
        <div className="rounded-[18px] bg-surface p-5 hairline">
          <div className="flex items-center gap-3"><OrgLogo org={valuer} size={36} /><div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">Valuation, {valuer?.short}</div><div className="text-[12px] text-muted">{valued ? "Report received" : "Inspection booked"}</div></div><Badge tone={valued ? "success" : "gold"}>{valued ? "Received" : "Pending"}</Badge></div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-[13px]">
            <div><div className="text-muted">Price</div><div className="font-semibold tabular">{aed(c.finance!.price, { compact: true })}</div></div>
            <div><div className="text-muted">Valuation</div><div className="font-semibold tabular">{valued ? aed(c.finance!.price, { compact: true }) : "Due"}</div></div>
            <div><div className="text-muted">Market range</div><div className="font-semibold tabular">{aed(c.finance!.price * 0.96, { compact: true })} to {aed(c.finance!.price * 1.05, { compact: true })}</div></div>
          </div>
        </div>
        <div className="rounded-[18px] bg-surface p-5 hairline">
          {[["Title deed", property.titleDeed], ["Developer NOC", "Requested"], ["Service charge", `${aed(property.serviceCharge)} per sq ft`], ["Mortgage on title", "None"]].map(([a, b]) => <div key={a} className="flex justify-between border-b border-[var(--border)] py-2 text-[13px] last:border-0"><span className="text-muted">{a}</span><span className="font-medium">{b}</span></div>)}
        </div>
      </div>
    </div>
  );
}

function Documents({ c }: { c: Case }) {
  const docs: [string, string, string][] = [
    ["Emirates ID", "UAE Pass", date(c.createdAt)], ["Salary certificate", "Employer, via Bayzat", date(c.createdAt)], ["Bank statements, 6 months", "Open Finance", date(c.createdAt)],
    ["AECB credit report", "AECB", date(c.createdAt)], ["Form F, signed", "DLD", date(c.createdAt)], ["Title deed", "DLD", date(c.createdAt)],
    ...(c.steps.find((s) => s.key === "valuation")?.status === "done" ? [["Valuation report", "ValuStrat", date(c.updatedAt)] as [string, string, string]] : []),
  ];
  return (
    <div className="overflow-hidden rounded-[18px] bg-surface hairline">
      {docs.map(([a, b, d], i) => (
        <div key={a} className={cn("flex items-center gap-3 px-5 py-3", i > 0 && "border-t border-[var(--border)]")}>
          <span className="grid size-9 place-items-center rounded-[10px] bg-danger-soft text-danger"><Icon name="file-text" className="size-4" /></span>
          <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{a}</div><div className="text-[12px] text-muted">{b} · {d}</div></div>
          <Badge tone="success" icon="badge-check">Source verified</Badge>
          <button type="button" onClick={() => toast(a)} className="grid size-8 place-items-center rounded-full hover:bg-surface-3" aria-label="Open"><Icon name="download" className="size-4" /></button>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- Decision --------------------------------- */

function Decision({ c, person, property, k, orgId, bankName }: { c: Case; person?: Person; property?: Property; k: K; orgId: string; bankName: string }) {
  const me = usePersona();
  const issueOffer = useOS((s) => s.issueOffer);
  const advance = useOS((s) => s.advance);
  const st = stepOf(c);
  const mine = c.finance!.offers.find((o) => o.bankId === orgId);
  const rivals = c.finance!.offers.filter((o) => o.bankId !== orgId && o.status === "offered");
  const [rate, setRate] = React.useState(4.39);
  const [fixed, setFixed] = React.useState<"1" | "2" | "3" | "5">("3");
  const [fee, setFee] = React.useState(0.5);
  const [conds, setConds] = React.useState({ salary: true, life: true, property: true });
  const [letter, setLetter] = React.useState(false);
  const inst = instalment(c.finance!.amount, rate, c.finance!.tenorYears);
  const dbr = (inst + k.commitments) / k.income;
  const offerMode = (st?.key === "offers" || st?.key === "choose") && mine?.status === "requested";
  const approveMode = st?.key === "approval" && c.parties.bank === orgId;
  const accepted = c.finance!.offers.find((o) => o.bankId === orgId && o.status === "accepted");
  return (
    <aside className="xl:sticky xl:top-4 xl:self-start">
      <div className="overflow-hidden rounded-[20px] bg-surface shadow-2 hairline">
        <div className="border-b border-[var(--border)] px-5 py-4"><div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">Decision</div><div className="text-[17px] font-semibold">{offerMode ? "Indicative offer" : approveMode ? "Final approval" : "No action needed"}</div></div>
        {offerMode ? (
          <div className="space-y-4 p-5">
            <div>
              <div className="mb-1.5 flex justify-between text-[13px]"><span className="text-muted">Profit rate</span>{rivals.length > 0 && <span className="text-subtle">Best competing {Math.min(...rivals.map((o) => o.rate)).toFixed(2)}%</span>}</div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setRate(Math.round((rate - 0.05) * 100) / 100)} className="grid size-10 place-items-center rounded-[10px] bg-surface-3"><Icon name="minus" className="size-4" /></button>
                <div className="flex-1 text-center text-[28px] font-bold tabular">{rate.toFixed(2)}%</div>
                <button type="button" onClick={() => setRate(Math.round((rate + 0.05) * 100) / 100)} className="grid size-10 place-items-center rounded-[10px] bg-surface-3"><Icon name="plus" className="size-4" /></button>
              </div>
            </div>
            <div><div className="mb-1.5 text-[13px] text-muted">Fixed for</div><Segmented value={fixed} onChange={setFixed} options={(["1", "2", "3", "5"] as const).map((v) => ({ value: v, label: `${v} yr` }))} /></div>
            <div><div className="mb-1.5 text-[13px] text-muted">Arrangement fee</div><Segmented value={String(fee) as "0" | "0.5" | "0.75" | "1"} onChange={(v) => setFee(Number(v))} options={[{ value: "0", label: "None" }, { value: "0.5", label: "0.5%" }, { value: "0.75", label: "0.75%" }, { value: "1", label: "1%" }]} /></div>
            <div className="space-y-1.5">{([["salary", "Salary transfer"], ["life", "Life takaful"], ["property", "Property takaful"]] as const).map(([key, l]) => <label key={key} className="flex cursor-pointer items-center gap-2.5 text-[13px]"><input type="checkbox" checked={conds[key]} onChange={(e) => setConds({ ...conds, [key]: e.target.checked })} className="size-4 accent-[var(--brand)]" />{l}</label>)}</div>
            <div className="rounded-[14px] bg-surface-2 p-3 hairline">
              {[["Monthly instalment", aed(Math.round(inst))], ["Debt burden after", `${(dbr * 100).toFixed(1)}%`], ["Fee", aed(Math.round((c.finance!.amount * fee) / 100))]].map(([a, b]) => <div key={a} className="flex justify-between py-0.5 text-[13px]"><span className="text-muted">{a}</span><span className={cn("font-semibold tabular", a.startsWith("Debt") && dbr > 0.5 && "text-danger")}>{b}</span></div>)}
            </div>
            <div className="grid grid-cols-[1fr_2fr] gap-2">
              <Button variant="outline" onClick={() => toast("Declined", { description: "The customer sees the other banks' offers." })}>Decline</Button>
              <Button icon="send" disabled={dbr > 0.5} onClick={() => { issueOffer(c.id, orgId, rate, Number(fixed), fee); toast.success("Offer sent", { description: `${person?.name.split(" ")[0]} sees it next to the other offers.` }); }}>Send offer</Button>
            </div>
          </div>
        ) : approveMode ? (
          <div className="space-y-4 p-5">
            <div className="rounded-[14px] bg-surface-2 p-3 hairline">
              {[["Amount", aed(c.finance!.amount)], ["Rate", `${accepted?.rate.toFixed(2)}%, fixed ${accepted?.fixedYears} yr`], ["Term", `${c.finance!.tenorYears} years`], ["Instalment", aed(Math.round(instalment(c.finance!.amount, accepted?.rate ?? rate, c.finance!.tenorYears)))]].map(([a, b]) => <div key={a} className="flex justify-between py-0.5 text-[13px]"><span className="text-muted">{a}</span><span className="font-semibold tabular">{b}</span></div>)}
            </div>
            <div className="space-y-2">{["Valuation on price", "Title clear at DLD", "Takaful quotes ready", "Salary transfer letter"].map((x) => <div key={x} className="flex items-center gap-2 text-[13px]"><Icon name="circle-check" className="size-4 text-brand-ink" />{x}</div>)}</div>
            <Button full icon="file-signature" onClick={() => setLetter(true)}>Approve and issue offer letter</Button>
          </div>
        ) : (
          <div className="p-5 text-[14px] text-muted">
            {mine?.status === "offered" ? <>Your offer at <b className="text-foreground">{mine.rate.toFixed(2)}%</b> is with the customer alongside {rivals.length} other {rivals.length === 1 ? "offer" : "offers"}.</> : accepted ? <>Accepted at <b className="text-foreground">{accepted.rate.toFixed(2)}%</b>. {standing(c, orgId).label}.</> : "Waiting on the next step."}
          </div>
        )}
      </div>
      <Sheet open={letter} onOpenChange={setLetter} title="Offer letter" footer={<div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => setLetter(false)}>Edit</Button><Button icon="send" onClick={() => { advance(c.id, "approval", me.id, "Final offer letter issued"); setLetter(false); toast.success("Offer letter sent for signature"); go("b.applications"); }}>Send for signature</Button></div>}>
        <div className="rounded-[14px] bg-white p-6 text-[13px] leading-[1.6] text-[#111] shadow-2">
          <div className="flex items-center justify-between"><OrgLogo org={useOS.getState().orgs.find((o) => o.id === orgId)} size={40} /><span className="text-[12px] text-[#666]">{date(new Date().toISOString())}</span></div>
          <div className="mt-5 font-semibold">{person?.name}</div>
          <div className="text-[#555]">{person?.city}, United Arab Emirates</div>
          <div className="mt-4 font-semibold">Home Finance Ijara offer, {c.ref}</div>
          <p className="mt-2">{bankName} is pleased to offer you home finance for {property?.title} on the following terms, subject to the conditions below.</p>
          <table className="mt-3 w-full"><tbody>{[["Finance amount", aed(c.finance!.amount)], ["Profit rate", `${accepted?.rate.toFixed(2)}% fixed for ${accepted?.fixedYears} years, then 3 month EIBOR plus 2.15%`], ["Term", `${c.finance!.tenorYears} years`], ["Monthly rental", aed(Math.round(instalment(c.finance!.amount, accepted?.rate ?? rate, c.finance!.tenorYears)))], ["Arrangement fee", aed(Math.round((c.finance!.amount * (accepted?.fee ?? 0.5)) / 100))]].map(([a, b]) => <tr key={a} className="border-b border-[#eee]"><td className="py-1.5 text-[#666]">{a}</td><td className="py-1.5 text-end font-semibold">{b}</td></tr>)}</tbody></table>
          <p className="mt-3 text-[#555]">Conditions: salary transfer to {bankName}; property and life takaful in force from the date of release; registration of the Ijara with Dubai Land Department.</p>
        </div>
      </Sheet>
    </aside>
  );
}
