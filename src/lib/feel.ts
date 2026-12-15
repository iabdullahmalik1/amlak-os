
/* Touch feel for the whole interface: an ink ripple from the press point on buttons and cards and a short vibration on
   phones that support it. One listener on the document, so every control gets it. Presses make no sound: sound is kept
   for moments that carry meaning (a message sent or received, a payment done, an error, a call), so it stays useful. */

let on = false;

export function startFeel() {
  if (on || typeof document === "undefined") return;
  on = true;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.addEventListener("pointerdown", (e) => {
    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("button, [role=button], a[href]");
    if (!el || (el as HTMLButtonElement).disabled || el.dataset.noRipple !== undefined) return;
    if (e.pointerType === "touch") { try { navigator.vibrate?.(6); } catch { /* not supported */ } }
    if (reduce) return;
    const cs = getComputedStyle(el);
    if (cs.position === "static") el.style.position = "relative";
    const r = el.getBoundingClientRect();
    if (r.width > 640 || r.height > 400) return;
    const d = Math.max(r.width, r.height) * 2.2;
    const ink = document.createElement("span");
    ink.className = "ripple-ink";
    ink.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    // The ink sits in its own clipped layer, so badges that hang outside the control are never cut off.
    const wrap = document.createElement("span");
    wrap.style.cssText = "position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;z-index:0";
    wrap.appendChild(ink);
    el.appendChild(wrap);
    setTimeout(() => wrap.remove(), 560);
  }, { passive: true });
}
