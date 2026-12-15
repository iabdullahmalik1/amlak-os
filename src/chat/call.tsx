import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { currentPersonId, useOS } from "@/os/store";
import { CARE, CARE_ID } from "@/os/chat";
import { acceptCall, cancelUnavailable, startCall, declineCall, hangUp, hear, recordVoiceMessage, registerPerson, stopVoiceMessage, talk, toggleCam, toggleMute, unregisterPerson, useCall } from "@/lib/calls";
import { startRelay } from "@/lib/relay";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { go } from "@/lib/router";

/** Registers the open view for calls and cross-device sync, and draws the call screen over it. */
export function LiveLayer({ portal, extra }: { portal?: string; extra?: string[] }) {
  const me = useOS((s) => s.as ?? null);
  const role = useOS((s) => s.role);
  React.useEffect(() => { const t = setTimeout(startRelay, 1200); return () => clearTimeout(t); }, []);
  React.useEffect(() => {
    const id = currentPersonId();
    const ids = [id, ...(extra ?? [])].filter(Boolean);
    const t = setTimeout(() => ids.forEach((x) => void registerPerson(x)), 1500);
    return () => { clearTimeout(t); ids.forEach(unregisterPerson); };
  }, [me, role, extra]);
  const status = useCall((s) => s.status);
  const host = portal && typeof document !== "undefined" ? document.getElementById(portal) : null;
  const ui = <AnimatePresence>{status !== "idle" && <CallScreen key="call" contained={!!host} />}</AnimatePresence>;
  return host ? createPortal(ui, host) : ui;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function useElapsed(from?: number) {
  const [, tick] = React.useState(0);
  React.useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  return from ? Math.max(0, Math.round((Date.now() - from) / 1000)) : 0;
}

function useLevel(stream?: MediaStream) {
  const [lvl, setLvl] = React.useState(0);
  React.useEffect(() => {
    if (!stream || !stream.getAudioTracks().length) return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const an = ctx.createAnalyser(); an.fftSize = 256;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.frequencyBinCount);
    let raf = 0;
    const f = () => { an.getByteFrequencyData(buf); setLvl(Math.min(1, buf.reduce((a, b) => a + b, 0) / buf.length / 70)); raf = requestAnimationFrame(f); };
    f();
    return () => { cancelAnimationFrame(raf); void ctx.close(); };
  }, [stream]);
  return lvl;
}

