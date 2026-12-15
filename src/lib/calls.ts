import { create } from "zustand";
import type { DataConnection, MediaConnection, Peer as PeerT } from "peerjs";
import { currentPersonId, useOS } from "@/os/store";
import { CARE_ID } from "@/os/chat";
import { ring, sound } from "./sound";
import { silenceAll } from "./media";
import { publish } from "./relay";
import { answer } from "@/ai/engine";

/*
 * Voice and video calls. Each open view registers its person on a peer-to-peer signalling service (PeerJS), so a
 * call from one browser or device rings wherever that person is signed in. A small control channel carries the
 * ring, accept, decline and hang-up; audio and video then flow directly between the two browsers (WebRTC).
 * Amlak Care answers with its voice assistant when no one at the Care desk is online, and an agent who does not
 * answer lets the caller leave a voice message in the chat.
 */

declare global { interface Window { AMLAK_PEER_HOST?: string } }

export type CallStatus = "idle" | "outgoing" | "incoming" | "connecting" | "active" | "unavailable" | "ended" | "recording";
export interface CallState {
  status: CallStatus;
  video: boolean;
  peerId?: string;          // person on the other side
  chatId?: string;
  ai?: boolean;             // answered by the Amlak AI voice assistant
  local?: MediaStream;
  remote?: MediaStream;
  muted: boolean;
  camOff: boolean;
  remoteCamOff?: boolean;
  startedAt?: number;
  reason?: string;
  transcript: { who: "me" | "them"; text: string }[];
  /** Voice assistant: the microphone is open and listening. */
  listening?: boolean;
  /** Voice assistant: it is speaking. */
  speaking?: boolean;
  /** Voice assistant: words heard so far, before the sentence ends. */
  heard?: string;
  /** Voice assistant: why it cannot listen, shown above the type box. */
  voiceNote?: string;
}

export const useCall = create<CallState>(() => ({ status: "idle", video: false, muted: false, camOff: false, transcript: [] }));
const setC = (p: Partial<CallState>) => useCall.setState(p);

const NS = () => `amlakos-${hashHost()}`;
function hashHost() { let h = 2166136261; const s = location.host + import.meta.env.BASE_URL; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
export const peerIdOf = (personId: string, n = 0) => `${NS()}-${personId.replace(/[^A-Za-z0-9_]/g, "")}${n ? `-${n}` : ""}`;

let PeerCtor: typeof import("peerjs").Peer | null = null;
async function loadPeer() { if (!PeerCtor) PeerCtor = (await import("peerjs")).Peer; return PeerCtor; }
const ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }, { urls: "stun:global.stun.twilio.com:3478" }] };

const peers = new Map<string, PeerT>(); // person id registered by this tab -> peer
let ctl: DataConnection | null = null;  // control channel of the live call
let media: MediaConnection | null = null;
let stopRing: (() => void) | null = null;
let timers: ReturnType<typeof setTimeout>[] = [];

function opts() { const host = window.AMLAK_PEER_HOST; return host ? { host, secure: true, config: ICE, debug: 0 } : { config: ICE, debug: 0 }; }

/** Register a person so calls to them ring in this tab. Tries a few suffixes when the same person is open twice. */
export async function registerPerson(personId: string) {
  if (!personId || peers.has(personId)) return;
  const Peer = await loadPeer();
  const tryId = (n: number) => {
    if (n > 3) return;
    const p = new Peer(peerIdOf(personId, n), opts());
    p.on("error", (e: { type?: string }) => { if (e.type === "unavailable-id") { p.destroy(); tryId(n + 1); } });
    p.on("open", () => peers.set(personId, p));
    p.on("connection", (c) => onControl(c, personId));
    p.on("call", (mc) => onMedia(mc));
  };
  tryId(0);
}
export function unregisterPerson(personId: string) {
  const p = peers.get(personId);
  if (p) { p.destroy(); peers.delete(personId); }
}
function anyPeer(): PeerT | undefined { return peers.get(currentPersonId()) ?? [...peers.values()][0]; }

