import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS } from "@/os/store";
import { useNow } from "@/os/market";
import { makePdf, aedText, dateText } from "@/lib/pdf";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Bars, Button, OrgLogo, Toggle } from "@/ui/kit";
import { DataTable, ModuleHeader, Panel, StatusDot, Tabs, aedK, useTab } from "@/team/ui";

/* e& on Amlak OS. Four lines of business, each with its own screen: Amlak inside the e& app, rent paid monthly from
   e& money with Smiles points, network checks through the GSMA Open Gateway (CAMARA) APIs, and home internet at move-in. */

const hash = (s: string) => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967295; };
const POINTS_PER_AED = 0.1;

export function TelcoHome() {
  const tenancies = useOS((s) => s.tenancies.filter((t) => t.status !== "ended"));
  const kyc = useOS((s) => s.kyc);
  const cases = useOS((s) => s.cases.filter((c) => c.journey === "movein"));
  const monthly = tenancies.filter((t) => t.plan === "Monthly");
  const rentMonth = monthly.reduce((a, t) => a + t.rent / 12, 0);
  const checks = useChecks();
  const held = checks.filter((c) => c.result === "hold").length;
  return (
    <div>
      <ModuleHeader icon="radio" title="e& on Amlak" kpis={[
        ["Amlak in the e& app", "41,280", "Monthly users, November"], ["Rent on e& money", aedK(rentMonth * 38), `${monthly.length * 38} tenancies a month`],
        ["Smiles points issued", Math.round(rentMonth * 38 * POINTS_PER_AED).toLocaleString("en-US"), "On rent paid this month"], ["Network checks", (checks.length + 15820).toLocaleString("en-US"), `${held} payouts held today`],
        ["Home internet at move-in", `${cases.length + 312}`, "Installations this year"], ["Revenue share, net to e&", aedK(184_300), "Year to date"],
      ]} actions={<Badge tone="success" dot>Connected since May 2026</Badge>} />
      <div className="grid gap-4 xl:grid-cols-2">
        {[
          ["smartphone", "Amlak inside the e& app", "Search homes, pay rent and invest from AED 2,000 without leaving the e& app. Sign-in uses the e& account and UAE Pass.", "t.miniapp"],
          ["wallet", "Rent with e& money", "Tenants pay rent monthly from e& money; Amlak pays the landlord on the due date. Every dirham earns Smiles points.", "t.rent"],
          ["shield-check", "Network checks", "Number Verification, SIM Swap and KYC Match on every sign-up, payout and change of phone number, billed per check.", "t.checks"],
          ["wifi", "Home internet at move-in", "When an Ejari is registered, the resident is offered e& home internet and a mobile plan, booked in one step.", "x.tasks"],
        ].map(([i, t, s, to]) => (
          <a key={to} href={`#/${to}`} className="group flex gap-4 rounded-[20px] bg-surface p-5 hairline transition-shadow hover:shadow-2">
            <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-[#e00800] text-white"><Icon name={i} className="size-[22px]" /></span>
            <span className="min-w-0"><span className="flex items-center gap-2 text-[16px] font-semibold">{t}<Icon name="arrow-right" className="size-4 opacity-0 transition-opacity group-hover:opacity-100" /></span><span className="mt-1 block text-[14px] text-muted">{s}</span></span>
          </a>
        ))}
      </div>
      <Panel className="mt-4" title="Network checks, last 14 days"><Bars data={Array.from({ length: 14 }, (_, i) => 900 + Math.round(hash(`d${i}`) * 520) + i * 18)} labels={Array.from({ length: 14 }, (_, i) => String(new Date(Date.now() - (13 - i) * 864e5).getDate()))} color="#e00800" height={140} /></Panel>
    </div>
  );
}

/* --------------------------------- Mini app --------------------------------- */

export function TelcoMiniApp() {
  const [spots, setSpots] = React.useState({ banner: true, rentTile: true, smiles: true, invest: false });
  const funnel: [string, number][] = [["Opened Amlak in the e& app", 128_400], ["Signed in with the e& account", 61_900], ["Verified with UAE Pass", 33_250], ["First action", 18_740]];
  const actions: [string, number][] = [["Paid rent", 9_820], ["Searched homes", 5_410], ["Booked a viewing", 1_870], ["Invested in a token", 1_120], ["Applied for home finance", 520]];
  return (
    <div>
      <ModuleHeader icon="smartphone" title="Amlak in the e& app" kpis={[["Monthly users", "41,280", "November"], ["Sign-in rate", "48%", "of those who open it"], ["Verified", "33,250", "UAE Pass"], ["Release", "2.6.1", "Live 18 Nov"]]} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title="From opening to a first action">
          <div className="space-y-3">{funnel.map(([k, v], i) => <div key={k}><div className="mb-1 flex justify-between text-[13px]"><span>{k}</span><span className="font-semibold tabular">{v.toLocaleString("en-US")}{i ? <span className="ms-2 font-normal text-muted">{Math.round((v / funnel[i - 1][1]) * 100)}%</span> : null}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-surface-3"><motion.div initial={{ width: 0 }} animate={{ width: `${(v / funnel[0][1]) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.08 }} className="h-full rounded-full bg-[#e00800]" /></div></div>)}</div>
          <div className="mt-6 grid gap-2 md:grid-cols-5">{actions.map(([k, v]) => <div key={k} className="rounded-[12px] bg-surface-2 p-3 hairline"><div className="text-[12px] text-muted">{k}</div><div className="text-[18px] font-bold tabular">{v.toLocaleString("en-US")}</div></div>)}</div>
        </Panel>
        <Panel title="Where Amlak appears in the e& app">
          {([["banner", "Home screen banner", "Rotates with other partners"], ["rentTile", "Pay rent tile in e& money", "Next to bills and recharge"], ["smiles", "Smiles offers", "Points boost on the first rent payment"], ["invest", "Invest tab", "Waiting for e& compliance sign-off"]] as const).map(([k, t, s]) => (
            <div key={k} className="flex items-center gap-3 border-b border-[var(--border)] py-3 last:border-0"><div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{t}</div><div className="text-[12px] text-muted">{s}</div></div><Toggle on={spots[k]} onChange={(v) => { setSpots({ ...spots, [k]: v }); toast(v ? `${t} switched on` : `${t} switched off`, { description: "Takes effect in the e& app within 10 minutes." }); }} /></div>
          ))}
        </Panel>
      </div>
    </div>
  );
}

/* ---------------------------------- Rent ----------------------------------- */

export function TelcoRent() {
  const tenancies = useOS((s) => s.tenancies.filter((t) => t.status !== "ended"));
  const people = useOS((s) => s.people);
  const props = useOS((s) => s.properties);
  const log = useOS((s) => s.log);
  const [sent, setSent] = React.useState<Record<string, boolean>>({});
  const monthly = tenancies.filter((t) => t.plan === "Monthly");
  return (
    <div>
      <ModuleHeader icon="wallet" title="Rent with e& money" kpis={[["Tenancies on monthly rent", monthly.length, "Paid from e& money"], ["Collected this month", aedK(monthly.reduce((a, t) => a + t.rent / 12, 0)), "On time: 97.8%"], ["Smiles points", Math.round(monthly.reduce((a, t) => a + t.rent / 12, 0) * POINTS_PER_AED).toLocaleString("en-US"), "1 point per AED 10"], ["Landlord fee", "0.75%", "Paid by the landlord, shared with e&"]]} />
      <DataTable head={["Tenant", "Home", "Monthly rent", "Paid this tenancy", "Plan", "Next due", "Smiles points", ""]} align={["l", "l", "r", "r", "l", "l", "r", "r"]}
        rows={tenancies.map((t) => {
          const p = people.find((x) => x.id === t.tenantId);
          const pr = props.find((x) => x.id === t.propertyId);
          const due = new Date(); due.setMonth(due.getMonth() + 1, 1);
          return [<span key="n" className="flex items-center gap-2"><Avatar person={p} size={24} />{p?.name}</span>, pr?.building ?? "", aedK(t.rent / 12), aedK(t.paid), <Badge key="p" tone={t.plan === "Monthly" ? "success" : "neutral"}>{t.plan}</Badge>, dateText(due), Math.round(t.paid * POINTS_PER_AED).toLocaleString("en-US"),
            sent[t.id] ? <Badge key="b" tone="success">Reminder sent</Badge> : <Button key="b" size="sm" variant="outline" onClick={() => { setSent({ ...sent, [t.id]: true }); log({ title: "Rent reminder from e& money", detail: `${p?.name}, due ${dateText(due)}`, tone: "info", actors: ["telco", "customer"], business: "financing" }); toast.success(`Reminder sent to ${p?.name}`, { description: "Push notification in the e& app and the Amlak app." }); }}>Remind</Button>];
        })} />
      <p className="mt-3 text-[12px] text-muted">Dubai registered 1.38 million tenancy contracts worth AED 126.4 billion in 2025 (Dubai Land Department). Monthly rent from a wallet replaces post-dated cheques; the landlord is paid on the due date whether or not the tenant pays late, and Amlak's rent plan carries the gap under an ijara rent plan.</p>
    </div>
  );
}

/* ------------------------------ Network checks ------------------------------ */

type Check = { id: string; at: number; api: "Number Verification" | "SIM Swap" | "KYC Match"; who: string; why: string; result: "pass" | "hold" | "fail"; detail: string };

function useChecks(): Check[] {
  const kyc = useOS((s) => s.kyc);
  const people = useOS((s) => s.people);
  const ledger = useOS((s) => s.ledger.filter((l) => l.memo === "Withdrawal").slice(0, 6));
  const now = useNow(5000);
  return React.useMemo(() => {
    const out: Check[] = [];
    kyc.forEach((k, i) => {
      const p = people.find((x) => x.id === k.personId);
      if (!p) return;
      const t = Date.now() - (i + 1) * 11 * 60000;
      out.push({ id: `${k.personId}-nv`, at: t, api: "Number Verification", who: p.name, why: "Account opened", result: "pass", detail: "Phone number matches the device's SIM" });
      if (k.status !== "draft") out.push({ id: `${k.personId}-km`, at: t + 90000, api: "KYC Match", who: p.name, why: "Verification submitted", result: k.risk === "high" ? "fail" : "pass", detail: k.risk === "high" ? "Name matches, date of birth does not" : "Name, date of birth and address match the e& subscriber record" });
    });
    ledger.forEach((l, i) => {
      const name = l.from.replace(/ wallet$/, "");
      const swap = hash(l.id) > 0.82;
      out.push({ id: `${l.id}-ss`, at: Date.parse(l.at) - 3000, api: "SIM Swap", who: name, why: `Withdrawal ${aedText(l.amount)}`, result: swap ? "hold" : "pass", detail: swap ? "SIM changed 31 hours ago: payout held for a call back" : "No SIM change in the last 72 hours" });
      void i;
    });
    // A steady stream from the rest of the platform.
    const B = 9000, cur = Math.floor(now / B);
    for (let b = cur; b > cur - 30; b--) {
      const api = (["Number Verification", "SIM Swap", "KYC Match"] as const)[Math.floor(hash(`api${b}`) * 3)];
      const r = hash(`r${b}`);
      out.push({ id: `s${b}`, at: b * B, api, who: ["Customer in Dubai Marina", "Customer in JVC", "Overseas investor, London", "Tenant in Al Furjan", "Customer in Business Bay"][Math.floor(hash(`w${b}`) * 5)], why: api === "SIM Swap" ? "Payout" : api === "KYC Match" ? "Verification" : "Sign-in on a new device", result: api === "SIM Swap" && r > 0.93 ? "hold" : "pass", detail: api === "SIM Swap" && r > 0.93 ? "Recent SIM change: payout held" : "Passed" });
    }
    return out.sort((a, b) => b.at - a.at);
  }, [kyc, people, ledger, Math.floor(now / 9000)]);
}

export function TelcoChecks() {
  const checks = useChecks();
  const [tab, setTab] = useTab<"live" | "rules" | "billing">("live");
  const [rules, setRules] = React.useState({ signup: true, payout: true, kyc: true, phone: true });
  const n = (api: Check["api"]) => checks.filter((c) => c.api === api).length;
  return (
    <div>
      <ModuleHeader icon="shield-check" title="Network checks" kpis={[["Checks this month", (15_820 + checks.length).toLocaleString("en-US"), "Open Gateway, CAMARA APIs"], ["Number Verification", (6_410 + n("Number Verification")).toLocaleString("en-US"), "Silent, no SMS code"], ["SIM Swap", (5_230 + n("SIM Swap")).toLocaleString("en-US"), `${checks.filter((c) => c.result === "hold").length} payouts held`], ["KYC Match", (4_180 + n("KYC Match")).toLocaleString("en-US"), "Against the subscriber record"], ["Median response", "210 ms", "e& network"], ["Fraud prevented", aedK(412_000), "Payouts stopped this year"]]} />
      <Tabs value={tab} onChange={setTab} tabs={[["live", "Live"], ["rules", "When Amlak calls"], ["billing", "Billing"]]} />
      {tab === "live" && (
        <div className="overflow-hidden rounded-[18px] bg-surface hairline">
          <AnimatePresence initial={false}>
            {checks.slice(0, 30).map((c) => (
              <motion.div key={c.id} layout initial={{ opacity: 0, backgroundColor: "rgb(224 8 0 / 0.08)" }} animate={{ opacity: 1, backgroundColor: "rgb(0 0 0 / 0)" }} transition={{ duration: 1.2 }} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-[var(--border)] px-5 py-3 last:border-0 md:grid-cols-[90px_170px_minmax(0,1fr)_120px]">
                <span className="hidden text-[12px] tabular text-muted md:block">{new Date(c.at).toLocaleTimeString("en-GB")}</span>
                <span className="hidden text-[13px] font-semibold md:block">{c.api}</span>
                <span className="min-w-0 text-[13px]"><span className="block truncate font-medium">{c.who} · {c.why}</span><span className="block truncate text-muted">{c.detail}</span></span>
                <span className="flex justify-end"><Badge tone={c.result === "pass" ? "success" : c.result === "hold" ? "warning" : "danger"} dot>{c.result === "pass" ? "Passed" : c.result === "hold" ? "Held" : "No match"}</Badge></span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      {tab === "rules" && (
        <div className="grid gap-3 md:grid-cols-2">
          {([["signup", "Account opened", "Number Verification", "Confirms the phone number belongs to the SIM in the device, without an SMS code."], ["payout", "Payout or withdrawal", "SIM Swap", "Holds the payout for a call back if the SIM changed in the last 72 hours."], ["kyc", "Verification submitted", "KYC Match", "Compares name, date of birth and address with the subscriber record. Returns match scores, never the data."], ["phone", "Phone number changed", "SIM Swap and Number Verification", "Both checks run before the new number can approve payments."]] as const).map(([k, t, api, s]) => (
            <div key={k} className="rounded-[18px] bg-surface p-5 hairline"><div className="flex items-center gap-3"><div className="min-w-0 flex-1"><div className="text-[15px] font-semibold">{t}</div><div className="text-[13px] font-medium text-[#e00800]">{api}</div></div><Toggle on={rules[k]} onChange={(v) => { setRules({ ...rules, [k]: v }); toast(v ? "Check on" : "Check off", { description: `${t}: ${api}` }); }} /></div><p className="mt-2 text-[13px] text-muted">{s}</p></div>
          ))}
          <div className="rounded-[18px] bg-surface-2 p-5 text-[13px] text-muted hairline md:col-span-2">Each check runs only with the customer's consent, recorded in the Amlak consent register. Results are kept for five years for AML records.</div>
        </div>
      )}
      {tab === "billing" && <TelcoBilling checks={checks} />}
    </div>
  );
}

function TelcoBilling({ checks }: { checks: Check[] }) {
  const rows: [string, number, number][] = [["Number Verification", 6_410 + checks.filter((c) => c.api === "Number Verification").length, 0.35], ["SIM Swap", 5_230 + checks.filter((c) => c.api === "SIM Swap").length, 0.3], ["KYC Match", 4_180 + checks.filter((c) => c.api === "KYC Match").length, 0.55]];
  const total = rows.reduce((a, [, n, p]) => a + n * p, 0);
  const pdf = () => makePdf({ file: `eand-network-checks-${new Date().toISOString().slice(0, 7)}.pdf`, title: "Network checks statement", subtitle: new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" }), label: "Partner statement", to: ["e& UAE", "Open Gateway partnerships"],
    sections: [{ table: { head: ["API", "Calls", "Price per call", "Amount"], align: ["l", "r", "r", "r"], rows: rows.map(([k, n, p]) => [k, n.toLocaleString("en-US"), aedText(p), aedText(n * p)]), total: ["Total", "", "", aedText(total)] } }, { text: "Prices as agreed in the Amlak and e& partner terms. Payable 30 days from the statement date." }] });
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <DataTable head={["API", "Calls this month", "Price per call", "Amount"]} align={["l", "r", "r", "r"]} rows={[...rows.map(([k, n, p]) => [k, n.toLocaleString("en-US"), aedText(p), aedText(n * p)]), [<b key="t">Total</b>, "", "", <b key="a">{aedText(total)}</b>]]} />
      <Panel title="This month"><div className="text-[28px] font-bold tabular">{aedText(total)}</div><div className="text-[13px] text-muted">Amlak pays e& for checks</div><Button full className="mt-4" variant="outline" icon="file-down" onClick={pdf}>Statement PDF</Button></Panel>
    </div>
  );
}

export function TelcoPlans() {
  const plans: [string, string, string][] = [["Home internet 500 Mbps", "Fibre, router included", "Most chosen at move-in"], ["Home internet 1 Gbps", "Fibre, Wi-Fi 7 router", "Villas and larger homes"], ["Mobile postpaid", "Added at move-in with the home plan", "Bundle discount applies"], ["TV and streaming", "Add-on to any home plan", "Optional"]];
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {plans.map(([t, s, n]) => <div key={t} className="rounded-[18px] bg-surface p-5 hairline"><OrgLogo org={{ name: "e&", logo: "eand.com" }} size={32} /><div className="mt-3 text-[15px] font-semibold">{t}</div><div className="text-[13px] text-muted">{s}</div><div className="mt-3 flex items-center gap-1.5 text-[12px]"><StatusDot tone="green" />{n}</div></div>)}
    </div>
  );
}
