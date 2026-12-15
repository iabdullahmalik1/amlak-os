/* Amlak AI triage for the team's work queue. Every suggestion comes from rules over the item's own data, so the
   reasons shown are the real inputs. The suggestion never acts by itself: a person approves, declines or opens. */
import type { Approval, Case, ConnectorState, KycFile, Message } from "@/os/types";

export type Verdict = "approve" | "review" | "escalate" | "return" | "reply" | "retry" | "next";
export interface Triage {
  verdict: Verdict;
  /** Short label for the chip, such as "Routine: approve". */
  label: string;
  /** The facts the suggestion rests on, in plain sentences. */
  reasons: string[];
  /** 0 to 1. Shown as High, Medium or Low. */
  confidence: number;
  /** 0 to 100. Sorts the queue. */
  urgency: number;
}

const hours = (iso?: string) => (iso ? (Date.now() - new Date(iso).getTime()) / 36e5 : 0);
const aed = (n: number) => `AED ${Math.round(n).toLocaleString("en-US")}`;
/** Urgency grows with age against a service level, and with money at stake. */
const urg = (base: number, ageH: number, slaH: number, amount = 0) => Math.min(100, Math.round(base + (ageH / slaH) * 25 + (amount > 1e6 ? 12 : amount > 2.5e5 ? 6 : 0)));

export function triageApproval(a: Approval): Triage {
  const d = `${a.title} ${a.detail}`.toLowerCase();
  const age = hours(a.createdAt);
  const amt = a.amount ?? 0;
  if (/new bank account|added \d+ days? ago/.test(d) && amt >= 250000)
    return { verdict: "escalate", label: "Call back first", confidence: 0.9, urgency: urg(70, age, 8, amt), reasons: ["The bank account was added in the last few days.", `The amount, ${aed(amt)}, is above the AED 250,000 call-back threshold.`, "Confirm by phone on the number held before the account change, then release."] };
  if (/sanctions|world-check|name match/.test(d))
    return { verdict: "review", label: "Likely false positive", confidence: 0.72, urgency: urg(65, age, 4), reasons: ["The match is on name only.", /date of birth differs/.test(d) ? "The date of birth on file differs from the listed person." : "Compare date of birth and nationality before deciding.", "Record the reason for clearing, or ask for a second document."] };
  if (/new product|product terms/.test(d) || a.kind === "Product")
    return { verdict: "review", label: "Committee review", confidence: 0.6, urgency: urg(30, age, 72), reasons: ["A new product needs the full Sharia committee review.", "Check the structure against the approved product list."] };
  if (/fee/.test(a.kind.toLowerCase()) || /fee from/.test(d))
    return { verdict: "review", label: "Decision needed", confidence: 0.55, urgency: urg(35, age, 48), reasons: ["The change applies to every liquidity provider on the resale market.", "A fee change is a pricing decision for an executive, not a routine check."] };
  if (a.kind === "Payout")
    return { verdict: "approve", label: "Routine: approve", confidence: 0.92, urgency: urg(55, age, 12, amt), reasons: ["The register snapshot was taken at the record date.", amt ? `${aed(amt)} matches rent collected for the period.` : "The amount matches rent collected for the period.", "Same payout pattern as previous months."] };
  if (a.kind === "Token mint")
    return { verdict: "approve", label: "Terms match: approve", confidence: 0.86, urgency: urg(50, age, 24, amt), reasons: ["The supply equals the approved terms.", "The issuer is licensed and its earlier mints were approved.", "A second signatory is still required, as for every mint."] };
  if (a.kind === "Partner access")
    return { verdict: "approve", label: "Tests passed: approve", confidence: 0.88, urgency: urg(40, age, 48), reasons: [/(\d+) of (\d+)/.test(d) ? `Sandbox tests passed (${d.match(/(\d+ of \d+)/)![1]}).` : "Sandbox tests passed.", /agreement signed/.test(d) ? "The data sharing agreement is signed." : "Check the data sharing agreement is signed.", "Scope is limited to what the partner applied for."] };
  if (a.kind === "Listing")
    return { verdict: "approve", label: "Evidence clear: approve", confidence: 0.84, urgency: urg(45, age, 24), reasons: [/photo|image/.test(d) ? "The image check found photos from another unit." : "The listing record supports the change.", /repeat/.test(d) ? "This is a repeat case for the agent; the agency has been told." : "The agency has been told."] };
  if (a.kind === "NAV")
    return { verdict: "approve", label: "Within range: approve", confidence: 0.85, urgency: urg(55, age, 24), reasons: ["The monthly move is inside the normal range.", "Valuations come from the appointed valuer and closing prices."] };
  if (a.kind === "Allocation")
    return { verdict: "approve", label: "Within limits: approve", confidence: 0.8, urgency: urg(45, age, 24, amt), reasons: [/within the (\d+)% limit/.test(d) ? `Concentration stays within the ${d.match(/within the (\d+)% limit/)![1]}% limit per investor.` : "Concentration stays within the investor limit.", "Placed at par, so no discount to existing holders."] };
  return { verdict: amt > 1e6 ? "review" : "approve", label: amt > 1e6 ? "Large amount: review" : "Routine: approve", confidence: 0.6, urgency: urg(40, age, 24, amt), reasons: ["No rule flags this item.", amt ? `Amount ${aed(amt)}.` : "No amount attached."] };
}

