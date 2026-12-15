import type { Chat, Lead, Listing, Message, Person, Property } from "./types";

/* Conversations between customers, agents and Amlak Care. Seeded from each lead's record, then live. */

export const CARE_ID = "p_care";
export const CARE: Person = {
  id: CARE_ID, name: "Mariam Haddad", avatar: undefined, orgId: "amlak", title: "Amlak Care", email: "care@amlakfinance.com",
  kyc: "verified", joined: "2025-11-01", segment: "Staff",
};

/** A time after a seed event, never later than now: sample history must not arrive as new messages. */
/* Thread times are built unclamped, then the whole thread is shifted back if its last message would be in the future,
   so the order and the gaps between messages stay true (clamping each message alone put the opening line last). */
const plus = (iso: string, mins: number) => new Date(new Date(iso).getTime() + mins * 60000).toISOString();
const ago = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();
const ORDER = ["new", "contacted", "viewing", "offer", "won"];
const aedShort = (n: number) => (n >= 1e6 ? `AED ${(n / 1e6).toFixed(n % 1e6 ? 2 : 0)}M` : `AED ${Math.round(n / 1000)}K`);

function leadThread(l: Lead, person: Person | undefined, agent: Person | undefined, p: Property | undefined, price: number): Omit<Message, "chatId">[] {
  const first = person?.name.split(" ")[0] ?? "";
  const ag = agent?.name.split(" ")[0] ?? "";
  const bed = p?.beds ? `${p.beds} bed` : "studio";
  const out: Omit<Message, "chatId">[] = [];
  const m = (id: string, from: string, at: string, text: string, extra: Partial<Message> = {}) => out.push({ id: `${l.id}-${id}`, from, at, text, readBy: [from], ...extra });
  const who = l.personId, ag_ = l.agentId;
  const pic = (i: number) => p?.images[i % Math.max(1, p?.images.length ?? 1)];
  m("1", who, l.createdAt, l.source === "Referral" ? `Hi ${ag}, a friend gave me your number. Is the ${bed} in ${p?.building} still available? 🙂` : `Hello, is the ${bed} in ${p?.building} still available? I'd like to see it this week.`);
  if (l.budgetProof) m("s1", "system", plus(l.createdAt, 1), `Budget proof shared: ${aedShort(Math.round((price * 1.08) / 50000) * 50000)} to ${aedShort(Math.round((price * 1.22) / 50000) * 50000)}`, { kind: "system", icon: "shield-check" });
  if (l.respondedMins === undefined) m("s0", "system", plus(l.createdAt, 2), `${ag || "The agent"} usually replies within 10 minutes`, { kind: "system", icon: "clock" });
  if (l.respondedMins !== undefined) {
    m("2", ag_, plus(l.createdAt, l.respondedMins), `Hi ${first}, yes it is 👋 I can show it tomorrow at 4:30pm or Thursday at 6pm. Which works better for you?`);
    if (pic(1)) m("p1", ag_, plus(l.createdAt, l.respondedMins + 1), p?.view ? `${p.view}, from the living room` : "The living room this morning", { kind: "image", media: pic(1) });
    m("3", who, plus(l.createdAt, l.respondedMins + 22), ORDER.indexOf(l.stage) >= 2 ? "Thursday at 6 is perfect 👍" : "Let me check with my family and come back to you.", ORDER.indexOf(l.stage) >= 2 ? {} : { reactions: { "👍": [ag_] } });
  }
  if (ORDER.indexOf(l.stage) >= 2) {
    m("4", ag_, plus(l.createdAt, (l.respondedMins ?? 5) + 26), "Booked. I've sent the location and parking details to your app.", { reactions: { "🙏": [who] } });
    m("s2", "system", plus(l.createdAt, (l.respondedMins ?? 5) + 26.5), "Viewing booked for Thursday, 6:00 pm", { kind: "system", icon: "calendar-check" });
    m("f1", ag_, plus(l.createdAt, (l.respondedMins ?? 5) + 27), "Floor plan", { kind: "file", file: { name: `${p?.building ?? "Unit"} floor plan.pdf`, size: "1.2 MB" } });
    m("3b", who, plus(l.createdAt, (l.respondedMins ?? 5) + 31), "Thank you. Is parking included, and how much is the service charge?");
    m("4b", ag_, plus(l.createdAt, (l.respondedMins ?? 5) + 36), `One covered space is included. The service charge is about AED ${p?.serviceCharge ?? 18} per sq ft a year, and the building has a gym, pool and 24-hour security.`, { reactions: { "👍": [who] } });
  }
  if (ORDER.indexOf(l.stage) >= 3) {
    const offer = Math.round((price * 0.96) / 5000) * 5000;
    if (pic(2)) m("p2", who, plus(l.createdAt, 60 * 25), "The kitchen is lovely", { kind: "image", media: pic(2), reactions: { "😍": [ag_] } });
    m("5", who, plus(l.createdAt, 60 * 26), `We loved it 😍 Would the owner consider AED ${offer.toLocaleString("en-US")}?`);
    m("6", ag_, plus(l.createdAt, 60 * 26 + 18), "I'll put it to the owner today and call you this evening.");
    m("s4", "system", plus(l.createdAt, 60 * 26 + 30), `Offer of AED ${offer.toLocaleString("en-US")} sent to the owner`, { kind: "system", icon: "file-signature" });
  }
  if (l.stage === "won") m("s5", "system", plus(l.createdAt, 60 * 50), "Form F signed by both parties", { kind: "system", icon: "badge-check" });
  const latest = Math.max(...out.map((x) => new Date(x.at).getTime()));
  const shift = Math.max(0, latest - (Date.now() - 60000));
  if (shift) out.forEach((x) => { x.at = new Date(new Date(x.at).getTime() - shift).toISOString(); });
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

export function seedChats(leads: Lead[], people: Person[], listings: Listing[], properties: Property[]) {
  const chats: Chat[] = [];
  const messages: Message[] = [];
  leads.forEach((l) => {
    const listing = listings.find((x) => x.id === l.listingId);
    const p = properties.find((x) => x.id === listing?.propertyId);
    const person = people.find((x) => x.id === l.personId);
    const agent = people.find((x) => x.id === l.agentId);
    const id = `ch_${l.id}`;
    chats.push({ id, kind: "agent", title: p?.building ?? "Enquiry", members: [l.personId, l.agentId], listingId: l.listingId, createdAt: l.createdAt });
    leadThread(l, person, agent, p, listing?.price ?? 0).forEach((m, i, arr) => messages.push({ ...m, chatId: id, readBy: i < arr.length - 1 ? [l.personId, l.agentId] : m.readBy }));
  });
  const care: [string, [string, string, number, string?][]][] = [
    ["p_grace", [["p_grace", "Hi, can I move my rent date to the 5th of each month? My salary comes on the 3rd.", 190], [CARE_ID, "Hi Grace 👋 Yes. I've moved your monthly payment to the 5th from January. You'll see it in My home.", 182], ["p_grace", "Perfect, thank you!", 180, "❤️"], ["p_grace", "And does the landlord get notified automatically?", 178], [CARE_ID, "Yes, he has already been told, and the new date is on your Ejari record too.", 176, "🙏"]]],
    ["p_james", [["p_james", "Hello, how long does a GBP transfer take to reach my wallet?", 60 * 30], [CARE_ID, "Hi James, usually one business day. Your wallet has its own IBAN, so use the reference shown under Add money.", 60 * 29]]],
    ["p_omars", [["p_omars", "When is the next MG1 payout?", 60 * 50], [CARE_ID, "On the 5th, for holders on the register on the 28th. You're on it 👍", 60 * 49]]],
    ["p_aisha", [["p_aisha", "Hi, I've been pre-approved by Emirates Islamic. Can I use it for Park Heights 2?", 60 * 30], [CARE_ID, "Hi Aisha 👋 Yes, the pre-approval covers homes up to AED 2.6M, so Park Heights 2 fits. I've linked it to your deal.", 60 * 29, "🙏"], ["p_aisha", "Do I need to pay the DLD fee before the transfer day?", 60 * 6], [CARE_ID, "No. It's paid at the trustee office on the day, from your deposit and funds. I've added a checklist to your deal.", 60 * 5, "🙏"], ["p_aisha", "Great, thank you Mariam", 60 * 5 - 2]]],
    ["p_ahmed", [["p_ahmed", "Can I tokenize only 30% of Lake Shore Tower?", 60 * 72], [CARE_ID, "Yes, from 10% to 100%. You'll keep the rest and receive your share of the rent as usual.", 60 * 71]]],
  ];
  care.forEach(([pid, rows]) => {
    const id = `ch_care_${pid}`;
    chats.push({ id, kind: "support", title: "Amlak Care", members: [pid, CARE_ID], createdAt: ago(rows[0][2] + 5) });
    rows.forEach(([from, text, mins, react], i) => messages.push({ id: `${id}-${i}`, chatId: id, from, text, at: ago(mins), readBy: [pid, CARE_ID], reactions: react ? { [react]: [from === pid ? CARE_ID : pid] } : undefined }));
  });
  return { chats, messages };
}

/** A short reply from the other side when no one in the conversation has answered yet. */
export function autoReply(chat: Chat, fromId: string, text: string, people: Person[]): { from: string; text: string } | null {
  const other = chat.members.find((m) => m !== fromId);
  if (!other) return null;
  const me = people.find((p) => p.id === fromId);
  const first = me?.name.split(" ")[0] ?? "";
  const t = text.toLowerCase();
  if (chat.kind === "support") {
    if (/kyc|verif|document|passport|id\b/.test(t)) return { from: other, text: `Hi ${first}, I can see your file. Our team checks new applications within a few hours. I'll message you here as soon as it's done.` };
    if (/transfer|deposit|add money|iban|swift|card/.test(t)) return { from: other, text: `Card and Apple Pay deposits arrive at once. UAE bank transfers take minutes, and international transfers one business day. Use the reference shown under Add money 👍` };
    if (/fee|cost|charge/.test(t)) return { from: other, text: "New offers carry a 2% platform fee and trades in the market 1%. There is no fee to hold, deposit or withdraw in AED." };
    return { from: other, text: `Thanks ${first}, I'm looking into it now and will come back to you here shortly.` };
  }
  if (/view|visit|see it|tomorrow|thursday|saturday/.test(t)) return { from: other, text: "Sure. I'll confirm the slot with the owner and send you the time in the app 👍" };
  if (/offer|price|consider/.test(t)) return { from: other, text: "Thanks, I'll take it to the owner today and call you this evening." };
  return { from: other, text: `Thanks ${first}. Let me check and get back to you shortly.` };
}
