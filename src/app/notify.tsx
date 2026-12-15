import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { JOURNEYS } from "@/os/journeys";
import { useAgo, useT } from "@/lib/i18n";
import { go, useRoute } from "@/lib/router";
import { cn } from "@/lib/utils";
import { sound } from "@/lib/sound";
import { Icon } from "@/ui/icon";
import { AmlakTile } from "@/brand/brand";
import { JOURNEY_NAME, useMyCases } from "./common";
import { Screen, Segment } from "./ui";

/*
  Notifications in the Amlak app. Each one comes from something real on the account: a step done on a deal, a step
  waiting for the customer, offers from partner banks, money in or out, or a message. They group by what needs the
  customer first, then by day, and every one opens the screen it is about. New ones arrive as a banner at the top
  of the phone, the way iOS shows them, and can be swiped away.
*/

export type NoteKind = "action" | "update" | "offer" | "message" | "money";
export interface Note { id: string; at: string; kind: NoteKind; title: string; body: string; thread: string; link: [string, string?] }

const ICON: Record<NoteKind, [string, string]> = {
  action: ["circle-alert", "bg-[#ff9f0a]"], update: ["circle-check", "bg-brand"], offer: ["landmark", "bg-[#0a84ff]"], message: ["message-circle", "bg-[#30d158]"], money: ["wallet", "bg-[#b38f00]"],
};

export function useNotes(): Note[] {
  const me = usePersona();
  const lang = useOS((s) => s.lang);
  const cases = useMyCases();
  const chats = useOS((s) => s.chats);
  const msgs = useOS((s) => s.messages);
  const ledger = useOS((s) => s.ledger);
  const people = useOS((s) => s.people);
  const orgs = useOS((s) => s.orgs);
  return React.useMemo(() => {
    const out: Note[] = [];
    const name = (j: string) => (JOURNEY_NAME[j] ?? [j, j])[lang === "ar" ? 1 : 0];
    for (const c of cases) {
      const def = JOURNEYS[c.journey];
      if (!def) continue;
      const thread = `${name(c.journey)} · ${c.title}`;
      for (const s of c.steps) {
        const d = def.steps.find((x) => x.key === s.key);
        if (!d) continue;
        if (s.status === "done" && s.at) out.push({ id: `${c.id}:${s.key}`, at: s.at, kind: d.actor === "bank" ? "offer" : "update", title: d.label, body: thread, thread, link: ["c.deal", c.id] });
        if (s.status === "active" && d.actor === "customer") out.push({ id: `${c.id}:${s.key}:todo`, at: c.updatedAt, kind: "action", title: d.action ?? d.label, body: thread, thread, link: ["c.deal", c.id] });
      }
      const offered = c.finance?.offers.filter((o) => o.status === "offered") ?? [];
      if (offered.length) {
        const best = Math.min(...offered.map((o) => o.rate));
        const banks = offered.map((o) => orgs.find((x) => x.id === o.bankId)?.short ?? o.bankId).join(", ");
        out.push({ id: `${c.id}:offers:${offered.length}`, at: c.updatedAt, kind: "offer", title: `${offered.length} partner bank ${offered.length === 1 ? "offer" : "offers"}, from ${best.toFixed(2)}%`, body: `${banks}. Compare them side by side before you choose.`, thread, link: ["c.offers", c.id] });
      }
    }
    const mine = new Set(chats.filter((c) => c.members.includes(me.id)).map((c) => c.id));
    for (const m of msgs.filter((x) => mine.has(x.chatId) && x.from !== me.id).slice(-12)) {
      const who = people.find((p) => p.id === m.from)?.name ?? "Amlak";
      out.push({ id: m.id, at: m.at, kind: "message", title: who, body: m.text, thread: chats.find((c) => c.id === m.chatId)?.title ?? who, link: ["c.chat", m.chatId] });
    }
    for (const l of ledger.filter((x) => x.to === me.id || x.from === me.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)) {
      const inbound = l.to === me.id;
      out.push({ id: l.id, at: l.at, kind: "money", title: `AED ${Math.abs(l.amount).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${inbound ? "received" : "paid"}`, body: l.memo, thread: "Wallet", link: ["c.wallet"] });
    }
    return out.sort((a, b) => b.at.localeCompare(a.at));
  }, [cases, chats, msgs, ledger, people, orgs, me.id, lang]);
}

