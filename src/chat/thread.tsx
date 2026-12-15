import * as React from "react";
import { useMedia } from "@/lib/media";
import { photo } from "@/os/media";

/** A message's picture: a photo the person sent (a data URL or a link), or a photo of a home by its key. */
const mediaSrc = (m: string, w: number) => (/^(data:|https?:|blob:|\/)/.test(m) ? m : photo(m, w));
import { create } from "zustand";
import { AnimatePresence, motion } from "motion/react";
import { CARE_ID } from "@/os/chat";
import { useOS } from "@/os/store";
import { autoReply } from "@/os/chat";
import type { Chat, Message } from "@/os/types";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { isPresent, pingTyping, stopTyping, useTyping } from "@/lib/live";
import { publish } from "@/lib/relay";
import { sound } from "@/lib/sound";
import { fakeWave, startCall } from "@/lib/calls";
import { answer } from "@/ai/engine";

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

/** If the other side is not online within a few seconds, let them answer: typing, then a reply that fits the chat. */
export function scheduleReply(chat: Chat, me: string, text: string, m: Message, extra?: Partial<Message>) {
  const other = chat.members.find((x) => x !== me);
  if (!other || other.startsWith("u_")) return;
  const wait = 1800 + Math.random() * 1800;
  setTimeout(() => {
    if (isPresent(other)) return;
    const st = useOS.getState();
    if (st.messages.some((x) => x.chatId === chat.id && x.from === other && x.at > m.at)) return;
    const r = replyFor(chat, me, text, extra);
    if (!r) return;
    const iv = setInterval(() => pingTyping(chat.id, r.from), 900);
    pingTyping(chat.id, r.from);
    setTimeout(() => {
      clearInterval(iv);
      stopTyping(chat.id, r.from);
      if (useOS.getState().messages.some((x) => x.chatId === chat.id && x.from === other && x.at > m.at)) return;
      const back = useOS.getState().sendMessage(chat.id, r.from, r.text, { readBy: [r.from, me] });
      void publish({ t: "msg", m: back, chat });
      sound("receive");
    }, 1400 + Math.min(2600, r.text.length * 22));
  }, wait);
}

/** Send, publish to other devices, and schedule the other side's answer. */
export function useSend(chat: Chat | undefined, me: string) {
  const sendMessage = useOS((s) => s.sendMessage);
  return React.useCallback((text: string, extra?: Partial<Message>) => {
    if (!chat) return;
    const m = sendMessage(chat.id, me, text, extra);
    sound("send");
    void publish({ t: "msg", m, chat });
    scheduleReply(chat, me, text, m, extra);
  }, [chat, me, sendMessage]);
}