function reset() {
  stopRing?.(); stopRing = null;
  timers.forEach(clearTimeout); timers = [];
  const s = useCall.getState();
  s.local?.getTracks().forEach((t) => t.stop());
  try { media?.close(); } catch { /* closed */ }
  try { ctl?.close(); } catch { /* closed */ }
  media = null; ctl = null;
  stopVoice();
}

function logCall(missed: boolean) {
  const s = useCall.getState();
  if (!s.chatId) return;
  const secs = s.startedAt ? Math.round((Date.now() - s.startedAt) / 1000) : 0;
  const me = currentPersonId();
  const m = useOS.getState().sendMessage(s.chatId, me, missed ? "Missed call" : s.video ? "Video call" : "Voice call", { kind: "call", call: { video: s.video, secs, missed, ai: s.ai } });
  const chat = useOS.getState().chats.find((c) => c.id === s.chatId);
  void publish({ t: "msg", m, chat });
}

export function hangUp(send = true) {
  const s = useCall.getState();
  if (s.status === "idle") return;
  if (send) { try { ctl?.send({ t: "hangup" }); } catch { /* closed */ } }
  const wasActive = s.status === "active";
  if (s.status === "outgoing" || s.status === "connecting") logCall(true);
  else if (wasActive && (s.ai || send)) logCall(false);
  reset();
  sound("hangup");
  setC({ status: "ended", remote: undefined, local: undefined });
  setTimeout(() => { if (useCall.getState().status === "ended") setC({ status: "idle", ai: false, transcript: [], reason: undefined }); }, 1400);
}

async function getMedia(video: boolean) {
  try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: video ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" } : false }); }
  catch { return undefined; }
}

/** Start a call to a person from a conversation. */
export async function startCall(personId: string, chatId: string | undefined, video: boolean) {
  if (useCall.getState().status !== "idle") return;
  primeSpeech();
  silenceAll();
  reset();
  setC({ status: "outgoing", video, peerId: personId, chatId, muted: false, camOff: false, ai: false, transcript: [], reason: undefined, startedAt: undefined });
  stopRing = ring("outgoing");
  const local = await getMedia(video);
  if (useCall.getState().status !== "outgoing") { local?.getTracks().forEach((t) => t.stop()); return; }
  setC({ local });
  // No answer from a live device: the person's Amlak assistant picks up for them, so a call always reaches someone.
  timers.push(setTimeout(() => {
    if (useCall.getState().status !== "outgoing") return;
    stopRing?.(); stopRing = null; startVoiceAgent(personId);
  }, personId === CARE_ID ? 5000 : 7000));
  try { await dial(personId, chatId, video); } catch { /* signalling unreachable: the no-answer path above still runs */ }
}

async function dial(personId: string, chatId: string | undefined, video: boolean) {
  const me = currentPersonId();
  await Promise.race([registerPerson(me), new Promise((r) => setTimeout(r, 4000))]);
  if (useCall.getState().status !== "outgoing") return;
  const Peer = await loadPeer();
  // A peer for dialling exists once registration opens; fall back to a temporary one if it has not yet.
  let p = anyPeer();
  if (!p) { p = new Peer(opts()); await new Promise((r) => { p!.on("open", r); p!.on("error", r); setTimeout(r, 4000); }); }
  if (useCall.getState().status !== "outgoing" || p.disconnected || p.destroyed) return;
  const person = useOS.getState().people.find((x) => x.id === me);
  let answered = false;
  const tryTarget = (n: number) => {
    if (useCall.getState().status !== "outgoing" || n > 2) return;
    const c = p!.connect(peerIdOf(personId, n), { metadata: { t: "ring", from: me, name: person?.name, video, chatId }, reliable: true });
    if (!c) return;
    const t = setTimeout(() => { if (!c.open) { c.close(); tryTarget(n + 1); } }, 3500);
    timers.push(t);
    c.on("open", () => { clearTimeout(t); ctl = c; });
    c.on("data", (d) => {
      const msg = d as { t: string; cam?: boolean };
      if (msg.t === "accept" && !answered) {
        answered = true; ctl = c;
        stopRing?.(); stopRing = null;
        setC({ status: "connecting" });
        media = p!.call(peerIdOf(personId, n), useCall.getState().local ?? new MediaStream(), { metadata: { from: me } });
        media.on("stream", (remote) => { setC({ status: "active", remote, startedAt: Date.now() }); sound("connect"); });
        media.on("close", () => hangUp(false));
      } else if (msg.t === "decline") { endWith("Declined"); }
      else if (msg.t === "hangup") { hangUp(false); }
      else if (msg.t === "state") { setC({ remoteCamOff: !msg.cam }); }
    });
  };
  tryTarget(0);
}

