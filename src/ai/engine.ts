import { useOS } from "@/os/store";
import { COMMUNITIES } from "@/os/seed/properties";
import { JOURNEYS } from "@/os/journeys";

/* Amlak AI: answers questions from the platform's own data. It reads the question for intent and figures
   (beds, budget, area, salary, a token symbol), queries the live store, and replies with text, cards and next
   steps. When a model endpoint is set in config.js (AMLAK_AI_URL) the same context is sent there instead. */

export type Card =
  | { kind: "listing"; propertyId: string; listingId: string }
  | { kind: "token"; id: string }
  | { kind: "fund"; id: string }
  | { kind: "stat"; label: string; value: string; sub?: string };
export type Answer = { text: string; cards?: Card[]; chips?: string[]; actions?: { label: string; to: [string, string?]; query?: Record<string, string> }[] };

const aed = (n: number) => (n >= 1e6 ? `AED ${(n / 1e6).toFixed(2).replace(/\.?0+$/, "")}M` : `AED ${Math.round(n).toLocaleString("en-US")}`);
const has = (q: string, ...w: string[]) => w.some((x) => q.includes(x));
const ALIASES: Record<string, string> = { marina: "Dubai Marina", downtown: "Downtown Dubai", jvc: "Jumeirah Village Circle", palm: "Palm Jumeirah", "business bay": "Business Bay", jlt: "Jumeirah Lake Towers", "dubai hills": "Dubai Hills Estate", "creek": "Dubai Creek Harbour", ranches: "Arabian Ranches", "city walk": "City Walk", furjan: "Al Furjan", "town square": "Town Square", saadiyat: "Saadiyat Island", sobha: "Sobha Hartland", "damac hills": "DAMAC Hills", mbr: "Mohammed Bin Rashid City" };

function money(q: string): number | undefined {
  const m = q.match(/(\d+(?:[.,]\d+)?)\s*(m|mn|million|k|thousand)?\b/);
  if (!m) return;
  let n = Number(m[1].replace(",", ""));
  const u = m[2];
  if (u && u.startsWith("m")) n *= 1e6; else if (u && (u === "k" || u === "thousand")) n *= 1e3;
  return n;
}

