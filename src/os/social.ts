import type { ID, ISODate } from "./types";
import type { ClipKey } from "./videos";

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
  /** A photo: an asset path or a data URL from the composer. */
  media?: string;
  /** A video clip from the footage library. */
  clip?: ClipKey;
  poll?: { options: { id: string; text: string; votes: ID[] }[]; closes?: ISODate };
  likes: ID[];
  comments: { id: ID; by: ID; text: string; at: ISODate; likes?: ID[] }[];
  shares: number;
  tag?: "Market" | "New launch" | "Income" | "Question" | "Guide";
}

export interface StoryItem { id: string; clip?: ClipKey; image?: string; title: string; text: string; cta?: [string, string, string?]; at?: ISODate }
export interface StoryGroup { id: string; by: string; name: string; logo?: string; avatar?: string; items: StoryItem[] }

export interface Reel { id: string; clip: ClipKey; title: string; sub: string; price: string; kind: "sale" | "rent" | "token" | "learn"; target: [string, string]; by: ID; caption: string; facts: [string, string][]; captions: string[]; tags: string[] }

const ago = (h: number) => new Date(Date.now() - h * 3600e3).toISOString();

export const POSTS: Post[] = [
  { id: "po1", by: "p_hassan", at: ago(1.2), tag: "New launch", text: "Sobha Creek Vistas is 74% subscribed with 8 days left. Rent from the unit is already contracted with Kaizen, so holders are paid from the first month after closing.", ref: { kind: "token", id: "t5" }, likes: ["p_omars", "p_noura", "p_james"], comments: [{ id: "cm1", by: "p_omars", text: "Is the 5.1% net of the service charge?", at: ago(1) }, { id: "cm2", by: "p_hassan", text: "Yes. Service charge, management and the reserve are taken before the yield is shown.", at: ago(0.9) }], shares: 12 },
  { id: "po2", by: "p_zainab", at: ago(3.5), tag: "Market", text: "Two-bed in Marina Gate 1 just came on, full marina view, 24th floor. Viewings Thursday evening and Saturday morning. Message me here to book.", ref: { kind: "property", id: "pr01" }, clip: "p-marina", likes: ["p_aisha", "p_grace"], comments: [{ id: "cm3", by: "p_aisha", text: "Saturday 11am works for me 🙏", at: ago(3) }], shares: 4 },
  { id: "po3", by: "p_omars", at: ago(9), tag: "Income", text: "First MG1 payout landed in my wallet this morning. AED 183 on 180 tokens, with a statement line for every deduction. Small, but it arrives every month.", ref: { kind: "token", id: "t1" }, likes: ["p_james", "p_hassan", "p_victor", "p_noura"], comments: [], shares: 7 },
  { id: "po4", by: "p_james", at: ago(20), tag: "Question", text: "For anyone investing from abroad: how long did your GBP transfer take to reach the wallet?", likes: ["p_omars"], comments: [{ id: "cm4", by: "p_care", text: "Usually one business day. Your wallet has its own GBP account details under Add money.", at: ago(19) }, { id: "cm5", by: "p_omars", text: "Mine took about 20 hours from Barclays.", at: ago(18) }], shares: 1 },
  { id: "po5", by: "p_victor", at: ago(30), tag: "Guide", text: "How the Property Income Fund strikes its NAV: Apex values the holdings daily, the fund board approves any move over 2%, and you can deal every day before 4pm.", ref: { kind: "fund", id: "f1" }, likes: ["p_noura", "p_omars"], comments: [], shares: 9 },
  { id: "po6", by: "p_salma", at: ago(44), tag: "New launch", text: "The Highbury by Ellington: payment plan 60/40, Oqood registered at booking, and pre-approval from partner banks in the same app.", clip: "p-palm", likes: ["p_aisha", "p_zainab", "p_lucas"], comments: [], shares: 15 },
  { id: "po7", by: "p_victor", at: ago(5.5), tag: "Question", text: "We are shaping the next offer on Amlak. Which would you most like to own a share of?", poll: { options: [{ id: "a", text: "A Downtown apartment", votes: ["p_omars", "p_james", "c004", "c009", "c012"] }, { id: "b", text: "A Dubai Hills villa", votes: ["p_noura", "c003", "c018"] }, { id: "c", text: "An office in Business Bay", votes: ["c021"] }, { id: "d", text: "A logistics warehouse", votes: ["c027", "c031"] }], closes: new Date(Date.now() + 3 * 864e5).toISOString() }, likes: ["p_hassan"], comments: [{ id: "cm9", by: "p_omars", text: "Downtown, for the rental demand from short stays.", at: ago(5) }], shares: 3 },
  { id: "po8", by: "c003", at: ago(14), tag: "Market", text: "Picked up our keys in Dubai Hills today 🔑 Finance, the transfer and the DLD fee were all tracked in the app, so we always knew the next step.", clip: "p-keys", likes: ["p_aisha", "p_zainab", "p_omarf", "c005"], comments: [{ id: "cm10", by: "p_omarf", text: "Congratulations to you both. Enjoy the new home.", at: ago(13) }], shares: 2 },
];