function endWith(reason: string) {
  stopRing?.(); stopRing = null;
  logCall(true);
  reset();
  sound("hangup");
  setC({ status: "unavailable", reason });
}

/* ------------------------------- Incoming calls ------------------------------- */

function onControl(c: DataConnection, personId: string) {
  const md = c.metadata as { t?: string; from?: string; name?: string; video?: boolean; chatId?: string } | undefined;
  if (md?.t !== "ring") return;
  if (useCall.getState().status !== "idle") { c.on("open", () => { c.send({ t: "decline" }); setTimeout(() => c.close(), 300); }); return; }
  ctl = c;
  setC({ status: "incoming", video: !!md.video, peerId: md.from, chatId: md.chatId, muted: false, camOff: false, ai: false, transcript: [], reason: personId === CARE_ID ? "Amlak Care line" : undefined });
  stopRing = ring("incoming");
  c.on("data", (d) => {
    const msg = d as { t: string; cam?: boolean };
    if (msg.t === "hangup") { stopRing?.(); stopRing = null; hangUp(false); }
    if (msg.t === "state") setC({ remoteCamOff: !msg.cam });
  });
  c.on("close", () => { if (useCall.getState().status === "incoming") { stopRing?.(); stopRing = null; reset(); setC({ status: "idle" }); } });
}

let pendingMedia: MediaConnection | null = null;
function onMedia(mc: MediaConnection) {
  const s = useCall.getState();
  if (s.status === "connecting") { media = mc; mc.answer(s.local ?? new MediaStream()); wire(mc); }
  else pendingMedia = mc;
}
function wire(mc: MediaConnection) {
  mc.on("stream", (remote) => { setC({ status: "active", remote, startedAt: Date.now() }); sound("connect"); });
  mc.on("close", () => hangUp(false));
}

export async function acceptCall() {
  const s = useCall.getState();
  if (s.status !== "incoming") return;
  stopRing?.(); stopRing = null;
  setC({ status: "connecting" });
  const local = await getMedia(s.video);
  setC({ local });
  if (pendingMedia) { media = pendingMedia; pendingMedia = null; media.answer(local ?? new MediaStream()); wire(media); }
  try { ctl?.send({ t: "accept" }); } catch { /* closed */ }
}
export function declineCall() {
  try { ctl?.send({ t: "decline" }); } catch { /* closed */ }
  reset();
  setC({ status: "idle" });
}

export function toggleMute() {
  const s = useCall.getState();
  s.local?.getAudioTracks().forEach((t) => (t.enabled = s.muted));
  setC({ muted: !s.muted });
  if (s.ai) { if (!s.muted) stopListening(); else { blocked = false; listen(); } }
}
export async function toggleCam() {
  const s = useCall.getState();
  if (!s.video) {
    // Turn a voice call into a video call.
    const v = await getMedia(true);
    if (!v) return;
    const track = v.getVideoTracks()[0];
    s.local?.addTrack(track);
    const sender = media?.peerConnection?.getSenders().find((x) => x.track?.kind === "video");
    if (sender) await sender.replaceTrack(track); else media?.peerConnection?.addTrack(track, s.local ?? v);
    setC({ video: true, camOff: false, local: s.local ?? v });
    try { ctl?.send({ t: "state", cam: true }); } catch { /* closed */ }
    return;
  }
  s.local?.getVideoTracks().forEach((t) => (t.enabled = s.camOff));
  setC({ camOff: !s.camOff });
  try { ctl?.send({ t: "state", cam: s.camOff }); } catch { /* closed */ }
}