export function answer(question: string, personId: string): Answer {
  const st = useOS.getState();
  const q = question.toLowerCase().trim();
  const me = st.people.find((p) => p.id === personId);
  const first = me?.name.split(" ")[0] ?? "there";

  if (!q || /^(hi|hello|hey|salam|marhaba|good (morning|evening|afternoon))\b/.test(q)) {
    return { text: `Hi ${first}. I can find homes, explain Property Share and the Vaults, and tell you how your money is doing. What would you like to do?`, chips: ["2 bed in Dubai Marina under 3.5M", "How does Property Share work?", "Which token pays the most?", "How is my portfolio doing?"] };
  }

  // Affordability
  if (has(q, "afford", "borrow", "salary", "income", "how much can", "mortgage", "home finance")) {
    const n = money(q);
    if (!n) return { text: "Tell me your monthly salary and I'll work out the finance you could get and the price range that fits.", chips: ["AED 25,000 a month", "AED 40,000 a month", "AED 60,000 a month"] };
    const monthlyIncome = /year|annual|yearly|pa\b/.test(q) ? n / 12 : n;
    const cap = monthlyIncome * 0.5, r = 0.0429 / 12, N = 25 * 12;
    const principal = cap * (1 - Math.pow(1 + r, -N)) / r;
    if (me?.residency === "overseas") return { text: "Home finance through Amlak is for UAE residents, under the Central Bank's rules. From abroad you can buy with your own funds, invest in property tokens from AED 500, or apply once you hold a UAE residency visa.", actions: [{ label: "Invest in tokens", to: ["c.invest"] }, { label: "Homes for sale", to: ["c.explore"] }] };
    const ltv = 0.75;
    const price = Math.min(principal / ltv, principal + monthlyIncome * 40);
    return {
      text: `On ${aed(monthlyIncome)} a month, the Central Bank's 50% debt burden limit allows payments up to ${aed(cap)} a month. At a profit rate around 4.29% over 25 years, that supports finance of about ${aed(principal)}. With ${Math.round((1 - ltv) * 100)}% down, homes up to about ${aed(price)} fit, before fees of roughly 7% for transfer and registration. Banks decide on your full file, so treat this as a guide.`,
      cards: [{ kind: "stat", label: "Monthly payment cap", value: aed(cap), sub: "50% of income" }, { kind: "stat", label: "Finance", value: aed(principal), sub: "25 years, about 4.29%" }, { kind: "stat", label: "Price range", value: `Up to ${aed(price)}`, sub: `${Math.round(ltv * 100)}% financed` }],
      actions: [{ label: "Get pre-approved", to: ["c.preapprove"] }, { label: "Homes in this range", to: ["c.explore"] }],
      chips: [`Homes under ${aed(price).replace("AED ", "")}`, "What fees do I pay when I buy?"],
    };
  }

  // Portfolio
  if (has(q, "portfolio", "my investments", "holdings", "how is my", "how are my", "my tokens", "worth")) {
    const hs = st.holdings.filter((h) => h.personId === personId && h.units > 0).map((h) => {
      const t = st.tokens.find((x) => x.id === h.assetId), f = st.funds.find((x) => x.id === h.assetId);
      const price = t ? t.lastPrice : f?.nav ?? 0;
      return { name: t?.symbol ?? f?.short ?? h.assetId, value: h.units * price, gain: h.units * price - h.cost, id: h.assetId, kind: t ? "token" : "fund" };
    }).sort((a, b) => b.value - a.value);
    if (!hs.length) return { text: "You don't hold any tokens or funds yet. You can start from AED 500 in a rented Dubai home.", actions: [{ label: "See open offers", to: ["c.invest"] }, { label: "How it works, step by step", to: ["c.learn", "share"] }] };
    const total = hs.reduce((a, x) => a + x.value, 0), gain = hs.reduce((a, x) => a + x.gain, 0);
    const cash = st.wallets[personId] ?? 0;
    return {
      text: `Your investments are worth ${aed(total)}, ${gain >= 0 ? "up" : "down"} ${aed(Math.abs(gain))} on what you paid. ${hs[0].name} is your largest holding at ${aed(hs[0].value)}. You also have ${aed(cash)} in your wallet ready to invest.`,
      cards: hs.slice(0, 3).map((h) => (h.kind === "token" ? { kind: "token", id: h.id } : { kind: "fund", id: h.id }) as Card),
      actions: [{ label: "Open portfolio", to: ["c.portfolio"] }],
      chips: ["When is my next payout?", "Which token pays the most?"],
    };
  }

  // Next payout
  if (has(q, "payout", "distribution", "dividend", "next payment")) {
    const mine = st.holdings.filter((h) => h.personId === personId && h.units > 0 && st.tokens.some((t) => t.id === h.assetId && t.status === "Live"));
    if (!mine.length) return { text: "Rent is paid to token holders on the 5th of each month, for everyone on the register on the 28th. You don't hold a live token yet.", actions: [{ label: "Explore tokens", to: ["c.invest"] }] };
    const est = mine.reduce((a, h) => { const t = st.tokens.find((x) => x.id === h.assetId)!; const last = t.distributions[t.distributions.length - 1]; return a + h.units * (last?.perToken ?? 0); }, 0);
    return { text: `Your next rent payout is on the 5th, for holders on the register on the 28th. Based on last month, expect about ${aed(est)} across ${mine.length} ${mine.length > 1 ? "tokens" : "token"}, after service charge, management and the reserve.`, actions: [{ label: "See statement", to: ["c.wallet"] }] };
  }

  // Best yield / token info
  const sym = st.tokens.find((t) => new RegExp(`\\b${t.symbol.toLowerCase()}\\b`).test(q));
  if (sym) {
    const p = st.properties.find((x) => x.id === sym.propertyId);
    const prev = sym.history[sym.history.length - 2] ?? sym.lastPrice;
    return {
      text: `${sym.symbol} is ${p?.building} in ${p?.community}. ${sym.status === "Offer open" ? `The offer is ${Math.round((sym.sold / sym.supply) * 100)}% subscribed at AED ${sym.price} a token.` : `It last traded at AED ${sym.lastPrice.toFixed(2)}, ${sym.lastPrice >= prev ? "up" : "down"} ${Math.abs((sym.lastPrice / prev - 1) * 100).toFixed(2)}% on the month.`} The net yield after every cost is ${sym.netYield}%, with ${sym.investors.toLocaleString("en-US")} holders. Rent is collected by Kaizen and paid monthly.`,
      cards: [{ kind: "token", id: sym.id }],
      actions: [{ label: sym.status === "Offer open" ? "Invest" : "Buy or sell", to: ["c.asset", sym.id] }],
    };
  }
  if (has(q, "yield", "pays the most", "best token", "highest return", "best investment", "income")) {
    const list = st.tokens.filter((t) => t.status === "Live" || t.status === "Offer open").sort((a, b) => b.netYield - a.netYield).slice(0, 3);
    return {
      text: `Ranked by net yield after every cost: ${list.map((t) => `${t.symbol} ${t.netYield}%`).join(", ")}. Yield is rent paid out; the price can also move up or down, and past payouts don't guarantee future ones.`,
      cards: list.map((t) => ({ kind: "token", id: t.id }) as Card),
      chips: list.map((t) => `Tell me about ${t.symbol}`),
    };
  }

  // Fund
  if (has(q, "fund", "nav")) {
    const f = st.funds[0];
    return { text: `${f.name} invests in ${f.strategy.toLowerCase()}. NAV is AED ${f.nav.toFixed(4)}, ${f.ytd}% this year, dealing ${f.dealing.toLowerCase()}, from AED ${f.minInvest.toLocaleString("en-US")}. Apex Group administers it and its Sharia board approves every holding.`, cards: st.funds.slice(0, 2).map((x) => ({ kind: "fund", id: x.id }) as Card), actions: [{ label: "Open the fund", to: ["c.fund", f.id] }] };
  }

  // Wallet
  if (has(q, "balance", "wallet", "cash", "how much money")) {
    const cash = st.wallets[personId] ?? 0;
    const fx = st.fx[personId] ?? {};
    const other = Object.entries(fx).filter(([, v]) => (v ?? 0) > 0).map(([c, v]) => `${c} ${(v ?? 0).toLocaleString("en-US")}`).join(" and ");
    return { text: `You have ${aed(cash)} in your dirham account${other ? `, plus ${other}` : ""}. Money added by Aani or card arrives at once; transfers from abroad take about a business day.`, actions: [{ label: "Add money", to: ["c.wallet"], query: { add: "1" } }] };
  }

  // Verification
  if (has(q, "kyc", "verif", "verified", "my account status")) {
    const k = st.kyc.find((x) => x.personId === personId);
    const s = !k ? (me?.kyc === "verified" ? "verified" : "not started") : k.status;
    return { text: s === "verified" || s === "approved" ? "Your account is verified. You can add money, invest and apply for finance." : s === "draft" || s === "not started" ? "Your verification isn't finished. It takes about five minutes with UAE Pass or your passport." : s === "info" ? "Our compliance team asked for one more document. You'll find the request in your verification screen." : "Your file is with our compliance team. Most decisions come within a few hours.", actions: [{ label: "Open verification", to: [s === "draft" || s === "not started" ? "c.onboarding" : "c.kyc"] }] };
  }

  // Fees and process
  if (has(q, "fee", "cost", "charges", "commission")) {
    return { text: "Buying a home: 4% DLD transfer fee, a trustee fee, and the agent's 2% if one is used; with finance, a 0.25% mortgage registration fee and the bank's arrangement fee. Tokens: 2% when you subscribe to an offer, 1% when you trade on the resale market, nothing to hold them. Funds: the management fee is taken inside the NAV. Every fee is shown before you confirm.", chips: ["How does Property Share work?", "Which token pays the most?"] };
  }
  if (has(q, "tokeniz", "how does it work", "what is a token", "how do tokens", "property share", "how do shares")) {
    return { text: "Property Share splits one rented home into shares. The title is checked with the Dubai Land Department and your shares sit on a register in your name, kept by a licensed issuer. You buy from AED 500 and receive your part of the rent each month. To sell, you can sell now at the price a licensed liquidity provider quotes, or list your shares at your own price for other owners to buy. Values can go down as well as up, and shares do not give residency or a visa.", actions: [{ label: "See open offers", to: ["c.invest"] }] };
  }

  // Rent
  if (has(q, "rent") && has(q, "pay", "my", "due", "next")) {
    const ten = st.tenancies.find((t) => t.tenantId === personId);
    const rc = st.cases.find((c) => c.journey === "rent" && c.status === "active" && c.parties.customer === personId);
    if (!ten && rc) {
      const step = rc.steps.find((x) => x.status === "active");
      const p = st.properties.find((x) => x.id === rc.propertyId);
      const plan = String(rc.data?.plan ?? "Monthly");
      return { text: `Your rental at ${p?.building ?? rc.title} is in progress. ${rc.amount ? `Rent is ${aed(rc.amount / 12)} a month on the ${plan.toLowerCase()} plan, ` : ""}and the first payment is due when the tenancy starts. Next: ${(JOURNEYS.rent.steps.find((x) => x.key === step?.key)?.label ?? "Signs the tenancy contract").toLowerCase()}.`, actions: [{ label: "Open the rental", to: ["c.deal", rc.id] }] };
    }
    if (!ten) return { text: "You don't have a tenancy on Amlak yet. When you rent through Amlak you can pay monthly from your wallet instead of cheques.", actions: [{ label: "Homes to rent", to: ["c.explore"] }] };
    return { text: `Your rent is ${aed(ten.rent / 12)} a month on the ${ten.plan.toLowerCase()} plan. You've paid ${aed(ten.paid)} so far this tenancy. Payments go out from your wallet on the due date, and the landlord is paid on time either way.`, actions: [{ label: "My home", to: ["c.rent"] }] };
  }

  // Home search
  const bedM = q.match(/(\d)\s*(-|\s)?\s*(bed|br|bedroom)/);
  const studio = has(q, "studio");
  const area = Object.keys(COMMUNITIES).find((c) => q.includes(c.toLowerCase())) ?? Object.entries(ALIASES).find(([k]) => q.includes(k))?.[1];
  const type = ["villa", "townhouse", "penthouse", "apartment", "office"].find((t) => q.includes(t));
  const rent = has(q, "rent", "lease", "a year", "yearly");
  const budget = has(q, "under", "below", "less than", "max", "budget", "up to", "aed", "million", "m ") ? money(q) : undefined;
  if (bedM || studio || area || type || has(q, "find", "show", "search", "looking for", "home", "flat", "apartment", "buy")) {
    const rows = st.listings.filter((l) => l.status === "live" && l.purpose === (rent ? "rent" : "sale")).map((l) => ({ l, p: st.properties.find((x) => x.id === l.propertyId)! })).filter(({ l, p }) =>
      p && (!bedM || p.beds === Number(bedM[1])) && (!studio || p.beds === 0) && (!area || p.community === area) && (!type || p.type.toLowerCase() === type) && (!budget || l.price <= budget * (rent && budget < 1e5 ? 12 : 1)));
    const sorted = rows.sort((a, b) => a.l.price - b.l.price);
    const desc = [bedM ? `${bedM[1]} bed` : studio ? "studio" : "", type ?? "", area ? `in ${area}` : "", budget ? `under ${aed(budget)}` : ""].filter(Boolean).join(" ");
    if (!sorted.length) return { text: `I couldn't find a live ${rent ? "rental" : "sale"} listing ${desc || "that matches"} right now. Loosen one condition, or save the search and I'll tell you when one comes on.`, chips: [area ? `Homes in ${area}` : "2 bed in Dubai Marina", budget ? `Under ${aed(budget * 1.2)}` : "Villas under 6M"] };
    return {
      text: `${sorted.length} ${sorted.length === 1 ? "home" : "homes"} ${desc || "match"}, from ${aed(sorted[0].l.price)}${rent ? " a year" : ""}. Each has a valid permit and a checked title. Here ${sorted.length > 4 ? "are the four best priced" : sorted.length > 1 ? "they are" : "it is"}:`,
      cards: sorted.slice(0, 4).map(({ l, p }) => ({ kind: "listing", propertyId: p.id, listingId: l.id }) as Card),
      actions: [{ label: "See all in search", to: ["c.explore"] }],
      chips: rent ? ["Can I pay rent monthly?"] : ["How does Property Share work?", "What fees do I pay when I buy?"],
    };
  }

  return { text: "I can help with homes, Property Share, the Vaults, your wallet and your verification. Try one of these, or ask in your own words.", chips: ["3 bed villa in Arabian Ranches", "How does Property Share work?", "Tell me about MG1", "How do tokens work?"] };
}

