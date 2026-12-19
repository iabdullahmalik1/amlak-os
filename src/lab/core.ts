/* Amlak OS testing lab: the recording engine.

   Invited testers agree to take part, then the prototype notes the screens they open, where they tap, the tasks they
   finish, how easy each one felt and the comments they leave. Nothing is recorded for anyone who has not agreed, typed
   text is never recorded, and the views the Testing lab opens for heatmaps record nothing.

   Events go to the collection endpoint set in config.js (a Google Apps Script web app writing to a Google Sheet that the
   team owns). Until it is set they stay in this browser, and the Testing lab shows only this browser's sessions.
   If a PostHog project key is set, the same tester is identified there too, for recordings, funnels and A/B tests. */

import { currentRoute, onRoute } from "@/lib/router";
import { ROLE_PATHS } from "@/os/paths";

declare global {
  interface Window {
    AMLAK_LAB_URL?: string;
    AMLAK_LAB_PROJECT?: string;
    AMLAK_POSTHOG_KEY?: string;
    AMLAK_POSTHOG_HOST?: string;
  }
}

export type Entry = "site" | "app" | "demo" | "admin" | "test";
export type EventType = "start" | "view" | "click" | "rage" | "task" | "rate" | "comment" | "error" | "sus" | "end";

export interface Tester {
  id: string;
  name: string;
  org: string;
  /** Role key from the roles list (investor, broker, bank, osadmin...). */
  role: string;
  email?: string;
  via: "invite" | "self";
  /** ISO time the tester agreed to take part. */
  consent: string;
  /** Invite batch, so a round of testing can be read on its own. */
  round?: string;
}

export interface LabEvent {
  id: string;
  /** Epoch ms. */
  t: number;
  /** Session id (one per browser tab). */
  s: string;
  /** Tester id, name, organisation and role, on every row so a sheet of events reads on its own. */
  u: string; n: string; o: string; r: string; g?: string;
  en: Entry;
  e: EventType;
  /** Screen key: entry and screen id, e.g. "app:c.property". */
  k: string;
  /** The address inside the app, to open the same screen again. */
  h: string;
  /** Tap position in the viewport (CSS px), the scroll of the screen under it, and the viewport. */
  x?: number; y?: number; sy?: number; vw: number; vh: number;
  /** What was tapped: tag and visible name. Never the text typed into a field. */
  el?: string;
  /** 1 when the tap landed on something that can be pressed. */
  i?: 0 | 1;
  m?: Record<string, string | number | boolean>;
}

const K = { tester: "amlak-lab.tester", queue: "amlak-lab.queue", local: "amlak-lab.local", session: "amlak-lab.session", frame: "amlak-lab.frame" } as const;
const LOCAL_CAP = 6000;
const BATCH = 150;

const read = <T,>(k: string, fallback: T, store: Storage = localStorage): T => { try { const v = store.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; } };
const write = (k: string, v: unknown, store: Storage = localStorage) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* full or private mode */ } };
const rid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const labUrl = () => (typeof window !== "undefined" ? window.AMLAK_LAB_URL ?? "" : "");
export const labProject = () => (typeof window !== "undefined" ? window.AMLAK_LAB_PROJECT || "amlak-os" : "amlak-os");

/* ------------------------------------------------------------- Who is testing ------------------------------------------------------------- */

/** A view opened by the Testing lab (for a heatmap or a replay) never records and skips the opening animations. */
export function isFrame() {
  if (typeof window === "undefined") return false;
  try { if (new URLSearchParams(location.search).has("lab")) return true; } catch { /* */ }
  return window.name === "amlak-lab-frame";
}

/** Call before the first render of any entry: a lab frame opens straight on the screen. */
export function prepareFrame() {
  if (!isFrame()) return;
  try {
    ["amlak-app.opened", "amlak-team.opened", "amlak-os.intro", "amlak-site.revealed"].forEach((k) => sessionStorage.setItem(k, "1"));
    ["amlak-intro.seen", "amlak-tour.hint", "amlak-tour.stick"].forEach((k) => localStorage.setItem(k, "1"));
  } catch { /* */ }
}

export const getTester = (): Tester | null => read<Tester | null>(K.tester, null);

