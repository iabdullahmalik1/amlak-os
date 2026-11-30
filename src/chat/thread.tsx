import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOS } from "@/os/store";
import { autoReply } from "@/os/chat";
import type { Chat, Message } from "@/os/types";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { isPresent, pingTyping, useTyping } from "@/lib/live";

/* One conversation: bubbles, day breaks, files, reactions, typing, read receipts and the composer. */

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "🙏", "🎉"];
const EMOJI = ["😀", "😃", "😄", "😁", "😊", "🙂", "😉", "😍", "🤩", "😎", "🤔", "😅", "😂", "🙏", "👍", "👏", "🙌", "💪", "🤝", "👋", "❤️", "🔥", "✨", "🎉", "✅", "📌", "📎", "📄", "🏠", "🏡", "🏢", "🔑", "💰", "💳", "📈", "📊", "🗓️", "⏰", "📍", "☕"];

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const t = new Date();
  const y = new Date(Date.now() - 864e5);
  if (d.toDateString() === t.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};

export function useThread(chatId: string | undefined) {
  const chat = useOS((s) => s.chats.find((c) => c.id === chatId));
  const all = useOS((s) => s.messages);
  const messages = React.useMemo(() => all.filter((m) => m.chatId === chatId).sort((a, b) => a.at.localeCompare(b.at)), [all, chatId]);
  return { chat, messages };
}

/** Send, and if the other side is not online within a few seconds, let them answer for themselves. */
export function useSend(chat: Chat | undefined, me: string) {
  const sendMessage = useOS((s) => s.sendMessage);
  return React.useCallback((text: string, extra?: Partial<Message>) => {
    if (!chat) return;
    const m = sendMessage(chat.id, me, text, extra);
    const other = chat.members.find((x) => x !== me);
    if (!other || other.startsWith("u_")) return;
    const wait = 2600 + Math.random() * 2400;
    setTimeout(() => {
      if (isPresent(other)) return;
      const st = useOS.getState();
      if (st.messages.some((x) => x.chatId === chat.id && x.from === other && x.at > m.at)) return;
      const r = autoReply(chat, me, text, st.people);
      if (!r) return;
      const iv = setInterval(() => pingTyping(chat.id, r.from), 900);
      pingTyping(chat.id, r.from);
      setTimeout(() => {
        clearInterval(iv);
        if (useOS.getState().messages.some((x) => x.chatId === chat.id && x.from === other && x.at > m.at)) return;
        useOS.getState().sendMessage(chat.id, r.from, r.text, { readBy: [r.from, me] });
      }, 1800 + Math.min(2500, r.text.length * 25));
    }, wait);
  }, [chat, me, sendMessage]);
}

function EmptyThread({ person, title }: { person?: { name: string; avatar?: string; title?: string }; title?: string }) {
  return (
    <div className="flex flex-col items-center px-6 pb-6 pt-14 text-center">
      <Avatar person={person} size={64} />
      <div className="mt-3 text-[17px] font-semibold">{person?.name}</div>
      <div className="text-[13px] text-muted">{person?.title}</div>
      <div className="mt-4 max-w-[260px] text-[14px] text-muted">Ask about {title ?? "the home"}, book a viewing or make an offer. Replies usually come within minutes.</div>
    </div>
  );
}

