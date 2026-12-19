/* The tasks each kind of tester is asked to do. A task finishes on its own when the tester reaches the screen or makes
   the change that shows it is done, so testers are never asked to judge their own success. Tasks are written as goals,
   without naming buttons, so the test shows whether the product is clear. */

import type { Data } from "@/os/store";
import { roleByKey } from "@/os/roles";

export interface Snap { leads: number; viewings: number; cases: number; steps: number; orders: number; tickets: number; decided: number; events: number; messages: number; saved: number; kyc: number; offers: number; rates: number; moved: number; halted: number }

export function snap(s: Data): Snap {
  return {
    leads: s.leads.length,
    viewings: s.leads.filter((l) => l.viewingAt).length,
    cases: s.cases.length,
    steps: s.cases.reduce((n, c) => n + c.steps.filter((x) => x.status === "done").length, 0),
    orders: s.orders.length,
    tickets: s.tickets.length,
    decided: s.approvals.filter((a) => a.status !== "pending").length,
    events: s.events.length,
    messages: s.messages.length,
    saved: Object.values(s.saved).reduce((n, v) => n + v.length, 0),
    kyc: s.kyc.filter((k) => k.status === "approved").length,
    offers: s.cases.reduce((n, c) => n + (c.finance?.offers?.length ?? 0), 0),
    rates: Object.keys(s.bankRates ?? {}).length,
    moved: s.leads.filter((l) => l.reassignedFrom).length,
    halted: Object.values(s.paused ?? {}).filter(Boolean).length,
  };
}

export interface Task {
  id: string;
  title: string;
  /** One line of context, as a customer or a colleague would say it. */
  why: string;
  /** Done when one of these screens opens... */
  screens?: string[];
  /** ...or when this change is seen against the moment the task started. */
  when?: (now: Snap, start: Snap) => boolean;
}

export interface Scenario { key: string; title: string; intro: string; tasks: Task[] }

const did = (k: keyof Snap) => (n: Snap, b: Snap) => n[k] > b[k];

const CUSTOMER: Scenario = {
  key: "customer", title: "Amlak app",
  intro: "You live in Dubai and are thinking about your next home and about investing. On the first screen choose Try it with sample data, then step into an existing customer, and use the app as you would on your own phone.",
  tasks: [
    { id: "c1", title: "Find a two-bedroom flat to rent in Dubai Marina, and open one you like.", why: "You want to move within two months.", screens: ["c.property"] },
    { id: "c2", title: "Ask to see that home in person.", why: "You would like to visit this week.", when: (n, b) => n.viewings > b.viewings || n.leads > b.leads || n.messages > b.messages },
    { id: "c3", title: "Pick a home to buy and find out which banks would finance it, and what you would pay each month.", why: "You earn AED 35,000 a month and want to know your budget.", screens: ["c.preapprove", "c.offers", "c.finance"] },
    { id: "c4", title: "Buy a share in a rented home for AED 2,000 or less.", why: "You want to start investing small.", when: did("orders") },
    { id: "c5", title: "Find where your rent income arrives, and look at your Amlak Card.", why: "You want to know where the money goes.", screens: ["c.wallet"] },
  ],
};

const BROKER: Scenario = {
  key: "broker", title: "Broker workspace",
  intro: "You are a property consultant at a Dubai brokerage. Work through your morning as you normally would.",
  tasks: [
    { id: "b1", title: "Find your newest lead and check whether the buyer already has finance in place.", why: "You only call finance-ready buyers first.", screens: ["p.leads"] },
    { id: "b2", title: "Book a viewing for one of your leads.", why: "The buyer asked for Saturday.", screens: ["p.viewings"], when: did("viewings") },
    { id: "b3", title: "Check that one of your listings has a valid advertising permit.", why: "RERA fines listings without one.", screens: ["p.listings"] },
    { id: "b4", title: "Move one of your deals to its next step.", why: "The buyer signed the MOU this morning.", when: did("steps") },
    { id: "b5", title: "See how your team performed this month.", why: "Your manager asked for the numbers.", screens: ["p.performance", "p.team"] },
  ],
};

const AGENCY: Scenario = {
  key: "agency", title: "Brokerage workspace",
  intro: "You run the sales team at a Dubai brokerage. Check on your team before the morning meeting.",
  tasks: [
    { id: "g1", title: "Find the buyer who has waited longest for a reply, and give the lead to another agent.", why: "Buyers who wait more than 15 minutes rarely come back.", when: did("moved") },
    { id: "g2", title: "Choose how new leads should be shared between your agents.", why: "Two agents complained the split is unfair.", screens: ["p.oversight"] },
    { id: "g3", title: "Find any listing that cannot be advertised yet, and why.", why: "RERA fines listings without a permit.", screens: ["p.oversight", "p.listings"] },
    { id: "g4", title: "See which agent closed the most this month.", why: "You announce it at the meeting.", screens: ["p.performance", "p.team"] },
  ],
};