/** An invite link carries the tester's name, organisation and role: ?invite=<base64url JSON>. */
export interface Invite { n: string; o: string; r: string; e?: string; c?: string }
export function encodeInvite(i: Invite) {
  const s = btoa(unescape(encodeURIComponent(JSON.stringify(i))));
  return s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeInvite(s: string): Invite | null {
  try {
    const b = s.replace(/-/g, "+").replace(/_/g, "/");
    const j = JSON.parse(decodeURIComponent(escape(atob(b + "===".slice((b.length + 3) % 4)))));
    return j && typeof j.r === "string" ? (j as Invite) : null;
  } catch { return null; }
}
export function pendingInvite(): Invite | null {
  try { const v = new URLSearchParams(location.search).get("invite"); return v ? decodeInvite(v) : null; } catch { return null; }
}

/** Where each role is tested: customers in the Amlak app, the operations team in the admin panel, everyone else in
    their own workspace of the platform views. */
export function destinationFor(roleKey: string, group: string, invite?: string) {
  const B = import.meta.env.BASE_URL;
  const q = invite ? `invite=${invite}` : "";
  if (group === "customers") return `${B}app/${q ? `?${q}` : ""}`;
  if (group === "amlak" && roleKey === "osadmin") return `${B}admin/${q ? `?${q}` : ""}`;
  const slug = ROLE_PATHS[roleKey];
  if (slug) return `${B}${slug}/${q ? `?${q}` : ""}`;
  return `${B}demo/?role=${roleKey}${q ? `&${q}` : ""}`;
}

/** The tester agrees: from here on this browser records for them. */
export function admit(t: Omit<Tester, "id" | "consent"> & { id?: string }) {
  const prev = getTester();
  const tester: Tester = { ...t, id: t.id ?? (prev && prev.name === t.name && prev.org === t.org ? prev.id : rid("t_")), consent: new Date().toISOString() };
  write(K.tester, tester);
  if (!prev || prev.id !== tester.id) { try { localStorage.removeItem("amlak-lab.progress"); } catch { /* */ } }
  // Drop the invite from the address so a shared screenshot or a reload does not re-run the welcome.
  try { const u = new URL(location.href); if (u.searchParams.has("invite")) { u.searchParams.delete("invite"); history.replaceState(history.state, "", u.toString()); } } catch { /* */ }
  return tester;
}

/** The tester stops: recording ends and the identity is cleared from this browser. */
export function leave() {
  track("end", {});
  flush(true);
  try { localStorage.removeItem(K.tester); } catch { /* */ }
  stop();
}

/* ------------------------------------------------------------- Recording ------------------------------------------------------------- */

let entry: Entry = "app";
let session = "";
let running = false;
let viewAt = 0;
let lastKey = "";
const unsub: Array<() => void> = [];
const recent: { t: number; x: number; y: number }[] = [];
let ph: { capture: (e: string, p?: Record<string, unknown>) => void } | null = null;

export const labRunning = () => running;

function screenKey() {
  const r = currentRoute();
  return `${entry}:${r.screen || (entry === "admin" ? "o.launch" : entry === "app" ? "c.home" : "home")}`;
}

function base(e: EventType): LabEvent | null {
  const t = getTester();
  if (!t) return null;
  return {
    id: rid("e"), t: Date.now(), s: session, u: t.id, n: t.name, o: t.org, r: t.role, g: t.round, en: entry, e,
    k: screenKey(), h: `${location.pathname}${location.search.replace(/[?&]invite=[^&]*/, "")}${location.hash}`,
    vw: window.innerWidth, vh: window.innerHeight,
  };
}

export function track(e: EventType, m: Record<string, string | number | boolean>, extra: Partial<LabEvent> = {}) {
  if (!running && e !== "end") return;
  const ev = base(e);
  if (!ev) return;
  push({ ...ev, ...extra, m: Object.keys(m).length ? m : undefined });
  ph?.capture(`lab_${e}`, { screen: ev.k, ...m });
}

function push(ev: LabEvent) {
  const q = read<LabEvent[]>(K.queue, []); q.push(ev); write(K.queue, q.slice(-2000));
  const l = read<LabEvent[]>(K.local, []); l.push(ev); write(K.local, l.slice(-LOCAL_CAP));
  window.dispatchEvent(new CustomEvent("amlak-lab", { detail: ev }));
}

/** The events this browser recorded (the Testing lab's fallback when no endpoint is set). */
export const localEvents = (): LabEvent[] => read<LabEvent[]>(K.local, []);

let flushing = false;
export function flush(beacon = false) {
  const url = labUrl();
  if (!url || flushing) return;
  const q = read<LabEvent[]>(K.queue, []);
  if (!q.length) return;
  const batch = q.slice(0, BATCH);
  const body = JSON.stringify({ p: labProject(), ev: batch });
  const done = () => { const now = read<LabEvent[]>(K.queue, []); write(K.queue, now.filter((x) => !batch.some((b) => b.id === x.id))); };
  if (beacon && navigator.sendBeacon) {
    if (navigator.sendBeacon(url, new Blob([body], { type: "text/plain;charset=utf-8" }))) done();
    return;
  }
  flushing = true;
  // Apps Script answers from another origin; a plain-text POST with no-cors needs no preflight. The reply cannot be read,
  // so a batch counts as sent once the request completes, and the queue keeps anything that failed to leave.
  fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body, keepalive: body.length < 60000 })
    .then(done).catch(() => { /* stays queued */ }).finally(() => { flushing = false; });
}

function closestPressable(el: Element | null) {
  return el?.closest("a,button,[role=button],[role=tab],[role=link],[role=menuitem],[role=option],[role=switch],input,select,textarea,label,summary,[data-lab]") ?? null;
}