export function Thread({ chatId, me, compact, className }: { chatId: string; me: string; compact?: boolean; className?: string }) {
  const { chat, messages } = useThread(chatId);
  const people = useOS((s) => s.people);
  const markRead = useOS((s) => s.markRead);
  const react = useOS((s) => s.react);
  const typing = useTyping(chatId, me);
  const end = React.useRef<HTMLDivElement>(null);
  const [picker, setPicker] = React.useState<string | null>(null);
  React.useEffect(() => { markRead(chatId, me); }, [messages.length, chatId, me, markRead]);
  React.useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [messages.length, typing.length]);
  const other = chat?.members.find((m) => m !== me);
  let last = "";
  return (
    <div className={cn("space-y-1", className)} onClick={() => setPicker(null)}>
      {!messages.length && <EmptyThread person={people.find((p) => p.id === other)} title={chat?.title} />}
      {messages.map((m, i) => {
        const d = dayLabel(m.at);
        const sep = d !== last; last = d;
        const mine = m.from === me;
        const prev = messages[i - 1];
        const nextM = messages[i + 1];
        const firstOfRun = !prev || prev.from !== m.from || sep;
        const lastOfRun = !nextM || nextM.from !== m.from || dayLabel(nextM.at) !== d;
        const sender = people.find((p) => p.id === m.from);
        const seen = mine && other && m.readBy.includes(other);
        return (
          <React.Fragment key={m.id}>
            {sep && <div className="py-3 text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle">{d}</div>}
            {m.kind === "system" ? (
              <div className="flex justify-center py-1"><span className="inline-flex max-w-[90%] items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1 text-center text-[12px] font-medium text-muted"><Icon name={m.icon ?? "info"} className="size-3.5 shrink-0 text-brand-ink" />{m.text}</span></div>
            ) : (
              <motion.div initial={m.at > new Date(Date.now() - 8000).toISOString() ? { opacity: 0, y: 8, scale: 0.97 } : false} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 34 }}
                className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", firstOfRun && "pt-1.5")}>
                {!mine && !compact && <span className="w-7 shrink-0">{lastOfRun && <Avatar person={sender} size={28} />}</span>}
                <div className={cn("relative max-w-[78%]", mine ? "items-end" : "items-start")}>
                  <button type="button" onClick={(e) => { e.stopPropagation(); setPicker(picker === m.id ? null : m.id); }}
                    className={cn("block text-start", m.kind === "file" ? "" : cn("rounded-[20px] px-3.5 py-2 text-[15px] leading-[1.38]", mine ? "bg-brand text-white" : "bg-surface-3 text-foreground", lastOfRun && (mine ? "rounded-ee-[6px]" : "rounded-es-[6px]")))}>
                    {m.kind === "file" ? (
                      <span className={cn("flex w-[230px] items-center gap-3 rounded-[16px] p-3 edge", mine ? "bg-brand/90 text-white" : "bg-surface")}>
                        <span className="grid size-10 place-items-center rounded-[10px] bg-danger-soft text-danger"><Icon name="file-text" className="size-5" /></span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{m.file?.name}</span><span className={cn("block text-[12px]", mine ? "text-white/70" : "text-muted")}>{m.file?.size} · PDF</span></span>
                        <Icon name="download" className="size-4 opacity-70" />
                      </span>
                    ) : <span className="whitespace-pre-wrap break-words">{m.text}</span>}
                  </button>
                  {m.reactions && Object.keys(m.reactions).length > 0 && (
                    <span className={cn("absolute -bottom-3 flex gap-0.5 rounded-full bg-surface px-1.5 py-0.5 text-[12px] shadow-2 edge", mine ? "end-2" : "start-2")}>
                      {Object.entries(m.reactions).map(([e, who]) => <button key={e} type="button" onClick={() => react(m.id, e, me)} className={cn("flex items-center gap-0.5", who.includes(me) && "font-semibold")}>{e}{who.length > 1 && <span className="text-[10px] tabular">{who.length}</span>}</button>)}
                    </span>
                  )}
                  <AnimatePresence>
                    {picker === m.id && (
                      <motion.div initial={{ opacity: 0, scale: 0.85, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: "spring", stiffness: 520, damping: 30 }}
                        className={cn("absolute -top-12 z-20 flex gap-1 rounded-full bg-surface p-1.5 shadow-3 edge", mine ? "end-0" : "start-0")}>
                        {QUICK_REACTIONS.map((e) => <button key={e} type="button" onClick={(ev) => { ev.stopPropagation(); react(m.id, e, me); setPicker(null); }} className="grid size-8 place-items-center rounded-full text-[20px] transition-transform hover:scale-125">{e}</button>)}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {lastOfRun && <div className={cn("mt-1 flex items-center gap-1 px-1 text-[11px] text-subtle", mine ? "justify-end" : "justify-start", m.reactions && Object.keys(m.reactions).length && "mt-4")}>{hhmm(m.at)}{mine && <Icon name={seen ? "check-check" : "check"} className={cn("size-3.5", seen && "text-brand-ink")} />}{mine && seen && i === messages.length - 1 && <span>Read</span>}</div>}
                </div>
              </motion.div>
            )}
          </React.Fragment>
        );
      })}
      <AnimatePresence>
        {typing.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-end gap-2 pt-1.5">
            {!compact && <Avatar person={people.find((p) => p.id === typing[0])} size={28} />}
            <span className="flex gap-1 rounded-[20px] rounded-es-[6px] bg-surface-3 px-4 py-3">{[0, 1, 2].map((i) => <motion.span key={i} className="size-2 rounded-full bg-gray-8" animate={{ y: [0, -4, 0], opacity: [0.5, 1, 0.5] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />)}</span>
          </motion.div>
        )}
      </AnimatePresence>
      <div ref={end} className="h-1" />
    </div>
  );
}