/** The other side's reply when no one is online: Amlak Care reads the customer's own record, agents keep to the deal. */
function replyFor(chat: Chat, me: string, text: string, extra?: Partial<Message>): { from: string; text: string } | null {
  const st = useOS.getState();
  const other = chat.members.find((x) => x !== me);
  if (!other) return null;
  if (extra?.kind === "voice") return { from: other, text: chat.kind === "support" ? "Thanks for the voice message. I've listened to it and I'm on it now; I'll update you here." : "Got your voice note 👍 I'll come back to you on that shortly." };
  if (extra?.kind === "image") return { from: other, text: chat.kind === "support" ? "Thanks, I've received the photo and added it to your file." : "Thanks for the photo, that helps. I'll check with the owner." };
  if (chat.kind === "support" && me === CARE_ID) {
    const lines = ["Thank you 🙏", "Great, thanks for the update.", "Perfect, I'll check the app now 👍", "Thanks Mariam, that helps.", "Understood, I'll send it today."];
    return { from: other, text: lines[(text.length + st.messages.length) % lines.length] };
  }
  if (chat.kind === "support") {
    const a = answer(text, me);
    const first = a.text.split("\n").filter(Boolean).slice(0, 2).join(" ");
    if (a.text && !/^Hi .*I can find homes/.test(a.text)) return { from: other, text: first.length > 420 ? first.slice(0, 417) + "…" : first };
  }
  return autoReply(chat, me, text, st.people);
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

const useReply = create<{ by: Record<string, string | undefined>; set: (chatId: string, id?: string) => void }>((set) => ({ by: {}, set: (chatId, id) => set((s) => ({ by: { ...s.by, [chatId]: id } })) }));

export function Thread({ chatId, me, compact, className }: { chatId: string; me: string; compact?: boolean; className?: string }) {
  const { chat, messages } = useThread(chatId);
  const people = useOS((s) => s.people);
  const markRead = useOS((s) => s.markRead);
  const react = useOS((s) => s.react);
  const setReply = useReply((s) => s.set);
  const typing = useTyping(chatId, me);
  const end = React.useRef<HTMLDivElement>(null);
  const [picker, setPicker] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState<string | null>(null);
  React.useEffect(() => {
    const unread = useOS.getState().messages.some((m) => m.chatId === chatId && !m.readBy.includes(me));
    if (unread) { markRead(chatId, me); void publish({ t: "read", chatId, by: me }); }
  }, [messages.length, chatId, me, markRead]);
  // Opening a conversation lands on the latest message at once; later messages glide into view.
  const opened = React.useRef(false);
  React.useLayoutEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: opened.current ? "smooth" : "auto" }); opened.current = true; }, [messages.length, typing.length]);
  React.useEffect(() => { opened.current = false; }, [chatId]);
  const other = chat?.members.find((m) => m !== me);
  const doReact = (id: string, e: string) => {
    react(id, e, me);
    const on = (useOS.getState().messages.find((x) => x.id === id)?.reactions?.[e] ?? []).includes(me);
    if (on) { sound("like"); try { navigator.vibrate?.(8); } catch { /* not supported */ } }
    void publish({ t: "react", id, emoji: e, by: me, on });
  };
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
        const quoted = m.replyTo ? messages.find((x) => x.id === m.replyTo) : undefined;
        return (
          <React.Fragment key={m.id}>
            {sep && <div className="py-3 text-center text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle">{d}</div>}
            {m.kind === "system" ? (
              <div className="flex justify-center py-1"><span className="inline-flex max-w-[90%] items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1 text-center text-[12px] font-medium text-muted"><Icon name={m.icon ?? "info"} className="size-3.5 shrink-0 text-brand-ink" />{m.text}</span></div>
            ) : m.kind === "call" ? (
              <CallLog m={m} mine={mine} other={other} chatId={chatId} />
            ) : (
              <motion.div initial={m.at > new Date(Date.now() - 8000).toISOString() ? { opacity: 0, y: 8, scale: 0.97 } : false} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 34 }}
                drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.18} onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 50) { setReply(chatId, m.id); sound("tick"); } }}
                className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", firstOfRun && "pt-1.5", m.reactions && Object.keys(m.reactions).length > 0 && !lastOfRun && "pb-3.5")}>
                {!mine && !compact && <span className="w-7 shrink-0">{lastOfRun && <Avatar person={sender} size={28} />}</span>}
                <div className={cn("relative max-w-[78%]", mine ? "items-end" : "items-start")}>
                  <div className="relative">
                  <div role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); setPicker(picker === m.id ? null : m.id); }} onDoubleClick={(e) => { e.stopPropagation(); doReact(m.id, "❤️"); }}
                    className={cn("block text-start", m.kind === "file" || m.kind === "image" ? "" : cn("rounded-[20px] px-3.5 py-2 text-[15px] leading-[1.38]", mine ? "bg-brand text-brand-fg" : "bg-surface-3 text-foreground", lastOfRun && (mine ? "rounded-ee-[6px]" : "rounded-es-[6px]")))}>
                    {quoted && <span className={cn("mb-1.5 block border-s-2 ps-2 text-[12.5px] leading-snug", mine ? "border-current/50 opacity-80" : "border-brand opacity-90")}><span className="block font-semibold">{quoted.from === me ? "You" : people.find((p) => p.id === quoted.from)?.name.split(" ")[0]}</span><span className="line-clamp-2">{quoted.kind === "voice" ? "Voice message" : quoted.kind === "image" ? "Photo" : quoted.text}</span></span>}
                    {m.kind === "file" ? (
                      <span className={cn("flex w-[230px] items-center gap-3 rounded-[16px] p-3 edge", mine ? "bg-brand/90 text-brand-fg" : "bg-surface")}>
                        <span className="grid size-10 place-items-center rounded-[10px] bg-danger-soft text-danger"><Icon name="file-text" className="size-5" /></span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{m.file?.name}</span><span className="block text-[12px] opacity-70">{m.file?.size} · PDF</span></span>
                        <Icon name="download" className="size-4 opacity-70" />
                      </span>
                    ) : m.kind === "image" ? (
                      <span className="block overflow-hidden rounded-[18px] edge" onClick={(e) => { e.stopPropagation(); setZoom(m.media ? mediaSrc(m.media, 1200) : null); }}>{m.media ? <img src={mediaSrc(m.media, 600)} alt="" loading="lazy" className="block max-h-[320px] w-[240px] object-cover" /> : <span className="grid h-40 w-[240px] place-items-center bg-surface-3 text-[13px] text-muted">Photo</span>}{m.text && m.text !== "Photo" && <span className="block bg-surface px-3 py-2 text-[14px]">{m.text}</span>}</span>
                    ) : m.kind === "voice" ? (
                      <VoiceBubble m={m} mine={mine} />
                    ) : <span className="whitespace-pre-wrap break-words">{m.text}</span>}
                  </div>
                  {m.reactions && Object.keys(m.reactions).length > 0 && (
                    <span className={cn("absolute -bottom-3 flex gap-0.5 rounded-full bg-surface px-1.5 py-0.5 text-[12px] shadow-2 edge", mine ? "end-2" : "start-2")}>
                      {Object.entries(m.reactions).map(([e, who]) => <button key={e} type="button" onClick={() => doReact(m.id, e)} className={cn("flex items-center gap-0.5", who.includes(me) && "font-semibold")}>{e}{who.length > 1 && <span className="text-[10px] tabular">{who.length}</span>}</button>)}
                    </span>
                  )}
                  </div>
                  <AnimatePresence>
                    {picker === m.id && (
                      <motion.div initial={{ opacity: 0, scale: 0.85, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: "spring", stiffness: 520, damping: 30 }}
                        className={cn("absolute z-20 flex items-center gap-1 rounded-full bg-surface p-1.5 shadow-3 edge", i < 2 ? "top-full mt-2" : "-top-12", mine ? "end-0" : "start-0")}>
                        {QUICK_REACTIONS.map((e) => <button key={e} type="button" onClick={(ev) => { ev.stopPropagation(); doReact(m.id, e); setPicker(null); }} className="grid size-8 place-items-center rounded-full text-[20px] transition-transform hover:scale-125">{e}</button>)}
                        <span className="mx-0.5 h-5 w-px bg-[var(--border)]" />
                        <button type="button" onClick={(ev) => { ev.stopPropagation(); setReply(chatId, m.id); setPicker(null); }} className="grid size-8 place-items-center rounded-full text-muted hover:bg-surface-3 hover:text-foreground" aria-label="Reply"><Icon name="reply" className="size-4" /></button>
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
      <AnimatePresence>{zoom && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoom(null)} className="fixed inset-0 z-[90] grid place-items-center bg-black/85 p-6"><img src={zoom} alt="" className="max-h-full max-w-full rounded-[16px] object-contain" /></motion.div>}</AnimatePresence>
    </div>
  );
}