/* ------------------------------- Voice message ------------------------------- */

let rec: MediaRecorder | null = null;
export async function recordVoiceMessage() {
  const s = useCall.getState();
  const stream = s.local?.getAudioTracks().length ? s.local : await getMedia(false);
  if (!stream) { setC({ status: "idle" }); return; }
  setC({ status: "recording", local: stream, startedAt: Date.now() });
  sound("record");
  const chunks: Blob[] = [];
  rec = new MediaRecorder(stream);
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.onstop = async () => {
    const st = useCall.getState();
    const secs = Math.max(1, Math.round((Date.now() - (st.startedAt ?? Date.now())) / 1000));
    stream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(chunks, { type: rec?.mimeType || "audio/webm" });
    const media = await new Promise<string>((r) => { const f = new FileReader(); f.onload = () => r(String(f.result)); f.readAsDataURL(blob); });
    if (st.chatId) {
      const me = currentPersonId();
      const m = useOS.getState().sendMessage(st.chatId, me, "Voice message", { kind: "voice", media, duration: secs, wave: fakeWave(secs) });
      void publish({ t: "msg", m, chat: useOS.getState().chats.find((c) => c.id === st.chatId) });
      sound("send");
      const agent = st.peerId;
      if (agent) setTimeout(() => { const first = useOS.getState().people.find((p) => p.id === me)?.name.split(" ")[0] ?? ""; useOS.getState().sendMessage(st.chatId!, agent, `Sorry I missed your call ${first}. I've listened to your message and will call you back within the hour 🙏`, { readBy: [agent] }); sound("receive"); }, 6000);
    }
    setC({ status: "idle", local: undefined, startedAt: undefined });
  };
  rec.start();
  timers.push(setTimeout(() => stopVoiceMessage(), 60000));
}
export function stopVoiceMessage() { if (rec && rec.state !== "inactive") rec.stop(); }
export function cancelUnavailable() { reset(); setC({ status: "idle", local: undefined }); }
export const fakeWave = (secs: number) => Array.from({ length: 32 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + secs) * Math.cos(i * 0.6)));

/* ------------------------- Amlak Care voice assistant ------------------------- */

type RecErr = { error?: string };
type Rec = { start: () => void; stop: () => void; abort: () => void; lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onstart: (() => void) | null; onend: (() => void) | null; onerror: ((e: RecErr) => void) | null };
let recog: Rec | null = null;
let speaking = false;
let voiceOn = false;
/** Set when the browser refuses the microphone: listening then waits for a press of the Talk button. */
let blocked = false;
const Recognition = () => { const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }; return W.SpeechRecognition ?? W.webkitSpeechRecognition; };

/** iOS and Safari only speak after a press; saying nothing during the press that starts the call unlocks speech. */
function primeSpeech() {
  try { const synth = window.speechSynthesis; if (synth && !synth.speaking) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } } catch { /* no speech */ }
}

function speak(text: string, after?: () => void) {
  const synth = window.speechSynthesis;
  if (!synth) { after?.(); return; }
  stopListening();
  speaking = true;
  setC({ speaking: true, heard: undefined });
  const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""));
  const voices = synth.getVoices();
  u.voice = voices.find((v) => /en-(GB|AU)/.test(v.lang) && /female|samantha|karen|serena|libby|sonia|hazel/i.test(v.name)) ?? voices.find((v) => v.lang.startsWith("en")) ?? null;
  u.rate = 1.02; u.pitch = 1.02;
  let done = false;
  const end = () => { if (done) return; done = true; speaking = false; setC({ speaking: false }); after?.(); };
  u.onend = end; u.onerror = end;
  // Some browsers never fire onend when speech was blocked; move on after the time the sentence would take.
  setTimeout(end, 1200 + text.length * 75);
  synth.cancel();
  synth.speak(u);
}

