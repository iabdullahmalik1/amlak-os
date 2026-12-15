/* Amlak AI insights for the app and the CRM. Each one is worked out from data on the platform, and says what it
   is based on, so a person can check it. None of them acts on its own. */
import type { Case, Listing, Property, TokenAsset } from "@/os/types";
import type { Activity, Deal, Task } from "@/os/crm";
import { JOURNEYS } from "@/os/journeys";
import { activeStep, useOS } from "@/os/store";
const useOSState = () => useOS.getState();

const pct = (n: number) => `${Math.abs(n).toFixed(Math.abs(n) < 10 ? 1 : 0)}%`;
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 864e5));

export interface Line { icon: string; text: string; tone?: "good" | "note" }

/** Price per square foot against similar live listings: same community first, then the same bedroom count city-wide. */
export function propertyInsight(p: Property, l: Listing | undefined, properties: Property[], listings: Listing[]) {
  const purpose = l?.purpose ?? "sale";
  const price = l?.price ?? p.value;
  const psf = price / p.area;
  const live = listings.filter((x) => x.purpose === purpose && (x.status === "live" || x.status === "offer") && x.propertyId !== p.id);
  const withP = live.map((x) => ({ x, q: properties.find((y) => y.id === x.propertyId) })).filter((r): r is { x: Listing; q: Property } => !!r.q && r.q.area > 0);
  let peers = withP.filter((r) => r.q.community === p.community && Math.abs(r.q.beds - p.beds) <= 1);
  let scope = p.community;
  if (peers.length < 3) { peers = withP.filter((r) => r.q.beds === p.beds); scope = `Dubai, ${p.beds ? `${p.beds} bed` : "studio"}`; }
  const lines: Line[] = [];
  if (peers.length >= 2) {
    const m = median(peers.map((r) => r.x.price / r.q.area));
    const d = ((psf - m) / m) * 100;
    lines.push({ icon: "scale", tone: d <= 2 ? "good" : "note", text: Math.abs(d) < 2 ? `Priced in line with ${peers.length} similar homes listed in ${scope}.` : `Priced ${pct(d)} ${d < 0 ? "below" : "above"} the median of ${peers.length} similar homes listed in ${scope}, per square foot.` });
  }
  if (l?.checks.title && l.checks.permit) lines.push({ icon: "badge-check", tone: "good", text: "Title and advertising permit checked with the Dubai Land Department." });
  else if (l) lines.push({ icon: "triangle-alert", tone: "note", text: "Some checks are still running. Wait for the verified badge before paying anything." });
  const age = l ? daysSince(l.createdAt) : 0;
  if (l && age >= 45) lines.push({ icon: "clock", tone: "note", text: `Listed ${age} days ago. Longer listings can leave room to negotiate.` });
  else if (l && l.saves > 20) lines.push({ icon: "heart", text: `Saved by ${l.saves} people, so viewings may fill quickly.` });
  const questions = purpose === "sale"
    ? [p.status === "Off-plan" ? "What is the payment plan to handover?" : "What is the service charge per square foot?", "Is the home tenanted, and until when?", "When can I view it?"]
    : ["How many cheques does the landlord accept?", "Is chiller included in the rent?", "When can I move in?"];
  return { lines, questions };
}

/** What has happened in a deal, what is next and who acts, in two sentences. */
export function dealSummary(c: Case, me: string) {
  const def = JOURNEYS[c.journey];
  const done = c.steps.filter((s) => s.status === "done").length;
  const st = activeStep(c);
  const mine = !!st && (st.def.actor === "customer" || c.parties[st.def.actor as keyof typeof c.parties] === me);
  const summary = c.status === "done" ? `${def.name} complete: all ${c.steps.length} steps are done.` : `${done} of ${c.steps.length} steps done. Last update ${daysSince(c.updatedAt) === 0 ? "today" : `${daysSince(c.updatedAt)} days ago`}.`;
  const after = st ? def.steps[st.index + 1] : undefined;
  const who = (a: string) => (a === "customer" ? "you" : a === "agent" ? "the agent" : a === "bank" ? "the bank" : a === "trustee" ? "the trustee" : a === "landlord" ? "the owner" : `the ${a}`);
  const next = !st ? "Nothing is waiting." : mine ? (after ? `After your step: ${after.label.toLowerCase()}, by ${who(after.actor)}.` : "Your step is the last one.") : `Waiting on ${who(st.def.actor)}: ${st.def.label.toLowerCase()}.`;
  return { summary, next, mine, step: st?.def };
}