export const STORIES: StoryGroup[] = [
  { id: "g-amlak", by: "amlak", name: "Amlak", logo: "amlakfinance.com", items: [
    { id: "st1", clip: "p-sunset", title: "Now open: SCV", text: "Sobha Creek Vistas tokens from AED 500. The yield shown is after every cost.", cta: ["View offer", "c.asset", "t5"] },
    { id: "st1b", clip: "p-sunrise", title: "Payout day", text: "MG1 holders are paid on the 5th for holdings on the register on the 28th.", cta: ["My portfolio", "c.portfolio"] },
  ] },
  { id: "g-zainab", by: "p_zainab", name: "Zainab", avatar: "zainab-malik", items: [
    { id: "st2", clip: "p-marina", title: "Marina Gate 1", text: "2 bed, full marina view, 24th floor. Viewings this week.", cta: ["See the home", "c.property", "pr01"] },
    { id: "st2b", clip: "p-interior", title: "Inside the unit", text: "Open kitchen, floor to ceiling windows and a storage room.", cta: ["Book a viewing", "c.property", "pr01"] },
  ] },
  { id: "g-ellington", by: "ellington", name: "Ellington", logo: "ellingtonproperties.ae", items: [
    { id: "st3", clip: "p-palm", title: "The Highbury", text: "Payment plan 60/40, Oqood at booking, partner bank pre-approval in the app.", cta: ["Explore", "c.explore"] },
  ] },
  { id: "g-care", by: "amlak-care", name: "Care tips", logo: "amlakfinance.com", items: [
    { id: "st4", clip: "p-keys", title: "Rent in 12 payments", text: "Move from cheques to monthly rent from your wallet, on the landlord's existing terms.", cta: ["My home", "c.rent"] },
    { id: "st4b", clip: "p-handover", title: "Keys in hand", text: "Track every step from offer to transfer in one place, with finance from partner banks when you need it.", cta: ["See homes", "c.explore"] },
  ] },
  { id: "g-markets", by: "markets", name: "Markets", logo: "amlakfinance.com", items: [
    { id: "st5", clip: "p-downtown", title: "This week", text: "Tokens traded on the resale market settled in seconds on the XRP Ledger.", cta: ["Market", "c.invest"] },
  ] },
  { id: "g-kaizen", by: "kaizen", name: "Kaizen", logo: "kaizenams.com", items: [
    { id: "st6", clip: "p-yachts", title: "Maintenance", text: "Report a repair with a photo and track the technician live.", cta: ["Request", "c.rent"] },
  ] },
];

