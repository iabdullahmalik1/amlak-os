import * as React from "react";
import { createPortal } from "react-dom";
import { useMedia, usePageVisible } from "@/lib/media";
import { AnimatePresence, motion, useMotionValue, useTransform, animate, type AnimationPlaybackControls } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { CARE_ID } from "@/os/chat";
import { REELS, STORIES, type Post, type Reel, type StoryGroup } from "@/os/social";
import { CLIPS, type ClipKey } from "@/os/videos";
import { asset, logo, avatar } from "@/os/media";
import { useAgo, useT } from "@/lib/i18n";
import { go, useRoute } from "@/lib/router";
import { cn } from "@/lib/utils";
import { sound } from "@/lib/sound";
import { publish } from "@/lib/relay";
import { messagePerson } from "@/chat/contact";
import { Icon } from "@/ui/icon";
import { Avatar, Photo } from "@/ui/kit";
import { Video, clipPoster, clipUrl } from "@/ui/video";
import { AppSheet, AppEmpty, Screen, haptic, shareLink, BarButton } from "./ui";

/*
  The social layer of the Amlak app.
  Stories: grouped by author, tap to step, hold to pause, swipe between authors, reply or react straight into a chat.
  Reels: full-screen original footage of homes and offers, laid out the way TikTok and Instagram Reels are, with a listing
  tag that opens the offer, sound, likes, saves, shares and comments.
  Community: posts, photos, video, polls, comments, trending topics and profiles.
*/

const seenKey = "amlak-stories-seen";
const mineKey = "amlak-story-mine";
const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(seenKey) ?? "[]"); } catch { return []; } };

/** Send a direct message from a story or reel: people get a chat, Amlak and partners reply through Amlak Care. */
function dm(me: string, to: string, text: string) {
  return messagePerson(me, to, text, { open: false });
}

function ClipVideo({ clip, playing, muted, className, onTime, onEnded, loop = true }: { clip: ClipKey; playing: boolean; muted: boolean; className?: string; onTime?: (t: number, d: number) => void; onEnded?: () => void; loop?: boolean }) {
  const v = React.useRef<HTMLVideoElement>(null);
  const visible = usePageVisible();
  // Plays only while this reel is the one on screen and the page itself is visible; one sound at a time (lib/media).
  useMedia(v);
  const run = playing && visible;
  React.useEffect(() => { const el = v.current; if (!el) return; if (run) el.play().catch(() => undefined); else el.pause(); }, [run, clip]);
  // React does not keep the muted property in step after mount, so set it directly; creators' reels carry their own sound.
  React.useEffect(() => { if (v.current) v.current.muted = muted; }, [muted]);
  return (
    <video ref={v} key={clip} poster={clipPoster(clip)} muted={muted} loop={loop} playsInline preload={playing ? "auto" : "metadata"}
      onTimeUpdate={(e) => onTime?.(e.currentTarget.currentTime, e.currentTarget.duration || 8)} onEnded={onEnded}
      className={cn("bg-cover bg-center object-cover", className)} style={{ backgroundImage: `url(${clipPoster(clip)})` }}>
      <source src={clipUrl(clip)} type="video/mp4" />
    </video>
  );
}

/* ----------------------------------------------------------------- Stories ---------------------------------------------------------------- */

function useMyStory() {
  const me = usePersona();
  const [img, setImg] = React.useState<string | null>(() => { try { const v = JSON.parse(localStorage.getItem(mineKey) ?? "null"); return v && v.by === me.id && Date.now() - v.at < 864e5 ? v.img : null; } catch { return null; } });
  const save = (src: string) => { setImg(src); try { localStorage.setItem(mineKey, JSON.stringify({ by: me.id, img: src, at: Date.now() })); } catch { /* storage full */ } };
  return [img, save] as const;
}

export function StoriesRow() {
  const t = useT();
  const me = usePersona();
  const [open, setOpen] = React.useState<number | null>(null);
  const [seen, setSeen] = React.useState(readSeen);
  const [mine, setMine] = useMyStory();
  const file = React.useRef<HTMLInputElement>(null);
  const mark = (id: string) => { const n = Array.from(new Set([...readSeen(), id])); try { localStorage.setItem(seenKey, JSON.stringify(n)); } catch { /* private mode */ } setSeen(n); };
  const groups: StoryGroup[] = React.useMemo(() => (mine ? [{ id: "g-me", by: me.id, name: t("Your story", "قصتك"), avatar: me.avatar, items: [{ id: "st-me", image: mine, title: "", text: "" }] }, ...STORIES] : STORIES), [mine, me.id, me.avatar, t]);
  const unseenFirst = groups.map((g, i) => ({ g, i, unseen: g.items.some((x) => !seen.includes(x.id)) })).sort((a, b) => Number(b.unseen) - Number(a.unseen) || a.i - b.i);
  const pick = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => { const c = document.createElement("canvas"); const k = Math.min(1, 1080 / img.height); c.width = img.width * k; c.height = img.height * k; c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height); setMine(c.toDataURL("image/jpeg", 0.8)); sound("success"); toast.success(t("Added to your story", "أضيفت إلى قصتك"), { description: t("Visible to your followers for 24 hours.", "لمدة 24 ساعة") }); }; img.src = String(r.result); };
    r.readAsDataURL(f);
  };
  return (
    <>
      <div className="fade-x mt-3 flex gap-3 overflow-x-auto px-5 pb-1 scrollbar-none">
        {!mine && (
          <button type="button" onClick={() => file.current?.click()} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
            <span className="relative grid size-[68px] place-items-center rounded-full bg-surface-3 p-[2.5px]">
              <span className="grid size-full place-items-center overflow-hidden rounded-full border-[2.5px] border-background"><Avatar person={me} size={58} /></span>
              <span className="absolute -bottom-0.5 -end-0.5 grid size-6 place-items-center rounded-full border-2 border-background bg-brand text-brand-fg"><Icon name="plus" className="size-3.5" strokeWidth={3} /></span>
            </span>
            <span className="w-full truncate text-center text-[11px] font-medium text-muted">{t("Your story", "قصتك")}</span>
          </button>
        )}
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" onClick={() => go("c.reels")} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
          <span className="grid size-[68px] place-items-center rounded-full bg-[conic-gradient(from_140deg,#e5cb2e,#0c653a,#1fa463,#e5cb2e)] p-[2.5px]"><span className="grid size-full place-items-center rounded-full border-[2.5px] border-background bg-[#03110d]"><Icon name="clapperboard" className="size-6 text-[#e5cb2e]" /></span></span>
          <span className="w-full truncate text-center text-[11px] font-semibold">{t("Reels", "ريلز")}</span>
        </button>
        {unseenFirst.map(({ g, i, unseen }) => (
          <motion.button key={g.id} type="button" whileTap={{ scale: 0.94 }} onClick={() => { setOpen(i); sound("open"); }} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
            <span className={cn("grid size-[68px] place-items-center rounded-full p-[2.5px]", unseen ? "bg-[conic-gradient(from_200deg,#e5cb2e,#1fa463,#0c653a,#e5cb2e)]" : "bg-surface-3")}>
              <span className="grid size-full place-items-center overflow-hidden rounded-full border-[2.5px] border-background bg-white">
                {g.id === "g-me" ? <Avatar person={me} size={58} /> : g.avatar ? <img src={avatar(g.avatar)} alt="" className="size-full object-cover" /> : <img src={logo(g.logo)} alt="" className="size-[70%] object-contain" />}
              </span>
            </span>
            <span className={cn("w-full truncate text-center text-[11px]", unseen ? "font-semibold" : "text-muted")}>{g.name}</span>
          </motion.button>
        ))}
      </div>
      <StoryViewer groups={groups} start={open} onClose={() => setOpen(null)} onSeen={mark} />
    </>
  );
}

