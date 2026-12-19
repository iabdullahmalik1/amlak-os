/* Automation and AI, in three phases (Phase 1 research, Dec 2026; CBUAE guidance on AI in finance, 11 Feb 2026):
   Phase 1 runs fixed rules; Phase 2 has AI draft or check, and a person approves; Phase 3 acts for a customer only
   under a mandate the customer set, inside caps, and stops on a kill switch. Every action is logged with its reason. */
import * as React from "react";
import { toast } from "sonner";
import { useOS } from "@/os/store";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Badge, Toggle } from "@/ui/kit";
import type { ScreenProps } from "@/screens/shared";
import { DataTable, ModuleHeader, Panel } from "./ui";

type Phase = 1 | 2 | 3;
interface Auto { id: string; name: string; venture: string; phase: Phase; status: "Live" | "Pilot" | "Planned" | "Needs approval"; human: string; day: number; err: number; owner: string; money?: boolean }
const AUTOS: Auto[] = [
  { id: "listing-checks", name: "Listing checks: DLD title, permit, photos", venture: "Property Portal", phase: 1, status: "Live", human: "Fails go to the portal team", day: 214, err: 0.4, owner: "Portal operations" },
  { id: "lead-sla", name: "Move unanswered leads after 15 minutes", venture: "Property Portal", phase: 1, status: "Live", human: "Brokerage sets the rule", day: 38, err: 0, owner: "Brokerage supervisor" },
  { id: "kyc-screen", name: "Sanctions and PEP screening on sign-up", venture: "Amlak OS", phase: 1, status: "Live", human: "Matches go to compliance", day: 61, err: 1.6, owner: "Compliance" },
  { id: "rent-run", name: "Rent distribution to holders", venture: "Tokenization Platform", phase: 1, status: "Live", human: "Treasury releases each run", day: 3, err: 0, owner: "Treasury", money: true },
  { id: "recon", name: "Bank statement reconciliation", venture: "Amlak OS", phase: 1, status: "Live", human: "Breaks go to finance", day: 1240, err: 0.2, owner: "Finance" },
  { id: "doc-ai", name: "Read salary certificates and statements", venture: "Financing Portal", phase: 2, status: "Pilot", human: "Officer confirms each field", day: 27, err: 3.1, owner: "Financing desk" },
  { id: "file-summary", name: "Bank file summary for partner banks", venture: "Financing Portal", phase: 2, status: "Pilot", human: "Bank officer decides", day: 19, err: 0, owner: "Financing desk" },
  { id: "valuation-check", name: "Valuation sense check against DLD sales", venture: "Tokenization Platform", phase: 2, status: "Pilot", human: "Valuer explains any gap over 10%", day: 6, err: 0, owner: "Tokenization" },
  { id: "reply-drafts", name: "Suggested replies to buyers", venture: "Property Portal", phase: 2, status: "Pilot", human: "Agent edits and sends", day: 142, err: 0, owner: "Brokerages" },
  { id: "payment-anomaly", name: "Unusual payment flags (AML)", venture: "Amlak OS", phase: 2, status: "Pilot", human: "MLRO decides on goAML reports", day: 4, err: 0, owner: "Compliance" },
  { id: "auto-invest", name: "Reinvest rent into a Property Vault", venture: "Investment Products", phase: 3, status: "Needs approval", human: "Customer mandate with a monthly cap", day: 0, err: 0, owner: "Investment Products", money: true },
  { id: "auto-pay", name: "Pay rent and service charges on the due date", venture: "Amlak OS", phase: 3, status: "Planned", human: "Customer mandate, stops on any change", day: 0, err: 0, owner: "Payments", money: true },
  { id: "auto-sell", name: "Sell shares to the resale market within a price band", venture: "Liquidity", phase: 3, status: "Planned", human: "Customer mandate; band and daily limit", day: 0, err: 0, owner: "Liquidity", money: true },
];
const PHASES: { n: Phase; title: string; when: string; text: string; guard: string[] }[] = [
  { n: 1, title: "Rules", when: "Now", text: "Fixed checks and routing that a person can read and test. No model decides anything.", guard: ["Written rule for each step", "Breaks go to a named team", "Every action logged"] },
  { n: 2, title: "Assisted", when: "Year 1 to 2", text: "AI reads documents, drafts and flags. A person approves before anything reaches a customer or a bank.", guard: ["Human approves every output", "Model inventory and testing", "Bias and accuracy checks each quarter"] },
  { n: 3, title: "Mandated agents", when: "Year 3 to 5", text: "Acts for a customer only under a mandate the customer set, inside caps, and stops at once on a kill switch.", guard: ["Customer can see and cancel the mandate", "Caps per action, day and month", "Kill switch for all money movement"] },
];