function CallLog({ m, mine, other, chatId }: { m: Message; mine: boolean; other?: string; chatId: string }) {
  const c = m.call;
  const missed = c?.missed;
  const label = c?.ai ? "Amlak AI voice assistant" : missed ? (mine ? "No answer" : "Missed call") : c?.video ? "Video call" : "Voice call";
  return (
    <div className="flex justify-center py-1.5">
      <span className={cn("inline-flex items-center gap-2.5 rounded-[16px] bg-surface-2 py-2 ps-2.5 pe-2 text-[13px] hairline")}>
        <span className={cn("grid size-8 place-items-center rounded-full", missed ? "bg-danger-soft text-danger" : "bg-success-soft text-success")}><Icon name={c?.video ? "video" : missed ? "phone-missed" : "phone"} className="size-4" /></span>
        <span className="leading-tight"><span className="block font-semibold">{label}</span><span className="block text-[11.5px] text-muted">{hhmm(m.at)}{c && c.secs > 0 && ` · ${Math.floor(c.secs / 60)}:${String(c.secs % 60).padStart(2, "0")}`}</span></span>
        {other && <button type="button" onClick={() => void startCall(other, chatId, !!c?.video)} className="ms-1 h-8 rounded-full bg-brand-soft px-3 text-[12px] font-semibold text-brand-ink">Call back</button>}
      </span>
    </div>
  );
}