/** Monthly rent from an amount invested, at the token's current net yield. */
export function shareIncome(t: TokenAsset, amount: number) {
  const units = Math.floor(amount / t.price);
  const yearly = units * t.price * (t.netYield / 100);
  return { units, monthly: yearly / 12, yearly };
}

/** The next best action on a CRM deal, from its stage, age and recent activity. */
export function nextBestAction(d: Deal, acts: Activity[], tasks: Task[]) {
  const days = daysSince(d.updatedAt);
  const last = acts[0];
  const open = tasks.filter((t) => !t.done);
  if (d.stage === "won" || d.stage === "lost") return { title: "No action needed", why: d.stage === "won" ? "The deal is won. A thank-you note keeps the relationship warm." : "The deal is closed.", kind: "email" as const, task: d.stage === "won" ? "Send a thank-you note" : undefined };
  if (days >= 14) return { title: "Re-engage today", why: `No movement for ${days} days. A short WhatsApp check-in usually restarts a stalled deal.`, kind: "follow-up" as const, task: "Check in on WhatsApp" };
  if (last?.kind === "call" && /no answer|voicemail|did not pick up/i.test(`${last.text} ${last.outcome ?? ""}`)) return { title: "Send a WhatsApp message", why: "The last call went to voicemail. A short written message gives the person an easy way to reply.", kind: "follow-up" as const, task: "Send a WhatsApp follow-up" };
  if (last?.kind === "email" && Date.now() - new Date(last.at).getTime() > 2 * 864e5) return { title: "Call instead of email", why: "The last email was two or more days ago with no reply logged.", kind: "call" as const, task: "Call to follow up on the last email" };
  switch (d.stage) {
    case "new": return { title: "Call within the hour", why: "New enquiries are best answered the same day, while the person is still looking.", kind: "call" as const, task: "First call" };
    case "qualified": return { title: "Book a viewing", why: "The budget and need are known. A viewing is the next step.", kind: "meeting" as const, task: "Book a viewing" };
    case "meeting": return { title: "Send the proposal", why: "The viewing or meeting has happened. Send terms while interest is fresh.", kind: "email" as const, task: "Send the proposal and fee summary" };
    case "proposal": return { title: days >= 5 ? "Follow up on the proposal" : "Wait, then follow up", why: days >= 5 ? `The proposal has been out for ${days} days.` : "The proposal went out recently. Follow up in a few days.", kind: "follow-up" as const, task: "Follow up on the proposal" };
    case "closing": return { title: "Confirm documents and date", why: open.length ? `${open.length} open task${open.length === 1 ? "" : "s"} on this deal.` : "Check the documents checklist and the transfer date.", kind: "document" as const, task: "Confirm the documents checklist" };
    default: return { title: "Review the deal", why: "No rule matched.", kind: "follow-up" as const, task: undefined };
  }
}

