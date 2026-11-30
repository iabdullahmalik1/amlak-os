import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useMotionValue, useTransform, animate } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { REELS, STORIES, type Post, type Reel, type Story } from "@/os/social";
import { asset, logo, avatar } from "@/os/media";
import { useAgo, useT } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, Photo } from "@/ui/kit";
import { AppSheet, AppEmpty, Screen, haptic, shareLink } from "./ui";

/* Social features: stories on home, reels of homes and offers, and the community feed. */

const seenKey = "amlak-stories-seen";
const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(seenKey) ?? "[]"); } catch { return []; } };

/* ----------------------------------------------------------------- Stories ---------------------------------------------------------------- */

export function StoriesRow() {
  const t = useT();
  const [open, setOpen] = React.useState<number | null>(null);
  const [seen, setSeen] = React.useState(readSeen);
  const mark = (id: string) => { const n = Array.from(new Set([...readSeen(), id])); try { localStorage.setItem(seenKey, JSON.stringify(n)); } catch { /* private mode */ } setSeen(n); };
  return (
    <>
      <div className="fade-x mt-3 flex gap-3.5 overflow-x-auto px-5 pb-1 scrollbar-none">
        <button type="button" onClick={() => go("c.reels")} className="flex w-[66px] shrink-0 flex-col items-center gap-1.5">
          <span className="ai-gradient grid size-[66px] place-items-center rounded-full p-[2.5px]"><span className="grid size-full place-items-center rounded-full bg-background"><Icon name="film" className="size-7 text-brand-ink" weight="duotone" /></span></span>
          <span className="w-full truncate text-center text-[11px] font-medium">{t("Reels", "ريلز")}</span>
        </button>
        {STORIES.map((s, i) => {
          const unseen = !seen.includes(s.id);
          return (
            <button key={s.id} type="button" onClick={() => setOpen(i)} className="flex w-[66px] shrink-0 flex-col items-center gap-1.5">
              <span className={cn("grid size-[66px] place-items-center rounded-full p-[2.5px]", unseen ? "bg-[conic-gradient(from_200deg,#DFC42B,#1fa463,#0C653A,#DFC42B)]" : "bg-surface-3")}>
                <span className="grid size-full place-items-center overflow-hidden rounded-full border-[2.5px] border-background bg-white">
                  {s.avatar ? <img src={avatar(s.avatar)} alt="" className="size-full object-cover" /> : <img src={logo(s.logo)} alt="" className="size-[70%] object-contain" />}
                </span>
              </span>
              <span className={cn("w-full truncate text-center text-[11px]", unseen ? "font-semibold" : "text-muted")}>{s.name}</span>
            </button>
          );
        })}
      </div>
      <StoryViewer start={open} onClose={() => setOpen(null)} onSeen={mark} />
    </>
  );
}

