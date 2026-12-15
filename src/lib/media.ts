import * as React from "react";

/*
 * One sound at a time. Every video or audio element that can make sound registers here. When one starts playing
 * with sound, the others are paused; when the page is hidden (another browser tab, the phone locked) every element
 * is paused; and an element whose screen has left the stack is paused and released, so nothing keeps playing behind
 * the screen you are on. Muted background clips register too, so they also stop when the page is hidden.
 */

const live = new Set<HTMLMediaElement>();
let owner: HTMLMediaElement | null = null;

function onPlay(this: HTMLMediaElement) {
  if (this.muted) return;
  if (owner && owner !== this && !owner.paused) owner.pause();
  live.forEach((el) => { if (el !== this && !el.muted && !el.paused) el.pause(); });
  owner = this;
}
function onVolume(this: HTMLMediaElement) { if (!this.muted && !this.paused) onPlay.call(this); }

export function registerMedia(el: HTMLMediaElement) {
  live.add(el);
  el.addEventListener("play", onPlay);
  el.addEventListener("volumechange", onVolume);
  return () => {
    el.removeEventListener("play", onPlay);
    el.removeEventListener("volumechange", onVolume);
    live.delete(el);
    if (owner === el) owner = null;
    try { el.pause(); el.muted = true; } catch { /* detached */ }
  };
}

/** Stop everything that is making sound (a call starting, the voice assistant speaking). */
export function silenceAll() { live.forEach((el) => { if (!el.paused) el.pause(); }); owner = null; }

/** Is the page on screen? Hidden tabs never play. */
export function usePageVisible() {
  return React.useSyncExternalStore(
    (cb) => { document.addEventListener("visibilitychange", cb); return () => document.removeEventListener("visibilitychange", cb); },
    () => !document.hidden,
    () => true,
  );
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => { if (document.hidden) live.forEach((el) => { if (!el.paused) el.pause(); }); });
  window.addEventListener("pagehide", () => live.forEach((el) => el.pause()));
}

/** Register a media element held in a ref for as long as the component is mounted. */
export function useMedia(ref: React.RefObject<HTMLMediaElement | null>) {
  React.useEffect(() => { const el = ref.current; if (!el) return; return registerMedia(el); }, [ref]);
}
