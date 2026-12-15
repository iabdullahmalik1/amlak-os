import * as React from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useOS } from "@/os/store";
import type { IntegrationState } from "@/os/types";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Badge, Button, OrgLogo } from "@/ui/kit";
import { Drawer, ModuleHeader, Pairs, StatusDot, Tabs } from "./ui";

/* Every connection Amlak OS runs, grouped by what it does: live partners first, then supported options. */

type Group = "gov" | "banks" | "payments" | "identity" | "tokens" | "funds" | "data" | "services" | "insurance" | "telco" | "payroll";
export type Provider = { id: string; name: string; logo: string; color?: string; group: Group; does: string; mode: "api" | "file" | "manual"; status: IntegrationState["status"]; latency: number; uptime: number; calls: number; used: string[]; events: string[]; scopes: string[] };

const G: Record<Group, [string, string]> = {
  gov: ["Government and registries", "landmark"], banks: ["Banks and financing", "building-2"], payments: ["Payments and money movement", "credit-card"],
  identity: ["Identity, KYC and screening", "scan-face"], tokens: ["Tokenization and custody", "coins"], funds: ["Funds and administration", "chart-pie"],
  data: ["Valuation and property data", "ruler"], services: ["Property services", "key-round"], insurance: ["Takaful", "shield"], telco: ["Telco network services", "radio"], payroll: ["Payroll and employers", "badge-check"],
};

const p = (id: string, name: string, logo: string, group: Group, does: string, status: IntegrationState["status"], latency: number, calls: number, used: string[], events: string[], scopes: string[], mode: Provider["mode"] = "api", uptime = 99.95): Provider => ({ id, name, logo, group, does, status, latency, calls, used, events, scopes, mode, uptime });