const BANK: Scenario = {
  key: "bank", title: "Bank workspace",
  intro: "You are a home finance officer at a partner bank. Applications reach you from Amlak with the customer's consent.",
  tasks: [
    { id: "k1", title: "Open the application that has waited longest.", why: "Your service level is 48 hours.", screens: ["b.file"] },
    { id: "k2", title: "Check the customer's income and credit information before you decide.", why: "Credit policy needs both.", screens: ["b.file"] },
    { id: "k3", title: "Send the customer an offer.", why: "The file meets your criteria.", when: (n, b) => n.offers > b.offers || n.steps > b.steps },
    { id: "k4", title: "See how much you have lent through Amlak this quarter.", why: "Your head of retail asked.", screens: ["b.book", "b.pools"] },
    { id: "k5", title: "Change your profit rate on one product and see where you now rank for customers.", why: "Your bank wants to appear in customers' top three.", when: did("rates") },
  ],
};

const DEVELOPER: Scenario = {
  key: "developer", title: "Developer workspace",
  intro: "You run sales for a Dubai developer with projects on sale and under construction.",
  tasks: [
    { id: "d1", title: "Find how many units are still unsold in your newest project.", why: "You are planning the next launch.", screens: ["d.projects"] },
    { id: "d2", title: "Check which brokers sold the most this month.", why: "You want to reward them.", screens: ["d.brokers", "d.sales"] },
    { id: "d3", title: "Look at how you could raise funds by selling shares in finished units.", why: "Your CFO asked about it.", screens: ["d.tokenize", "d.finance"] },
  ],
};

const ADMIN: Scenario = {
  key: "admin", title: "Admin panel",
  intro: "You work in the Amlak OS operations team. Keep the platform running safely today.",
  tasks: [
    { id: "a1", title: "Find what is waiting for your approval, and decide one item.", why: "Approvals have a same-day target.", when: did("decided") },
    { id: "a2", title: "Find a customer whose identity check needs a decision.", why: "They cannot invest until it is done.", screens: ["o.kyc"] },
    { id: "a3", title: "See which venture earned the most this month.", why: "The CEO asked this morning.", screens: ["s.group", "o.home", "o.reports"] },
    { id: "a4", title: "Find the limit on how much one investor can put into one property.", why: "A customer asked to invest more.", screens: ["o.rules"] },
    { id: "a5", title: "Stop one automation, or all automated money movement, and then start it again.", why: "Risk asked you to rehearse the kill switch.", when: did("halted") },
  ],
};

const REGULATOR: Scenario = {
  key: "regulator", title: "Supervisory view",
  intro: "You supervise property, virtual asset or finance activity and want to see what the platform reports to you.",
  tasks: [
    { id: "g1", title: "Find the latest transactions recorded on the platform.", why: "You check them each week.", screens: ["g.register", "g.market"] },
    { id: "g2", title: "Check whether every live listing carries a valid permit.", why: "Permit compliance is a standing check.", screens: ["g.permits"] },
    { id: "g3", title: "Open the latest report the platform has filed.", why: "It is due for review.", screens: ["g.reports"] },
  ],
};

const PARTNER: Scenario = {
  key: "partner", title: "Partner workspace",
  intro: "Your company provides a service to customers on Amlak OS. Do the work that reaches you today.",
  tasks: [
    { id: "x1", title: "Find the work waiting for you today.", why: "Each item has a deadline.", screens: ["x.tasks", "x.home", "m.portfolio", "t.home", "n.home", "l.home", "e.accounts", "i.register", "f.nav"] },
    { id: "x2", title: "Complete one item of work.", why: "The customer is waiting.", when: (n, b) => n.steps > b.steps || n.decided > b.decided || n.events > b.events },
    { id: "x3", title: "Find what Amlak has paid you, or owes you.", why: "Finance wants to reconcile.", screens: ["x.statements", "m.distributions", "m.collections"] },
  ],
};

/** The scenario for a tester's role. */
export function scenarioFor(roleKey: string): Scenario {
  const r = roleByKey(roleKey);
  if (r.group === "customers") return CUSTOMER;
  if (roleKey === "agency") return AGENCY;
  if (roleKey === "agent") return BROKER;
  if (roleKey === "bank") return BANK;
  if (roleKey === "developer") return DEVELOPER;
  if (r.group === "amlak") return ADMIN;
  if (r.group === "government") return REGULATOR;
  return PARTNER;
}

export const ALL_SCENARIOS = [CUSTOMER, BROKER, AGENCY, BANK, DEVELOPER, ADMIN, REGULATOR, PARTNER];

/** The System Usability Scale, asked once at the end. Scored 0 to 100 in the Testing lab. */
export const SUS = [
  "I think that I would like to use this often.",
  "I found it unnecessarily complex.",
  "I thought it was easy to use.",
  "I think I would need help from a technical person to use it.",
  "I found the various functions well integrated.",
  "I thought there was too much inconsistency.",
  "I would imagine most people would learn to use it very quickly.",
  "I found it very cumbersome to use.",
  "I felt very confident using it.",
  "I needed to learn a lot of things before I could get going.",
];
export const susScore = (a: number[]) => a.length === 10 ? Math.round(a.reduce((n, v, i) => n + (i % 2 === 0 ? v - 1 : 5 - v), 0) * 2.5) : NaN;