function StoryViewer({ start, onClose, onSeen }: { start: number | null; onClose: () => void; onSeen: (id: string) => void }) {
  const [i, setI] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const prog = useMotionValue(0);
  const y = useMotionValue(0);
  const fade = useTransform(y, [0, 300], [1, 0.4]);
  React.useEffect(() => { if (start !== null) setI(start); }, [start]);
  const s: Story | undefined = start !== null ? STORIES[i] : undefined;
  React.useEffect(() => {
    if (!s) return;
    onSeen(s.id);
    prog.set(0);
    const ctl = animate(prog, 1, { duration: 6, ease: "linear", onComplete: () => (i < STORIES.length - 1 ? setI(i + 1) : onClose()) });
    return () => ctl.stop();
  }, [s?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { /* hold to pause */ }, [paused]);
  const host = typeof document !== "undefined" ? document.getElementById("app-portal") : null;
  if (!host) return null;
  return createPortal(
    <AnimatePresence>
      {s && (
        <motion.div key="story" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }} className="absolute inset-0 z-[90] bg-black">
          <motion.div drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} style={{ y, opacity: fade }} onDragEnd={(_, info) => { if (info.offset.y > 120) onClose(); }} className="absolute inset-0 overflow-hidden rounded-[inherit]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={s.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.3 }} className="absolute inset-0">
                {s.video ? <video src={asset(s.media)} autoPlay muted playsInline loop className="size-full object-cover" /> : <img src={asset(s.media)} alt="" className="size-full object-cover" />}
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.55),transparent_22%,transparent_55%,rgb(0_0_0/0.8))]" />
            <div className="absolute inset-x-3 flex gap-1" style={{ top: "calc(var(--status-h) + 8px)" }}>
              {STORIES.map((x, k) => <span key={x.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">{k < i ? <span className="block size-full bg-white" /> : k === i ? <motion.span className="block h-full origin-left bg-white" style={{ scaleX: prog }} /> : null}</span>)}
            </div>
            <div className="absolute inset-x-4 flex items-center gap-2.5 text-white" style={{ top: "calc(var(--status-h) + 22px)" }}>
              <span className="grid size-9 place-items-center overflow-hidden rounded-full bg-white">{s.avatar ? <img src={avatar(s.avatar)} alt="" className="size-full object-cover" /> : <img src={logo(s.logo)} alt="" className="size-[70%] object-contain" />}</span>
              <span className="flex-1 text-[14px] font-semibold">{s.name}<span className="ms-2 font-normal text-white/70">now</span></span>
              <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full" aria-label="Close"><Icon name="x" className="size-6" weight="bold" /></button>
            </div>
            <button type="button" aria-label="Previous" className="absolute inset-y-0 start-0 w-1/3" onClick={() => setI(Math.max(0, i - 1))} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} />
            <button type="button" aria-label="Next" className="absolute inset-y-0 end-0 w-2/3" onClick={() => (i < STORIES.length - 1 ? setI(i + 1) : onClose())} onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} />
            <div className="pointer-events-none absolute inset-x-5 bottom-10 text-white">
              <motion.div key={s.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
                <div className="text-[28px] font-bold leading-tight tracking-[-0.02em]">{s.title}</div>
                <div className="mt-2 text-[16px] leading-relaxed text-white/85">{s.text}</div>
              </motion.div>
              {s.cta && <button type="button" onClick={() => { onClose(); go(s.cta![1], s.cta![2] || undefined); }} className="pointer-events-auto mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-[16px] font-semibold text-black">{s.cta[0]}<Icon name="arrow-up-right" className="size-4" /></button>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    host,
  );
}

/* ------------------------------------------------------------------ Reels ----------------------------------------------------------------- */

export function Reels() {
  const [active, setActive] = React.useState(0);
  const [muted, setMuted] = React.useState(true);
  const list = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const els = Array.from(list.current?.querySelectorAll("[data-reel]") ?? []);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.reel)); }), { root: list.current, threshold: 0.6 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return (
    <div className="relative h-full bg-black text-white">
      <div ref={list} className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain scrollbar-none">
        {REELS.map((r, i) => <ReelCard key={r.id} r={r} i={i} active={i === active} muted={muted} />)}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 px-3" style={{ paddingTop: "calc(var(--status-h) + 6px)" }}>
        <button type="button" onClick={() => go("c.home")} className="pointer-events-auto grid size-10 place-items-center rounded-full bg-black/30 backdrop-blur" aria-label="Back"><Icon name="chevron-left" className="size-6 rtl:rotate-180" /></button>
        <span className="flex-1 text-center text-[17px] font-semibold">Reels</span>
        <button type="button" onClick={() => setMuted(!muted)} className="pointer-events-auto grid size-10 place-items-center rounded-full bg-black/30 backdrop-blur" aria-label="Sound"><Icon name={muted ? "volume-off" : "volume"} className="size-5" /></button>
      </div>
    </div>
  );
}