export function Composer({ chat, me, placeholder, quick, className }: { chat: Chat | undefined; me: string; placeholder?: string; quick?: [string, string][]; className?: string }) {
  const send = useSend(chat, me);
  const fresh = useOS((s) => !!chat && !s.messages.some((m) => m.chatId === chat.id));
  const [text, setText] = React.useState("");
  const [emoji, setEmoji] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const lastPing = React.useRef(0);
  const submit = () => { const v = text.trim(); if (!v) return; send(v); setText(""); setEmoji(false); };
  return (
    <div className={cn("relative", className)}>
      <AnimatePresence>
        {emoji && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.16 }} className="absolute bottom-full start-0 mb-2 grid w-[300px] grid-cols-8 gap-0.5 rounded-[18px] bg-surface p-2 shadow-3 edge">
            {EMOJI.map((e) => <button key={e} type="button" onClick={() => setText((t) => t + e)} className="grid size-8 place-items-center rounded-[8px] text-[20px] hover:bg-surface-3">{e}</button>)}
          </motion.div>
        )}
      </AnimatePresence>
      {quick && quick.length > 0 && <div className="mb-2 flex gap-1.5 overflow-x-auto scrollbar-none">{quick.map(([k, v]) => <button key={k} type="button" onClick={() => setText(v)} className="h-7 shrink-0 rounded-full bg-surface-3 px-3 text-[12px] font-semibold text-muted transition-colors hover:text-foreground">{k}</button>)}</div>}
      <div className="flex items-end gap-1.5">
        <button type="button" onClick={() => fileRef.current?.click()} className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-3" aria-label="Attach"><Icon name="plus" className="size-[22px]" /></button>
        <input ref={fileRef} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) send(f.name, { kind: "file", file: { name: f.name, size: f.size > 1e6 ? `${(f.size / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1000))} KB` } }); e.target.value = ""; }} />
        <div className="flex min-h-10 flex-1 items-end rounded-[20px] bg-surface-3 pe-1">
          <textarea autoFocus={fresh} value={text} rows={1} onChange={(e) => { setText(e.target.value); if (chat && Date.now() - lastPing.current > 1200) { pingTyping(chat.id, me); lastPing.current = Date.now(); } }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }} placeholder={placeholder ?? "Message"}
            className="max-h-28 min-h-10 flex-1 resize-none bg-transparent px-4 py-2.5 text-[15px] outline-none placeholder:text-subtle" />
          <button type="button" onClick={() => setEmoji(!emoji)} className="grid size-8 shrink-0 place-items-center self-end rounded-full text-muted hover:text-foreground mb-1" aria-label="Emoji"><Icon name="smile" className="size-[20px]" /></button>
        </div>
        <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={submit} disabled={!text.trim()} className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white transition-opacity disabled:opacity-30" aria-label="Send"><Icon name="arrow-up" className="size-5" strokeWidth={2.4} /></motion.button>
      </div>
    </div>
  );
}

/** Chats a person is in, newest activity first, with unread counts. */
export function useInbox(me: string, kind?: Chat["kind"]) {
  const chats = useOS((s) => s.chats);
  const messages = useOS((s) => s.messages);
  return React.useMemo(() => chats.filter((c) => c.members.includes(me) && (!kind || c.kind === kind)).map((c) => {
    const ms = messages.filter((m) => m.chatId === c.id);
    const last = ms.reduce<Message | undefined>((a, m) => (!a || m.at > a.at ? m : a), undefined);
    return { chat: c, last, unread: ms.filter((m) => !m.readBy.includes(me)).length };
  }).filter((x) => x.last).sort((a, b) => (b.last!.at).localeCompare(a.last!.at)), [chats, messages, me, kind]);
}