/** Up to three things worth knowing today, for the top of Home. Built from the person's holdings, offers and saved homes. */
export function homeBrief(personId: string) {
  const s = useOSState();
  const out: (Line & { to: [string, string?, Record<string, string>?] })[] = [];
  const mine = s.holdings.filter((h) => h.personId === personId && h.kind === "token" && h.units > 0);
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const paid = mine.reduce((a, h) => { const t = s.tokens.find((x) => x.id === h.assetId); const d = t?.distributions.filter((x) => new Date(x.date) >= month) ?? []; return a + d.reduce((b, x) => b + x.perToken * h.units, 0); }, 0);
  if (paid > 0) out.push({ icon: "wallet", tone: "good", text: `Your shares paid AED ${paid.toFixed(2)} in rent this month.`, to: ["c.wallet"] });
  else if (mine.length) {
    const est = mine.reduce((a, h) => { const t = s.tokens.find((x) => x.id === h.assetId); return a + (t ? (h.units * t.price * t.netYield) / 100 / 12 : 0); }, 0);
    if (est > 0) out.push({ icon: "wallet", tone: "good", text: `About AED ${est.toFixed(2)} in rent is due from your shares this month.`, to: ["c.wallet"] });
  }
  const closing = s.tokens.filter((t) => t.status === "Offer open" && t.closesAt && new Date(t.closesAt).getTime() - Date.now() < 7 * 864e5 && new Date(t.closesAt).getTime() > Date.now()).sort((a, b) => (a.closesAt ?? "").localeCompare(b.closesAt ?? ""))[0];
  if (closing) {
    const p = s.properties.find((x) => x.id === closing.propertyId);
    const d = Math.max(1, Math.ceil((new Date(closing.closesAt!).getTime() - Date.now()) / 864e5));
    out.push({ icon: "timer", tone: "note", text: `The ${p?.building ?? closing.name} offer closes in ${d} day${d === 1 ? "" : "s"}, ${Math.round((closing.sold / closing.supply) * 100)}% taken.`, to: ["c.asset", closing.id] });
  }
  // Owners: a vacant home, with the median rent of similar homes listed for rent in the same community.
  const owned = s.properties.filter((p) => p.ownerId === personId);
  const vacant = owned.filter((p) => !s.tenancies.some((t) => t.propertyId === p.id && t.status !== "ended"));
  if (vacant.length) {
    const v = vacant[0];
    const comps = s.listings.filter((l) => l.purpose === "rent" && l.status === "live").map((l) => ({ l, q: s.properties.find((x) => x.id === l.propertyId) })).filter((r) => r.q && r.q.community === v.community && Math.abs(r.q.beds - v.beds) <= 1 && r.q.area > 0);
    const rent = comps.length >= 2 ? Math.round((median(comps.map((r) => r.l.price / r.q!.area)) * v.area) / 1000) * 1000 : 0;
    out.push({ icon: "key-round", tone: "note", text: vacant.length > 1 ? `${vacant.length} of your homes are vacant${rent ? `. Similar homes to ${v.building} are listed at about AED ${rent.toLocaleString("en-US")} a year` : ""}.` : `${v.building} is vacant${rent ? `. Similar homes nearby are listed at about AED ${rent.toLocaleString("en-US")} a year` : ". Listing it for rent takes a few minutes"}.`, to: ["c.ownprop", v.id] });
  }
  const renewing = s.tenancies.filter((t) => t.landlordId === personId && t.status !== "ended" && new Date(t.end).getTime() - Date.now() < 75 * 864e5 && new Date(t.end).getTime() > Date.now())[0];
  if (renewing) {
    const p = s.properties.find((x) => x.id === renewing.propertyId);
    out.push({ icon: "calendar", text: `The tenancy at ${p?.building ?? "one of your homes"} ends in ${Math.ceil((new Date(renewing.end).getTime() - Date.now()) / 864e5)} days. Offer the renewal now to avoid a vacant month.`, to: ["c.ownprop", renewing.propertyId] });
  }
  const saved = (s.saved[personId] ?? []).map((id) => s.listings.find((l) => l.id === id)).filter((l): l is Listing => !!l && l.status === "live");
  const deal = saved.map((l) => ({ l, p: s.properties.find((x) => x.id === l.propertyId) })).filter((x) => x.p && x.l.purpose === "sale").map((x) => ({ ...x, d: ((x.l.price - x.p!.value) / x.p!.value) * 100 })).sort((a, b) => a.d - b.d)[0];
  if (deal && deal.d < -1) out.push({ icon: "tag", text: `${deal.p!.building}, one of your saved homes, is ${pct(deal.d)} under the Amlak estimate.`, to: ["c.property", deal.p!.id] });
  return out.slice(0, 3);
}