function VoiceBubble({ m, mine }: { m: Message; mine: boolean }) {
  const a = React.useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [t, setT] = React.useState(0);
  const dur = m.duration ?? 1;
  const wave = m.wave ?? fakeWave(dur);
  useMedia(a);
  const toggle = (e: React.MouseEvent) => { e.stopPropagation(); const el = a.current; if (!el) return; if (el.paused) void el.play(); else el.pause(); };
  return (
    <span className="flex w-[206px] items-center gap-2">
      <button type="button" onClick={toggle} className={cn("grid size-9 shrink-0 place-items-center rounded-full", mine ? "bg-white/25" : "bg-brand text-brand-fg")} aria-label={playing ? "Pause" : "Play"}><Icon name={playing ? "pause" : "play"} className="size-4" weight="fill" /></button>
      <span className="flex h-7 flex-1 items-center gap-[2px]">{wave.map((v, i) => <span key={i} className={cn("w-[3px] rounded-full transition-colors", i / wave.length <= t / dur ? (mine ? "bg-current" : "bg-brand") : mine ? "bg-current/40" : "bg-gray-7")} style={{ height: `${Math.max(14, v * 100)}%` }} />)}</span>
      <span className="w-8 shrink-0 text-end text-[12px] tabular opacity-80">{Math.floor((playing ? t : dur) / 60)}:{String(Math.floor((playing ? t : dur) % 60)).padStart(2, "0")}</span>
      {m.media && <audio ref={a} src={m.media} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setT(0); }} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} />}
    </span>
  );
}

/** Shrink a photo to send it: longest side 1280px, JPEG. */
function shrink(file: File): Promise<string> {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1280 / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.src = String(r.result);
    };
    r.readAsDataURL(file);
  });
}