export function Automation(_: ScreenProps) {
  const paused = useOS((s) => s.paused);
  const setPaused = useOS((s) => s.setPaused);
  const halt = !!paused["all-money"];
  const live = AUTOS.filter((a) => a.status === "Live" && !paused[a.id] && !(a.money && halt)).length;
  const actions = AUTOS.reduce((n, a) => n + (paused[a.id] || (a.money && halt) ? 0 : a.day), 0);
  return (
    <div>
      <ModuleHeader icon="cpu" title="Automation and AI" sub="What runs on its own, what AI drafts for a person to approve, and what may act for a customer under a mandate. Each can be stopped here."
        kpis={[["Running now", String(live), `of ${AUTOS.length} automations`], ["Actions, last 24 hours", actions.toLocaleString("en-US")], ["Waiting for a person", "23", "drafts and flags"], ["Money movement", halt ? "Stopped" : "On", halt ? "kill switch on" : "within caps"]]}
        actions={
          <button type="button" onClick={() => {
            if (!halt && !window.confirm("Stop all automated money movement? Rent runs, reinvestment and automated sales stop until you turn this off. People can still act by hand.")) return;
            setPaused("all-money", !halt); toast[halt ? "success" : "warning"](halt ? "Automated money movement restarted" : "All automated money movement stopped");
          }} className={cn("inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-[14px] font-semibold", halt ? "bg-brand text-white" : "bg-[#b42318] text-white")}>
            <Icon name={halt ? "play" : "octagon-pause"} className="size-4" />{halt ? "Restart money movement" : "Kill switch: stop money movement"}
          </button>
        } />

      <div className="grid gap-4 md:grid-cols-3">
        {PHASES.map((p) => (
          <div key={p.n} className={cn("rounded-[16px] border p-5 shadow-1", p.n === 1 ? "border-brand/30 bg-brand-soft/50" : "border-[var(--border)] bg-surface")}>
            <div className="flex items-center gap-2"><span className="grid size-7 place-items-center rounded-full bg-brand text-[13px] font-bold text-white">{p.n}</span><span className="text-[16px] font-semibold">{p.title}</span><Badge className="ms-auto" tone={p.n === 1 ? "success" : p.n === 2 ? "info" : "neutral"}>{p.when}</Badge></div>
            <p className="mt-2 text-[13.5px] text-muted">{p.text}</p>
            <ul className="mt-3 space-y-1.5">{p.guard.map((g) => <li key={g} className="flex items-center gap-2 text-[13px]"><Icon name="shield-check" className="size-4 text-brand-ink" />{g}</li>)}</ul>
          </div>
        ))}
      </div>

      <Panel className="mt-5" title="Every automation" pad={false}>
        <DataTable head={["Automation", "Venture", "Phase", "Status", "Who stays in charge", "24 hours", "Errors", "Running"]} align={["l", "l", "l", "l", "l", "r", "r", "r"]}
          rows={AUTOS.map((a) => {
            const off = !!paused[a.id] || (!!a.money && halt);
            const can = a.status === "Live" || a.status === "Pilot";
            return [
              <div><div className="font-semibold">{a.name}</div><div className="text-[12px] text-muted">{a.owner}{a.money ? " · moves money" : ""}</div></div>,
              a.venture, <span className="whitespace-nowrap">Phase {a.phase}</span>,
              <Badge tone={a.status === "Live" ? "success" : a.status === "Pilot" ? "info" : a.status === "Needs approval" ? "warning" : "neutral"}>{a.status}</Badge>,
              <span className="text-muted">{a.human}</span>,
              <span className="tabular">{can && !off ? a.day.toLocaleString("en-US") : "0"}</span>,
              <span className={cn("tabular", a.err > 2 && "text-[#b42318]")}>{can ? `${a.err}%` : "-"}</span>,
              can ? <span className="inline-flex justify-end"><Toggle on={!off} onChange={(v) => { if (a.money && halt) { toast("Money movement is stopped", { description: "Restart it first with the button at the top." }); return; } setPaused(a.id, !v); toast(v ? `${a.name}: running` : `${a.name}: paused`); }} label={`Run ${a.name}`} /></span> : <span className="text-[12px] text-muted">Not yet</span>,
            ];
          })} />
      </Panel>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="What the rules require">
          <ul className="space-y-2.5 text-[13.5px]">
            {[["CBUAE guidance on AI (11 Feb 2026)", "Human oversight of AI used with customers, an inventory of models, and a way to stop them."],
              ["UAE data protection law (PDPL)", "Customers are told when a decision is automated and can ask for a person to review it."],
              ["Data hosting", "Confidential customer data for a licensed finance company stays in the UAE."],
              ["Anti-money laundering", "Flags are advice to the MLRO; only the MLRO files on goAML."]].map(([k, v]) => (
              <li key={k} className="flex gap-2.5"><Icon name="scale" className="mt-0.5 size-4 shrink-0 text-brand-ink" /><span><span className="font-semibold">{k}.</span> <span className="text-muted">{v}</span></span></li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-subtle">A summary for product design, not legal advice. Each rule is confirmed with counsel before Phase 2 and Phase 3 go live.</p>
        </Panel>
        <Panel title="Before Phase 3 goes live">
          <ul className="space-y-2.5 text-[13.5px]">
            {["Regulator approval for each mandated product, and Sharia sign-off.", "Mandates the customer can read, change and cancel in the app at any time.", "Caps per action, per day and per month, with a cooling-off period on new mandates.", "A full record of each action and its reason, kept for eight years.", "A tested kill switch, owned by the Chief Risk Officer."].map((x) => (
              <li key={x} className="flex gap-2.5"><Icon name="circle-check" className="mt-0.5 size-4 shrink-0 text-brand-ink" /><span className="text-muted">{x}</span></li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