function describe(target: Element): { el: string; i: 0 | 1 } {
  const hit = closestPressable(target) as HTMLElement | null;
  const t = (hit ?? target) as HTMLElement;
  const tag = t.tagName.toLowerCase();
  // Never the value of a field: only its label, placeholder or name.
  const field = tag === "input" || tag === "textarea" || tag === "select";
  const name = t.getAttribute("data-lab") || t.getAttribute("aria-label") || (field ? (t as HTMLInputElement).placeholder || t.getAttribute("name") || "field" : (t.innerText || t.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60)) || tag;
  return { el: `${tag}|${name}`, i: hit ? 1 : 0 };
}

function scrollOf(el: Element | null): number {
  let n: Element | null = el;
  while (n && n !== document.body) {
    const st = getComputedStyle(n);
    if ((st.overflowY === "auto" || st.overflowY === "scroll") && n.scrollHeight > n.clientHeight + 4) return Math.round(n.scrollTop);
    n = n.parentElement;
  }
  return Math.round(window.scrollY);
}

function onClick(ev: MouseEvent) {
  const target = ev.target as Element | null;
  if (!target || (target as HTMLElement).closest?.("[data-lab-ui]")) return;
  const { el, i } = describe(target);
  const x = Math.round(ev.clientX), y = Math.round(ev.clientY);
  track("click", {}, { x, y, sy: scrollOf(target), el, i });
  const now = Date.now();
  recent.push({ t: now, x, y });
  while (recent.length && now - recent[0].t > 900) recent.shift();
  const near = recent.filter((r) => Math.hypot(r.x - x, r.y - y) < 32);
  if (near.length === 3) track("rage", {}, { x, y, el, i });
}

function onView() {
  const k = screenKey();
  if (k === lastKey) return;
  const now = Date.now();
  if (lastKey) track("view", { from: lastKey, ms: now - viewAt });
  else track("view", {});
  lastKey = k; viewAt = now;
}

/** Start recording for the consented tester, on this entry. Safe to call more than once. */
export function startLab(e: Entry) {
  entry = e;
  if (typeof window === "undefined" || isFrame() || running || !getTester()) return;
  running = true;
  session = sessionStorage.getItem(K.session) ?? rid("s_");
  sessionStorage.setItem(K.session, session);
  track("start", { ua: navigator.userAgent.slice(0, 120), lang: navigator.language, touch: matchMedia("(pointer: coarse)").matches });
  onView();
  unsub.push(onRoute(() => onView()));
  document.addEventListener("click", onClick, true);
  unsub.push(() => document.removeEventListener("click", onClick, true));
  const onErr = (ev: ErrorEvent) => track("error", { msg: String(ev.message).slice(0, 160) });
  const onRej = (ev: PromiseRejectionEvent) => track("error", { msg: String(ev.reason?.message ?? ev.reason).slice(0, 160) });
  window.addEventListener("error", onErr); window.addEventListener("unhandledrejection", onRej);
  unsub.push(() => { window.removeEventListener("error", onErr); window.removeEventListener("unhandledrejection", onRej); });
  const hide = () => { if (document.visibilityState === "hidden") { track("view", { from: lastKey, ms: Date.now() - viewAt, hidden: true }); flush(true); } };
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("pagehide", () => flush(true));
  unsub.push(() => document.removeEventListener("visibilitychange", hide));
  const timer = window.setInterval(() => flush(), 6000);
  unsub.push(() => clearInterval(timer));
  void startPosthog();
}

function stop() { running = false; unsub.splice(0).forEach((f) => f()); }

async function startPosthog() {
  const key = window.AMLAK_POSTHOG_KEY; const t = getTester();
  if (!key || !t) return;
  try {
    const { default: posthog } = await import("posthog-js");
    posthog.init(key, {
      api_host: window.AMLAK_POSTHOG_HOST || "https://eu.i.posthog.com",
      person_profiles: "identified_only",
      session_recording: { maskAllInputs: true },
      autocapture: true,
    });
    // PostHog gets a pseudonymous id with role and organisation; names stay in the team-owned sheet only.
    posthog.identify(t.id, { organisation: t.org, role: t.role, round: t.round });
    posthog.register({ entry });
    ph = { capture: (ev, p) => posthog.capture(ev, p) };
  } catch { /* analytics is optional */ }
}

/* ------------------------------------------------------------- Reading (Testing lab) ------------------------------------------------------------- */

/** Every event the team can see: from the endpoint with the team key, otherwise this browser's own. */
export async function fetchEvents(teamKey: string): Promise<{ events: LabEvent[]; source: "remote" | "local"; error?: string }> {
  const url = labUrl();
  if (!url || !teamKey) return { events: localEvents(), source: "local", error: url ? "Enter the team key to read every tester's sessions." : undefined };
  try {
    const r = await fetch(`${url}?p=${encodeURIComponent(labProject())}&key=${encodeURIComponent(teamKey)}`, { method: "GET" });
    const j = await r.json();
    if (!j.ok) return { events: localEvents(), source: "local", error: j.error ?? "The endpoint refused the key." };
    return { events: j.events as LabEvent[], source: "remote" };
  } catch {
    return { events: localEvents(), source: "local", error: "The collection endpoint could not be reached." };
  }
}