const DURATION = 7;

function StoryViewer({ groups, start, onClose, onSeen }: { groups: StoryGroup[]; start: number | null; onClose: () => void; onSeen: (id: string) => void }) {
  const me = usePersona();
  const [g, setG] = React.useState(0);
  const [k, setK] = React.useState(0);
  const [held, setHeld] = React.useState(false);
  const [typing, setTyping] = React.useState(false);
  const [muted, setMuted] = React.useState(true);
  const [reply, setReply] = React.useState("");
  const [flash, setFlash] = React.useState<string | null>(null);
  const prog = useMotionValue(0);
  const ctl = React.useRef<AnimationPlaybackControls | null>(null);
  const y = useMotionValue(0);
  const fade = useTransform(y, [0, 300], [1, 0.4]);
  React.useEffect(() => { if (start !== null) { setG(start); setK(0); } }, [start]);
  const group = start !== null ? groups[g] : undefined;
  const item = group?.items[k];
  const paused = held || typing;
  const next = React.useCallback(() => {
    if (!group) return;
    if (k < group.items.length - 1) setK(k + 1);
    else if (g < groups.length - 1) { setG(g + 1); setK(0); }
    else onClose();
  }, [group, k, g, groups.length, onClose]);
  const prev = () => { if (k > 0) setK(k - 1); else if (g > 0) { setG(g - 1); setK(0); } };
  React.useEffect(() => {
    if (!item) return;
    onSeen(item.id);
    prog.set(0);
    ctl.current = animate(prog, 1, { duration: DURATION, ease: "linear", onComplete: next });
    return () => ctl.current?.stop();
  }, [item?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (paused) ctl.current?.pause(); else ctl.current?.play(); }, [paused]);
  const host = typeof document !== "undefined" ? document.getElementById("app-portal") : null;
  if (!host) return null;
  const sendReply = (text: string) => {
    if (!group || !text.trim()) return;
    dm(me.id, group.by, item?.title ? `Replying to your story "${item.title}": ${text.trim()}` : text.trim());
    setReply(""); setTyping(false);
    setFlash(text.length <= 2 ? text : "Sent");
    setTimeout(() => setFlash(null), 900);
    haptic(10);
  };
  const isMine = group?.id === "g-me";
  return createPortal(
    <AnimatePresence>
      {group && item && (
        <motion.div key="story" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }} className="absolute inset-0 z-[90] overflow-hidden rounded-[inherit] bg-black">
          <motion.div drag={typing ? false : true} dragDirectionLock dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }} dragElastic={{ top: 0, bottom: 0.6, left: 0.25, right: 0.25 }} style={{ y, opacity: fade }}
            onDragEnd={(_, info) => { if (info.offset.y > 120) onClose(); else if (info.offset.x < -70 && g < groups.length - 1) { setG(g + 1); setK(0); sound("tick"); } else if (info.offset.x > 70 && g > 0) { setG(g - 1); setK(0); sound("tick"); } }}
            className="absolute inset-0">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={`${group.id}-${item.id}`} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="absolute inset-0">
                {item.clip ? <ClipVideo clip={item.clip} playing={!paused} muted={muted} className="size-full" /> : <img src={item.image} alt="" className="size-full object-cover" />}
              </motion.div>
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.55),transparent_22%,transparent_50%,rgb(0_0_0/0.85))]" />
            <div className="absolute inset-x-3 flex gap-1" style={{ top: "calc(var(--status-h) + 8px)" }}>
              {group.items.map((x, j) => <span key={x.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">{j < k ? <span className="block size-full bg-white" /> : j === k ? <motion.span className="block h-full origin-left bg-white" style={{ scaleX: prog }} /> : null}</span>)}
            </div>
            <div className="absolute inset-x-3 z-[2] flex items-center gap-2.5 text-white" style={{ top: "calc(var(--status-h) + 20px)" }}>
              <span className="grid size-9 place-items-center overflow-hidden rounded-full bg-white">{isMine ? <Avatar person={me} size={36} /> : group.avatar ? <img src={avatar(group.avatar)} alt="" className="size-full object-cover" /> : <img src={logo(group.logo)} alt="" className="size-[70%] object-contain" />}</span>
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{group.name}<span className="ms-2 font-normal text-white/65">{k + 1 > 1 ? `${k + 1}h` : "now"}</span></span>
              {paused && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold backdrop-blur">Paused</span>}
              {item.clip && <BarButton tone="light" icon={muted ? "volume-off" : "volume-2"} label={muted ? "Turn sound on" : "Turn sound off"} onClick={() => setMuted(!muted)} />}
              <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full" aria-label="Close"><Icon name="x" className="size-6" /></button>
            </div>
            {/* Tap left to go back, right to go on, hold anywhere to pause. */}
            <div className="absolute inset-x-0 bottom-[150px] top-[90px] z-[1] flex">
              <button type="button" aria-label="Previous" className="w-1/3" onClick={prev} onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)} onPointerLeave={() => setHeld(false)} />
              <button type="button" aria-label="Next" className="flex-1" onClick={next} onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)} onPointerLeave={() => setHeld(false)} />
            </div>
            <div className="absolute inset-x-4 z-[2] text-white" style={{ bottom: 26 }}>
              {(item.title || item.text) && (
                <motion.div key={item.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="pointer-events-none">
                  <div className="text-[17px] font-semibold leading-tight tracking-[-0.01em] drop-shadow">{item.title}</div>
                  <div className="mt-1 line-clamp-2 text-[14px] leading-snug text-white/85 drop-shadow">{item.text}</div>
                </motion.div>
              )}
              {item.cta && <button type="button" onClick={() => { onClose(); go(item.cta![1], item.cta![2] || undefined); }} className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold text-black shadow-[0_8px_24px_rgb(0_0_0/0.35)]"><Icon name="link" className="size-4" />{item.cta[0]}</button>}
              {!isMine ? (
                <div className="mt-4 flex items-center gap-2">
                  <form className="flex h-11 min-w-0 flex-1 items-center rounded-full border border-white/45 bg-black/20 ps-4 pe-1 backdrop-blur" onSubmit={(e) => { e.preventDefault(); sendReply(reply); }}>
                    <input value={reply} onChange={(e) => setReply(e.target.value)} onFocus={() => setTyping(true)} onBlur={() => !reply && setTyping(false)} placeholder={`Reply to ${group.name}`} className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/70" />
                    {reply.trim() && <button type="submit" className="grid size-9 place-items-center rounded-full bg-white text-black" aria-label="Send"><Icon name="send" className="size-4" /></button>}
                  </form>
                  {!typing && ["❤️", "🔥", "👏"].map((e) => <motion.button key={e} type="button" whileTap={{ scale: 1.4 }} onClick={() => sendReply(e)} className="grid size-11 place-items-center text-[24px]" aria-label={`React ${e}`}>{e}</motion.button>)}
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2 text-[13px] text-white/80"><Icon name="eye" className="size-4" />Seen by 14 · your story disappears after 24 hours</div>
              )}
            </div>
            <AnimatePresence>{flash && <motion.div initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, y: -40 }} className="pointer-events-none absolute inset-0 z-[3] grid place-items-center"><span className={cn(flash.length <= 2 ? "text-[96px]" : "rounded-full bg-white/90 px-4 py-2 text-[15px] font-semibold text-black")}>{flash}</span></motion.div>}</AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    host,
  );
}

