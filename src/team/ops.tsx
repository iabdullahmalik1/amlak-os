import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import type { Ccy, LedgerEntry } from "@/os/types";
import { CCYS, MID, SPREAD } from "@/app/money";
import { makePdf, aedText, dateText, type PdfDoc } from "@/lib/pdf";
import { TEAM_DOMAINS, isTeamEmail } from "@/lib/otp";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, OrgLogo, Toggle } from "@/ui/kit";
import { DataTable, ModuleHeader, Panel, StatusDot, Tabs, aedK, useTab } from "./ui";

/* Money, reporting and access: payments and treasury, the report library with real PDFs, and the team itself. */

const RAILS: { rail: LedgerEntry["rail"] | "SWIFT" | "SEPA" | "Faster Payments" | "ACH"; logo?: string; name: string; settle: string }[] = [
  { rail: "Aani", name: "Aani", settle: "Seconds, 24/7" }, { rail: "Card", logo: "x-checkout", name: "Cards and wallets", settle: "T+1 from Checkout.com" },
  { rail: "Bank transfer", name: "UAEFTS bank transfer", settle: "Same day" }, { rail: "Direct debit", name: "UAEDDS direct debit", settle: "On the due date" },
  { rail: "SWIFT", logo: "pay/swift.svg", name: "SWIFT", settle: "1 to 2 days" }, { rail: "SEPA", logo: "pay/sepa.svg", name: "SEPA", settle: "Same day" },
  { rail: "Faster Payments", name: "UK Faster Payments", settle: "Seconds" }, { rail: "ACH", logo: "pay/ach.svg", name: "ACH and Fedwire", settle: "1 day" },
  { rail: "XRP Ledger", logo: "x-ripple", name: "XRP Ledger settlement", settle: "4 seconds" }, { rail: "Escrow", name: "Zand escrow", settle: "On release" },
];

export function Payments() {
  const ledger = useOS((s) => s.ledger);
  const wallets = useOS((s) => s.wallets);
  const fx = useOS((s) => s.fx);
  const approvals = useOS((s) => s.approvals.filter((a) => a.kind === "Payout" || a.kind === "Withdrawal" || a.kind === "Release"));
  const [tab, setTab] = useTab<"flows" | "clientmoney" | "payouts" | "fx">("flows");
  const today = ledger.filter((l) => Date.now() - Date.parse(l.at) < 864e5);
  const held = Object.values(wallets).reduce((a, v) => a + Math.max(0, v), 0);
  const heldFx = Object.values(fx).reduce((a, b) => a + Object.entries(b).reduce((x, [c, v]) => x + (v ?? 0) * MID[c as Ccy], 0), 0);
  return (
    <div>
      <ModuleHeader icon="credit-card" title="Payments and treasury" kpis={[
        ["Moved today", aedK(today.reduce((a, l) => a + l.amount, 0)), `${today.length} payments`], ["Client money held", aedK(held + heldFx), "Safeguarded at Zand"],
        ["Pending", ledger.filter((l) => l.status === "pending").length, "Waiting on a rail or escrow"], ["Payouts to approve", approvals.filter((a) => a.status === "pending").length, "Maker and checker"],
        ["Success rate", "99.6%", "Card and Aani, 7 days"], ["Reconciliation", "Matched", "Last run 06:00"],
      ]} />
      <Tabs value={tab} onChange={setTab} tabs={[["flows", "Live flows"], ["clientmoney", "Client money"], ["payouts", "Payouts", approvals.filter((a) => a.status === "pending").length], ["fx", "Currencies"]]} />
      {tab === "flows" && <Flows />}
      {tab === "clientmoney" && <ClientMoney />}
      {tab === "payouts" && <Payouts />}
      {tab === "fx" && <Fx />}
    </div>
  );
}

