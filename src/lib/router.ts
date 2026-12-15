import * as React from "react";

/** Hash routes: #/screen or #/screen/param. The URL always reflects the open screen, so links can be shared. */
export interface Route { screen: string; param?: string; query: URLSearchParams }

function parse(): Route {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const [path, q = ""] = raw.split("?");
  const [screen, ...rest] = path.split("/");
  return { screen: screen || "", param: rest.length ? decodeURIComponent(rest.join("/")) : undefined, query: new URLSearchParams(q) };
}

const listeners = new Set<() => void>();
let current = typeof window !== "undefined" ? parse() : { screen: "", query: new URLSearchParams() };
/** How many screens this session has pushed. Back only walks history inside the app, never out of it. */
let depth = 0;
let pushing = false;
if (typeof window !== "undefined") {
  window.addEventListener("hashchange", () => {
    if (pushing) pushing = false;
    else depth = Math.max(0, depth - 1);
    const next = parse();
    if (next.screen === current.screen && next.param === current.param && next.query.toString() === current.query.toString()) return;
    current = next;
    listeners.forEach((l) => l());
  });
}

export function useRoute(): Route {
  return React.useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => current, () => current);
}

export function go(screen: string, param?: string, query?: Record<string, string>) {
  const q = query ? `?${new URLSearchParams(query).toString()}` : "";
  const next = `#/${screen}${param ? `/${encodeURIComponent(param)}` : ""}${q}`;
  if (window.location.hash === next) return;
  pushing = true;
  depth++;
  window.location.hash = next;
  // Update subscribers in the same tick, so a role switch and its screen land together.
  current = parse();
  listeners.forEach((l) => l());
}

export function back(fallback: string) {
  if (depth > 0) { window.history.back(); return; }
  // Opened straight on this screen: replace it with the fallback so the next back leaves cleanly.
  const nextHash = `#/${fallback}`;
  window.history.replaceState(null, "", nextHash);
  current = parse();
  listeners.forEach((l) => l());
}

/** True when there is an in-app screen to go back to. */
export function canGoBack() {
  return depth > 0;
}