/* ------------------------------------------------------------------ Reels ----------------------------------------------------------------- */

export function Reels() {
  const route = useRoute();
  const onReels = route.screen === "c.reels";
  const me = usePersona();
  const follows = useOS((s) => s.follows[me.id]);
  const [tab, setTab] = React.useState<"for" | "following">("for");
  const [active, setActive] = React.useState(0);
  const [muted, setMuted] = React.useState(true);
  const [hint, setHint] = React.useState(true);
  const list = React.useRef<HTMLDivElement>(null);
  const reels = tab === "for" ? REELS : REELS.filter((r) => (follows ?? []).includes(r.by));
  React.useEffect(() => {
    const root = list.current;
    if (!root) return;
    // The snapped card is the one whose top sits at the scroll position: cheaper and steadier than observing every card.
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setActive(Math.round(root.scrollTop / Math.max(1, root.clientHeight)))); };
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => { root.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, [tab]);
  React.useEffect(() => { if (active > 0) setHint(false); }, [active]);
  const switchTab = (k: "for" | "following") => { setTab(k); setActive(0); list.current?.scrollTo({ top: 0 }); sound("tick"); };
  return (
    <div className="absolute inset-x-0 top-0 bg-black text-white" style={{ bottom: "var(--tabbar-h, 82px)" }}>
      <div ref={list} className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain scrollbar-none [-webkit-overflow-scrolling:touch]">
        {reels.map((r, i) => <ReelCard key={r.id} r={r} i={i} active={onReels && i === active} near={Math.abs(i - active) <= 1} muted={muted} onUnmute={() => setMuted(false)} />)}
        {!reels.length && <div className="grid h-full place-items-center px-10 text-center"><div><Icon name="users" className="mx-auto size-10 text-white/50" /><div className="mt-3 text-[17px] font-semibold">No reels from people you follow</div><div className="mt-1 text-[14px] text-white/60">Follow agents and developers from any reel to see theirs here.</div><button type="button" onClick={() => switchTab("for")} className="mt-5 h-10 rounded-full bg-white px-4 text-[14px] font-semibold text-black">See reels for you</button></div></div>}
      </div>
      <header className="pointer-events-none absolute inset-x-0 top-0 grid grid-cols-[44px_1fr_88px] items-center px-2 pb-8" style={{ paddingTop: "calc(var(--status-h) + 4px)", background: "linear-gradient(180deg,rgb(0 0 0/.42),transparent)" }}>
        <button type="button" onClick={() => go("c.community")} className="pointer-events-auto grid size-11 place-items-center" aria-label="Community"><Icon name="users" className="size-[22px] drop-shadow" /></button>
        <nav className="pointer-events-auto flex items-center justify-center gap-6 text-[16px] font-semibold" aria-label="Feeds">
          {([["following", "Following"], ["for", "For you"]] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => switchTab(k)} aria-current={tab === k} className={cn("relative py-1.5 drop-shadow transition-colors duration-200", tab === k ? "text-white" : "text-white/60")}>
              {l}{tab === k && <motion.span layoutId="reel-tab" className="absolute inset-x-1/4 -bottom-0.5 h-[2.5px] rounded-full bg-white" transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
            </button>
          ))}
        </nav>
        <div className="pointer-events-auto flex justify-end">
          <span className="flex gap-2"><BarButton tone="light" icon={muted ? "volume-off" : "volume-2"} label={muted ? "Turn sound on" : "Turn sound off"} onClick={() => { setMuted(!muted); setHint(false); sound("toggle"); }} />
          <BarButton tone="light" icon="search" label="Search" onClick={() => go("c.explore")} /></span>
        </div>
      </header>
      <AnimatePresence>{hint && reels.length > 1 && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, y: [0, -8, 0] }} exit={{ opacity: 0 }} transition={{ y: { repeat: Infinity, duration: 1.6 }, opacity: { delay: 1.2 } }} className="pointer-events-none absolute inset-x-0 bottom-24 mx-auto flex w-max items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[12.5px] font-medium backdrop-blur"><Icon name="chevron-up" className="size-4" />Swipe up for more</motion.div>}</AnimatePresence>
    </div>
  );
}

