import * as React from "react";

/*
  Routing for every Amlak address (site, app, team console, platform views).

  Screens keep short internal ids (c.home, c.property, o.portal) and the address bar shows a readable path
  (#/home, #/homes/pr01, #/portal/listings). The router keeps its own stack of what this tab has opened, in step
  with the browser history, so:
    - back walks only inside the app and never past the first screen;
    - a tab switch returns to that tab's root instead of piling screens on top;
    - a finished flow (verification, adding money, a purchase, a pre-approval) closes behind the customer:
      finish() removes the flow's screens, so back from the next screen never lands on "Done".
*/

export interface Route { screen: string; param?: string; query: URLSearchParams }

/** Readable paths. ":id" carries the screen's param. Order matters: longer, more specific paths first. */
const PATHS: [string, string][] = [
  // Amlak app
  ["c.home", "home"], ["c.explore", "discover"], ["c.saved", "saved"], ["c.property", "homes/:id"], ["c.tour", "homes/:id/tour"],
  ["c.preapprove", "finance/pre-approval"], ["c.offers", "finance/offers/:id"], ["c.finance", "finance"],
  ["c.deal", "deals/:id"], ["c.activity", "deals"], ["c.rent", "my-home"], ["c.ownprop", "my-properties/:id"], ["c.owner", "my-properties"],
  ["c.asset", "invest/shares/:id"], ["c.fund", "invest/vaults/:id"], ["c.invest", "invest"], ["c.portfolio", "portfolio"], ["c.wallet", "wallet"],
  ["c.onboarding", "account/verify"], ["c.kyc", "account/verification"], ["c.profile", "account"],
  ["c.chat", "messages/:id"], ["c.chats", "messages"], ["c.assistant", "assistant"], ["c.reels", "reels"], ["c.community", "community"], ["c.notifications", "notifications"], ["c.learn", "learn/:id"],
  // Team console
  ["o.launch", "ventures"], ["s.group", "group/revenue"], ["o.home", "group/overview"], ["o.approvals", "approvals"], ["o.journeys", "journeys"], ["o.reports", "reports"],
  ["s.portal", "portal"], ["o.portal", "portal/listings"], ["o.social", "portal/reels"], ["o.crm", "customers/crm"],
  ["s.share", "tokenization"], ["o.tokenization", "tokenization/assets"], ["o.payments", "os/payments"],
  ["s.finance", "financing"], ["o.financing", "financing/requests"],
  ["s.funds", "investment-products"], ["o.investment", "investment-products/vaults"],
  ["s.capital", "strategic-capital"], ["o.liquidity", "strategic-capital/market"],
  ["s.os", "os"], ["s.member", "os/accounts"], ["o.membership", "os/membership"], ["o.kyc", "os/verification"], ["o.customers", "os/customers"], ["o.care", "os/care"],
  ["o.ledger", "os/ledger"], ["o.compliance", "os/compliance"], ["o.rules", "rules"], ["o.sharia", "os/sharia"], ["o.activity", "os/activity"],
  ["o.apps", "os/apps"], ["o.lab", "testing"], ["o.automation", "automation"],
  // The Liquidity venture (earlier called Strategic Capital): new addresses last, so links are written with them and old ones still open.
  ["s.capital", "liquidity"], ["o.liquidity", "liquidity/market"], ["o.partners", "os/integrations"], ["o.access", "os/access"],
];
const BY_ID = new Map(PATHS);

function toPath(screen: string, param?: string) {
  const p = BY_ID.get(screen);
  if (!p) return `${screen}${param ? `/${encodeURIComponent(param)}` : ""}`;
  return p.includes(":id") ? p.replace(":id", encodeURIComponent(param ?? "")) : `${p}${param ? `/${encodeURIComponent(param)}` : ""}`;
}