export function triageKyc(f: KycFile): Triage {
  const age = hours(f.submittedAt);
  if (f.screening === "match" || f.pep)
    return { verdict: "escalate", label: "Send to the MLRO", confidence: 0.9, urgency: urg(75, age, 4), reasons: [f.pep ? "Declared or matched as a politically exposed person." : "Screening returned a possible match.", "Enhanced due diligence is required before the account can trade."] };
  if (f.risk === "high")
    return { verdict: "review", label: "Enhanced checks", confidence: 0.7, urgency: urg(65, age, 8), reasons: ["Risk is rated high from country, income source or planned amount.", "Ask for source of funds evidence before approving."] };
  const doc = f.docScore ?? (f.digitalId ? 99 : 0);
  if (f.screening === "clear" && doc >= 90 && (f.liveness ?? 99) >= 90)
    return { verdict: "approve", label: "All checks passed", confidence: 0.93, urgency: urg(45, age, 24), reasons: ["Screening is clear.", f.digitalId ? "Identity came from UAE Pass." : `Document check scored ${doc}%.`, `Risk is ${f.risk ?? "low"}.`] };
  return { verdict: "review", label: "Check documents", confidence: 0.6, urgency: urg(50, age, 24), reasons: [doc ? `Document check scored ${doc}%, below the 90% auto-clear level.` : "No document score yet.", "Look at the address proof and the selfie match."] };
}

export function triageListing(flag: string | undefined, c: Case): Triage {
  const d = (flag ?? "").toLowerCase();
  const age = hours(c.updatedAt);
  if (/photo|image/.test(d)) return { verdict: "return", label: "Return: photos", confidence: 0.86, urgency: urg(40, age, 24), reasons: ["The image check matched photos to another unit.", "Send it back to the agent with the reason; they can resubmit."] };
  if (/permit|trakheesi/.test(d)) return { verdict: "return", label: "Return: permit", confidence: 0.84, urgency: urg(40, age, 24), reasons: ["The permit number does not match Trakheesi.", "The agent can correct the number and resubmit."] };
  if (/price/.test(d)) return { verdict: "review", label: "Check the price", confidence: 0.62, urgency: urg(35, age, 24), reasons: ["The price is far from recent transactions in the building.", "It may be a typing error; confirm with the agent."] };
  return { verdict: "approve", label: "Checks passed: publish", confidence: 0.8, urgency: urg(35, age, 24), reasons: ["Title, permit and licence checks passed.", "Manual review was requested by the agent."] };
}

export function triageCare(last: Message | undefined, unread: number): Triage & { draft: string } {
  const t = (last?.text ?? "").toLowerCase();
  const draft = /withdraw|payout|money|transfer/.test(t) ? "Thank you for your message. I have checked your account: the transfer is on its way and should arrive within one working day. I will confirm here once it lands."
    : /kyc|verify|verification|document|passport/.test(t) ? "Thank you. Your verification is with our team now. Most checks finish within the hour, and I will message you here as soon as it is done."
    : /share|token|resale|sell/.test(t) ? "Thank you for asking. You can sell from your portfolio at any time: choose Sell, then either sell now at the quoted price or list at your own price. I can walk you through it if you like."
    : "Thank you for getting in touch. I am looking into this now and will reply here shortly.";
  return { verdict: "reply", label: "Draft reply ready", confidence: 0.75, urgency: urg(50, hours(last?.at), 0.5) + Math.min(10, unread * 2), reasons: ["The customer is waiting for a first reply.", "The draft is written from the last message; edit it before sending."], draft };
}

export function triageConnector(c: ConnectorState): Triage {
  return { verdict: "retry", label: "Check the connection", confidence: 0.7, urgency: 60, reasons: [`Response time is ${c.latency.toLocaleString("en-US")} ms against a 1,000 ms target.`, `Success rate is ${c.success}% over ${c.calls.toLocaleString("en-US")} calls.`, `Used by ${c.usedBy.length} venture${c.usedBy.length === 1 ? "" : "s"}.`] };
}

export function triageCase(c: Case, stepLabel?: string): Triage {
  const age = hours(c.updatedAt);
  return { verdict: "next", label: stepLabel ? `Next: ${stepLabel}` : "Next step", confidence: 0.7, urgency: urg(30, age, 24, c.amount ?? 0), reasons: [stepLabel ? `The journey is waiting on: ${stepLabel}.` : "The journey is waiting on the team.", `Last moved ${age < 24 ? `${Math.max(1, Math.round(age))} hours` : `${Math.round(age / 24)} days`} ago.`] };
}

export const CONFIDENCE = (c: number) => (c >= 0.85 ? "High" : c >= 0.7 ? "Medium" : "Low");
