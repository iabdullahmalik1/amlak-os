import { currentPersonId, useOS } from "@/os/store";
import type { Chat, Message } from "@/os/types";
import { sound } from "./sound";

/*
 * Live sync between devices. Tabs of one browser already share the record through localStorage. Between devices,
 * chat messages, reactions and read receipts travel through a publish and subscribe relay (ntfy, open source).
 * Every payload is encrypted in the browser with AES-GCM before it leaves, so the relay only ever sees ciphertext.
 * Set window.AMLAK_RELAY_URL to Amlak's own ntfy server in public/config.js, or to "" to keep data on one device.
 */

declare global {
  interface Window { AMLAK_RELAY_URL?: string; AMLAK_RELAY_TOPIC?: string; AMLAK_RELAY_KEY?: string }
}

type Ev =
  | { t: "msg"; m: Message; chat?: Chat }
  | { t: "react"; id: string; emoji: string; by: string; on?: boolean }
  | { t: "read"; chatId: string; by: string };

const CLIENT = (() => { try { const k = "amlak-client"; const v = sessionStorage.getItem(k) ?? Math.random().toString(36).slice(2, 10); sessionStorage.setItem(k, v); return v; } catch { return Math.random().toString(36).slice(2, 10); } })();

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

export function relayConfig() {
  const url = window.AMLAK_RELAY_URL === undefined ? "https://ntfy.sh" : window.AMLAK_RELAY_URL;
  const topic = window.AMLAK_RELAY_TOPIC || `amlakos-${hash(location.host + import.meta.env.BASE_URL)}-v12`;
  const key = window.AMLAK_RELAY_KEY || "amlak-os-prototype-relay";
  return { url: url.replace(/\/$/, ""), topic, key, on: !!url };
}

let keyP: Promise<CryptoKey> | null = null;
function aes() {
  if (!keyP) keyP = crypto.subtle.digest("SHA-256", new TextEncoder().encode(relayConfig().key)).then((d) => crypto.subtle.importKey("raw", d, "AES-GCM", false, ["encrypt", "decrypt"]));
  return keyP;
}
const b64 = (u: Uint8Array) => { let s = ""; u.forEach((c) => (s += String.fromCharCode(c))); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function seal(bytes: Uint8Array) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aes(), bytes as BufferSource));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
  return out;
}
async function open(bytes: Uint8Array) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, await aes(), bytes.slice(12) as BufferSource));
}

/** Publish one event. Media larger than a short message travels as an encrypted attachment. */
export async function publish(ev: Ev) {
  const c = relayConfig();
  if (!c.on || typeof crypto?.subtle === "undefined") return;
  try {
    let media: string | undefined;
    let body = ev;
    if (ev.t === "msg" && ev.m.media) { media = ev.m.media; body = { ...ev, m: { ...ev.m, media: "@attachment" } }; }
    const text = b64(await seal(new TextEncoder().encode(JSON.stringify({ c: CLIENT, e: body }))));
    if (media) {
      const blob = await seal(new TextEncoder().encode(media));
      await fetch(`${c.url}/${c.topic}`, { method: "PUT", body: blob as BodyInit, headers: { Filename: "m.bin", Message: text } });
    } else {
      await fetch(`${c.url}/${c.topic}`, { method: "POST", body: text });
    }
  } catch { /* offline or relay unavailable: the record stays on this device */ }
}

let started = false;
let source: EventSource | null = null;
const SEEN = "amlak-relay-since";

/** Listen for events from other devices and apply them to the shared record. */
export function startRelay() {
  const c = relayConfig();
  if (started || !c.on || typeof EventSource === "undefined" || typeof crypto?.subtle === "undefined") return;
  started = true;
  // A first visit takes only the last few minutes, enough for two devices opened together. Taking hours of a shared
  // demo topic filled new visitors' inboxes with other people's test messages.
  let since = "5m";
  try { since = localStorage.getItem(SEEN) ?? "5m"; } catch { /* storage off */ }
  source = new EventSource(`${c.url}/${c.topic}/sse?since=${encodeURIComponent(since)}`);
  source.onmessage = async (e) => {
    try {
      const d = JSON.parse(e.data) as { id: string; event: string; message?: string; attachment?: { url: string } };
      if (d.event !== "message" || !d.message) return;
      try { localStorage.setItem(SEEN, d.id); } catch { /* storage off */ }
      const env = JSON.parse(new TextDecoder().decode(await open(unb64(d.message)))) as { c: string; e: Ev };
      if (env.c === CLIENT) return;
      const ev = env.e;
      const st = useOS.getState();
      if (ev.t === "msg") {
        const m = { ...ev.m };
        if (m.media === "@attachment" && d.attachment?.url) {
          const buf = new Uint8Array(await (await fetch(d.attachment.url)).arrayBuffer());
          m.media = new TextDecoder().decode(await open(buf));
        }
        if (st.ingestMessage(m, ev.chat)) {
          const me = currentPersonId();
          if (me && m.from !== me && ev.chat?.members.includes(me)) sound("receive");
        }
      } else if (ev.t === "react") {
        const m = st.messages.find((x) => x.id === ev.id);
        const has = (m?.reactions?.[ev.emoji] ?? []).includes(ev.by);
        const want = ev.on ?? true;
        if (m && has !== want) st.react(ev.id, ev.emoji, ev.by);
      } else if (ev.t === "read") {
        st.ingestRead(ev.chatId, ev.by);
      }
    } catch { /* an event this build cannot read */ }
  };
}

export const relayClient = CLIENT;