export function Composer({ chat, me, placeholder, quick, className }: { chat: Chat | undefined; me: string; placeholder?: string; quick?: [string, string][]; className?: string }) {
  const send = useSend(chat, me);
  const fresh = useOS((s) => !!chat && !s.messages.some((m) => m.chatId === chat.id));
  const people = useOS((s) => s.people);
  const replyId = useReply((s) => (chat ? s.by[chat.id] : undefined));
  const setReply = useReply((s) => s.set);
  const replyMsg = useOS((s) => s.messages.find((m) => m.id === replyId));
  const [text, setText] = React.useState("");
  const [emoji, setEmoji] = React.useState(false);
  const [attach, setAttach] = React.useState(false);
  const [rec, setRec] = React.useState<{ start: number; r: MediaRecorder; chunks: Blob[]; stream: MediaStream } | null>(null);
  const [, tick] = React.useState(0);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const photoRef = React.useRef<HTMLInputElement>(null);
  const lastPing = React.useRef(0);
  React.useEffect(() => { if (!rec) return; const t = setInterval(() => tick((n) => n + 1), 250); return () => clearInterval(t); }, [rec]);
  const withReply = (extra: Partial<Message> = {}) => { const e = replyId ? { ...extra, replyTo: replyId } : extra; if (chat) setReply(chat.id, undefined); return e; };
  const submit = () => { const v = text.trim(); if (!v) return; send(v, withReply()); setText(""); setEmoji(false); };
  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream); const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.start(); sound("record");
      setRec({ start: Date.now(), r, chunks, stream });
    } catch { /* microphone refused */ }
  };
  const stopRec = (keep: boolean) => {
    if (!rec) return;
    const { r, chunks, stream, start } = rec;
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (!keep) return;
      const secs = Math.max(1, Math.round((Date.now() - start) / 1000));
      const fr = new FileReader();
      fr.onload = () => send("Voice message", withReply({ kind: "voice", media: String(fr.result), duration: secs, wave: fakeWave(secs) }));
      fr.readAsDataURL(new Blob(chunks, { type: r.mimeType || "audio/webm" }));
    };
    r.stop(); setRec(null);
  };
  const recSecs = rec ? Math.round((Date.now() - rec.start) / 1000) : 0;
  return (
    <div className={cn("relative", className)}>
      <AnimatePresence>
        {emoji && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.16 }} className="absolute bottom-full start-0 z-20 mb-2 grid w-[300px] grid-cols-8 gap-0.5 rounded-[18px] bg-surface p-2 shadow-3 edge">
            {EMOJI.map((e) => <button key={e} type="button" onClick={() => setText((t) => t + e)} className="grid size-8 place-items-center rounded-[8px] text-[20px] hover:bg-surface-3">{e}</button>)}
          </motion.div>
        )}
        {attach && (
          <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.16 }} className="absolute bottom-full start-0 z-20 mb-2 w-[220px] rounded-[18px] bg-surface p-1.5 shadow-3 edge">
            {([["image", "Photo", () => photoRef.current?.click()], ["file-text", "Document", () => fileRef.current?.click()], ["map-pin", "Location", () => send("📍 Shared location: Dubai Marina, Marina Walk", withReply())]] as [string, string, () => void][]).map(([i, l, f]) => (
              <button key={l} type="button" onClick={() => { setAttach(false); f(); }} className="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-start text-[14px] font-medium hover:bg-surface-3"><span className="grid size-8 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name={i} className="size-4" /></span>{l}</button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      {replyMsg && (
        <div className="mb-2 flex items-center gap-2 rounded-[14px] bg-surface-3 px-3 py-2">
          <Icon name="reply" className="size-4 shrink-0 text-brand-ink" />
          <span className="min-w-0 flex-1 text-[13px] leading-tight"><span className="block font-semibold text-brand-ink">{replyMsg.from === me ? "You" : people.find((p) => p.id === replyMsg.from)?.name}</span><span className="block truncate text-muted">{replyMsg.kind === "voice" ? "Voice message" : replyMsg.kind === "image" ? "Photo" : replyMsg.text}</span></span>
          <button type="button" onClick={() => chat && setReply(chat.id, undefined)} className="grid size-7 place-items-center rounded-full text-muted hover:bg-surface" aria-label="Cancel reply"><Icon name="x" className="size-4" /></button>
        </div>
      )}
      {quick && quick.length > 0 && !rec && <div className="mb-2 flex gap-1.5 overflow-x-auto scrollbar-none">{quick.map(([k, v]) => <button key={k} type="button" onClick={() => setText(v)} className="h-7 shrink-0 rounded-full bg-surface-3 px-3 text-[12px] font-semibold text-muted transition-colors hover:text-foreground">{k}</button>)}</div>}
      {rec ? (
        <div className="flex h-11 items-center gap-2 rounded-full bg-surface-3 ps-2 pe-1">
          <button type="button" onClick={() => stopRec(false)} className="grid size-9 place-items-center rounded-full text-danger hover:bg-surface" aria-label="Discard"><Icon name="trash-2" className="size-[18px]" /></button>
          <span className="size-2.5 animate-pulse rounded-full bg-danger" />
          <span className="text-[14px] font-semibold tabular">{Math.floor(recSecs / 60)}:{String(recSecs % 60).padStart(2, "0")}</span>
          <span className="flex h-6 flex-1 items-center gap-[2px] overflow-hidden">{Array.from({ length: 36 }, (_, i) => <motion.span key={i} className="w-[3px] rounded-full bg-brand" animate={{ height: [4, 6 + ((i * 7) % 18), 4] }} transition={{ duration: 0.5 + (i % 5) * 0.1, repeat: Infinity }} />)}</span>
          <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => stopRec(true)} className="grid size-9 place-items-center rounded-full bg-brand text-brand-fg" aria-label="Send voice message"><Icon name="send" className="size-4" /></motion.button>
        </div>
      ) : (
        <div className="flex items-end gap-1.5">
          <button type="button" onClick={() => { setAttach(!attach); setEmoji(false); }} className={cn("grid size-10 shrink-0 place-items-center rounded-full text-muted transition-transform hover:bg-surface-3", attach && "rotate-45")} aria-label="Attach"><Icon name="plus" className="size-[22px]" /></button>
          <input ref={fileRef} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) send(f.name, withReply({ kind: "file", file: { name: f.name, size: f.size > 1e6 ? `${(f.size / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1000))} KB` } })); e.target.value = ""; }} />
          <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) send("Photo", withReply({ kind: "image", media: await shrink(f) })); e.target.value = ""; }} />
          <div className="flex min-h-10 flex-1 items-end rounded-[20px] bg-surface-3 pe-1">
            <textarea autoFocus={fresh} value={text} rows={1} onChange={(e) => { setText(e.target.value); if (chat && Date.now() - lastPing.current > 1200) { pingTyping(chat.id, me); lastPing.current = Date.now(); } }}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }} placeholder={placeholder ?? "Message"}
              className="max-h-28 min-h-10 flex-1 resize-none bg-transparent px-4 py-2.5 text-[15px] outline-none placeholder:text-subtle" />
            <button type="button" onClick={() => { setEmoji(!emoji); setAttach(false); }} className="mb-1 grid size-8 shrink-0 place-items-center self-end rounded-full text-muted hover:text-foreground" aria-label="Emoji"><Icon name="smile" className="size-[20px]" /></button>
          </div>
          {text.trim() ? (
            <motion.button type="button" initial={{ scale: 0.6 }} animate={{ scale: 1 }} whileTap={{ scale: 0.9 }} onClick={submit} className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-brand-fg" aria-label="Send"><Icon name="arrow-up" className="size-5" strokeWidth={2.4} /></motion.button>
          ) : (
            <motion.button type="button" initial={{ scale: 0.6 }} animate={{ scale: 1 }} whileTap={{ scale: 0.9 }} onClick={() => void startRec()} className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-3 text-foreground hover:bg-brand hover:text-brand-fg" aria-label="Record a voice message"><Icon name="mic" className="size-5" /></motion.button>
          )}
        </div>
      )}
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