export const CATALOG: Provider[] = [
  p("uaepass", "UAE Pass", "x-uaepass", "gov", "Sign-in, identity data and digital signature", "live", 640, 18420, ["Portal", "Financing", "Tokenization"], ["auth.approved", "signature.completed"], ["openid", "profile", "esign"]),
  p("icp", "Emirates ID (ICP)", "x-uaepass", "gov", "Identity document validation", "live", 520, 2410, ["All"], ["id.validated"], ["id:verify"]),
  p("rest", "Dubai REST (DLD)", "x-dubai-land-department", "gov", "Title, transfers, financing registration", "live", 910, 6204, ["Portal", "Financing", "Tokenization"], ["title.checked", "transfer.registered", "mortgage.registered"], ["title:read", "transfer:write", "mortgage:write"]),
  p("tokenization", "DLD tokenization project", "x-dubai-land-department", "gov", "Property token certificates and register sync", "live", 1180, 940, ["Tokenization", "Markets"], ["certificate.issued", "register.synced"], ["token:certificate", "register:sync"]),
  p("trakheesi", "Trakheesi permits", "x-dubai-land-department", "gov", "Advertising permit for every listing", "live", 420, 9310, ["Portal"], ["permit.valid", "permit.expired"], ["permit:read"]),
  p("ejari", "Ejari", "x-dubai-land-department", "gov", "Lease registration", "live", 780, 1140, ["Portal", "Financing"], ["lease.registered"], ["lease:write"]),
  p("oqood", "Oqood", "x-dubai-land-department", "gov", "Off-plan sale registration", "live", 860, 220, ["Portal"], ["sale.registered"], ["offplan:write"]),
  p("mollak", "Mollak", "x-dubai-land-department", "gov", "Service charges and NOCs", "degraded", 2310, 410, ["Portal", "Tokenization"], ["noc.issued", "charge.updated"], ["servicecharge:read"]),
  p("altareq", "CBUAE Open Finance (AlTareq)", "centralbank.ae", "gov", "Bank data and pay by bank, with consent", "live", 1450, 3920, ["Financing", "Portal"], ["consent.granted", "consent.revoked"], ["accounts:read", "payments:initiate"]),
  p("aecb", "Al Etihad Credit Bureau", "centralbank.ae", "gov", "Credit reports for financing", "live", 1720, 610, ["Financing"], ["report.ready"], ["report:read"]),
  p("vara", "VARA reporting", "vara.ae", "gov", "Monthly returns and incident reports", "live", 1200, 12, ["Tokenization", "Markets"], ["return.filed"], ["returns:write"], "file"),
  p("goaml", "goAML (UAE FIU)", "uaefiu.gov.ae", "gov", "Suspicious transaction reports", "sandbox", 0, 3, ["Compliance"], ["report.acknowledged"], ["str:write"], "file"),
  p("dewa", "DEWA", "dewa.gov.ae", "gov", "Move-in account transfer by Ejari number", "live", 1310, 390, ["Portal"], ["account.transferred"], ["moveinout:write"]),
  p("dib", "Dubai Islamic Bank", "dib.ae", "banks", "Home finance, rent funding, construction finance", "live", 690, 1830, ["Financing"], ["offer.issued", "funds.released"], ["applications:read", "offers:write"]),
  p("ei", "Emirates Islamic", "emiratesislamic.ae", "banks", "Home finance offers", "live", 720, 1210, ["Financing"], ["offer.issued"], ["applications:read", "offers:write"]),
  p("adib", "Abu Dhabi Islamic Bank", "adib.ae", "banks", "Home finance and pool commitments", "live", 810, 940, ["Financing"], ["offer.issued", "tranche.committed"], ["applications:read", "offers:write"]),
  p("mashreq", "Mashreq Al Islami", "mashreq.com", "banks", "Home finance offers", "live", 760, 620, ["Financing"], ["offer.issued"], ["applications:read", "offers:write"]),
  p("ajman", "Ajman Bank", "", "banks", "Home finance offers", "sandbox", 980, 40, ["Financing"], ["offer.issued"], ["applications:read"]),
  p("zand", "Zand Bank", "", "banks", "Client money, escrow and SWIFT", "live", 340, 22480, ["All"], ["credit.received", "payout.sent", "escrow.released"], ["accounts:read", "payments:write", "escrow:write"]),
  p("aani", "Aani", "", "payments", "Instant payments and collections in dirhams", "live", 380, 12750, ["All"], ["payment.settled", "request.paid"], ["payments:initiate", "requests:write"]),
  p("checkout", "Checkout.com", "x-checkout", "payments", "Cards, Apple Pay and Google Pay acquiring", "live", 290, 8920, ["All"], ["payment.captured", "payment.refunded", "3ds.challenged"], ["payments:write", "refunds:write"]),
  p("netint", "Network International", "network-international", "payments", "Local card acquiring, backup route", "live", 410, 1180, ["All"], ["payment.captured"], ["payments:write"]),
  p("applepay", "Apple Pay", "pay/applepay.svg", "payments", "Wallet payments on iPhone and Mac", "live", 300, 6210, ["App"], ["token.created"], ["merchant"], "api", 99.99),
  p("googlepay", "Google Pay", "pay/googlepay.svg", "payments", "Wallet payments on Android and Chrome", "live", 310, 2140, ["App"], ["token.created"], ["merchant"], "api", 99.99),
  p("swift", "SWIFT via Zand", "pay/swift.svg", "payments", "International transfers in and out", "live", 2600, 860, ["App", "Treasury"], ["mt103.received", "mt103.sent"], ["payments:write"], "file"),
  p("sepa", "SEPA", "pay/sepa.svg", "payments", "Euro accounts and transfers", "live", 1900, 420, ["App"], ["sct.received"], ["eur:accounts"]),
  p("fps", "UK Faster Payments", "", "payments", "Pound accounts and transfers", "live", 880, 610, ["App"], ["fps.received"], ["gbp:accounts"]),
  p("ach", "ACH and Fedwire", "pay/ach.svg", "payments", "Dollar accounts and transfers", "live", 2100, 390, ["App"], ["ach.received"], ["usd:accounts"]),
  p("lean", "Lean Technologies", "x-lean", "payments", "Pay by bank and account data", "live", 860, 2380, ["Financing", "App"], ["consent.granted", "payment.settled"], ["data:read", "payments:initiate"]),
  p("sumsub", "Sumsub", "sumsub.png", "identity", "Document checks, liveness and face match", "live", 1350, 4120, ["App"], ["applicant.reviewed", "applicant.on_hold"], ["applicants:write"]),
  p("uqudo", "uqudo", "uqudo.com", "identity", "Emirates ID and passport reading with NFC", "live", 980, 2210, ["App"], ["document.read"], ["documents:read"]),
  p("worldcheck", "LSEG World-Check", "lseg.com", "identity", "Sanctions, PEP and adverse media screening", "live", 450, 4210, ["All"], ["case.match", "case.cleared"], ["screening:write"]),
  p("nafath", "Nafath", "", "identity", "Saudi national digital identity", "live", 1100, 210, ["App"], ["auth.approved"], ["identity:read"]),
  p("singpass", "Singpass Myinfo", "", "identity", "Singapore digital identity", "off", 0, 0, ["App"], ["auth.approved"], ["myinfo:read"]),
  p("jumio", "Jumio", "jumio.png", "identity", "Document checks, second provider", "off", 0, 0, ["App"], ["verification.completed"], ["verifications:write"]),
  p("complyadvantage", "ComplyAdvantage", "complyadvantage.png", "identity", "Ongoing screening and transaction monitoring", "off", 0, 0, ["Compliance"], ["alert.created"], ["monitoring:write"]),
  p("ctrlalt", "Ctrl Alt", "ctrl-alt.co", "tokens", "Licensed issuer: minting, register and DLD sync", "live", 1640, 2870, ["Tokenization", "Markets"], ["mint.completed", "transfer.settled"], ["issuance:write", "register:read"]),
  p("xrpl", "XRP Ledger", "x-ripple", "tokens", "Token records and settlement", "live", 3900, 2870, ["Tokenization", "Markets"], ["ledger.closed"], ["submit", "subscribe"]),
  p("ripplecustody", "Ripple Custody", "x-ripple", "tokens", "Custody of token holdings", "live", 1200, 960, ["Tokenization"], ["withdrawal.approved"], ["vaults:read", "transfers:write"]),
  p("apex", "Apex Group", "apexgroup.com", "funds", "Fund administration and transfer agency", "live", 2400, 180, ["Funds"], ["nav.struck", "dealing.confirmed"], ["dealing:write", "nav:read"], "file"),
  p("valustrat", "ValuStrat", "valustrat.com", "data", "RICS valuations for banks and tokens", "live", 0, 312, ["Financing", "Tokenization"], ["valuation.submitted"], ["jobs:write"], "manual"),
  p("cavendish", "Cavendish Maxwell", "x-cavendish-maxwell", "data", "Valuations, second panel", "live", 0, 146, ["Financing"], ["valuation.submitted"], ["jobs:write"], "manual"),
  p("kf", "Knight Frank", "knightfrank.ae", "data", "Valuations and market research", "live", 0, 58, ["Tokenization"], ["valuation.submitted"], ["jobs:write"], "manual"),
  p("matterport", "Matterport", "matterport.com", "data", "3D tours on listings", "live", 520, 1240, ["Portal"], ["model.ready"], ["models:read"]),
  p("kaizen", "Kaizen AMS", "kaizenams.com", "services", "Property management, rent and maintenance", "live", 890, 1420, ["Tokenization", "Portal"], ["rent.collected", "ticket.closed"], ["units:read", "collections:write"]),
  p("frankporter", "Frank Porter", "frankporter.com", "services", "Short-let management", "sandbox", 940, 60, ["Tokenization"], ["booking.confirmed"], ["units:read"]),
  p("conveyance", "Conveyance.ae", "conveyance.ae", "services", "Registration trustee for transfers", "live", 0, 412, ["Portal", "Financing"], ["transfer.booked"], ["transfers:write"], "manual"),
  p("salama", "Salama", "salama.ae", "insurance", "Property and family takaful", "live", 1020, 740, ["Financing", "Portal"], ["policy.bound"], ["quotes:write", "policies:write"]),
  p("orient", "Orient Takaful", "orienttakaful.ae", "insurance", "Property takaful, second panel", "sandbox", 1180, 22, ["Financing"], ["policy.bound"], ["quotes:write"]),
  p("eand", "e& Open Gateway", "eand.com", "telco", "Number verification, SIM swap and KYC match", "live", 210, 15820, ["All"], ["check.completed"], ["number-verification", "sim-swap", "kyc-match"]),
  p("du", "du", "", "telco", "Home internet at move-in", "off", 0, 0, ["Portal"], ["order.created"], ["orders:write"]),
  p("bayzat", "Bayzat", "bayzat.com", "payroll", "Salary band proofs from employers", "live", 980, 840, ["Financing", "Portal"], ["proof.issued"], ["proofs:write"]),
  p("wps", "WPS salary data", "centralbank.ae", "payroll", "Salary credit history, with consent", "live", 1100, 520, ["Financing"], ["proof.issued"], ["salary:read"], "file"),
];