const CTA: Record<Reel["kind"], string> = { token: "Invest", rent: "Book a viewing", sale: "See the home", learn: "Open" };

function ReelCard({ r, i, active, near, muted, onUnmute }: { r: Reel; i: number; active: boolean; near: boolean; muted: boolean; onUnmute: () => void }) {
  const me = usePersona();
  const by = useOS((s) => s.people.find((p) => p.id === r.by));
  const following = useOS((s) => (s.follows[me.id] ?? []).includes(r.by));
  const follow = useOS((s) => s.follow);
  const saved = useOS((s) => (s.saved[me.id] ?? []).includes(r.id));
  const toggleSave = useOS((s) => s.toggleSave);
  const [liked, setLiked] = React.useState(false);
  const [burst, setBurst] = React.useState<{ x: number; y: number; n: number } | null>(null);
  const [comments, setComments] = React.useState(false);
  const [card, setCard] = React.useState(false);
  const [more, setMore] = React.useState(false);
  const [paused, setPaused] = React.useState(false);
  const [time, setTime] = React.useState<[number, number]>([0, 8]);
  const lastTap = React.useRef(0);
  const single = React.useRef<number | undefined>(undefined);
  React.useEffect(() => { if (!active) { setPaused(false); setMore(false); } }, [active]);
  const likes = 120 + i * 37 + (liked ? 1 : 0);
  const tap = (e: React.MouseEvent) => {
    const n = Date.now();
    const rect = e.currentTarget.getBoundingClientRect();
    if (n - lastTap.current < 280) {
      window.clearTimeout(single.current);
      if (!liked) sound("like");
      setLiked(true); setBurst({ x: e.clientX - rect.left, y: e.clientY - rect.top, n }); haptic(12);
    } else single.current = window.setTimeout(() => { if (muted) onUnmute(); else setPaused((p) => !p); }, 290);
    lastTap.current = n;
  };
  const handle = by ? by.name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "") : "amlak";
  return (
    <section data-reel={i} className="relative h-full snap-start snap-always overflow-hidden bg-black" onClick={tap} aria-label={r.title}>
      {near ? <ClipVideo clip={r.clip} playing={active && !paused} muted={muted} className="absolute inset-0 size-full" onTime={(t, d) => setTime([t, d])} /> : <img src={clipPoster(r.clip)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.72))]" />
      <AnimatePresence>{paused && <motion.span initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.3 }} transition={{ duration: 0.18 }} className="pointer-events-none absolute inset-0 grid place-items-center"><Icon name="play" weight="fill" className="ms-1 size-16 text-white/80 drop-shadow-[0_4px_16px_rgb(0_0_0/0.5)]" /></motion.span>}</AnimatePresence>
      <AnimatePresence>{burst && <motion.span key={burst.n} initial={{ scale: 0.2, opacity: 0, rotate: -15 }} animate={{ scale: [0.2, 1.3, 1], opacity: [0, 1, 0], rotate: [-15, 8, 0], y: [0, -10, -60] }} transition={{ duration: 0.9 }} className="pointer-events-none absolute" style={{ left: burst.x - 48, top: burst.y - 48 }}><Icon name="heart" weight="fill" className="size-24 text-[#ff3b5c] drop-shadow-[0_8px_30px_rgb(0_0_0/0.4)]" /></motion.span>}</AnimatePresence>

      <div className="absolute bottom-4 end-1.5 flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
        <div className="relative mb-2">
          <button type="button" onClick={() => go("c.community")} className="block rounded-full border-[1.5px] border-white" aria-label={by?.name}><Avatar person={by} size={44} /></button>
          {by && by.id !== me.id && !following && <button type="button" onClick={() => { follow(me.id, r.by); sound("success"); }} className="absolute -bottom-2.5 left-1/2 grid size-5 -translate-x-1/2 place-items-center rounded-full bg-[#ff3b5c] text-white" aria-label={`Follow ${by.name}`}><Icon name="plus" className="size-3.5" strokeWidth={3} /></button>}
        </div>
        <RailBtn icon="heart" on={liked} label={compact(likes)} onClick={() => { setLiked(!liked); if (!liked) sound("like"); haptic(); }} tone="#ff3b5c" />
        <RailBtn icon="message-circle" label={String(8 + i * 3)} onClick={() => setComments(true)} />
        <RailBtn icon="bookmark" on={saved} label={compact(40 + i * 11 + (saved ? 1 : 0))} onClick={() => { toggleSave(me.id, r.id); sound(saved ? "tick" : "success"); }} tone="#e5cb2e" />
        <RailBtn icon="send" label={compact(12 + i * 5)} onClick={() => shareLink(r.title, `${r.title} on Amlak: ${r.price}`)} />
        <motion.span animate={active && !paused ? { rotate: 360 } : { rotate: 0 }} transition={{ duration: 6, repeat: Infinity, ease: "linear" }} className="mt-1 grid size-[42px] place-items-center overflow-hidden rounded-full border-[7px] border-[#1c1c1c]"><Avatar person={by} size={28} /></motion.span>
      </div>

      <div className="absolute inset-x-3 bottom-4 pe-[64px]" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={() => setCard(true)} className="mb-2.5 flex max-w-full items-center gap-2 rounded-[10px] bg-black/40 py-1.5 pe-2.5 ps-1.5 text-start backdrop-blur-md transition-transform active:scale-[0.98]">
          <span className={cn("grid size-7 shrink-0 place-items-center rounded-[7px]", r.kind === "token" ? "bg-[#e5cb2e] text-[#062818]" : "bg-white text-black")}><Icon name={r.kind === "token" ? "chart-pie" : r.kind === "rent" ? "key" : r.kind === "learn" ? "book-open" : "home"} className="size-4" /></span>
          <span className="min-w-0"><span className="block truncate text-[13px] font-semibold leading-tight">{r.title}</span><span className="block truncate text-[11.5px] leading-tight text-white/70">{r.price}</span></span>
          <Icon name="chevron-right" className="size-4 shrink-0 text-white/70 rtl:rotate-180" />
        </button>
        <div className="flex items-center gap-1.5"><span className="truncate text-[15px] font-semibold">{by?.name}</span>{(by?.orgId || by?.id.startsWith("c_")) && <Icon name="badge-check" className="size-4 shrink-0 text-[#e5cb2e]" weight="fill" />}{by && by.id !== me.id && <button type="button" onClick={() => { follow(me.id, r.by); sound(following ? "tick" : "success"); }} className={cn("ms-1 h-7 rounded-[8px] border px-2.5 text-[12.5px] font-semibold", following ? "border-white/30 text-white/70" : "border-white/90 text-white")}>{following ? "Following" : "Follow"}</button>}</div>
        <button type="button" onClick={() => setMore(!more)} className={cn("mt-1 block text-start text-[14px] leading-snug text-white/95", !more && "line-clamp-2")}>{r.caption} {r.tags.map((t) => <span key={t} className="font-semibold">#{t} </span>)}</button>
        <div className="mt-2 flex items-center gap-1.5 text-[12px] text-white/80"><Icon name="music" className="size-3.5 shrink-0" /><span className="truncate">{CLIPS[r.clip].creator ? `Original audio · @${handle}` : `Original audio · @${handle} · footage by ${CLIPS[r.clip].by}`}</span></div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/20"><div className="h-full bg-white/90" style={{ width: `${Math.min(100, (time[0] / Math.max(0.1, time[1])) * 100)}%`, transition: "width 250ms linear" }} /></div>
      <CommentsSheet open={comments} onOpenChange={setComments} title={r.title} seed={i} />
      <ReelOffer r={r} open={card} onOpenChange={setCard} by={by?.id ?? r.by} />
    </section>
  );
}