/* ------------------------------------------------- Team copilot ------------------------------------------------- */

export function answerTeam(question: string): Answer {
  const st = useOS.getState();
  const q = question.toLowerCase();
  if (has(q, "approval", "approve", "waiting", "pending")) {
    const p = st.approvals.filter((a) => a.status === "pending");
    const byBiz = p.reduce<Record<string, number>>((a, x) => ({ ...a, [x.business]: (a[x.business] ?? 0) + 1 }), {});
    return { text: `${p.length} approvals are waiting: ${Object.entries(byBiz).map(([k, v]) => `${v} ${k}`).join(", ")}. The oldest is "${p[p.length - 1]?.title}". Payouts and token terms need a second person.`, actions: [{ label: "Open approvals", to: ["o.approvals"] }] };
  }
  if (has(q, "kyc", "verification", "applicant", "onboarding")) {
    const w = st.kyc.filter((k) => k.status === "submitted" || k.status === "review");
    const high = w.filter((k) => k.risk === "high");
    return { text: `${w.length} files are waiting for a decision${high.length ? `, ${high.length} high risk` : ""}. ${high[0] ? `${st.people.find((p) => p.id === high[0].personId)?.name} has a possible PEP match and should go to the MLRO.` : "None needs escalation."} Low-risk files with every check passed clear by rules.`, actions: [{ label: "Open the queue", to: ["o.kyc"] }] };
  }
  if (has(q, "offer", "closing", "subscribed", "tokeniz")) {
    const o = st.tokens.filter((t) => t.status === "Offer open");
    return { text: o.map((t) => `${t.symbol} is ${Math.round((t.sold / t.supply) * 100)}% subscribed with ${t.investors} investors${t.closesAt ? `, closing ${new Date(t.closesAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}.`).join(" ") || "No offers are open.", cards: o.map((t) => ({ kind: "token", id: t.id }) as Card), actions: [{ label: "Tokenization", to: ["o.tokenization"] }] };
  }
  if (has(q, "integration", "degraded", "down", "outage", "connector")) {
    return { text: "Mollak is degraded since 06:40: responses are slow, calls retry with backoff and NOC requests are queued. Every other connection is healthy.", actions: [{ label: "Integrations", to: ["o.partners"] }] };
  }
  if (has(q, "market", "spread", "liquidity", "trading")) {
    const live = st.tokens.filter((t) => t.status === "Live");
    const open = st.orders.filter((o) => o.venue === "secondary" && o.status === "open");
    return { text: `${live.length} tokens are trading${st.market.halted.length ? `, ${st.market.halted.length} halted` : ", none halted"}. ${open.length} customer orders rest in the book. The liquidity provider is quoting the agreed spread on every token.`, actions: [{ label: "Markets", to: ["o.liquidity"] }] };
  }
  if (has(q, "report", "vara", "return", "board")) {
    return { text: "The VARA monthly return is due on the 10th and the CBUAE financing return at quarter end. Both are built from live data; download them from Reports.", actions: [{ label: "Reports", to: ["o.reports"] }] };
  }
  if (has(q, "care", "message", "customer", "inbox")) {
    const unread = st.messages.filter((m) => m.chatId.startsWith("ch_care_") && m.from !== "p_care" && !m.readBy.includes("p_care")).length;
    return { text: `${unread} customer messages in Amlak Care are unread.`, actions: [{ label: "Amlak Care", to: ["o.care"] }] };
  }
  return { text: "Ask me about approvals, the verification queue, open offers, markets, integrations, reports or the Care inbox.", chips: ["What is waiting for approval?", "How is the KYC queue?", "Which offers are closing?", "Any integration issues?"] };
}

/** Use a model endpoint when one is configured; otherwise answer here. */
export async function ask(question: string, personId: string, mode: "app" | "team" = "app"): Promise<Answer> {
  const url = (window as unknown as { AMLAK_AI_URL?: string }).AMLAK_AI_URL;
  const local = mode === "team" ? answerTeam(question) : answer(question, personId);
  if (!url) return local;
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ question, mode, context: local.text }) });
    const j = (await r.json()) as { text?: string };
    return j.text ? { ...local, text: j.text } : local;
  } catch { return local; }
}

/** Replies suggested from the last message received, shown above the keyboard. */
export function smartReplies(last: string | undefined, support: boolean): [string, string][] {
  const q = (last ?? "").toLowerCase();
  if (has(q, "viewing", "show it", "slot", "saturday", "thursday", "tomorrow")) return [["Saturday works", "Saturday at 11am works for me."], ["Video viewing", "Could we do a video viewing first?"], ["Other times", "Do you have anything on a weekday evening?"]];
  if (has(q, "offer", "price", "owner", "negotiat")) return [["Make an offer", "I'd like to offer AED 3.2M, subject to finance."], ["Best price", "What's the lowest the owner would accept?"], ["Service charge", "What is the service charge per year?"]];
  if (has(q, "document", "upload", "statement", "proof")) return [["Uploading now", "Uploading it now, thank you."], ["Which document?", "Which document works best?"], ["Done", "Done, I've uploaded it."]];
  if (has(q, "payout", "distribution", "rent", "paid")) return [["Thanks 👍", "Thanks, that's clear 👍"], ["How much?", "How much should I expect this month?"], ["Statement", "Where can I see the statement?"]];
  if (has(q, "verified", "approved", "welcome")) return [["Add money", "Great, how do I add money?"], ["Invest", "Which offers are open right now?"], ["Thank you 🙏", "Thank you 🙏"]];
  return support ? [["Deposit times", "How long does a deposit take?"], ["Fees", "What fees do you charge?"], ["Verification", "Where is my verification?"]] : [["Viewing", "Can I view it this Saturday?"], ["Offer", "Would the owner consider an offer?"], ["Floor plan", "Could you send the floor plan?"]];
}