const readKey = (id: string) => `amlak-notes-read.${id}`;
function useRead() {
  const me = usePersona();
  const [read, setRead] = React.useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(readKey(me.id)) ?? "[]"); } catch { return []; } });
  const save = (ids: string[]) => { const n = Array.from(new Set([...read, ...ids])).slice(-400); setRead(n); try { localStorage.setItem(readKey(me.id), JSON.stringify(n)); } catch { /* storage full */ } };
  return [read, save] as const;
}

export function useUnreadNotes() {
  const notes = useNotes();
  const [read] = useRead();
  // The badge counts what needs the customer and what is new this week, not the whole history.
  const week = Date.now() - 7 * 864e5;
  return notes.filter((n) => !read.includes(n.id) && (n.kind === "action" || Date.parse(n.at) > week)).length;
}

/** The notification list: what needs you, then today, then earlier. */
export function Notifications() {
  const t = useT();
  const ago = useAgo();
  const notes = useNotes();
  const [read, markRead] = useRead();
  const [filter, setFilter] = React.useState<"all" | "deals" | "money" | "messages">("all");
  const shown = notes.filter((n) => filter === "all" || (filter === "deals" ? ["action", "update", "offer"].includes(n.kind) : filter === "money" ? n.kind === "money" : n.kind === "message"));
  const today = new Date().toDateString();
  const actions = shown.filter((n) => n.kind === "action");
  const rest = shown.filter((n) => n.kind !== "action");
  const groups: [string, Note[]][] = [[t("Needs you", "بانتظارك"), actions], [t("Today", "اليوم"), rest.filter((n) => new Date(n.at).toDateString() === today)], [t("Earlier", "سابقاً"), rest.filter((n) => new Date(n.at).toDateString() !== today)]];
  const open = (n: Note) => { markRead([n.id]); go(n.link[0], n.link[1]); };
  return (
    <Screen title={t("Notifications", "الإشعارات")} backTo="c.home" right={<button type="button" onClick={() => { markRead(notes.map((n) => n.id)); sound("tick"); }} className="px-2 text-[15px] text-brand-ink">{t("Read all", "قراءة الكل")}</button>}>
      <div className="px-4 pt-1"><Segment value={filter} onChange={setFilter} options={[["all", t("All", "الكل")], ["deals", t("Deals", "الصفقات")], ["money", t("Money", "المال")], ["messages", t("Chats", "الدردشات")]]} /></div>
      {groups.map(([label, list]) => list.length > 0 && (
        <section key={label} className="mt-5">
          <div className="flex items-center gap-2 px-5 pb-1.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">{label}{label === groups[0][0] && <span className="grid min-w-[20px] place-items-center rounded-full bg-[#ff9f0a] px-1.5 text-[11px] font-bold text-white">{list.length}</span>}</div>
          <div className="mx-4 overflow-hidden rounded-[18px] bg-surface edge">
            {list.slice(0, 30).map((n, i) => {
              const unread = !read.includes(n.id);
              return (
                <motion.button key={n.id} type="button" onClick={() => open(n)} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.025 }}
                  className={cn("flex w-full items-start gap-3 px-4 py-3 text-start active:bg-surface-2", i > 0 && "border-t border-[var(--border)]")}>
                  <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-[10px] text-white", ICON[n.kind][1])}><Icon name={ICON[n.kind][0]} className="size-[18px]" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2"><span className={cn("min-w-0 flex-1 truncate text-[15px]", unread ? "font-semibold" : "font-medium")}>{n.title}</span><span className="shrink-0 text-[12px] text-subtle">{ago(n.at)}</span></span>
                    <span className="mt-0.5 line-clamp-2 block text-[13.5px] leading-snug text-muted">{n.body}</span>
                  </span>
                  {unread && <span className="mt-2 size-2 shrink-0 rounded-full bg-[#0a84ff]" aria-label={t("Unread", "غير مقروء")} />}
                </motion.button>
              );
            })}
          </div>
        </section>
      ))}
      {!shown.length && <div className="grid place-items-center px-10 py-20 text-center"><Icon name="bell" className="size-10 text-subtle" /><div className="mt-3 text-[17px] font-semibold">{t("You're all caught up", "لا جديد")}</div><div className="mt-1 text-[14px] text-muted">{t("Updates on your deals, money and messages appear here.", "تظهر هنا تحديثات صفقاتك وأموالك ورسائلك.")}</div></div>}
    </Screen>
  );
}