function ReelCard({ r, i, active, muted }: { r: Reel; i: number; active: boolean; muted: boolean }) {
  const me = usePersona();
  const by = useOS((s) => s.people.find((p) => p.id === r.by));
  const following = useOS((s) => (s.follows[me.id] ?? []).includes(r.by));
  const follow = useOS((s) => s.follow);
  const saved = useOS((s) => (s.saved[me.id] ?? []).includes(r.id));
  const toggleSave = useOS((s) => s.toggleSave);
  const v = React.useRef<HTMLVideoElement>(null);
  const [liked, setLiked] = React.useState(false);
  const [burst, setBurst] = React.useState(0);
  const [comments, setComments] = React.useState(false);
  const [t, setT] = React.useState(0);
  const lastTap = React.useRef(0);
  React.useEffect(() => { const el = v.current; if (!el) return; if (active) { el.currentTime = 0; el.play().catch(() => undefined); } else el.pause(); }, [active]);
  const likes = 120 + i * 37 + (liked ? 1 : 0);
  const tap = () => { const n = Date.now(); if (n - lastTap.current < 280) { setLiked(true); setBurst((b) => b + 1); haptic(12); } lastTap.current = n; };
  return (
    <section data-reel={i} className="relative h-full snap-start snap-always overflow-hidden" onClick={tap}>
      <video ref={v} src={asset(r.video)} poster={asset(r.poster)} muted={muted} loop playsInline preload="metadata" onTimeUpdate={(e) => setT(e.currentTarget.currentTime / (e.currentTarget.duration || 7))} className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.35),transparent_25%,transparent_55%,rgb(0_0_0/0.85))]" />
      <AnimatePresence>{burst > 0 && <motion.span key={burst} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: [0.3, 1.25, 1], opacity: [0, 1, 0] }} transition={{ duration: 0.9 }} className="pointer-events-none absolute inset-0 grid place-items-center"><Icon name="heart" weight="fill" className="size-28 text-white drop-shadow-[0_8px_30px_rgb(0_0_0/0.4)]" /></motion.span>}</AnimatePresence>
      <div className="absolute end-3 bottom-28 flex flex-col items-center gap-5" onClick={(e) => e.stopPropagation()}>
        <RailBtn icon="heart" on={liked} label={likes.toLocaleString("en-US")} onClick={() => { setLiked(!liked); haptic(); }} tone="#ff3b5c" />
        <RailBtn icon="message-square" label={String(8 + i * 3)} onClick={() => setComments(true)} />
        <RailBtn icon="bookmark" on={saved} label="Save" onClick={() => toggleSave(me.id, r.id)} tone="#DFC42B" />
        <RailBtn icon="share" label="Share" onClick={() => shareLink(r.title, `${r.title} on Amlak: ${r.price}`)} />
      </div>
      <div className="absolute inset-x-4 bottom-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2"><Avatar person={by} size={32} /><span className="text-[14px] font-semibold">{by?.name}</span>{by && by.id !== me.id && <button type="button" onClick={() => follow(me.id, r.by)} className={cn("rounded-full border px-2.5 py-0.5 text-[12px] font-semibold", following ? "border-white/30 text-white/70" : "border-white bg-white text-black")}>{following ? "Following" : "Follow"}</button>}</div>
        <div className="mt-2 text-[20px] font-bold leading-tight">{r.title}</div>
        <div className="text-[14px] text-white/80">{r.sub}</div>
        <div className="mt-3 flex items-center gap-2">
          <span className="rounded-full bg-white/15 px-3 py-1.5 text-[14px] font-semibold backdrop-blur">{r.price}</span>
          <button type="button" onClick={() => go(r.target[0], r.target[1] || undefined)} className="ms-auto flex h-10 items-center gap-1.5 rounded-full bg-[#DFC42B] px-4 text-[14px] font-semibold text-[#1d1700]">{r.kind === "token" ? "Invest" : r.kind === "rent" ? "Book a viewing" : "See the home"}<Icon name="arrow-up-right" className="size-4" /></button>
        </div>
        <div className="mt-4 h-[3px] overflow-hidden rounded-full bg-white/25"><div className="h-full bg-white" style={{ width: `${Math.min(100, t * 100)}%` }} /></div>
      </div>
      <CommentsSheet open={comments} onOpenChange={setComments} title={r.title} seed={i} />
    </section>
  );
}

function RailBtn({ icon, label, on, onClick, tone = "#fff" }: { icon: string; label: string; on?: boolean; onClick: () => void; tone?: string }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-1 text-white">
      <motion.span animate={on ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.35 }} className="grid size-11 place-items-center rounded-full bg-black/25 backdrop-blur"><Icon name={icon} className="size-7" weight={on ? "fill" : "regular"} style={on ? { color: tone } : undefined} /></motion.span>
      <span className="text-[12px] font-semibold drop-shadow">{label}</span>
    </button>
  );
}

