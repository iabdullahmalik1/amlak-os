import type { ID, ISODate } from "./types";

/* The social layer of the Amlak app: posts in the community feed, stories at the top of home, and reels of
   homes and offers. Posts and their reactions are shared data and sync across tabs; stories and reels are
   content published by Amlak and its partners. */

export interface Post {
  id: ID;
  by: ID;
  at: ISODate;
  text: string;
  /** A home, a token or a fund the post is about. */
  ref?: { kind: "property" | "token" | "fund"; id: ID };
  media?: string;
  likes: ID[];
  comments: { id: ID; by: ID; text: string; at: ISODate }[];
  shares: number;
  tag?: "Market" | "New launch" | "Income" | "Question" | "Guide";
}

export interface Story { id: string; by: string; name: string; logo?: string; avatar?: string; title: string; text: string; media: string; video?: boolean; cta?: [string, string, string?] }

export interface Reel { id: string; video: string; poster: string; title: string; sub: string; price: string; kind: "sale" | "rent" | "token"; target: [string, string]; by: ID }

const ago = (h: number) => new Date(Date.now() - h * 3600e3).toISOString();

export const POSTS: Post[] = [
  { id: "po1", by: "p_hassan", at: ago(1.2), tag: "New launch", text: "Sobha Creek Vistas is 74% subscribed with 8 days left. Rent from the unit is already contracted with Kaizen, so holders are paid from the first month after closing.", ref: { kind: "token", id: "t5" }, likes: ["p_omars", "p_noura", "p_james"], comments: [{ id: "cm1", by: "p_omars", text: "Is the 5.1% net of the service charge?", at: ago(1) }, { id: "cm2", by: "p_hassan", text: "Yes. Service charge, management and the reserve are taken before the yield is shown.", at: ago(0.9) }], shares: 12 },
  { id: "po2", by: "p_zainab", at: ago(3.5), tag: "Market", text: "Two-bed in Marina Gate 1 just came on, full marina view, 24th floor. Viewings Thursday evening and Saturday morning. Message me here to book.", ref: { kind: "property", id: "pr01" }, media: "video/reel-marina.jpg", likes: ["p_aisha", "p_grace"], comments: [{ id: "cm3", by: "p_aisha", text: "Saturday 11am works for me 🙏", at: ago(3) }], shares: 4 },
  { id: "po3", by: "p_omars", at: ago(9), tag: "Income", text: "First MG1 payout landed in my wallet this morning. AED 183 on 180 tokens, with a statement line for every deduction. Small, but it arrives every month.", ref: { kind: "token", id: "t1" }, likes: ["p_james", "p_hassan", "p_victor", "p_noura"], comments: [], shares: 7 },
  { id: "po4", by: "p_james", at: ago(20), tag: "Question", text: "For anyone investing from abroad: how long did your GBP transfer take to reach the wallet?", likes: ["p_omars"], comments: [{ id: "cm4", by: "p_care", text: "Usually one business day. Your wallet has its own GBP account details under Add money.", at: ago(19) }, { id: "cm5", by: "p_omars", text: "Mine took about 20 hours from Barclays.", at: ago(18) }], shares: 1 },
  { id: "po5", by: "p_victor", at: ago(30), tag: "Guide", text: "How the Property Income Fund strikes its NAV: Apex values the holdings daily, the fund board approves any move over 2%, and you can deal every day before 4pm.", ref: { kind: "fund", id: "f1" }, likes: ["p_noura", "p_omars"], comments: [], shares: 9 },
  { id: "po6", by: "p_salma", at: ago(44), tag: "New launch", text: "The Highbury by Ellington: payment plan 60/40, Oqood registered at booking, and Amlak finance pre-approval in the same app.", media: "video/reel-tower.jpg", likes: ["p_aisha", "p_zainab", "p_lucas"], comments: [], shares: 15 },
];

const V = (f: string) => `video/${f}.mp4`;
const P = (f: string) => `video/${f}.jpg`;

export const STORIES: Story[] = [
  { id: "st1", by: "amlak", name: "Amlak", logo: "amlakfinance.com", title: "Now open: SCV", text: "Sobha Creek Vistas tokens from AED 2,000. Net yield 5.1% after every cost.", media: V("reel-skyrise"), video: true, cta: ["View offer", "c.asset", "t5"] },
  { id: "st2", by: "p_zainab", name: "Zainab", avatar: "zainab-malik", title: "Marina Gate 1", text: "2 bed, full marina view, 24th floor. Viewings this week.", media: V("reel-marina"), video: true, cta: ["See the home", "c.property", "pr01"] },
  { id: "st3", by: "ellington", name: "Ellington", logo: "ellingtonproperties.ae", title: "The Highbury", text: "Payment plan 60/40, Oqood at booking, finance pre-approval in the app.", media: V("reel-tower"), video: true, cta: ["Explore", "c.explore"] },
  { id: "st4", by: "amlak-care", name: "Care tips", logo: "amlakfinance.com", title: "Rent in 12 payments", text: "Move from cheques to monthly rent from your wallet. No extra cost to the landlord's terms.", media: V("reel-interior"), video: true, cta: ["My home", "c.rent"] },
  { id: "st5", by: "markets", name: "Markets", logo: "amlakfinance.com", title: "This week", text: "Tokens traded on the resale market settled in seconds on the XRP Ledger.", media: V("reel-downtown"), video: true, cta: ["Market", "c.invest"] },
  { id: "st6", by: "kaizen", name: "Kaizen", logo: "kaizenams.com", title: "Maintenance", text: "Report a repair with a photo and track the technician live.", media: V("reel-cover"), video: true, cta: ["Request", "c.rent"] },
];

export const REELS: Reel[] = [
  { id: "rl1", video: V("reel-marina"), poster: P("reel-marina"), title: "Marina Gate 1, 2 bed", sub: "Dubai Marina · 1,290 sq ft · full marina view", price: "AED 3.35M", kind: "sale", target: ["c.property", "pr01"], by: "p_zainab" },
  { id: "rl2", video: V("reel-skyrise"), poster: P("reel-skyrise"), title: "Sobha Creek Vistas", sub: "Token offer · 74% subscribed · 8 days left", price: "From AED 2,000", kind: "token", target: ["c.asset", "t5"], by: "p_hassan" },
  { id: "rl3", video: V("reel-interior"), poster: P("reel-interior"), title: "Marina living room", sub: "Furnished · ready to move · monthly rent", price: "AED 17,500 a month", kind: "rent", target: ["c.explore", ""], by: "p_lucas" },
  { id: "rl4", video: V("reel-tower"), poster: P("reel-tower"), title: "The Highbury", sub: "Ellington · off-plan · handover 2028", price: "From AED 1.9M", kind: "sale", target: ["c.explore", ""], by: "p_salma" },
  { id: "rl5", video: V("reel-downtown"), poster: P("reel-downtown"), title: "Downtown tower", sub: "Business Bay views · 3 bed", price: "AED 5.8M", kind: "sale", target: ["c.explore", ""], by: "p_zainab" },
  { id: "rl6", video: V("reel-cover"), poster: P("reel-cover"), title: "Marina Gate tokens", sub: "MG1 on the resale market · settles in seconds", price: "AED 104.60", kind: "token", target: ["c.asset", "t1"], by: "p_hassan" },
];