/** Banners for new notifications while the app is open. Swipe up or wait to dismiss; tap to open. */
export function NoteBanners() {
  const notes = useNotes();
  const route = useRoute();
  const seen = React.useRef<Set<string>>(new Set());
  const since = React.useRef(Date.now());
  const [queue, setQueue] = React.useState<Note[]>([]);
  React.useEffect(() => {
    // Only what happens while the app is open becomes a banner; everything older waits in the list.
    const fresh = notes.filter((n) => !seen.current.has(n.id) && Date.parse(n.at) > since.current + 2500);
    notes.forEach((n) => seen.current.add(n.id));
        // A message in the chat that is open needs no banner.
    const shown = fresh.filter((n) => !(n.kind === "message" && route.screen === "c.chat" && route.param === n.link[1]));
    if (shown.length) { setQueue((q) => [...shown.reverse(), ...q].slice(0, 3)); sound("notify"); }
  }, [notes, route.screen, route.param]);
  React.useEffect(() => { if (!queue.length) return; const id = setTimeout(() => setQueue((q) => q.slice(0, -1)), 5200); return () => clearTimeout(id); }, [queue]);
  const host = typeof document !== "undefined" ? document.getElementById("app-portal") : null;
  if (!host) return null;
  const top = queue[0];
  return createPortal(
    <div className="pointer-events-none absolute inset-x-2 z-[95]" style={{ top: "calc(var(--status-h) + 4px)" }}>
      <AnimatePresence>
        {top && (
          <motion.button key={top.id} type="button" drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.6, bottom: 0.1 }}
            onDragEnd={(_, i) => { if (i.offset.y < -30) setQueue((q) => q.slice(1)); }}
            onClick={() => { setQueue((q) => q.slice(1)); go(top.link[0], top.link[1]); }}
            initial={{ y: -90, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -90, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="pointer-events-auto relative flex w-full items-start gap-3 rounded-[22px] bg-[color-mix(in_oklab,var(--surface)_82%,transparent)] p-3 text-start shadow-[0_18px_40px_-16px_rgb(0_0_0/0.55)] ring-1 ring-black/5 backdrop-blur-2xl dark:ring-white/10">
            <AmlakTile size={38} className="mt-0.5 shrink-0 rounded-[10px]" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-[12px] text-muted"><span className="font-semibold uppercase tracking-[0.04em]">Amlak</span><span className="min-w-0 flex-1 truncate">{top.thread}</span><span>now</span></span>
              <span className="mt-0.5 block truncate text-[15px] font-semibold">{top.title}</span>
              <span className="line-clamp-2 block text-[13.5px] leading-snug text-muted">{top.body}</span>
            </span>
            {queue.length > 1 && <span className="absolute inset-x-5 -bottom-1.5 -z-10 h-4 rounded-b-[18px] bg-[color-mix(in_oklab,var(--surface)_70%,transparent)] backdrop-blur" />}
          </motion.button>
        )}
      </AnimatePresence>
    </div>,
    host,
  );
}