const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : String(n));

/** The listing behind a reel, opened from its tag the way TikTok and Instagram open a product. */
function ReelOffer({ r, open, onOpenChange, by }: { r: Reel; open: boolean; onOpenChange: (o: boolean) => void; by: string }) {
  const me = usePersona();
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={r.title} footer={
      <div className="flex gap-2">
        <button type="button" onClick={() => { onOpenChange(false); go(r.target[0], r.target[1] || undefined); }} className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-brand text-[15px] font-semibold text-brand-fg">{CTA[r.kind]}<Icon name="arrow-up-right" className="size-4" /></button>
        <button type="button" onClick={() => { onOpenChange(false); const c = dm(me.id, by, `Hi, I saw your reel "${r.title}". Is it still available?`); go("c.chat", c.id); }} className="flex h-12 items-center gap-1.5 rounded-full bg-surface-3 px-4 text-[15px] font-semibold"><Icon name="message-circle" className="size-5" />Message</button>
      </div>
    }>
      <div className="flex items-center gap-3">
        <img src={clipPoster(r.clip)} alt="" className="size-16 shrink-0 rounded-[12px] object-cover" />
        <div className="min-w-0"><div className="text-[13px] text-muted">{r.sub}</div><div className="text-[20px] font-semibold tabular">{r.price}</div></div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">{r.facts.map(([k, v]) => <div key={k} className="rounded-[12px] bg-surface-2 px-3 py-2.5"><div className="text-[11.5px] text-muted">{k}</div><div className="truncate text-[14px] font-semibold">{v}</div></div>)}</div>
      <p className="mt-4 text-[14px] leading-relaxed text-muted">{r.caption}</p>
      {r.kind === "token" && <p className="mt-3 rounded-[12px] bg-surface-2 p-3 text-[12.5px] leading-relaxed text-muted">Holding shares in a property gives you a share of its rent and value. It does not give residency or visa rights.</p>}
    </AppSheet>
  );
}

function RailBtn({ icon, label, on, onClick, tone = "#fff" }: { icon: string; label: string; on?: boolean; onClick: () => void; tone?: string }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-0.5 text-white" aria-label={label}>
      <motion.span animate={on ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.35 }} className="grid size-11 place-items-center"><Icon name={icon} className="size-[30px] drop-shadow-[0_2px_6px_rgb(0_0_0/0.45)]" weight={on ? "fill" : "regular"} style={on ? { color: tone } : undefined} /></motion.span>
      <span className="text-[12px] font-semibold drop-shadow">{label}</span>
    </button>
  );
}

function CommentsSheet({ open, onOpenChange, title, seed }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; seed: number }) {
  const me = usePersona();
  const people = useOS((s) => s.people);
  const [list, setList] = React.useState(() => [["p_omars", "Is parking included?", 12], ["p_zainab", "Yes, one covered space and a storage cage 👍", 8], ["p_james", "Can I view this on video from London?", 5], ["p_zainab", "Of course. Message me and I'll set it up.", 3]].slice(0, 2 + (seed % 3)) as [string, string, number][]);
  const [likedC, setLikedC] = React.useState<number[]>([]);
  const [text, setText] = React.useState("");
  const add = () => { if (!text.trim()) return; setList([...list, [me.id, text.trim(), 0]]); setText(""); sound("send"); };
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={`${list.length} comments`} footer={
      <div className="flex items-center gap-2"><Avatar person={me} size={34} /><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} placeholder={`Comment on ${title}`} className="h-11 flex-1 rounded-full bg-surface-3 px-4 text-[15px] outline-none" />{text.trim() && <button type="button" onClick={add} className="grid size-10 place-items-center rounded-full bg-brand text-brand-fg" aria-label="Post"><Icon name="arrow-up" className="size-5" /></button>}</div>
    }>
      <div className="space-y-4 pb-2">
        {list.map(([by, tx, n], k) => { const p = people.find((x) => x.id === by); const on = likedC.includes(k); return (
          <div key={k} className="flex gap-3"><Avatar person={p} size={34} /><div className="min-w-0 flex-1"><div className="text-[13px] font-semibold">{p?.name}{p?.orgId && <Icon name="badge-check" className="ms-1 inline size-3.5 text-brand-ink" weight="fill" />}</div><div className="text-[15px] leading-snug">{tx}</div><div className="mt-1 flex gap-4 text-[12px] font-semibold text-muted"><span>{k + 1}h</span><button type="button" onClick={() => setText(`@${p?.name.split(" ")[0]} `)}>Reply</button></div></div>
            <button type="button" onClick={() => setLikedC(on ? likedC.filter((x) => x !== k) : [...likedC, k])} className="flex flex-col items-center text-[11px] text-muted" aria-label="Like comment"><Icon name="heart" className={cn("size-4", on && "text-[#ff3b5c]")} weight={on ? "fill" : "regular"} />{n + (on ? 1 : 0)}</button></div>
        ); })}
      </div>
    </AppSheet>
  );
}

/* ----------------------------------------------------------------- Community -------------------------------------------------------------- */

const FILTERS = ["For you", "Following", "Polls", "New launch", "Market", "Income", "Question", "Guide"] as const;
const TRENDING: [string, string][] = [["MG1payout", "Income"], ["SCVoffer", "New launch"], ["RentMonthly", "Market"], ["GoldenVisa", "Question"], ["NAV", "Guide"]];