function fromPath(path: string): { screen: string; param?: string } {
  const segs = path.split("/").filter(Boolean);
  if (!segs.length) return { screen: "" };
  // Internal ids still work (old links, platform views): #/c.home, #/p.leads/l01
  if (segs[0].includes(".")) return { screen: segs[0], param: segs.length > 1 ? decodeURIComponent(segs.slice(1).join("/")) : undefined };
  // Exact matches first, so "os/integrations" is the integrations page rather than "os" with a parameter.
  const exact = PATHS.filter(([, pat]) => pat.split("/").length === segs.length);
  const loose = PATHS.filter(([, pat]) => pat.split("/").length + 1 === segs.length && !pat.includes(":id"));
  for (const [id, pat] of [...exact, ...loose]) {
    const ps = pat.split("/");
    let ok = true; let param: string | undefined;
    for (let i = 0; i < ps.length; i++) {
      if (ps[i] === ":id") param = decodeURIComponent(segs[i]);
      else if (ps[i] !== segs[i]) { ok = false; break; }
    }
    if (!ok) continue;
    if (segs.length === ps.length + 1) param = decodeURIComponent(segs[ps.length]);
    return { screen: id, param };
  }
  return { screen: segs[0], param: segs.length > 1 ? decodeURIComponent(segs.slice(1).join("/")) : undefined };
}

function parse(hash = window.location.hash): Route {
  const raw = hash.replace(/^#\/?/, "");
  const [path, q = ""] = raw.split("?");
  const r = fromPath(path);
  return { ...r, query: new URLSearchParams(q) };
}

function hashOf(screen: string, param?: string, query?: Record<string, string> | URLSearchParams) {
  const qs = query ? new URLSearchParams(query as Record<string, string>).toString() : "";
  return `#/${toPath(screen, param)}${qs ? `?${qs}` : ""}`;
}

/* ------------------------------------------------------------------ Stack ------------------------------------------------------------------ */

const KEY = `amlak-nav.${typeof window !== "undefined" ? window.location.pathname : ""}`;
const readStack = (): string[] => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? "[]"); } catch { return []; } };
let stack: string[] = typeof window !== "undefined" ? readStack() : [];
const saveStack = () => { try { sessionStorage.setItem(KEY, JSON.stringify(stack.slice(-60))); } catch { /* private mode */ } };

const listeners = new Set<() => void>();
let current: Route = typeof window !== "undefined" ? parse() : { screen: "", query: new URLSearchParams() };
const emit = () => listeners.forEach((l) => l());
/** Screens whose first entry is the root of a tab: switching tabs resets the stack to them. */
let tabRoots = new Set<string>(["c.home", "c.explore", "c.reels", "c.invest", "c.profile", "o.launch"]);
export function setTabRoots(ids: string[]) { tabRoots = new Set(ids); }
/** Screens that belong to a flow; finish() removes them from the stack. */
const FLOW = new Set(["c.onboarding", "c.kyc", "c.preapprove"]);

let expected: string | null = null;
let afterPop: (() => void) | null = null;
/** How the last change of screen happened, so the shell can slide a pushed screen in from the trailing edge and a
    popped one away to it, as iOS does. */
export type NavDir = "push" | "pop" | "replace";
let lastDir: NavDir = "replace";
export const navDirection = () => lastDir;

if (typeof window !== "undefined") {
  // One spelling for the root, so "/app/" and "/app/#/" are the same history entry.
  if (!window.location.hash) history.replaceState(null, "", "#/");
  const here = window.location.hash || "#/";
  if (!stack.length || stack[stack.length - 1] !== here) { stack = stack.includes(here) ? stack.slice(0, stack.lastIndexOf(here) + 1) : [here]; saveStack(); }
  window.addEventListener("hashchange", () => {
    const h = window.location.hash || "#/";
    if (expected === h) { expected = null; lastDir = "pop"; }
    else if (stack.length > 1 && stack[stack.length - 2] === h) { stack.pop(); lastDir = "pop"; }
    else if (stack[stack.length - 1] !== h) { stack.push(h); lastDir = "push"; }
    saveStack();
    current = parse();
    emit();
    if (afterPop) { const f = afterPop; afterPop = null; f(); }
  });
}

