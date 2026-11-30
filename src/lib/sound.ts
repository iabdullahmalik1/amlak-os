import * as React from "react";

/*
 * Sound design for Amlak OS. Every sound is synthesised with the Web Audio API, so nothing is downloaded and each
 * one can be tuned in code. The palette is soft and short: a muted tick for presses, a rising tone for sending,
 * a round pop for receiving, a two-note chime for success, a low pair for errors, a marimba-like ringtone for calls.
 * Sounds start after the first press (browsers require a gesture), follow the switch in the top bar and stay off
 * while the system asks for reduced motion.
 */

export type SoundName = "tap" | "tick" | "toggle" | "send" | "receive" | "success" | "error" | "notify" | "coin" | "open" | "close" | "connect" | "hangup" | "record" | "like";

const KEY = "amlak-sound";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const listeners = new Set<() => void>();

export function isMuted() {
  try { return localStorage.getItem(KEY) === "off"; } catch { return false; }
}
export function setMuted(m: boolean) {
  try { localStorage.setItem(KEY, m ? "off" : "on"); } catch { /* storage off */ }
  listeners.forEach((f) => f());
  if (!m) setTimeout(() => sound("toggle"), 30);
}
export function useSound(): [boolean, (m: boolean) => void] {
  const muted = React.useSyncExternalStore((cb) => { listeners.add(cb); const s = (e: StorageEvent) => e.key === KEY && cb(); window.addEventListener("storage", s); return () => { listeners.delete(cb); window.removeEventListener("storage", s); }; }, isMuted, () => false);
  return [muted, setMuted];
}

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** One tone with an attack and decay envelope. */
function tone(freq: number, at: number, dur: number, opts: { type?: OscillatorType; gain?: number; to?: number; attack?: number } = {}) {
  const a = audio(); if (!a || !master) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = opts.type ?? "sine";
  o.frequency.setValueAtTime(freq, t);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  const peak = opts.gain ?? 0.5;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + (opts.attack ?? 0.006));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

/** A short filtered noise burst, for the body of a click. */
function click(at: number, gain: number, freq = 2400) {
  const a = audio(); if (!a || !master) return;
  const t = a.currentTime + at;
  const len = Math.floor(a.sampleRate * 0.012);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 1.4;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

const reduce = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
let last = 0;

export function sound(name: SoundName) {
  if (isMuted() || reduce()) return;
  const now = performance.now();
  if ((name === "tap" || name === "tick") && now - last < 40) return;
  last = now;
  switch (name) {
    case "tap": click(0, 0.22, 2600); tone(1900, 0, 0.03, { gain: 0.05 }); break;
    case "tick": click(0, 0.18, 1800); break;
    case "toggle": tone(660, 0, 0.07, { gain: 0.18 }); tone(990, 0.05, 0.09, { gain: 0.14 }); break;
    case "send": tone(420, 0, 0.16, { to: 980, gain: 0.2, type: "triangle" }); break;
    case "receive": tone(880, 0, 0.09, { gain: 0.22 }); tone(1320, 0.06, 0.14, { gain: 0.16 }); break;
    case "like": tone(784, 0, 0.08, { gain: 0.2 }); tone(1175, 0.05, 0.12, { gain: 0.16 }); break;
    case "success": tone(784, 0, 0.18, { gain: 0.22, type: "triangle" }); tone(1175, 0.09, 0.32, { gain: 0.2, type: "triangle" }); break;
    case "error": tone(220, 0, 0.12, { gain: 0.22, type: "square" }); tone(196, 0.13, 0.16, { gain: 0.18, type: "square" }); break;
    case "notify": [988, 1319, 1568].forEach((f, i) => tone(f, i * 0.07, 0.22, { gain: 0.16 })); break;
    case "coin": [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.05, 0.16, { gain: 0.12, type: "triangle" })); break;
    case "open": tone(520, 0, 0.12, { to: 780, gain: 0.1 }); break;
    case "close": tone(700, 0, 0.1, { to: 460, gain: 0.09 }); break;
    case "connect": tone(523, 0, 0.12, { gain: 0.2 }); tone(784, 0.1, 0.2, { gain: 0.2 }); break;
    case "hangup": tone(659, 0, 0.12, { gain: 0.2 }); tone(440, 0.1, 0.24, { gain: 0.2 }); break;
    case "record": tone(880, 0, 0.08, { gain: 0.2 }); break;
  }
}

/** A ringtone that repeats until stopped: a soft marimba phrase for incoming calls, a calm pulse for outgoing. */
export function ring(kind: "incoming" | "outgoing" = "incoming") {
  if (isMuted()) return () => {};
  let stop = false;
  const play = () => {
    if (stop) return;
    if (kind === "incoming") [784, 988, 1175, 988].forEach((f, i) => tone(f, i * 0.14, 0.32, { gain: 0.26, type: "triangle" }));
    else { tone(440, 0, 0.9, { gain: 0.12, attack: 0.05 }); tone(480, 0, 0.9, { gain: 0.1, attack: 0.05 }); }
  };
  play();
  const t = setInterval(play, kind === "incoming" ? 1600 : 3000);
  return () => { stop = true; clearInterval(t); };
}