function CommentsSheet({ open, onOpenChange, title, seed }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; seed: number }) {
  const me = usePersona();
  const people = useOS((s) => s.people);
  const [list, setList] = React.useState(() => [["p_omars", "Is parking included?"], ["p_zainab", "Yes, one covered space and a storage cage 👍"], ["p_james", "Can I view this on video from London?"], ["p_zainab", "Of course. Message me and I'll set it up."]].slice(0, 2 + (seed % 3)));
  const [text, setText] = React.useState("");
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={`Comments · ${title}`}>
      <div className="space-y-4 pb-2">
        {list.map(([by, tx], k) => { const p = people.find((x) => x.id === by); return <div key={k} className="flex gap-3"><Avatar person={p} size={34} /><div className="min-w-0 flex-1"><div className="text-[13px] font-semibold">{p?.name}</div><div className="text-[15px]">{tx}</div></div></div>; })}
        <div className="flex items-center gap-2 pt-2"><Avatar person={me} size={34} /><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) { setList([...list, [me.id, text.trim()]]); setText(""); } }} placeholder="Add a comment" className="h-11 flex-1 rounded-full bg-surface-3 px-4 text-[15px] outline-none" /></div>
      </div>
    </AppSheet>
  );
}

/* ----------------------------------------------------------------- Community -------------------------------------------------------------- */

const FILTERS = ["For you", "Following", "New launch", "Market", "Income", "Question", "Guide"] as const;