function listen() {
  const R = Recognition();
  const s = useCall.getState();
  if (!voiceOn || speaking || s.muted || blocked || recog) return;
  if (!R) { setC({ voiceNote: "This browser cannot listen. Type your question below." }); return; }
  try {
    const r = new R();
    recog = r;
    r.lang = navigator.language?.startsWith("ar") ? "ar-AE" : "en-GB"; r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;
    r.onstart = () => setC({ listening: true, voiceNote: undefined });
    r.onresult = (e) => {
      let interim = "", final = "";
      for (let i = e.resultIndex; i < e.results.length; i++) { const res = e.results[i]; const t = res[0]?.transcript ?? ""; if (res.isFinal) final += t; else interim += t; }
      if (final.trim()) { setC({ heard: undefined }); void hear(final.trim()); }
      else setC({ heard: interim.trim() || undefined });
    };
    r.onerror = (e) => {
      const err = e?.error ?? "";
      if (err === "not-allowed" || err === "service-not-allowed") { blocked = true; setC({ voiceNote: "Allow the microphone for this page, then press Talk. You can also type below." }); }
      else if (err === "audio-capture") { blocked = true; setC({ voiceNote: "No microphone was found. Type your question below." }); }
      else if (err === "network") { blocked = true; setC({ voiceNote: "Listening needs an internet connection. Type your question below." }); }
    };
    r.onend = () => { if (recog === r) recog = null; setC({ listening: false }); if (voiceOn && !speaking && !blocked) setTimeout(listen, 250); };
    r.start();
  } catch { recog = null; setC({ listening: false }); }
}
function stopListening() { const r = recog; recog = null; try { r?.abort(); } catch { /* idle */ } setC({ listening: false }); }
function stopVoice() { voiceOn = false; blocked = false; stopListening(); try { window.speechSynthesis?.cancel(); } catch { /* none */ } setC({ speaking: false, heard: undefined, voiceNote: undefined }); }

/** The Talk button: stop the assistant mid-sentence if it is speaking and listen now. A press also lets browsers that
    blocked the microphone ask for it again. */
export function talk() {
  const s = useCall.getState();
  if (!s.ai || s.status !== "active") return;
  if (s.listening) { stopListening(); return; }
  blocked = false;
  if (speaking) { try { window.speechSynthesis?.cancel(); } catch { /* none */ } speaking = false; setC({ speaking: false }); }
  if (s.muted) setC({ muted: false });
  listen();
}

export async function hear(text: string) {
  const s = useCall.getState();
  if (!s.ai || s.status !== "active") return;
  setC({ transcript: [...s.transcript, { who: "me", text }] });
  const a = answer(text, currentPersonId());
  const reply = a.text.split("\n")[0].slice(0, 320);
  setC({ transcript: [...useCall.getState().transcript, { who: "them", text: reply }] });
  speak(reply, listen);
}

function startVoiceAgent(personId: string = CARE_ID) {
  const st = useOS.getState();
  const me = st.people.find((p) => p.id === currentPersonId());
  const them = st.people.find((p) => p.id === personId);
  const first = me?.name.split(" ")[0] ?? "there";
  voiceOn = true;
  blocked = false;
  // The browser's speech recogniser needs the microphone to itself on phones, so the call's own stream is released.
  useCall.getState().local?.getAudioTracks().forEach((t) => t.stop());
  setC({ local: undefined });
  silenceAll();
  const hello = personId === CARE_ID || !them
    ? `Hello ${first}, this is Amlak Care. Our team is helping other customers, so I'm Amlak's assistant. You can ask me about your account, payments, rent or investments. How can I help?`
    : `Hello ${first}, you've reached ${them.name}. ${them.name.split(" ")[0]} is with a client right now, so I'm answering on Amlak for them. I can book a viewing, answer questions about the home or arrange a call back. How can I help?`;
  setC({ status: "active", ai: true, startedAt: Date.now(), transcript: [{ who: "them", text: hello }] });
  sound("connect");
  setTimeout(() => speak(hello, listen), 350);
}