const COLOR: Record<string, string> = { aani: "#4b2a85", zand: "#121212", ajman: "#7a1f2b", nafath: "#0f8a5f", singpass: "#d0021b", du: "#00a9ce", fps: "#1d70b8" };
const org = (x: Provider) => ({ name: x.name, short: x.name, logo: x.logo || undefined, color: COLOR[x.id] });

export function useProviders() {
  const states = useOS((s) => s.integrations);
  return React.useMemo(() => CATALOG.map((x) => ({ ...x, ...(states[x.id] ? { status: states[x.id].status } : {}), key: states[x.id]?.key, webhook: states[x.id]?.webhook })), [states]);
}

export function Integrations() {
  const list = useProviders();
  const [view, setView] = React.useState<"all" | "live" | "options">("all");
  const [open, setOpen] = React.useState<string | null>(null);
  const [q, setQ] = React.useState("");
  const live = list.filter((x) => x.status !== "off");
  const needs = list.filter((x) => x.status === "degraded");
  const shown = list.filter((x) => (view === "all" || (view === "live" ? x.status !== "off" : x.status === "off")) && (!q || `${x.name} ${x.does}`.toLowerCase().includes(q.toLowerCase())));
  const groups = (Object.keys(G) as Group[]).map((g) => ({ g, items: shown.filter((x) => x.group === g) })).filter((x) => x.items.length);
  const sel = list.find((x) => x.id === open);
  return (
    <div>
      <ModuleHeader icon="cable" title="Integrations" kpis={[
        ["Live", live.filter((x) => x.status === "live").length, "in production"], ["Sandbox", live.filter((x) => x.status === "sandbox").length, "testing"], ["Supported options", list.filter((x) => x.status === "off").length, "switch on when needed"],
        ["Needs attention", needs.length, needs[0]?.name ?? "All healthy"], ["Calls today", live.reduce((a, x) => a + x.calls, 0).toLocaleString("en-US")], ["Median latency", "860 ms"],
      ]} actions={needs.length ? <Badge tone="warning" dot>{needs.length} degraded</Badge> : <Badge tone="success" dot>All systems normal</Badge>} />
      {needs.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[16px] border border-[color-mix(in_oklab,var(--warning)_35%,transparent)] bg-warning-soft p-3.5">
          <span className="grid size-9 place-items-center rounded-[10px] bg-warning text-white"><Icon name="triangle-alert" className="size-5" /></span>
          <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{needs.map((x) => x.name).join(", ")} {needs.length > 1 ? "need" : "needs"} attention</div><div className="text-[12.5px] text-muted">Responses are slower than usual. Calls are retried automatically; customers are not blocked.</div></div>
          <Button variant="outline" icon="activity" onClick={() => setOpen(needs[0].id)}>Open and test</Button>
        </div>
      )}
      <Architecture list={list} />
      <div className="mb-4 mt-6 flex flex-wrap items-center gap-3">
        <Tabs className="mb-0 border-0" value={view} onChange={setView} tabs={[["all", "All", list.length], ["live", "Connected", live.length], ["options", "Supported options", list.length - live.length]]} />
        <label className="ms-auto flex h-9 w-64 items-center gap-2 rounded-[10px] bg-surface px-3 text-[14px] hairline"><Icon name="search" className="size-4 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search providers" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtle" /></label>
      </div>
      <div className="space-y-7">
        {groups.map(({ g, items }) => (
          <section key={g}>
            <div className="mb-3 flex items-center gap-2.5"><span className="grid size-8 place-items-center rounded-[10px] bg-surface-3"><Icon name={G[g][1]} className="size-4" /></span><h2 className="text-[15px] font-semibold">{G[g][0]}</h2><span className="text-[12px] text-muted tabular">{items.filter((x) => x.status !== "off").length} connected{items.some((x) => x.status === "off") ? ` · ${items.filter((x) => x.status === "off").length} supported` : ""}</span></div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {items.map((x) => (
                <motion.button key={x.id} type="button" onClick={() => setOpen(x.id)} whileHover={{ y: -2 }} transition={{ duration: 0.15 }} className={cn("rounded-[18px] bg-surface p-4 text-start hairline transition-shadow hover:shadow-2", x.status === "off" && "opacity-75")}>
                  <div className="flex items-center gap-3">
                    <OrgLogo org={org(x)} size={40} />
                    <div className="min-w-0 flex-1"><div className="truncate text-[15px] font-semibold">{x.name}</div><div className="flex items-center gap-1.5 text-[12px] text-muted"><StatusDot tone={x.status === "live" ? "green" : x.status === "degraded" ? "gold" : x.status === "sandbox" ? "blue" : "grey"} />{x.status === "off" ? "Supported option" : x.status === "sandbox" ? "Sandbox" : x.status === "degraded" ? "Degraded" : "Live"}{x.mode !== "api" && x.status !== "off" ? ` · ${x.mode === "file" ? "file transfer" : "desk"}` : ""}</div></div>
                  </div>
                  <div className="mt-3 line-clamp-2 min-h-[36px] text-[13px] text-muted">{x.does}</div>
                  {x.status !== "off" ? (
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3 text-[12px]">
                      <div><div className="text-subtle">Calls</div><div className="font-semibold tabular">{x.calls.toLocaleString("en-US")}</div></div>
                      <div><div className="text-subtle">Latency</div><div className={cn("font-semibold tabular", x.latency > 2000 && "text-warning")}>{x.mode === "manual" ? "Desk" : `${x.latency} ms`}</div></div>
                      <div><div className="text-subtle">Uptime</div><div className="font-semibold tabular">{x.status === "degraded" ? "96.40%" : `${x.uptime.toFixed(2)}%`}</div></div>
                      <div className="col-span-3 flex items-center gap-1.5 text-subtle"><Icon name="clock" className="size-3.5" />{x.mode === "manual" ? "Handled by the desk" : `Last call ${(x.calls % 9) + 1} min ago`}</div>
                    </div>
                  ) : <div className="mt-3 flex items-center gap-1.5 border-t border-[var(--border)] pt-3 text-[12px] font-semibold text-brand-ink"><Icon name="plug" className="size-3.5" />Connect</div>}
                </motion.button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <ProviderDrawer p={sel} onClose={() => setOpen(null)} />
    </div>
  );
}

/** Amlak OS in the middle, the connection groups around it, pulses on the lines that are busy. */
function Architecture({ list }: { list: (Provider & { key?: string })[] }) {
  const gs = Object.keys(G) as Group[];
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-[#04130f] p-6 text-white hairline">
      <div aria-hidden className="night-grid absolute inset-0 opacity-60" />
      <div className="relative grid items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
        {[gs.slice(0, 6), gs.slice(6)].map((col, ci) => (
          <div key={ci} className={cn("grid gap-2", ci === 1 && "lg:order-3")}>
            {col.map((g) => {
              const items = list.filter((x) => x.group === g && x.status !== "off");
              return (
                <div key={g} className="flex items-center gap-3 rounded-[14px] border border-white/[0.08] bg-white/[0.04] px-3 py-2">
                  <Icon name={G[g][1]} className="size-4 text-[#4fd18e]" />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{G[g][0]}</span>
                  <span className="flex -space-x-1.5">{items.slice(0, 4).map((x) => <OrgLogo key={x.id} org={org(x)} size={20} className="ring-2 ring-[#04130f]" />)}</span>
                  <span className="w-5 text-end text-[12px] font-semibold tabular text-white/60">{items.length}</span>
                </div>
              );
            })}
          </div>
        ))}
        <div className="relative mx-auto grid size-[180px] place-items-center lg:order-2">
          {[0, 1, 2].map((i) => <motion.span key={i} className="absolute inset-0 rounded-full border border-[#1fa463]/40" animate={{ scale: [0.6, 1.15], opacity: [0.6, 0] }} transition={{ duration: 3, repeat: Infinity, delay: i, ease: "easeOut" }} />)}
          <div className="relative grid size-[120px] place-items-center rounded-full bg-[radial-gradient(circle,#0c653a,#063d24)] shadow-[0_0_60px_-10px_#1fa463]"><div className="text-center"><div className="text-[15px] font-semibold">Amlak OS</div><div className="text-[11px] text-white/60">{list.filter((x) => x.status !== "off").length} connections</div></div></div>
        </div>
      </div>
    </div>
  );
}

function ProviderDrawer({ p: x, onClose }: { p?: Provider & { key?: string; webhook?: string }; onClose: () => void }) {
  const set = useOS((s) => s.setIntegration);
  const [tab, setTab] = React.useState<"overview" | "keys" | "webhooks" | "logs">("overview");
  const [testing, setTesting] = React.useState(false);
  const [creds, setCreds] = React.useState({ id: "", secret: "" });
  const [hook, setHook] = React.useState("https://api.amlak.ae/hooks/");
  React.useEffect(() => { setTab("overview"); setCreds({ id: "", secret: "" }); }, [x?.id]);
  if (!x) return <Drawer open={false} onOpenChange={onClose} title=""><div /></Drawer>;
  const off = x.status === "off";
  const test = () => { setTesting(true); setTimeout(() => { setTesting(false); toast.success(`${x.name} responded in ${Math.max(180, x.latency - 120 + Math.round(Math.random() * 200))} ms`, { description: "Authentication, scopes and webhook signature verified." }); }, 1400); };
  const logs = Array.from({ length: 9 }, (_, i) => ({ at: new Date(Date.now() - i * 137000 - (x.calls % 50000)), ev: x.events[i % x.events.length], code: i === 4 && x.status === "degraded" ? 504 : 200, ms: Math.round(x.latency * (0.8 + ((i * 37) % 40) / 100)) }));
  return (
    <Drawer open={!!x} onOpenChange={(o) => !o && onClose()} width={640}
      title={<span className="flex items-center gap-3"><OrgLogo org={org(x)} size={36} />{x.name}</span>}
      sub={<span className="flex items-center gap-2"><StatusDot tone={x.status === "live" ? "green" : x.status === "degraded" ? "gold" : x.status === "sandbox" ? "blue" : "grey"} />{off ? "Supported option" : x.status} · {G[x.group][0]}</span>}
      footer={off ? (
        <div className="flex gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button className="flex-1" icon="plug" disabled={x.mode === "api" && (!creds.id || !creds.secret)} onClick={() => { set(x.id, { status: "sandbox", since: new Date().toISOString(), key: `${creds.id.slice(0, 4)}••••${creds.secret.slice(-4)}` }); toast.success(`${x.name} connected in the sandbox`); }}>Connect in sandbox</Button></div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" icon="activity" loading={testing} onClick={test}>Test connection</Button>
          {x.status === "sandbox" && <Button icon="zap" onClick={() => { set(x.id, { status: "live", since: new Date().toISOString(), key: x.key }); toast.success(`${x.name} is live`, { description: "Maker and checker recorded. Traffic switches over now." }); }}>Go live</Button>}
          {x.status !== "sandbox" && <Button variant="ghost" icon="pause-circle" onClick={() => { set(x.id, { status: "off" }); toast(`${x.name} switched off`); }}>Switch off</Button>}
        </div>
      )}>
      <Tabs value={tab} onChange={setTab} tabs={[["overview", "Overview"], ["keys", "Credentials"], ["webhooks", "Webhooks"], ["logs", "Calls"]]} />
      {tab === "overview" && (
        <div className="space-y-4">
          <p className="text-[14px] text-muted">{x.does}.</p>
          <Pairs rows={[["Connection", x.mode === "api" ? "REST API, mutual TLS" : x.mode === "file" ? "SFTP file exchange, signed" : "Partner desk in the Partner Hub"], ["Used by", x.used.join(", ")], ["Scopes", x.scopes.join(", ")], ["Events", x.events.join(", ")], ["Environment", off ? "Not connected" : x.status === "sandbox" ? "Sandbox" : "Production, me-central-1"], ["Data residency", "UAE"]]} />
          {!off && <div className="grid grid-cols-3 gap-3">{[["Calls today", x.calls.toLocaleString("en-US")], ["Latency p50", x.mode === "manual" ? "Desk" : `${x.latency} ms`], ["Success", x.status === "degraded" ? "96.4%" : "99.9%"]].map(([k, v]) => <div key={k} className="rounded-[14px] bg-surface p-3 hairline"><div className="text-[12px] text-muted">{k}</div><div className="text-[18px] font-bold tabular">{v}</div></div>)}</div>}
          {x.status === "degraded" && <div className="rounded-[14px] bg-gold-soft p-4 text-[13px] text-gold-ink">Responses have slowed since 06:40. Calls retry with backoff and NOC requests are queued; nothing has failed for customers.</div>}
        </div>
      )}
      {tab === "keys" && (off ? (
        <div className="space-y-3">
          <label className="block"><span className="mb-1 block text-[13px] text-muted">Client ID</span><input value={creds.id} onChange={(e) => setCreds({ ...creds, id: e.target.value })} className="h-11 w-full rounded-[12px] bg-surface px-3 font-mono text-[13px] outline-none hairline" /></label>
          <label className="block"><span className="mb-1 block text-[13px] text-muted">Client secret</span><input type="password" value={creds.secret} onChange={(e) => setCreds({ ...creds, secret: e.target.value })} className="h-11 w-full rounded-[12px] bg-surface px-3 font-mono text-[13px] outline-none hairline" /></label>
          <p className="text-[12px] text-muted">Stored in the key vault. Nobody sees the secret again after saving.</p>
        </div>
      ) : (
        <Pairs rows={[["Client ID", <code key="c" className="font-mono text-[12px]">{x.key ?? `amlak_${x.id}_prod`}</code>], ["Secret", "•••••••••••• rotated 41 days ago"], ["Certificate", "mTLS, expires 14 Aug 2027"], ["IP allow list", "3 addresses"]]} />
      ))}
      {tab === "webhooks" && (
        <div className="space-y-3">
          <div className="flex gap-2"><input value={hook} onChange={(e) => setHook(e.target.value)} className="h-10 flex-1 rounded-[12px] bg-surface px-3 font-mono text-[12px] outline-none hairline" /><Button size="sm" variant="outline" onClick={() => { set(x.id, { status: x.status, key: x.key, webhook: hook }); toast.success("Webhook saved"); }}>Save</Button></div>
          {x.events.map((e, i) => <div key={e} className="flex items-center gap-3 rounded-[12px] bg-surface px-4 py-2.5 text-[13px] hairline"><code className="font-mono">{e}</code><span className="ms-auto text-muted">{off ? "Not subscribed" : `${(3 + i * 7) % 40 + 2} delivered today`}</span><StatusDot tone={off ? "grey" : "green"} /></div>)}
        </div>
      )}
      {tab === "logs" && (
        <div className="overflow-hidden rounded-[14px] bg-surface hairline">
          {off ? <div className="p-6 text-center text-[13px] text-muted">No calls yet</div> : logs.map((l, i) => (
            <div key={i} className={cn("flex items-center gap-3 px-4 py-2.5 font-mono text-[12px]", i > 0 && "border-t border-[var(--border)]")}>
              <span className="text-muted">{l.at.toLocaleTimeString("en-GB")}</span><span className={cn("rounded px-1.5 font-semibold", l.code === 200 ? "bg-brand-soft text-brand-ink" : "bg-gold-soft text-gold-ink")}>{l.code}</span><span className="min-w-0 flex-1 truncate">{l.ev}</span><span className="text-muted">{l.ms} ms</span>
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
}