export function Community() {
  const t = useT();
  const me = usePersona();
  const posts = useOS((s) => s.posts);
  const follows = useOS((s) => s.follows[me.id]);
  const [f, setF] = React.useState<(typeof FILTERS)[number]>("For you");
  const [q, setQ] = React.useState<string | null>(null);
  const [profile, setProfile] = React.useState<string | null>(null);
  const shown = posts.filter((p) => (q ? p.text.toLowerCase().includes(q.toLowerCase().replace("payout", "").replace("offer", "")) || p.tag === TRENDING.find(([k]) => k === q)?.[1] : true) && (f === "For you" || (f === "Following" ? (follows ?? []).includes(p.by) : f === "Polls" ? !!p.poll : p.tag === f)));
  return (
    <Screen title={t("Community", "المجتمع")} backTo="c.home">
      <Composer />
      <div className="mt-4 px-4">
        <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-subtle"><Icon name="trending-up" className="size-3.5" />{t("Trending", "الأكثر تداولاً")}</div>
        <div className="fade-x -mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none">{TRENDING.map(([k], i) => <button key={k} type="button" onClick={() => setQ(q === k ? null : k)} className={cn("flex shrink-0 items-center gap-2 rounded-[14px] px-3 py-2 text-start transition-colors edge", q === k ? "bg-brand text-brand-fg" : "bg-surface")}><span className="text-[13px] font-bold opacity-60">{i + 1}</span><span><span className="block text-[13.5px] font-semibold">#{k}</span><span className="block text-[11px] opacity-70">{[42, 31, 18, 15, 9][i]} posts today</span></span></button>)}</div>
      </div>
      <div className="fade-x mt-4 flex gap-2 overflow-x-auto px-4 scrollbar-none">{FILTERS.map((x) => <button key={x} type="button" onClick={() => setF(x)} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[14px] font-semibold transition-colors", f === x ? "bg-foreground text-background" : "bg-surface text-muted edge")}>{x}</button>)}</div>
      <div className="mt-3 space-y-3 px-4 pb-6">
        <AnimatePresence initial={false}>{shown.map((p) => <PostCard key={p.id} p={p} onProfile={setProfile} />)}</AnimatePresence>
        {!shown.length && <AppEmpty icon="users" title="Nothing here yet" text={f === "Following" ? "Follow agents, developers and investors to see their posts here." : "Be the first to post on this topic."} />}
      </div>
      <ProfileSheet id={profile} onClose={() => setProfile(null)} />
    </Screen>
  );
}

function Composer() {
  const t = useT();
  const me = usePersona();
  const addPost = useOS((s) => s.addPost);
  const [text, setText] = React.useState("");
  const [focus, setFocus] = React.useState(false);
  const [img, setImg] = React.useState<string | null>(null);
  const [poll, setPoll] = React.useState<string[] | null>(null);
  const [tag, setTag] = React.useState<Post["tag"]>();
  const file = React.useRef<HTMLInputElement>(null);
  const open = focus || !!text || !!img || !!poll;
  const ok = text.trim().length > 0 && (!poll || poll.filter((x) => x.trim()).length >= 2);
  const post = () => {
    if (!ok) return;
    addPost({ by: me.id, text: text.trim(), tag: tag ?? (poll || /\?\s*$/.test(text.trim()) ? "Question" : "Market"), media: img ?? undefined, poll: poll ? { options: poll.filter((x) => x.trim()).map((x, i) => ({ id: String(i), text: x.trim(), votes: [] })), closes: new Date(Date.now() + 3 * 864e5).toISOString() } : undefined });
    setText(""); setImg(null); setPoll(null); setTag(undefined); setFocus(false);
    sound("send"); haptic(10);
    toast.success(t("Posted", "تم النشر"));
  };
  const pick = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); const k = Math.min(1, 1200 / Math.max(im.width, im.height)); c.width = im.width * k; c.height = im.height * k; c.getContext("2d")?.drawImage(im, 0, 0, c.width, c.height); setImg(c.toDataURL("image/jpeg", 0.8)); }; im.src = String(r.result); };
    r.readAsDataURL(f);
  };
  return (
    <motion.div layout className="mx-4 mt-1 rounded-[20px] bg-surface p-3 edge">
      <div className="flex items-start gap-3">
        <Avatar person={me} size={38} />
        <textarea value={text} onFocus={() => setFocus(true)} onChange={(e) => setText(e.target.value)} rows={open ? 3 : 1} placeholder={poll ? t("Ask a question for the poll", "اطرح سؤال الاستطلاع") : t("Start a post", "ابدأ منشوراً")} className="min-h-[40px] flex-1 resize-none bg-transparent pt-2 text-[15px] leading-relaxed outline-none placeholder:text-subtle" />
      </div>
      {img && <div className="relative mt-2 overflow-hidden rounded-[14px]"><img src={img} alt="" className="max-h-56 w-full object-cover" /><button type="button" onClick={() => setImg(null)} className="absolute end-2 top-2 grid size-8 place-items-center rounded-full bg-black/60 text-white" aria-label="Remove photo"><Icon name="x" className="size-4" /></button></div>}
      {poll && (
        <div className="mt-2 space-y-2">
          {poll.map((o, i) => <div key={i} className="flex items-center gap-2"><input value={o} onChange={(e) => setPoll(poll.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`Option ${i + 1}`} className="h-10 flex-1 rounded-[12px] bg-surface-3 px-3 text-[14px] outline-none" />{poll.length > 2 && <button type="button" onClick={() => setPoll(poll.filter((_, j) => j !== i))} className="grid size-8 place-items-center rounded-full text-muted" aria-label="Remove option"><Icon name="x" className="size-4" /></button>}</div>)}
          <div className="flex items-center justify-between text-[12.5px]">{poll.length < 4 ? <button type="button" onClick={() => setPoll([...poll, ""])} className="font-semibold text-brand-ink">+ Add option</button> : <span />}<button type="button" onClick={() => setPoll(null)} className="font-semibold text-muted">Remove poll</button></div>
        </div>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="fade-x mt-2 flex gap-1.5 overflow-x-auto scrollbar-none">{(["Question", "Market", "Income", "Guide"] as const).map((g) => <button key={g} type="button" onClick={() => setTag(tag === g ? undefined : g)} className={cn("h-7 shrink-0 rounded-full px-2.5 text-[12px] font-semibold", tag === g ? "bg-gold-soft text-gold-ink" : "bg-surface-3 text-muted")}>#{g.toLowerCase()}</button>)}</div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mt-2 flex items-center gap-1 border-t border-[var(--border)] pt-2">
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" onClick={() => file.current?.click()} className="flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-muted hover:bg-surface-3" aria-label="Add photo"><Icon name="image" className="size-[18px] text-[#30d158]" />Photo</button>
        <button type="button" onClick={() => setPoll(poll ? null : ["", ""])} className="flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold text-muted hover:bg-surface-3" aria-label="Add poll"><Icon name="poll" className="size-[18px] text-[#e5cb2e]" />Poll</button>
        <button type="button" disabled={!ok} onClick={post} className="ms-auto h-9 rounded-full bg-brand px-4 text-[14px] font-semibold text-brand-fg transition-opacity disabled:opacity-40">{t("Post", "نشر")}</button>
      </div>
    </motion.div>
  );
}

function PostCard({ p, onProfile }: { p: Post; onProfile: (id: string) => void }) {
  const ago = useAgo();
  const me = usePersona();
  const by = useOS((s) => s.people.find((x) => x.id === p.by));
  const { likePost: like, commentPost: comment, sharePost: share, follow, votePoll, likeComment } = useOS.getState();
  const following = useOS((s) => (s.follows[me.id] ?? []).includes(p.by));
  const people = useOS((s) => s.people);
  const liked = p.likes.includes(me.id);
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  const [full, setFull] = React.useState(false);
  const long = p.text.length > 220;
  const total = p.poll?.options.reduce((a, o) => a + o.votes.length, 0) ?? 0;
  const voted = p.poll?.options.find((o) => o.votes.includes(me.id))?.id;
  const send = () => { if (!text.trim()) return; comment(p.id, me.id, text.trim()); setText(""); sound("send"); };
  return (
    <motion.article layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="overflow-hidden rounded-[20px] bg-surface edge">
      <div className="flex items-center gap-3 p-3.5 pb-2">
        <button type="button" onClick={() => onProfile(p.by)} className="flex min-w-0 flex-1 items-center gap-3 text-start">
          <Avatar person={by} size={40} />
          <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 text-[15px] font-semibold">{by?.name}{by?.orgId && <Icon name="badge-check" className="size-4 text-brand-ink" weight="fill" />}</span><span className="block truncate text-[12px] text-muted">{by?.title} · {ago(p.at)}</span></span>
        </button>
        {p.by !== me.id && <button type="button" onClick={() => { follow(me.id, p.by); sound(following ? "tick" : "success"); }} className={cn("h-8 rounded-full px-3 text-[13px] font-semibold transition-colors", following ? "bg-surface-3 text-muted" : "bg-brand-soft text-brand-ink")}>{following ? "Following" : "Follow"}</button>}
      </div>
      {p.tag && <div className="px-3.5"><span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold-ink">{p.poll ? "Poll" : p.tag}</span></div>}
      <p className={cn("whitespace-pre-line px-3.5 pb-3 pt-2 text-[15px] leading-relaxed", long && !full && "line-clamp-4")}>{p.text}</p>
      {long && !full && <button type="button" onClick={() => setFull(true)} className="-mt-2 mb-2 px-3.5 text-[14px] font-semibold text-muted">See more</button>}
      {p.poll && (
        <div className="space-y-2 px-3.5 pb-3">
          {p.poll.options.map((o) => {
            const pct = total ? Math.round((o.votes.length / total) * 100) : 0;
            const mine = voted === o.id;
            return (
              <button key={o.id} type="button" onClick={() => { votePoll(p.id, o.id, me.id); sound("tick"); haptic(); }} className={cn("relative flex h-11 w-full items-center overflow-hidden rounded-[12px] px-3 text-start text-[14px] font-medium edge", mine && "ring-2 ring-brand")}>
                {voted && <motion.span initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }} className={cn("absolute inset-y-0 start-0", mine ? "bg-brand/25" : "bg-surface-3")} />}
                <span className="relative flex-1">{o.text}</span>
                {mine && <Icon name="circle-check" className="relative me-2 size-4 text-brand-ink" />}
                {voted && <span className="relative text-[13px] font-semibold tabular">{pct}%</span>}
              </button>
            );
          })}
          <div className="text-[12px] text-muted">{total} votes{p.poll.closes && ` · closes ${ago(p.poll.closes).replace(/ ago$/, "")}`}{!voted && " · tap an option to vote"}</div>
        </div>
      )}
      {p.clip ? <div className="relative"><Video clip={p.clip} className="aspect-[4/5] w-full" /><span className="absolute bottom-2 start-2 rounded-full bg-black/50 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur">Video by {CLIPS[p.clip].by} on Pexels</span></div>
        : p.media ? <img src={p.media.startsWith("data:") ? p.media : asset(p.media)} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" /> : null}
      {p.ref && <RefCard r={p.ref} />}
      <div className="flex items-center gap-1 px-2 py-1.5">
        <button type="button" onClick={() => { like(p.id, me.id); if (!liked) sound("like"); haptic(); }} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium">
          <motion.span key={String(liked)} initial={{ scale: liked ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}><Icon name="heart" className={cn("size-[22px]", liked && "text-[#ff3b5c]")} weight={liked ? "fill" : "regular"} /></motion.span>{p.likes.length}
        </button>
        <button type="button" onClick={() => setOpen(!open)} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium"><Icon name="message-circle" className="size-[22px]" />{p.comments.length}</button>
        <button type="button" onClick={() => { share(p.id); shareLink("Amlak community", p.text.slice(0, 120)); }} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium"><Icon name="send" className="size-[20px]" />{p.shares}</button>
        <button type="button" onClick={() => go("c.assistant", undefined, { q: `Tell me about: ${p.text.slice(0, 80)}` })} className="ms-auto flex h-9 items-center gap-1 rounded-full bg-surface-3 px-3 text-[12px] font-semibold"><Icon name="sparkles" className="size-4 text-brand-ink" />Ask AI</button>
      </div>
      {!open && p.comments.length > 0 && (() => { const c = p.comments[p.comments.length - 1]; const a = people.find((x) => x.id === c.by); return <button type="button" onClick={() => setOpen(true)} className="block w-full px-3.5 pb-3 text-start text-[14px]"><span className="font-semibold">{a?.name.split(" ")[0]}</span> <span className="text-muted">{c.text.length > 90 ? `${c.text.slice(0, 90)}…` : c.text}</span>{p.comments.length > 1 && <span className="mt-0.5 block text-[13px] text-subtle">View all {p.comments.length} comments</span>}</button>; })()}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-[var(--border)]">
            <div className="space-y-3 p-3.5">
              {p.comments.map((c) => { const a = people.find((x) => x.id === c.by); const on = (c.likes ?? []).includes(me.id); return (
                <div key={c.id} className="flex gap-2.5"><button type="button" onClick={() => onProfile(c.by)}><Avatar person={a} size={28} /></button><div className="min-w-0 flex-1"><div className="rounded-[14px] bg-surface-2 px-3 py-2"><div className="text-[12px] font-semibold">{a?.name}{a?.orgId && <Icon name="badge-check" className="ms-1 inline size-3 text-brand-ink" weight="fill" />}</div><div className="text-[14px] leading-snug">{c.text}</div></div><div className="mt-1 flex gap-3 px-2 text-[11.5px] font-semibold text-muted"><span className="font-normal">{ago(c.at)}</span><button type="button" onClick={() => { likeComment(p.id, c.id, me.id); if (!on) sound("like"); }} className={cn(on && "text-[#ff3b5c]")}>{on ? "Liked" : "Like"}{(c.likes?.length ?? 0) > 0 && ` · ${c.likes!.length}`}</button><button type="button" onClick={() => setText(`@${a?.name.split(" ")[0]} `)}>Reply</button></div></div></div>
              ); })}
              <div className="flex items-center gap-2"><Avatar person={me} size={28} /><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(); }} placeholder="Write a comment" className="h-10 flex-1 rounded-full bg-surface-3 px-4 text-[14px] outline-none" />{text.trim() && <button type="button" onClick={send} className="grid size-9 place-items-center rounded-full bg-brand text-brand-fg" aria-label="Post comment"><Icon name="arrow-up" className="size-4" /></button>}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

function ProfileSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const me = usePersona();
  const p = useOS((s) => s.people.find((x) => x.id === id));
  const org = useOS((s) => s.orgs.find((o) => o.id === p?.orgId));
  const posts = useOS((s) => s.posts.filter((x) => x.by === id));
  const follows = useOS((s) => s.follows);
  const follow = useOS((s) => s.follow);
  if (!p) return <AppSheet open={false} onOpenChange={onClose}><div /></AppSheet>;
  const followers = Object.values(follows).filter((l) => l.includes(p.id)).length + 120 + (p.id.length * 37) % 900;
  const following = (follows[me.id] ?? []).includes(p.id);
  return (
    <AppSheet open={!!id} onOpenChange={(o) => !o && onClose()} title="">
      <div className="flex flex-col items-center text-center">
        <Avatar person={p} size={84} />
        <div className="mt-3 flex items-center gap-1.5 text-[20px] font-bold tracking-[-0.02em]">{p.name}{p.orgId && <Icon name="badge-check" className="size-5 text-brand-ink" weight="fill" />}</div>
        <div className="text-[14px] text-muted">{p.title}</div>
        <div className="mt-4 grid w-full grid-cols-3 divide-x divide-[var(--border)] rounded-[16px] bg-surface py-3 edge">
          {[["Posts", posts.length], ["Followers", followers.toLocaleString("en-US")], ["Following", (follows[p.id] ?? []).length + 48]].map(([k, v]) => <div key={k as string}><div className="text-[18px] font-bold tabular">{v}</div><div className="text-[12px] text-muted">{k}</div></div>)}
        </div>
        {p.id !== me.id && (
          <div className="mt-4 flex w-full gap-2">
            <button type="button" onClick={() => { follow(me.id, p.id); sound(following ? "tick" : "success"); }} className={cn("h-11 flex-1 rounded-full text-[15px] font-semibold", following ? "bg-surface-3" : "bg-brand text-brand-fg")}>{following ? "Following" : "Follow"}</button>
            <button type="button" onClick={() => { const c = dm(me.id, p.id, `Hi ${p.name.split(" ")[0]}, I saw your post in the Amlak community.`); onClose(); go("c.chat", c.id); }} className="h-11 flex-1 rounded-full bg-surface-3 text-[15px] font-semibold">Message</button>
          </div>
        )}
        {org && <div className="mt-3 text-[12.5px] text-muted">Verified {org.kind === "amlak" ? "Amlak team member" : `partner, ${org.name}`}</div>}
      </div>
      <div className="mt-5 space-y-2">{posts.slice(0, 4).map((x) => <div key={x.id} className="rounded-[14px] bg-surface p-3 text-[14px] leading-snug edge"><span className="line-clamp-3">{x.text}</span></div>)}</div>
    </AppSheet>
  );
}

function RefCard({ r }: { r: NonNullable<Post["ref"]> }) {
  const tok = useOS((s) => (r.kind === "token" ? s.tokens.find((x) => x.id === r.id) : undefined));
  const fund = useOS((s) => (r.kind === "fund" ? s.funds.find((x) => x.id === r.id) : undefined));
  const prop = useOS((s) => s.properties.find((x) => x.id === (r.kind === "property" ? r.id : tok?.propertyId)));
  const title = tok ? `${tok.symbol} · ${prop?.building}` : fund ? fund.name : prop?.building;
  const sub = tok ? `Net yield ${tok.netYield}% · last ${tok.lastPrice.toFixed(2)}` : fund ? `NAV ${fund.nav.toFixed(4)} · ${fund.dealing}` : prop ? `${prop.community} · ${prop.beds} bed` : "";
  const to: [string, string] = tok ? ["c.asset", tok.id] : fund ? ["c.fund", fund.id] : ["c.property", r.id];
  return (
    <button type="button" onClick={() => go(to[0], to[1])} className="mx-3.5 mb-2 mt-2 flex w-[calc(100%-28px)] items-center gap-3 rounded-[14px] bg-surface-2 p-2 text-start edge">
      {prop ? <Photo k={prop.images[0]} className="size-12 shrink-0 rounded-[10px]" w={160} /> : <span className="grid size-12 place-items-center rounded-[10px] bg-brand-soft text-brand-ink"><Icon name="chart-pie" className="size-6" /></span>}
      <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{title}</span><span className="block truncate text-[12px] text-muted">{sub}</span></span>
      <Icon name="chevron-right" className="size-4 text-subtle rtl:rotate-180" />
    </button>
  );
}