function CallScreen({ contained }: { contained: boolean }) {
  const s = useCall();
  const people = useOS((st) => st.people);
  const other = s.peerId === CARE_ID ? { ...CARE, name: "Amlak Care" } : people.find((p) => p.id === s.peerId);
  const secs = useElapsed(s.startedAt);
  const remoteV = React.useRef<HTMLVideoElement>(null);
  const localV = React.useRef<HTMLVideoElement>(null);
  const remoteA = React.useRef<HTMLAudioElement>(null);
  React.useEffect(() => { if (remoteV.current && s.remote) remoteV.current.srcObject = s.remote; if (remoteA.current && s.remote) { remoteA.current.srcObject = s.remote; void remoteA.current.play().catch(() => {}); } }, [s.remote, s.status]);
  React.useEffect(() => { if (localV.current && s.local) localV.current.srcObject = s.local; }, [s.local, s.video, s.camOff, s.status]);
  const lvl = useLevel(s.status === "active" && !s.ai ? s.remote : s.local);
  const showRemoteVideo = s.status === "active" && s.video && !!s.remote?.getVideoTracks().length && !s.remoteCamOff;
  const label = s.status === "outgoing" ? "Calling…" : s.status === "incoming" ? (s.video ? "Incoming video call" : "Incoming voice call") : s.status === "connecting" ? "Connecting…" : s.status === "active" ? mmss(secs) : s.status === "unavailable" ? (s.reason ?? "No answer") : s.status === "recording" ? `Recording ${mmss(secs)}` : "Call ended";
  const [typed, setTyped] = React.useState("");

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}
      className={cn("z-[120] flex flex-col overflow-hidden bg-[#020b07] text-white", contained ? "absolute inset-0" : "fixed inset-0")} role="dialog" aria-label="Call">
      {/* Background: the other person's photo, blurred, or their video */}
      <div aria-hidden className="absolute inset-0">
        {other && <div className="absolute inset-0 scale-125 opacity-40 blur-3xl"><Avatar person={other} size={600} className="!size-full !rounded-none" /></div>}
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,rgb(223_196_43/0.18),transparent_60%),linear-gradient(180deg,rgb(2_11_7/0.4),#020b07_85%)]" />
      </div>
      {showRemoteVideo && <video ref={remoteV} autoPlay playsInline className="absolute inset-0 size-full object-cover" />}
      <audio ref={remoteA} autoPlay className="hidden" />

      <div className="relative flex items-center gap-2 px-5 pt-[max(env(safe-area-inset-top),18px)]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold backdrop-blur"><Icon name="lock" className="size-3" />{s.ai ? "Amlak AI voice assistant" : "End-to-end encrypted"}</span>
        {s.status === "active" && <span className="ms-auto inline-flex items-center gap-1.5 text-[12px] font-semibold text-white/70"><span className="size-2 animate-pulse rounded-full bg-[#3fd49a]" />Live</span>}
      </div>

      {!showRemoteVideo && (
        <div className="relative flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="relative">
            {(s.status === "outgoing" || s.status === "incoming") && [0, 1, 2].map((i) => <motion.span key={i} className="absolute inset-0 rounded-full border border-[#DFC42B]/50" initial={{ scale: 1, opacity: 0.6 }} animate={{ scale: 2.1, opacity: 0 }} transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.7, ease: "easeOut" }} />)}
            {s.ai ? <AiOrb level={s.speaking ? 0.75 : s.listening ? 0.35 : 0.05} /> : (
              <motion.div animate={{ scale: s.status === "active" ? 1 + lvl * 0.08 : 1 }} className="relative rounded-full ring-4 ring-white/10" style={{ boxShadow: s.status === "active" ? `0 0 ${20 + lvl * 60}px rgb(223 196 43 / ${0.25 + lvl * 0.4})` : undefined }}>
                {s.peerId === CARE_ID ? <span className="grid size-[120px] place-items-center rounded-full bg-[#DFC42B] text-[#062818]"><Icon name="headphones" className="size-12" /></span> : <Avatar person={other} size={120} />}
              </motion.div>
            )}
          </div>
          <div className="mt-6 text-[28px] font-semibold tracking-[-0.02em]">{s.ai ? "Amlak Care" : other?.name ?? "Amlak"}</div>
          <div className="mt-1 text-[15px] text-white/65">{s.ai ? `${s.speaking ? "Speaking" : s.listening ? "Listening" : "Assistant"} · ${mmss(secs)}` : label}</div>
          {s.reason && s.status === "incoming" && <div className="mt-2 rounded-full bg-[#DFC42B]/15 px-3 py-1 text-[12px] font-semibold text-[#ead567]">{s.reason}</div>}
          {s.ai && (
            <div className="mt-6 w-full max-w-[420px] space-y-2 text-start">
              {s.transcript.slice(-4).map((t, i) => (
                <motion.div key={`${i}-${t.text.slice(0, 12)}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn("max-w-[88%] rounded-[16px] px-3.5 py-2 text-[14px] leading-snug", t.who === "me" ? "ms-auto bg-[#DFC42B] text-[#062818]" : "bg-white/10 backdrop-blur")}>{t.text}</motion.div>
              ))}
              {s.heard && <div className="ms-auto max-w-[88%] rounded-[16px] border border-dashed border-[#DFC42B]/60 px-3.5 py-2 text-[14px] leading-snug text-white/80">{s.heard}…</div>}
              {s.voiceNote && <div className="flex items-start gap-2 rounded-[14px] bg-[#DFC42B]/12 px-3 py-2 text-[13px] leading-snug text-[#ead567]"><Icon name="mic-off" className="mt-0.5 size-4 shrink-0" />{s.voiceNote}</div>}
              <form onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { void hear(typed.trim()); setTyped(""); } }} className="flex items-center gap-2 rounded-full bg-white/10 p-1 ps-4 backdrop-blur">
                <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Speak, or type your question" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-white/45" />
                <button type="submit" className="grid size-9 place-items-center rounded-full bg-white text-[#062818]" aria-label="Ask"><Icon name="arrow-up" className="size-4" /></button>
              </form>
            </div>
          )}
        </div>
      )}
      {showRemoteVideo && <div className="relative flex-1" />}

      {/* Own camera, picture in picture */}
      {s.video && s.local && !s.camOff && (s.status === "active" || s.status === "outgoing" || s.status === "connecting") && (
        <motion.video drag dragMomentum={false} ref={localV} autoPlay playsInline muted className="absolute bottom-32 end-4 z-10 aspect-[3/4] w-[min(28%,180px)] cursor-grab rounded-[18px] object-cover shadow-[0_20px_40px_-10px_rgb(0_0_0/0.7)] ring-2 ring-white/20 [transform:scaleX(-1)]" />
      )}

      <div className="relative z-10 px-6 pb-[max(env(safe-area-inset-bottom),28px)] pt-4">
        {s.status === "incoming" && (
          <div className="mx-auto flex max-w-[320px] items-center justify-between">
            <Round icon="phone-off" label="Decline" tone="danger" onClick={declineCall} />
            <Round icon={s.video ? "video" : "phone"} label="Accept" tone="accept" onClick={() => void acceptCall()} pulse />
          </div>
        )}
        {(s.status === "outgoing" || s.status === "connecting" || s.status === "active") && (
          <div className="mx-auto flex max-w-[420px] items-center justify-center gap-5">
            {s.ai ? <Round icon={s.listening ? "audio-lines" : "mic"} label={s.listening ? "Listening" : s.speaking ? "Interrupt" : "Talk"} on={s.listening} pulse={s.listening} onClick={talk} />
              : <Round icon={s.muted ? "mic-off" : "mic"} label={s.muted ? "Unmute" : "Mute"} on={s.muted} onClick={toggleMute} />}
            {!s.ai && <Round icon={s.video && !s.camOff ? "video" : "video-off"} label={s.video ? (s.camOff ? "Camera on" : "Camera off") : "Video"} on={s.video && s.camOff} onClick={() => void toggleCam()} />}
            {s.ai && <Round icon="message-circle" label="Chat" onClick={() => { hangUp(); go("c.chats"); }} />}
            <Round icon="phone-off" label="End" tone="danger" onClick={() => hangUp()} />
          </div>
        )}
        {s.status === "unavailable" && (
          <div className="mx-auto grid max-w-[360px] gap-2.5">
            <button type="button" onClick={() => void recordVoiceMessage()} className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#DFC42B] text-[15px] font-semibold text-[#062818]"><Icon name="mic" className="size-5" />Leave a voice message</button>
            <button type="button" onClick={cancelUnavailable} className="flex h-12 items-center justify-center gap-2 rounded-full bg-white/10 text-[15px] font-semibold backdrop-blur"><Icon name="message-circle" className="size-5" />Send a message instead</button>
          </div>
        )}
        {s.status === "recording" && (
          <div className="mx-auto flex max-w-[360px] flex-col items-center gap-4">
            <div className="flex h-10 items-end gap-[3px]">{Array.from({ length: 28 }, (_, i) => <motion.span key={i} className="w-[4px] rounded-full bg-[#DFC42B]" animate={{ height: [6, 8 + ((i * 7) % 26) * (0.4 + lvl), 6] }} transition={{ duration: 0.6 + (i % 5) * 0.1, repeat: Infinity }} />)}</div>
            <div className="flex items-center gap-5">
              <Round icon="x" label="Cancel" onClick={() => { useCall.setState({ chatId: undefined }); stopVoiceMessage(); }} />
              <Round icon="send" label="Send" tone="accept" onClick={stopVoiceMessage} />
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function Round({ icon, label, onClick, tone, on, pulse }: { icon: string; label: string; onClick: () => void; tone?: "danger" | "accept"; on?: boolean; pulse?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={onClick} aria-label={label}
        className={cn("relative grid size-16 place-items-center rounded-full backdrop-blur-xl transition-colors", tone === "danger" ? "bg-[#ff453a] text-white" : tone === "accept" ? "bg-[#30d158] text-white" : on ? "bg-white text-[#062818]" : "bg-white/15 text-white hover:bg-white/25")}>
        {pulse && <span className={cn("absolute inset-0 animate-ping rounded-full", tone === "accept" ? "bg-[#30d158]/40" : "bg-[#DFC42B]/35")} />}
        <Icon name={icon} className="relative size-7" />
      </motion.button>
      <span className="text-[12px] font-medium text-white/75">{label}</span>
    </div>
  );
}

function AiOrb({ level }: { level: number }) {
  return (
    <div className="relative grid size-[132px] place-items-center">
      <motion.div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#DFC42B,#3fd49a,#0c653a,#DFC42B)] blur-md" animate={{ rotate: 360, scale: 1 + level * 0.15 }} transition={{ rotate: { duration: 6, repeat: Infinity, ease: "linear" }, scale: { duration: 0.15 } }} />
      <div className="absolute inset-[6px] rounded-full bg-[#020b07]" />
      <div className="relative flex h-12 items-center gap-[4px]">{[0, 1, 2, 3, 4].map((i) => <motion.span key={i} className="w-[5px] rounded-full bg-[#ead567]" animate={{ height: [10, 18 + level * 30 + (i % 2) * 8, 10] }} transition={{ duration: 0.7 + i * 0.08, repeat: Infinity, ease: "easeInOut" }} />)}</div>
    </div>
  );
}

/** Call buttons for a conversation header. */
export function CallButtons({ personId, chatId, className, dark, voiceOnly }: { personId?: string; chatId?: string; className?: string; dark?: boolean; voiceOnly?: boolean }) {
  if (!personId) return null;
  const go2 = (video: boolean) => void startCall(personId, chatId, video);
  const cls = cn("grid size-9 place-items-center rounded-full transition-colors", dark ? "text-white hover:bg-white/10" : "text-brand-ink hover:bg-surface-3");
  return (
    <span className={cn("flex items-center", className)}>
      <button type="button" onClick={() => void go2(false)} className={cls} aria-label="Voice call"><Icon name="phone" className="size-5" /></button>
      {personId !== CARE_ID && !voiceOnly && <button type="button" onClick={() => void go2(true)} className={cls} aria-label="Video call"><Icon name="video" className="size-5" /></button>}
    </span>
  );
}