export function Community() {
  const t = useT();
  const me = usePersona();
  const posts = useOS((s) => s.posts);
  const follows = useOS((s) => s.follows[me.id] ?? []);
  const addPost = useOS((s) => s.addPost);
  const [f, setF] = React.useState<(typeof FILTERS)[number]>("For you");
  const [text, setText] = React.useState("");
  const shown = posts.filter((p) => f === "For you" || (f === "Following" ? follows.includes(p.by) : p.tag === f));
  return (
    <Screen title={t("Community", "المجتمع")} backTo="c.home">
      <div className="mx-4 mt-1 rounded-[20px] bg-surface p-3 edge">
        <div className="flex items-start gap-3"><Avatar person={me} size={38} /><textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder={t("Share a question or an update with investors", "شارك سؤالاً أو تحديثاً")} className="min-h-[44px] flex-1 resize-none bg-transparent pt-2 text-[15px] outline-none placeholder:text-subtle" /></div>
        <div className="mt-2 flex items-center gap-2 border-t border-[var(--border)] pt-2.5">
          {["Question", "Income", "Market"].map((g) => <span key={g} className="rounded-full bg-surface-3 px-2.5 py-1 text-[12px] font-medium text-muted">#{g.toLowerCase()}</span>)}
          <button type="button" disabled={!text.trim()} onClick={() => { addPost({ by: me.id, text: text.trim(), tag: /\?\s*$/.test(text.trim()) ? "Question" : "Market" }); setText(""); haptic(10); }} className="ms-auto h-9 rounded-full bg-brand px-4 text-[14px] font-semibold text-white disabled:opacity-40">{t("Post", "نشر")}</button>
        </div>
      </div>
      <div className="fade-x mt-3 flex gap-2 overflow-x-auto px-4 scrollbar-none">{FILTERS.map((x) => <button key={x} type="button" onClick={() => setF(x)} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[14px] font-semibold", f === x ? "bg-foreground text-background" : "bg-surface text-muted edge")}>{x}</button>)}</div>
      <div className="mt-3 space-y-3 px-4">
        <AnimatePresence initial={false}>{shown.map((p) => <PostCard key={p.id} p={p} />)}</AnimatePresence>
        {!shown.length && <AppEmpty icon="users" title="Nothing here yet" text="Follow agents, developers and investors to see their posts here." />}
      </div>
    </Screen>
  );
}

function PostCard({ p }: { p: Post }) {
  const ago = useAgo();
  const me = usePersona();
  const by = useOS((s) => s.people.find((x) => x.id === p.by));
  const like = useOS((s) => s.likePost);
  const comment = useOS((s) => s.commentPost);
  const share = useOS((s) => s.sharePost);
  const follow = useOS((s) => s.follow);
  const following = useOS((s) => (s.follows[me.id] ?? []).includes(p.by));
  const people = useOS((s) => s.people);
  const liked = p.likes.includes(me.id);
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  return (
    <motion.article layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="overflow-hidden rounded-[20px] bg-surface edge">
      <div className="flex items-center gap-3 p-3.5 pb-2">
        <Avatar person={by} size={40} />
        <div className="min-w-0 flex-1"><div className="flex items-center gap-1.5 text-[15px] font-semibold">{by?.name}{by?.orgId && <Icon name="badge-check" className="size-4 text-brand-ink" weight="fill" />}</div><div className="truncate text-[12px] text-muted">{by?.title} · {ago(p.at)}</div></div>
        {p.by !== me.id && <button type="button" onClick={() => follow(me.id, p.by)} className={cn("h-8 rounded-full px-3 text-[13px] font-semibold", following ? "bg-surface-3 text-muted" : "bg-brand-soft text-brand-ink")}>{following ? "Following" : "Follow"}</button>}
      </div>
      {p.tag && <div className="px-3.5"><span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold-ink">{p.tag}</span></div>}
      <p className="whitespace-pre-line px-3.5 pb-3 pt-2 text-[15px] leading-relaxed">{p.text}</p>
      {p.media && <img src={asset(p.media)} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />}
      {p.ref && <RefCard r={p.ref} />}
      <div className="flex items-center gap-1 px-2 py-1.5">
        <button type="button" onClick={() => { like(p.id, me.id); haptic(); }} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium">
          <motion.span key={String(liked)} initial={{ scale: liked ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}><Icon name="heart" className={cn("size-[22px]", liked && "text-[#ff3b5c]")} weight={liked ? "fill" : "regular"} /></motion.span>{p.likes.length}
        </button>
        <button type="button" onClick={() => setOpen(!open)} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium"><Icon name="message-square" className="size-[22px]" weight="regular" />{p.comments.length}</button>
        <button type="button" onClick={() => { share(p.id); shareLink("Amlak community", p.text.slice(0, 120)); }} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium"><Icon name="share" className="size-[22px]" weight="regular" />{p.shares}</button>
        <button type="button" onClick={() => go("c.assistant", undefined, { q: `Tell me about: ${p.text.slice(0, 80)}` })} className="ms-auto flex h-9 items-center gap-1 rounded-full bg-surface-3 px-3 text-[12px] font-semibold"><Icon name="sparkles" className="size-4 text-brand-ink" weight="fill" />Ask AI</button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-[var(--border)]">
            <div className="space-y-3 p-3.5">
              {p.comments.map((c) => { const a = people.find((x) => x.id === c.by); return <div key={c.id} className="flex gap-2.5"><Avatar person={a} size={28} /><div className="min-w-0 flex-1 rounded-[14px] bg-surface-2 px-3 py-2"><div className="text-[12px] font-semibold">{a?.name} <span className="font-normal text-muted">{ago(c.at)}</span></div><div className="text-[14px]">{c.text}</div></div></div>; })}
              <div className="flex items-center gap-2"><Avatar person={me} size={28} /><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) { comment(p.id, me.id, text.trim()); setText(""); } }} placeholder="Write a comment" className="h-10 flex-1 rounded-full bg-surface-3 px-4 text-[14px] outline-none" /></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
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
    <button type="button" onClick={() => go(to[0], to[1])} className="mx-3.5 mb-2 flex w-[calc(100%-28px)] items-center gap-3 rounded-[14px] bg-surface-2 p-2 text-start edge">
      {prop ? <Photo k={prop.images[0]} className="size-12 shrink-0 rounded-[10px]" w={160} /> : <span className="grid size-12 place-items-center rounded-[10px] bg-brand-soft text-brand-ink"><Icon name="chart-pie" className="size-6" /></span>}
      <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{title}</span><span className="block truncate text-[12px] text-muted">{sub}</span></span>
      <Icon name="chevron-right" className="size-4 text-subtle rtl:rotate-180" />
    </button>
  );
}