export const REELS: Reel[] = [
  { id: "rl1", clip: "p-marina", title: "Marina Gate 1, 2 bed", sub: "Dubai Marina", price: "Asking price AED 3.35M", kind: "sale", target: ["c.property", "pr01"], by: "p_zainab", caption: "Full marina view from the 24th floor. Two beds, two baths and a storage room. Viewings Thursday evening and Saturday morning.", facts: [["Beds", "2"], ["Area", "1,290 sq ft"], ["Service", "AED 19/sq ft"]], captions: ["Two bed in Marina Gate 1", "Full marina view, 24th floor", "Viewings Thursday and Saturday"], tags: ["DubaiMarina", "ForSale"] },
  { id: "rc1", clip: "c-fam", title: "Villa 101, Nordic by fäm", sub: "Exclusive with fämLuxe", price: "Price on request", kind: "sale", target: ["c.explore", ""], by: "c_firas", caption: "Real wood, real grain, built rather than rendered. A private tour of Villa 101 at Nordic by fäm, by personal appointment.", facts: [["Type", "Villa"], ["Agency", "fämLuxe"], ["Tour", "By appointment"]], captions: ["Villa 101, Nordic by fäm", "Real wood, real grain", "Private tours by appointment"], tags: ["NordicByFam", "LuxuryVillas", "Dubai"] },
  { id: "rl2", clip: "p-sunset", title: "Sobha Creek Vistas", sub: "Token offer", price: "From AED 500", kind: "token", target: ["c.asset", "t5"], by: "p_hassan", caption: "74% subscribed with 8 days left. Rent is contracted with Kaizen, so holders are paid from the first month after closing.", facts: [["Net yield", "5.1%"], ["Subscribed", "74%"], ["Min", "AED 500"]], captions: ["Own a share of a Creek home", "Rent paid monthly to holders", "From AED 500"], tags: ["Tokens", "Income"] },
  { id: "rl3", clip: "p-interior", title: "Furnished one bed, Marina", sub: "Ready to move", price: "Rent AED 17,500/month", kind: "rent", target: ["c.explore", ""], by: "p_lucas", caption: "Furnished and ready. Pay monthly from your Amlak wallet instead of four cheques.", facts: [["Beds", "1"], ["Furnished", "Yes"], ["Pay", "Monthly"]], captions: ["Furnished, ready to move", "Pay rent monthly", "Book a viewing in the app"], tags: ["Rent", "Monthly"] },
  { id: "rc2", clip: "c-farooq", title: "A Dubai villa, inside", sub: "Farooq Syed · Trakheesi permit 3284556", price: "Price on request", kind: "sale", target: ["c.explore", ""], by: "c_farooq", caption: "Just a glimpse of the finishes, the light and the lift in one of Dubai\u2019s most considered villas. Message for the full tour and the price.", facts: [["Type", "Villa"], ["Permit", "3284556"], ["Viewing", "On request"]], captions: ["Inside a Dubai villa", "Glass lift and gallery", "Full tour on request"], tags: ["DubaiVillas", "LuxuryRealEstate"] },
  { id: "rl4", clip: "p-palm", title: "The Highbury", sub: "Ellington · handover 2028", price: "From AED 1.9M", kind: "sale", target: ["c.explore", ""], by: "p_salma", caption: "Payment plan 60/40 with Oqood registered at booking. Partner bank pre-approval in the same app.", facts: [["Plan", "60/40"], ["Handover", "2028"], ["From", "AED 1.9M"]], captions: ["New launch by Ellington", "60/40 payment plan", "Oqood at booking"], tags: ["OffPlan", "NewLaunch"] },
  { id: "rl5", clip: "p-downtown", title: "Downtown, 3 bed", sub: "Business Bay views", price: "Asking price AED 5.8M", kind: "sale", target: ["c.explore", ""], by: "p_zainab", caption: "Corner three bed with Burj and canal views, walking distance to the metro.", facts: [["Beds", "3"], ["Area", "2,140 sq ft"], ["Floor", "38"]], captions: ["Corner three bed", "Burj and canal views", "Walk to the metro"], tags: ["Downtown", "ForSale"] },
  { id: "rc3", clip: "c-dgs", title: "A branded community in Dubai", sub: "DGS Real Estate Dubai", price: "From USD 190,000", kind: "sale", target: ["c.explore", ""], by: "c_dgs", caption: "What to check before you invest in a branded community: the brand, the developer, the payment plan and the expected return on rent.", facts: [["From", "USD 190,000"], ["Type", "Branded"], ["Return", "Ask the agent"]], captions: ["First branded community", "Before you invest", "From USD 190,000"], tags: ["BrandedResidences", "DubaiInvestment"] },
  { id: "rl6", clip: "p-yachts", title: "MG1 on the resale market", sub: "Settles in seconds", price: "Last trade AED 104.60", kind: "token", target: ["c.asset", "t1"], by: "p_hassan", caption: "Buy or sell Marina Gate tokens any day. Trades settle on the XRP Ledger in seconds.", facts: [["Last", "AED 104.60"], ["Yield", "6.2%"], ["Holders", "1,284"]], captions: ["Marina Gate tokens", "Trade any day", "Settles in seconds"], tags: ["Tokens", "Resale"] },
  { id: "rl7", clip: "p-handover", title: "Keys on day one", sub: "Buying with Amlak", price: "Offer to keys", kind: "sale", target: ["c.explore", ""], by: "p_omarf", caption: "From the offer to the keys, every step of a purchase is tracked in the app, including finance from partner banks when a buyer needs it.", facts: [["Offer", "In app"], ["Transfer", "Tracked"], ["Finance", "Partner banks"]], captions: ["Offer to keys", "Every step tracked", "Keys on transfer day"], tags: ["Buying", "Dubai"] },
  { id: "rc4", clip: "c-transfer", title: "Your first transfer in Dubai", sub: "Form F, NOC and the trustee office", price: "Guide", kind: "learn", target: ["c.community", ""], by: "c_learn", caption: "Who is in the room at a Dubai transfer: the owner, the buyer, the conveyancer, the bank and the trustee office. Reposted for learning; credit to the original creator.", facts: [["Contract", "Form F"], ["Where", "Trustee office"], ["Fee", "4% DLD"]], captions: ["Your first transfer", "Who is in the room", "Form F to title deed"], tags: ["DubaiProperty", "FormF", "Transfer"] },
  { id: "rl9", clip: "p-apartment", title: "Skyline one bed, JLT", sub: "Furnished, ready now", price: "Rent AED 9,800/month", kind: "rent", target: ["c.explore", ""], by: "p_lucas", caption: "Floor to ceiling glass and a skyline view from the sofa. Twelve monthly payments from your wallet.", facts: [["Beds", "1"], ["Furnished", "Yes"], ["Pay", "Monthly"]], captions: ["Skyline view from the sofa", "Furnished and ready", "Pay monthly"], tags: ["Rent", "JLT"] },
  { id: "rl10", clip: "p-burj", title: "Downtown Views Share", sub: "Property Share · ready and rented", price: "From AED 500", kind: "token", target: ["c.invest", ""], by: "p_hassan", caption: "Own shares in a ready, rented Emaar home in Downtown from AED 500. Rent is paid to holders every month.", facts: [["From", "AED 500"], ["Rented", "Yes"], ["Paid", "Monthly"]], captions: ["Shares in a Downtown home", "From AED 500", "Rent paid monthly"], tags: ["PropertyShare", "Income"] },
  { id: "rc5", clip: "c-axcapital", title: "A career in Dubai real estate", sub: "AX CAPITAL Real Estate", price: "Careers", kind: "learn", target: ["c.community", ""], by: "c_axcapital", caption: "Specialists from tourism, aviation and other industries are moving into property sales. AX CAPITAL offers a fast-track path with training and support.", facts: [["Path", "Fast-track"], ["Training", "Included"], ["Where", "Dubai"]], captions: ["A new career path", "Training and support", "Ready for a new direction?"], tags: ["Careers", "DubaiRealEstate"] },
  { id: "rl11", clip: "p-viewing", title: "Dubai Hills villa, 4 bed", sub: "Viewings this weekend", price: "Asking price AED 7.9M", kind: "sale", target: ["c.explore", ""], by: "p_zainab", caption: "Park-facing four bed with a private garden. Book a viewing slot in the app and I will confirm within the hour.", facts: [["Beds", "4"], ["Plot", "5,200 sq ft"], ["Garden", "Private"]], captions: ["Park-facing villa", "Private garden", "Book a slot in the app"], tags: ["DubaiHills", "Villa"] },
  { id: "rl12", clip: "p-oceanroom", title: "Sea view studio, Palm", sub: "Holiday home licence", price: "Asking price AED 1.45M", kind: "sale", target: ["c.explore", ""], by: "p_salma", caption: "Sea view studio on the Palm with a holiday home licence and a full year of booking history.", facts: [["Type", "Studio"], ["View", "Sea"], ["Licence", "Holiday"]], captions: ["Sea view studio", "Holiday home licence", "A year of bookings"], tags: ["Palm", "Investor"] },
  { id: "rc6", clip: "c-dao", title: "Serene Heights, Nathiagali", sub: "DAO Proptech · Pakistan", price: "From PKR 600,000", kind: "learn", target: ["c.community", ""], by: "c_dao", caption: "Serene Heights in Nathiagali, on DAO Proptech: own a part of a hill-station resort from PKR 600,000 and follow the build as it rises. Sign up at id.daoproptech.com.", facts: [["From", "PKR 600,000"], ["Where", "Nathiagali"], ["Status", "Under construction"]], captions: ["Serene Heights, Nathiagali", "From PKR 600,000", "Sign up today"], tags: ["DAOProptech", "Tokenization", "Pakistan"] },
  { id: "rl13", clip: "p-jvc", title: "JVC two bed", sub: "Handover Q3 2027", price: "From AED 1.2M", kind: "sale", target: ["c.explore", ""], by: "p_salma", caption: "Off-plan two bed in Jumeirah Village Circle with a 50/50 plan and Oqood at booking.", facts: [["Plan", "50/50"], ["Handover", "2027"], ["Beds", "2"]], captions: ["Off-plan in JVC", "50/50 payment plan", "Oqood at booking"], tags: ["JVC", "OffPlan"] },
  { id: "rl14", clip: "p-family", title: "Family townhouse, Arabian Ranches", sub: "Move in January", price: "Rent AED 185,000/year", kind: "rent", target: ["c.explore", ""], by: "p_lucas", caption: "Three bed townhouse near schools and the community pool. Rent in twelve payments with no cheques.", facts: [["Beds", "3"], ["Pay", "Monthly"], ["Move in", "Jan"]], captions: ["Three bed townhouse", "Near schools", "Twelve monthly payments"], tags: ["Family", "Rent"] },
  { id: "rl8", clip: "p-sunrise", title: "Burj views, 2 bed", sub: "Downtown Dubai", price: "Rent AED 230,000/year", kind: "rent", target: ["c.explore", ""], by: "p_lucas", caption: "Sunrise over the Burj from the bedroom. Twelve monthly payments, no cheques.", facts: [["Beds", "2"], ["Pay", "Monthly"], ["Parking", "1"]], captions: ["Sunrise over the Burj", "Two bed in Downtown", "Twelve monthly payments"], tags: ["Rent", "Downtown"] },
];