function Flows() {
  const ledger = useOS((s) => s.ledger);
  const [rail, setRail] = React.useState<string>("all");
  const rows = ledger.filter((l) => rail === "all" || l.rail === rail).slice(0, 40);
  return (
    <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
      <div className="space-y-2">
        <button type="button" onClick={() => setRail("all")} className={cn("flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-start text-[14px] hairline", rail === "all" ? "bg-brand text-white" : "bg-surface")}><Icon name="layers" className="size-4" /><span className="flex-1 font-semibold">Every rail</span><span className="tabular">{ledger.length}</span></button>
        {RAILS.map((r) => {
          const n = ledger.filter((l) => l.rail === r.rail);
          return (
            <button key={r.rail} type="button" onClick={() => setRail(r.rail)} className={cn("flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-start hairline", rail === r.rail ? "bg-brand-soft ring-2 ring-brand" : "bg-surface")}>
              <OrgLogo org={{ name: r.name, short: r.name, logo: r.logo, color: "#0c653a" }} size={30} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{r.name}</span><span className="block text-[12px] text-muted">{r.settle}</span></span>
              <span className="text-end text-[12px]"><span className="block font-semibold tabular">{aedK(n.reduce((a, l) => a + l.amount, 0))}</span><span className="text-muted">{n.length}</span></span>
            </button>
          );
        })}
      </div>
      <div className="overflow-hidden rounded-[18px] bg-surface hairline">
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-5 py-3"><span className="me-auto text-[15px] font-semibold">Ledger stream</span><span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-brand opacity-60" /><span className="relative size-2 rounded-full bg-brand" /></span><span className="text-[12px] text-muted">Updates as payments happen</span></div>
        <AnimatePresence initial={false}>
          {rows.map((l) => (
            <motion.div key={l.id} layout initial={{ opacity: 0, backgroundColor: "rgb(31 164 99 / 0.12)" }} animate={{ opacity: 1, backgroundColor: "rgb(0 0 0 / 0)" }} transition={{ duration: 1.2 }} className="grid grid-cols-[1fr_auto] gap-3 border-b border-[var(--border)] px-5 py-3 last:border-0 md:grid-cols-[150px_1fr_120px_110px]">
              <span className="hidden font-mono text-[12px] text-muted md:block">{l.ref}<span className="block">{new Date(l.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span></span>
              <span className="min-w-0 text-[13px]"><span className="block truncate font-medium">{l.memo}</span><span className="block truncate text-muted">{l.from} → {l.to}</span></span>
              <span className="text-end text-[14px] font-semibold tabular">{aedText(l.amount)}</span>
              <span className="hidden items-center justify-end gap-1.5 text-[12px] md:flex"><StatusDot tone={l.status === "settled" ? "green" : "gold"} />{l.rail}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ClientMoney() {
  const wallets = useOS((s) => s.wallets);
  const fx = useOS((s) => s.fx);
  const tokens = useOS((s) => s.tokens.filter((t) => t.status === "Offer open"));
  const aed = Object.values(wallets).reduce((a, v) => a + Math.max(0, v), 0);
  const per: Record<string, number> = { AED: aed };
  Object.values(fx).forEach((b) => Object.entries(b).forEach(([c, v]) => { per[c] = (per[c] ?? 0) + (v ?? 0); }));
  const escrow = tokens.reduce((a, t) => a + t.sold * t.price, 0);
  const pdf = () => makePdf({
    file: `client-money-reconciliation-${new Date().toISOString().slice(0, 10)}.pdf`, title: "Client money reconciliation", subtitle: "Daily, as at 06:00 Gulf time", label: "Treasury",
    meta: [["Bank", "Zand Bank PJSC"], ["Prepared", dateText(new Date())], ["Result", "Matched, no difference"]],
    sections: [{ heading: "Customer wallets by currency", table: { head: ["Currency", "Ledger", "Bank", "Difference"], align: ["l", "r", "r", "r"], rows: Object.entries(per).map(([c, v]) => [c, v.toLocaleString("en-US", { maximumFractionDigits: 2 }), v.toLocaleString("en-US", { maximumFractionDigits: 2 }), "0.00"]) } },
      { heading: "Offer escrow accounts", table: { head: ["Offer", "Ledger", "Bank", "Difference"], align: ["l", "r", "r", "r"], rows: tokens.map((t) => [t.symbol, aedText(t.sold * t.price), aedText(t.sold * t.price), "0.00"]) } },
      { text: "Customer money is held in designated client accounts at Zand, separate from Amlak's own funds, and is reconciled every day before payouts run." }],
  });
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <DataTable head={["Account", "Currency", "Ledger", "Bank statement", "Difference"]} align={["l", "l", "r", "r", "r"]}
        rows={[...Object.entries(per).map(([c, v]) => [<span key="a" className="font-semibold">Customer wallets</span>, c, v.toLocaleString("en-US", { maximumFractionDigits: 2 }), v.toLocaleString("en-US", { maximumFractionDigits: 2 }), <Badge key="d" tone="success">0.00</Badge>]),
          ...tokens.map((t) => [<span key="a" className="font-semibold">{t.symbol} offer escrow</span>, "AED", (t.sold * t.price).toLocaleString("en-US"), (t.sold * t.price).toLocaleString("en-US"), <Badge key="d" tone="success">0.00</Badge>])]} />
      <Panel title="Safeguarding">
        <div className="space-y-3 text-[14px]">
          {[["Client money", aedK(aed + Object.entries(per).filter(([c]) => c !== "AED").reduce((a, [c, v]) => a + v * MID[c as Ccy], 0))], ["Offer escrow", aedK(escrow)], ["Bank", "Zand Bank PJSC"], ["Last reconciliation", "Today 06:00, matched"]].map(([k, v]) => <div key={k} className="flex justify-between"><span className="text-muted">{k}</span><span className="font-semibold">{v}</span></div>)}
          <Button full variant="outline" icon="file-down" onClick={pdf}>Reconciliation PDF</Button>
        </div>
      </Panel>
    </div>
  );
}

function Payouts() {
  const approvals = useOS((s) => s.approvals.filter((a) => a.kind === "Payout" || a.kind === "Withdrawal" || a.kind === "Release"));
  const decide = useOS((s) => s.decide);
  const people = useOS((s) => s.people);
  const me = usePersona();
  return (
    <DataTable head={["Payout", "Reference", "Raised by", "Amount", "Raised", "Status", ""]} align={["l", "l", "l", "r", "r", "l", "r"]}
      rows={approvals.map((a) => [<span key="t" className="font-semibold">{a.title}<span className="block text-[12px] font-normal text-muted">{a.detail}</span></span>, <span key="r" className="font-mono text-[12px]">{a.ref}</span>, people.find((p) => p.id === a.makerId)?.name ?? "", a.amount ? aedK(a.amount) : "", dateText(a.createdAt),
        <Badge key="s" tone={a.status === "approved" ? "success" : a.status === "rejected" ? "danger" : "gold"}>{a.status === "pending" ? "Needs a checker" : a.status}</Badge>,
        a.status === "pending" ? <span key="b" className="flex justify-end gap-1.5">{a.makerId === me.id ? <span className="text-[12px] text-muted">You raised this</span> : <><Button size="sm" variant="ghost" onClick={() => decide(a.id, "rejected", me.id)}>Decline</Button><Button size="sm" onClick={() => { decide(a.id, "approved", me.id); toast.success("Payout approved", { description: "Sent on Aani. Customers see the credit in seconds." }); }}>Approve</Button></>}</span> : <span key="b" />])}
      empty="No payouts waiting" />
  );
}

function Fx() {
  const [spread, setSpread] = React.useState(SPREAD * 100);
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <DataTable head={["Currency", "Mid, AED", "Customer buys", "Customer sells", "Daily limit", "Liquidity"]} align={["l", "r", "r", "r", "r", "l"]}
        rows={CCYS.filter((c) => c !== "AED").map((c) => [<span key="c" className="font-semibold">{c}</span>, MID[c].toFixed(4), (MID[c] * (1 + spread / 100)).toFixed(4), (MID[c] * (1 - spread / 100)).toFixed(4), c === "SAR" ? "AED 2M" : "AED 5M", <span key="l" className="flex items-center gap-1.5 text-[13px]"><StatusDot tone="green" />Zand dealing desk</span>])} />
      <Panel title="Pricing">
        <label className="block"><span className="mb-1 flex justify-between text-[13px]"><span className="text-muted">Spread each side</span><span className="font-semibold tabular">{spread.toFixed(2)}%</span></span><input type="range" className="amlak-range w-full" min={0.1} max={1} step={0.05} value={spread} onChange={(e) => setSpread(Number(e.target.value))} /></label>
        <p className="mt-3 text-[12px] text-muted">The dirham is pegged to the US dollar at 3.6725. Other rates refresh every 30 seconds from the dealing desk; customers see the rate and the fee before they confirm.</p>
        <Button full className="mt-4" onClick={() => toast.success(`Spread set to ${spread.toFixed(2)}%`, { description: "Applies to new conversions from now." })}>Save pricing</Button>
      </Panel>
    </div>
  );
}

/* ---------------------------------- Reports ---------------------------------- */

type Rep = { id: string; title: string; who: string; when: string; icon: string; make: () => PdfDoc };

function useReports(): Rep[] {
  const st = useOS();
  const d = new Date();
  const month = d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const live = st.tokens.filter((t) => t.status === "Live");
  return [
    { id: "mgmt", title: "Monthly management report", who: "Board and executive committee", when: "5th of each month", icon: "layout-dashboard", make: () => ({
      file: `management-report-${d.toISOString().slice(0, 7)}.pdf`, title: "Management report", subtitle: month, label: "Board",
      meta: [["Prepared", dateText(d)], ["Covers", "Portal, financing, tokenization, funds, markets"]],
      sections: [
        { heading: "Businesses", kpis: [["Live listings", String(st.listings.filter((l) => l.status === "live").length)], ["Financing cases", String(st.cases.filter((c) => c.journey === "homefin").length)], ["Tokens trading", String(live.length)], ["Funds AUM", aedText(st.funds.reduce((a, f) => a + f.nav * f.units, 0), 0)]] },
        { heading: "Tokenized properties", table: { head: ["Token", "Value", "Holders", "Last price", "Net yield"], align: ["l", "r", "r", "r", "r"], rows: live.map((t) => [t.symbol, aedText(t.supply * t.lastPrice, 0), t.investors, t.lastPrice.toFixed(2), `${t.netYield}%`]) } },
        { heading: "Customers", kpis: [["Accounts opened", String(st.accounts.length + 18420)], ["Verified", String(st.kyc.filter((k) => k.status === "approved").length + 16240)], ["In review", String(st.kyc.filter((k) => k.status === "submitted" || k.status === "review").length)]] },
      ] }) },
    { id: "vara", title: "VARA monthly return", who: "Virtual Assets Regulatory Authority", when: "10th of each month", icon: "shield-check", make: () => ({
      file: `vara-return-${d.toISOString().slice(0, 7)}.pdf`, title: "Monthly return", subtitle: `Virtual asset activity, ${month}`, label: "Regulatory", to: ["Virtual Assets Regulatory Authority", "Supervision"],
      meta: [["Firm", "Amlak Finance PJSC"], ["Issuer of record", "Ctrl Alt"]],
      sections: [{ table: { head: ["Token", "Supply", "Issued", "Holders", "Secondary trades"], align: ["l", "r", "r", "r", "r"], rows: st.tokens.filter((t) => t.sold > 0).map((t) => [t.symbol, t.supply.toLocaleString("en-US"), t.sold.toLocaleString("en-US"), t.investors, st.orders.filter((o) => o.assetId === t.id && o.venue === "secondary" && o.status === "settled").length]) } },
        { heading: "Market conduct", pairs: [["Trading halts", String(st.market.halted.length)], ["Surveillance alerts", "3, of which 1 open"], ["Complaints", "0"]] }] }) },
    { id: "cbuae", title: "CBUAE financing return", who: "Central Bank of the UAE", when: "Quarterly", icon: "landmark", make: () => ({
      file: `cbuae-financing-${d.toISOString().slice(0, 7)}.pdf`, title: "Financing return", subtitle: month, label: "Regulatory", to: ["Central Bank of the UAE", "Banking Supervision"],
      sections: [{ table: { head: ["Product", "Structure", "Rate from", "Max finance", "Arranged"], align: ["l", "l", "r", "r", "r"], rows: st.products.map((p) => [p.name, p.structure, `${p.rateFrom}%`, `${p.maxLtv}%`, aedText(p.volume, 0)]) } },
        { heading: "Pools", table: { head: ["Pool", "Structure", "Financed", "Arrears 30+"], align: ["l", "l", "r", "r"], rows: st.pools.map((p) => [p.name, p.structure, aedText(p.financed, 0), `${p.arrears}%`]) } }] }) },
    { id: "cm", title: "Client money reconciliation", who: "Treasury and auditors", when: "Daily, 06:00", icon: "vault", make: () => ({
      file: `client-money-${d.toISOString().slice(0, 10)}.pdf`, title: "Client money reconciliation", subtitle: dateText(d), label: "Treasury",
      sections: [{ kpis: [["Wallets", aedText(Object.values(st.wallets).reduce((a, v) => a + Math.max(0, v), 0), 0)], ["Difference", "AED 0.00"]] }, { text: "Ledger and Zand statements agree for every customer and escrow account." }] }) },
    { id: "aml", title: "AML and screening summary", who: "MLRO and the board risk committee", when: "Monthly", icon: "scan-face", make: () => ({
      file: `aml-summary-${d.toISOString().slice(0, 7)}.pdf`, title: "AML and screening summary", subtitle: month, label: "Compliance",
      sections: [{ kpis: [["Applications", String(st.kyc.length)], ["Approved", String(st.kyc.filter((k) => k.status === "approved").length)], ["Declined", String(st.kyc.filter((k) => k.status === "rejected").length)], ["Escalated", String(st.kyc.filter((k) => k.risk === "high").length)]] },
        { table: { head: ["Applicant", "Country", "Risk", "Status"], rows: st.kyc.slice(0, 30).map((k) => [st.people.find((p) => p.id === k.personId)?.name ?? k.personId, k.country ?? "", k.risk ?? "low", k.status]) } }] }) },
    { id: "sharia", title: "Sharia board pack", who: "Internal Sharia Supervisory Committee", when: "Quarterly", icon: "scale", make: () => ({
      file: `sharia-pack-${d.toISOString().slice(0, 7)}.pdf`, title: "Sharia board pack", subtitle: month, label: "Sharia",
      sections: [{ heading: "Products", table: { head: ["Product", "Structure", "Status"], rows: st.products.map((p) => [p.name, p.structure, p.status]) } }, { heading: "Decisions this period", table: { head: ["Item", "Status"], rows: st.approvals.filter((a) => a.checker.includes("sharia")).slice(0, 20).map((a) => [a.title, a.status]) } }] }) },
    { id: "register", title: "Token register, all assets", who: "DLD and the issuer", when: "Weekly", icon: "table", make: () => ({
      file: `token-registers-${d.toISOString().slice(0, 10)}.pdf`, title: "Token registers", subtitle: dateText(d), label: "Tokenization",
      sections: [{ table: { head: ["Token", "DLD certificate", "Supply", "Issued", "Holders"], align: ["l", "l", "r", "r", "r"], rows: st.tokens.map((t) => [t.symbol, t.dldCertificate ?? "Pending", t.supply.toLocaleString("en-US"), t.sold.toLocaleString("en-US"), t.investors]) } }] }) },
    { id: "funds", title: "Fund NAV and dealing report", who: "Fund board and Apex", when: "Daily", icon: "chart-pie", make: () => ({
      file: `fund-nav-${d.toISOString().slice(0, 10)}.pdf`, title: "NAV and dealing", subtitle: dateText(d), label: "Funds",
      sections: [{ table: { head: ["Fund", "NAV", "Units", "Size", "YTD"], align: ["l", "r", "r", "r", "r"], rows: st.funds.map((f) => [f.name, f.nav.toFixed(4), f.units.toLocaleString("en-US"), aedText(f.nav * f.units, 0), `${f.ytd}%`]) } }] }) },
  ];
}

export function Reports() {
  const reports = useReports();
  const [busy, setBusy] = React.useState<string | null>(null);
  const run = async (r: Rep, mode: "save" | "open") => { setBusy(r.id + mode); try { await makePdf(r.make(), mode); } finally { setBusy(null); } };
  return (
    <div>
      <ModuleHeader icon="file-text" title="Reports" kpis={[["Report types", reports.length, "Board, regulators, treasury"], ["Filed this month", 6, "All on time"], ["Next due", "VARA return", "10 December"], ["Recipients", 14, "Board, regulators, partners"]]} />
      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {reports.map((r) => (
          <div key={r.id} className="flex flex-col rounded-[18px] bg-surface p-5 hairline">
            <div className="flex items-start gap-3"><span className="grid size-11 place-items-center rounded-[14px] bg-brand-soft text-brand-ink"><Icon name={r.icon} className="size-5" /></span><div className="min-w-0 flex-1"><div className="text-[16px] font-semibold">{r.title}</div><div className="text-[13px] text-muted">{r.who}</div></div></div>
            <div className="mt-4 flex items-center gap-2 text-[12px] text-muted"><Icon name="calendar-clock" className="size-3.5" />{r.when}<span className="ms-auto flex items-center gap-1.5"><StatusDot tone="green" />Live data</span></div>
            <div className="mt-4 flex gap-2"><Button size="sm" variant="outline" icon="eye" loading={busy === r.id + "open"} onClick={() => run(r, "open")}>Preview</Button><Button size="sm" className="flex-1" icon="file-down" loading={busy === r.id + "save"} onClick={() => run(r, "save")}>Download PDF</Button></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- Team and access ------------------------------ */

const AREAS = ["Portal", "Financing", "Tokenization", "Vaults", "Strategic capital", "Verification", "Care", "Payments", "Reports", "Integrations"];
const TEAM_ROLES: { key: string; name: string; can: Record<string, "make" | "check" | "view" | ""> }[] = [
  { key: "admin", name: "Platform administrator", can: Object.fromEntries(AREAS.map((a) => [a, "check"])) },
  { key: "exec", name: "Executive", can: Object.fromEntries(AREAS.map((a) => [a, a === "Integrations" ? "view" : "check"])) },
  { key: "ops", name: "Business operations", can: { Portal: "make", Financing: "make", Tokenization: "make", Funds: "make", Markets: "view", Verification: "view", Care: "make", Payments: "view", Reports: "view", Integrations: "" } },
  { key: "compliance", name: "Compliance and MLRO", can: { Portal: "view", Financing: "view", Tokenization: "check", Funds: "view", Markets: "check", Verification: "check", Care: "view", Payments: "view", Reports: "make", Integrations: "view" } },
  { key: "treasury", name: "Treasury", can: { Portal: "", Financing: "view", Tokenization: "view", Funds: "view", Markets: "view", Verification: "", Care: "", Payments: "check", Reports: "make", Integrations: "" } },
  { key: "care", name: "Amlak Care", can: { Portal: "view", Financing: "view", Tokenization: "view", Funds: "view", Markets: "", Verification: "make", Care: "make", Payments: "", Reports: "", Integrations: "" } },
];

export function TeamAccess() {
  const people = useOS((s) => s.people.filter((p) => p.orgId === "amlak"));
  const addStaff = useOS((s) => s.addStaff);
  const me = usePersona();
  const [tab, setTab] = useTab<"people" | "roles" | "security">("people");
  const [email, setEmail] = React.useState("");
  const [roles, setRoles] = React.useState<Record<string, string>>({});
  const invite = () => {
    const e = email.trim().toLowerCase();
    if (!isTeamEmail(e)) { toast.error("Use an Amlak or DAO Proptech email", { description: `Allowed: ${TEAM_DOMAINS.join(", ")}` }); return; }
    const p = addStaff(e);
    setRoles({ ...roles, [p.id]: "ops" });
    setEmail("");
    toast.success(`${p.name} invited`, { description: "They sign in with a code sent to that email." });
  };
  const roleOf = (id: string, i: number) => roles[id] ?? (id === me.id ? "admin" : ["exec", "ops", "compliance", "treasury", "care", "ops"][i % 6]);
  return (
    <div>
      <ModuleHeader icon="key-round" title="Team and access" kpis={[["Team members", people.length, "Amlak and platform team"], ["Signed in now", 1, "This browser"], ["Sign-in", "Email code", "No passwords"], ["Session length", "8 hours", "Then sign in again"]]} />
      <Tabs value={tab} onChange={setTab} tabs={[["people", "People", people.length], ["roles", "Roles and permissions"], ["security", "Security"]]} />
      {tab === "people" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 rounded-[16px] bg-surface p-4 hairline"><input value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && invite()} placeholder="name@amlakfinance.com" className="h-10 min-w-[260px] flex-1 rounded-[10px] bg-surface-2 px-3 text-[14px] outline-none hairline" /><Button icon="user-plus" onClick={invite}>Invite</Button></div>
          <DataTable head={["Name", "Email", "Role", "Since", "Status"]} align={["l", "l", "l", "r", "l"]}
            rows={people.map((p, i) => [<span key="n" className="flex items-center gap-2"><Avatar person={p} size={28} /><span className="font-semibold">{p.name}</span>{p.id === me.id && <Badge tone="brand">You</Badge>}</span>, p.email, <select key="r" value={roleOf(p.id, i)} disabled={p.id === me.id} onChange={(e) => { setRoles({ ...roles, [p.id]: e.target.value }); toast.success(`${p.name}: ${TEAM_ROLES.find((r) => r.key === e.target.value)?.name}`, { description: "Takes effect at their next action." }); }} className="h-8 rounded-[8px] bg-surface-2 px-2 text-[13px] outline-none hairline">{TEAM_ROLES.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select>, dateText(p.joined), <span key="s" className="flex items-center gap-1.5 text-[13px]"><StatusDot tone={p.id === me.id ? "green" : "grey"} />{p.id === me.id ? "Online" : "Away"}</span>])} />
        </div>
      )}
      {tab === "roles" && (
        <div className="overflow-x-auto rounded-[18px] bg-surface hairline">
          <table className="w-full min-w-[960px] text-[13px]">
            <thead><tr className="border-b border-[var(--border)] text-[11px] font-semibold uppercase tracking-[0.06em] text-muted"><th className="px-4 py-3 text-start">Role</th>{AREAS.map((a) => <th key={a} className="px-2 py-3 text-center">{a}</th>)}</tr></thead>
            <tbody>{TEAM_ROLES.map((r) => <tr key={r.key} className="border-b border-[var(--border)] last:border-0"><td className="px-4 py-3 font-semibold">{r.name}</td>{AREAS.map((a) => { const v = r.can[a]; return <td key={a} className="px-2 py-3 text-center">{v ? <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", v === "check" ? "bg-brand text-white" : v === "make" ? "bg-brand-soft text-brand-ink" : "bg-surface-3 text-muted")}>{v === "check" ? "Approve" : v === "make" ? "Act" : "View"}</span> : <span className="text-subtle">·</span>}</td>; })}</tr>)}</tbody>
          </table>
          <div className="border-t border-[var(--border)] px-4 py-3 text-[12px] text-muted">No one approves their own work. Payouts over AED 50,000, token terms and product changes need two people.</div>
        </div>
      )}
      {tab === "security" && (
        <div className="grid gap-3 md:grid-cols-2">
          {[["Email code sign-in", "Six-digit code, valid 10 minutes, five attempts", true], ["Allowed email domains", TEAM_DOMAINS.join(", "), true], ["Session ends after 8 hours", "Signed out on every device at the limit", true], ["Office IP allow list", "3 ranges: Downtown office, DIFC, VPN", false], ["Four-eyes on money movement", "Maker and checker, no self-approval", true], ["Export watermarking", "Name and time on every PDF downloaded", true]].map(([t, s, on]) => (
            <div key={t as string} className="flex items-center gap-4 rounded-[16px] bg-surface p-4 hairline"><div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{t}</div><div className="text-[12px] text-muted">{s}</div></div><Toggle on={on as boolean} onChange={(v) => toast(v ? `${t} on` : `${t} off`, { description: "Recorded in the activity log." })} /></div>
          ))}
        </div>
      )}
    </div>
  );
}