/** The current screen, and a way to hear every change of screen (used by the testing lab). */
export const currentRoute = () => current;
export function onRoute(cb: (r: Route) => void) { const l = () => cb(current); listeners.add(l); return () => { listeners.delete(l); }; }

export function useRoute(): Route {
  return React.useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => current, () => current);
}

function set(h: string, mode: "push" | "replace") {
  if (mode === "push") { if (stack[stack.length - 1] === h) return; stack.push(h); history.pushState(null, "", h); lastDir = "push"; }
  else { stack[stack.length - 1] = h; history.replaceState(null, "", h); lastDir = "replace"; }
  saveStack();
  current = parse(h);
  emit();
}

/** Open a screen. Opening a tab root resets the stack to that tab. */
export function go(screen: string, param?: string, query?: Record<string, string>, opts?: { replace?: boolean }) {
  const h = hashOf(screen, param, query);
  if (window.location.hash === h && !opts?.replace) return;
  if (tabRoots.has(screen) && !param && !opts?.replace) {
    // Switching tabs keeps Home underneath, the way Android does: Back from any tab returns Home, Back from Home leaves.
    const home = hashOf(screen.startsWith("o.") ? "o.launch" : "c.home");
    const land = () => { if (stack[0] !== home) set(home, "replace"); if (h !== home) set(h, "push"); };
    if (stack.length > 1) { afterPop = land; expected = null; popTo(0); return; }
    land();
    return;
  }
  set(h, opts?.replace ? "replace" : "push");
}

/** Change only the query of the open screen (filters, a sheet), without a new history entry. */
export function setQuery(query: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => v !== undefined && v !== "" && q.set(k, v));
  set(hashOf(current.screen, current.param, q), "replace");
}

function popTo(index: number) {
  // Never step back past the page itself, even if the saved stack is longer than this tab's history.
  const n = Math.min(stack.length - 1 - index, history.length - 1);
  if (n <= 0) { stack = stack.slice(0, index + 1); saveStack(); if (afterPop) { const f = afterPop; afterPop = null; f(); } return; }
  stack = stack.slice(0, index + 1);
  saveStack();
  expected = stack[index];
  history.go(-n);
}

/** Start a new stack at this screen (after sign-in or sign-out), so Back never returns to the screens before it. */
export function resetTo(screen: string, param?: string, query?: Record<string, string>) {
  const h = hashOf(screen, param, query);
  stack = [h];
  history.replaceState(null, "", h);
  saveStack();
  current = parse(h);
  emit();
}

/** Back one screen, or to the fallback when this screen was opened directly. */
export function back(fallback: string) {
  if (stack.length > 1) { history.back(); return; }
  set(hashOf(fallback), "replace");
}

/** Close a finished flow and open what comes next. Back from there returns to where the flow started. */
export function finish(screen: string, param?: string, query?: Record<string, string>) {
  let i = stack.length - 1;
  while (i > 0 && FLOW.has(parse(stack[i]).screen)) i--;
  const startsInFlow = FLOW.has(parse(stack[i]).screen);
  const h = hashOf(screen, param, query);
  if (startsInFlow) {
    // The whole stack is the flow (a new account starts here): Home becomes the root, then the next screen.
    afterPop = () => { set(hashOf("c.home"), "replace"); if (screen !== "c.home") set(h, "push"); };
    popTo(0);
    return;
  }
  afterPop = () => { if (parse(stack[stack.length - 1]).screen !== screen || tabRoots.has(screen)) { if (tabRoots.has(screen)) set(h, "replace"); else set(h, "push"); } };
  popTo(i);
}

/** True when there is an in-app screen to go back to. */
export function canGoBack() {
  return stack.length > 1;
}

/** The address of a screen, for links and shared URLs. */
export function href(screen: string, param?: string, query?: Record<string, string>) {
  return hashOf(screen, param, query);
}
