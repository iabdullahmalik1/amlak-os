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
export interface Note { id: string; at: string; kind: NoteKind; title: string; body: string; thread: string; link: [string, string?]; read?: boolean; quiet?: boolean; count?: number }

const ICON: Record<NoteKind, [string, string]> = {
  action: ["circle-alert", "bg-[#ff9f0a]"], update: ["circle-check", "bg-brand"], offer: ["landmark", "bg-[#0a84ff]"], message: ["message-circle", "bg-[#30d158]"], money: ["wallet", "bg-[#b38f00]"],
};
const KIND: Record<string, NoteKind> = { deal: "update", offer: "offer", money: "money", payout: "money", verify: "update", message: "message", welcome: "update" };

/** Steps waiting for this customer right now, one per deal. They are worked out live, never stored, so they
    disappear the moment the step is done. */
export function useActions(): Note[] {
  const lang = useOS((s) => s.lang);
  const cases = useMyCases();
  const me = usePersona();
  return React.useMemo(() => {
    const out: Note[] = [];
    /* Partner-bank finance is a later service, so its steps sort after purchases, rentals and shares. */
    const ordered = [...cases].sort((a, b) => Number(a.journey === "homefin") - Number(b.journey === "homefin"));
    for (const c of ordered) {
      if (c.status !== "active") continue;
      const def = JOURNEYS[c.journey];
      const s = c.steps.find((x) => x.status === "active");
      const d = def?.steps.find((x) => x.key === s?.key);
      if (!d || !((d.actor === "customer" && c.parties.customer === me.id) || (d.actor === "landlord" && c.parties.landlord === me.id))) continue;
      out.push({ id: `${c.id}:${d.key}:todo`, at: c.updatedAt, kind: "action", title: d.action ?? d.label, body: `${(JOURNEY_NAME[c.journey] ?? [c.journey, c.journey])[lang === "ar" ? 1 : 0]} · ${c.title}`, thread: c.title, link: ["c.deal", c.id] });
    }
    return out;
  }, [cases, me.id, lang]);
}

/** This customer's notifications, newest first. */
export function useNotes(): Note[] {
  const me = usePersona();
  const notices = useOS((s) => s.notices);
  return React.useMemo(() => notices.filter((n) => n.personId === me.id && n.priority !== "action").map((n) => ({ id: n.id, at: n.at, kind: KIND[n.kind] ?? "update", title: n.title, body: n.body, thread: n.thread, link: n.link, read: n.read, quiet: n.quiet })).sort((a, b) => b.at.localeCompare(a.at)), [notices, me.id]);
}

/** The badge: steps that need the customer, and unread updates from the last two weeks. */
export function useUnreadNotes() {
  const actions = useActions();
  const notes = useNotes();
  const since = Date.now() - 14 * 864e5;
  return actions.length + notes.filter((n) => !n.read && !n.quiet && Date.parse(n.at) > since).length;
}

/** One row per thread: the latest update, with how many came before it. */
function byThread(list: Note[]): Note[] {
  const seen = new Map<string, Note>();
  for (const n of list) {
    const k = n.thread;
    const cur = seen.get(k);
    if (!cur) seen.set(k, { ...n, count: 1 });
    else { cur.count = (cur.count ?? 1) + 1; if (!n.read) cur.read = false; }
  }
  return [...seen.values()];
}

/** The notification list: what needs you first, then today and earlier, one row per deal or account. */
export function Notifications() {
  const t = useT();
  const ago = useAgo();
  const me = usePersona();
  const actions = useActions();
  const notes = useNotes();
  const readNotices = useOS((s) => s.readNotices);
  const [filter, setFilter] = React.useState<"all" | "deals" | "money">("all");
  // Opening the list reads it, the way iOS clears a badge; the dots stay until the customer leaves.
  React.useEffect(() => () => readNotices(me.id), [me.id, readNotices]);
  const keep = (n: Note) => filter === "all" || (filter === "money" ? n.kind === "money" : n.kind !== "money");
  const today = new Date().toDateString();
  const rows = byThread(notes.filter(keep));
  const groups: [string, Note[]][] = [
    [t("Needs you", "بانتظارك"), filter === "money" ? [] : actions],
    [t("Today", "اليوم"), rows.filter((n) => new Date(n.at).toDateString() === today)],
    [t("Earlier", "سابقاً"), rows.filter((n) => new Date(n.at).toDateString() !== today).slice(0, 12)],
  ];
  const open = (n: Note) => { readNotices(me.id, notes.filter((x) => x.thread === n.thread).map((x) => x.id)); go(n.link[0], n.link[1]); };
  const empty = !groups.some(([, l]) => l.length);
  return (
    <Screen title={t("Notifications", "الإشعارات")} backTo="c.home">
      <div className="px-4 pt-1"><Segment value={filter} onChange={setFilter} options={[["all", t("All", "الكل")], ["deals", t("Deals", "الصفقات")], ["money", t("Money", "المال")]]} /></div>
      {groups.map(([label, list], gi) => list.length > 0 && (
        <section key={label} className="mt-5">
          <div className="flex items-center gap-2 px-5 pb-1.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">{label}{gi === 0 && <span className="grid min-w-[20px] place-items-center rounded-full bg-[#ff9f0a] px-1.5 text-[11px] font-bold text-white">{list.length}</span>}</div>
          <div className="mx-4 overflow-hidden rounded-[18px] bg-surface edge">
            {list.map((n, i) => (
              <button key={n.id} type="button" onClick={() => open(n)} className={cn("flex w-full items-start gap-3 px-4 py-3 text-start active:bg-surface-2", i > 0 && "border-t border-[var(--border)]")}>
                <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-[10px] text-white", ICON[n.kind][1])}><Icon name={ICON[n.kind][0]} className="size-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2"><span className={cn("min-w-0 flex-1 truncate text-[15px]", !n.read && gi > 0 ? "font-semibold" : "font-medium")}>{n.title}</span><span className="shrink-0 text-[12px] text-subtle">{ago(n.at)}</span></span>
                  <span className="mt-0.5 line-clamp-2 block text-[13.5px] leading-snug text-muted">{n.body}</span>
                  {(n.count ?? 1) > 1 && <span className="mt-1 block text-[12px] text-subtle">{t(`${(n.count ?? 1) - 1} earlier ${(n.count ?? 1) - 1 === 1 ? "update" : "updates"}`, `${(n.count ?? 1) - 1} تحديثات سابقة`)}</span>}
                </span>
                {gi > 0 && !n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-[#0a84ff]" aria-label={t("Unread", "غير مقروء")} />}
              </button>
            ))}
          </div>
        </section>
      ))}
      {empty && <div className="grid place-items-center px-10 py-20 text-center"><Icon name="bell" className="size-6 text-subtle" /><div className="mt-3 text-[17px] font-semibold">{t("You're all caught up", "لا جديد")}</div><div className="mt-1 text-[14px] text-muted">{t("Updates on your deals and money appear here.", "تظهر هنا تحديثات صفقاتك وأموالك.")}</div></div>}
    </Screen>
  );
}

/** Banners for what arrives while the app is open: a new update on the customer's account, or a message in a chat
    they are not looking at. Never for the customer's own action, one at a time, at most one every six seconds. */
export function NoteBanners() {
  const notes = useNotes();
  const me = usePersona();
  const route = useRoute();
  const msgs = useOS((s) => s.messages);
  const chats = useOS((s) => s.chats);
  const people = useOS((s) => s.people);
  const seen = React.useRef<Set<string>>(new Set());
  const since = React.useRef(Date.now() + 2500);
  const last = React.useRef(0);
  const [queue, setQueue] = React.useState<Note[]>([]);
  const live = React.useMemo(() => {
    const mine = new Set(chats.filter((c) => c.members.includes(me.id)).map((c) => c.id));
    const m: Note[] = msgs.filter((x) => mine.has(x.chatId) && x.from !== me.id).slice(-6).map((x) => ({ id: x.id, at: x.at, kind: "message", title: people.find((p) => p.id === x.from)?.name ?? "Amlak", body: x.text, thread: chats.find((c) => c.id === x.chatId)?.title ?? "", link: ["c.chat", x.chatId] }));
    return [...notes.filter((n) => !n.quiet), ...m];
  }, [notes, msgs, chats, people, me.id]);
  React.useEffect(() => {
    const fresh = live.filter((n) => !seen.current.has(n.id) && Date.parse(n.at) > since.current && Date.parse(n.at) <= Date.now() + 5000);
    live.forEach((n) => seen.current.add(n.id));
    const shown = fresh.filter((n) => !(n.kind === "message" && route.screen === "c.chat" && route.param === n.link[1]) && route.screen !== "c.notifications");
    if (!shown.length) return;
    setQueue((q) => [...q, ...shown].slice(-2));
    if (Date.now() - last.current > 1500) sound("notify");
    last.current = Date.now();
  }, [live, route.screen, route.param]);
  React.useEffect(() => { if (!queue.length) return; const id = setTimeout(() => setQueue((q) => q.slice(1)), 5200); return () => clearTimeout(id); }, [queue]);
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
