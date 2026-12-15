/* The 3D tour screen: full window over the app, with the building, a dollhouse and a walk-through, the time of day,
   furniture on or off, a floor plan with where you stand, AR and VR, and the actions this home offers (buy, rent,
   invest, book a viewing). Loaded on demand, so three.js and the models cost nothing until someone opens a tour. */
import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import QRCode from "qrcode";
import { useOS } from "@/os/store";
import { back, go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { AppIcon } from "@/brand/metal";
import { money } from "@/lib/i18n";
import { listingPrice, monthlyFinance } from "@/lib/price";
import { TourEngine, type Mode } from "./engine";
import type { Light } from "./assets";
import { arKind, enterPhoneVR, enterVR, quickLook, vrSupported, webxrAR, type Action, type Offer } from "./xr";

const aed = (n: number) => money(n, "en", { compact: n >= 100000 });
const HINT = "amlak-tour.hint";

export function Tour({ param, query }: { param?: string; query?: URLSearchParams }) {
  const p = useOS((s) => s.properties.find((x) => x.id === param));
  const listings = useOS((s) => s.listings.filter((l) => l.propertyId === param && (l.status === "live" || l.status === "offer")));
  const token = useOS((s) => s.tokens.find((t) => t.propertyId === param && (t.status === "Live" || t.status === "Offer open")));
  const hostRef = React.useRef<HTMLDivElement>(null);
  const fadeRef = React.useRef<HTMLDivElement>(null);
  const pinRef = React.useRef<HTMLDivElement>(null);
  const coneRef = React.useRef<SVGGElement>(null);
  const labels = React.useRef(new Map<string, HTMLElement>()).current;
  const engine = React.useRef<TourEngine | null>(null);
  const xrRoot = React.useRef<HTMLDivElement>(null);
  const [mode, setMode] = React.useState<Mode>((query?.get("view") as Mode) || "building");
  const [room, setRoom] = React.useState("living");
  const [light, setLight] = React.useState<Light>("day");
  const [furnished, setFurnished] = React.useState(true);
  const [plan, setPlan] = React.useState(() => typeof window === "undefined" || window.innerWidth >= 768);
  const [progress, setProgress] = React.useState<{ label: string; k: number }>({ label: "Preparing the tour", k: 0 });
  const [ready, setReady] = React.useState(false);
  const [hint, setHint] = React.useState(() => { try { return !localStorage.getItem(HINT); } catch { return false; } });
  const [qr, setQr] = React.useState<null | { kind: "ar" | "vr"; url: string; img: string }>(null);
  const [vr, setVr] = React.useState(false);
  const [phoneVR, setPhoneVR] = React.useState<null | (() => void)>(null);
  const [ar, setAr] = React.useState<null | (() => void)>(null);
  const [actions, setActions] = React.useState(false);
  const [note, setNote] = React.useState(false);
  const [tools, setTools] = React.useState(false);
  const [stick, setStick] = React.useState<{ ox: number; oy: number; x: number; y: number } | null>(null);
  const touch = React.useMemo(() => typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches, []);
  const [coach, setCoach] = React.useState(false);
  React.useEffect(() => {
    if (mode !== "walk" || !touch || !ready) return;
    try { if (localStorage.getItem("amlak-tour.stick")) return; localStorage.setItem("amlak-tour.stick", "1"); } catch { /* private */ }
    setCoach(true);
    const t = setTimeout(() => setCoach(false), 5200);
    return () => clearTimeout(t);
  }, [mode, touch, ready]);

  const sale = listings.find((l) => l.purpose === "sale");
  const rent = listings.find((l) => l.purpose === "rent");
  const lead = sale ?? rent;
  const price = lead && p ? listingPrice(lead, p) : null;
  const priceLabel = !price ? "" : lead?.purpose === "rent" ? "Annual rent" : price.label === "From" ? "Starting price" : "Asking price";
  const offer: Offer = { buy: !!sale, rent: !!rent, invest: !!token, price: price ? `${priceLabel} ${price.value}${price.suffix ?? ""}` : "", title: p?.building ?? "" };

  React.useEffect(() => {
    if (!p || !hostRef.current) return;
    const e = new TourEngine(hostRef.current, { id: p.id, type: p.type, beds: p.beds, baths: p.baths, area: p.area, floor: p.floor, building: p.building, community: p.community }, {
      mode: setMode, room: setRoom, light: setLight, stick: setStick,
      progress: (label, d, t) => setProgress({ label, k: t ? d / t : 1 }),
      ready: () => setReady(true),
    }, { labels, get pin() { return pinRef.current; }, get fade() { return fadeRef.current; }, get cone() { return coneRef.current; } });
    engine.current = e;
    if (query?.get("debug") === "1") (window as unknown as { __tour?: TourEngine }).__tour = e;
    const start = (query?.get("view") as Mode) || "building";
    if (start !== "building") e.setMode(start, true);
    void e.load();
    void vrSupported().then(setVr);
    if (query?.get("ar") === "1") void startAR();
    return () => { engine.current = null; e.dispose(); };
  }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = React.useCallback((a: Action) => {
    if (!p) return;
    if (a === "invest" && token) return go("c.asset", token.id);
    if (a === "buy" && !sale) return go("c.explore", undefined, { purpose: "sale", q: p.community });
    if (a === "rent" && !rent) return go("c.explore", undefined, { purpose: "rent", q: p.community });
    go("c.property", p.id, { action: a === "buy" ? "offer" : a === "rent" ? "rent" : "viewing" });
  }, [p, token, sale, rent]);

  if (!p) return null;
  const e = engine.current;
  const rooms = e?.plan.rooms.filter((r) => r.kind !== "corridor") ?? [];
  const W = e?.plan.width ?? 10, D = e?.plan.depth ?? 8;
  const tourUrl = `${location.origin}${location.pathname}#/homes/${p.id}/tour`;
  const showQR = async (kind: "ar" | "vr") => setQr({ kind, url: tourUrl, img: await QRCode.toDataURL(`${tourUrl}?${kind === "ar" ? "ar=1" : "view=walk"}`, { margin: 1, width: 280, color: { dark: "#062d1b", light: "#ffffff" } }) });

  async function startAR() {
    const en = engine.current;
    if (!en) return;
    const kind = await arKind();
    if (kind === "quicklook") { toast("Preparing the AR model", { description: "Quick Look opens in a moment." }); await quickLook(en, `${p!.building}, ${p!.beds ? `${p!.beds} bed` : "studio"}`).catch(() => toast.error("AR could not start on this device")); return; }
    if (kind === "webxr" && xrRoot.current) { try { const stop = await webxrAR(en, xrRoot.current, () => setAr(null)); setAr(() => stop); } catch { toast.error("AR could not start", { description: "Allow camera access and try again." }); } return; }
    void showQR("ar");
  }
  async function startVR() {
    const en = engine.current;
    if (!en) return;
    if (vr) { try { await enterVR(en, offer, act, () => undefined); } catch { toast.error("The headset session could not start"); } return; }
    if (matchMedia("(pointer: coarse)").matches) {
      try { const stop = await enterPhoneVR(en, document.documentElement, offer, act, () => setPhoneVR(null)); setPhoneVR(() => stop); }
      catch { toast.error("Motion access is needed", { description: "Allow motion and orientation access to look around in a headset." }); }
      return;
    }
    void showQR("vr");
  }
  const closeHint = () => { setHint(false); try { localStorage.setItem(HINT, "1"); } catch { /* private */ } };

  const ui = (
    <div className="fixed inset-0 z-[300] bg-[#0a1210] text-white" role="dialog" aria-label={`3D tour, ${p.building}`}>
      <div ref={hostRef} className="absolute inset-0" />
      <div ref={fadeRef} aria-hidden className="pointer-events-none absolute inset-0 bg-[#0a1210] opacity-0 transition-opacity duration-300" />
      <div ref={xrRoot} className={cn("absolute inset-0", ar ? "block" : "hidden")}>{ar && <button type="button" onClick={ar} className="absolute end-4 top-[max(16px,env(safe-area-inset-top))] rounded-full bg-black/60 px-4 py-2 text-[14px] font-semibold">Close AR</button>}{ar && <div className="absolute inset-x-0 bottom-8 text-center text-[14px] font-semibold drop-shadow">Move your phone to find a surface, then tap to place the model.</div>}</div>

      {/* Pin on the tower and room labels in the dollhouse, positioned by the engine each frame. */}
      <div ref={pinRef} className="pointer-events-none absolute start-0 top-0 opacity-0 transition-opacity duration-200">
        <button type="button" onClick={() => e?.setMode("dollhouse")} className="pointer-events-auto flex items-center gap-2 rounded-full bg-white py-1.5 pe-3.5 ps-1.5 text-[#062d1b] shadow-[0_12px_30px_-8px_rgb(0_0_0/0.5)]">
          <AppIcon size={26} /><span className="text-start"><span className="block text-[13px] font-bold leading-tight">This home · floor {p.floor ?? "G"}</span><span className="block text-[11px] text-[#4e5852]">Tap to look inside</span></span>
        </button>
        <span className="mx-auto block h-5 w-px bg-white/80" />
      </div>
      {rooms.map((r) => (
        <div key={r.id} ref={(el) => { if (el) labels.set(r.id, el); else labels.delete(r.id); }} className="pointer-events-none absolute start-0 top-0 opacity-0 transition-opacity duration-200">
          <button type="button" onClick={() => e?.goRoom(r.id)} aria-label={`Walk to the ${r.name.toLowerCase()}`} className="group pointer-events-auto flex flex-col items-center">
            <span className="flex items-center gap-2 whitespace-nowrap rounded-[12px] bg-[#071811]/80 py-1.5 pe-3 ps-1.5 shadow-[0_10px_24px_-10px_rgb(0_0_0/0.7)] ring-1 ring-white/15 backdrop-blur-xl transition-colors group-hover:bg-[#0c2a1c]/90">
              <span className="grid size-6 place-items-center rounded-[8px] bg-white/10 text-[#dfc42b]"><Icon name={ROOM_ICON[r.kind] ?? "square"} className="size-3.5" /></span>
              <span className="text-start leading-tight"><span className="block text-[12.5px] font-semibold">{r.name}</span><span className="hidden text-[11px] tabular text-white/55 sm:block">{r.w.toFixed(1)} m × {r.d.toFixed(1)} m</span></span>
            </span>
            <span className="h-3 w-px bg-white/60" />
            <span className="size-2 rounded-full bg-[#dfc42b] ring-2 ring-white/80" />
          </button>
        </div>
      ))}

      {/* Top bar. */}
      <div className="absolute inset-x-0 top-0 flex items-start gap-3 bg-[linear-gradient(180deg,rgb(0_0_0/0.55),transparent)] px-3 pb-10 pt-[max(12px,env(safe-area-inset-top))] sm:px-5">
        <button type="button" onClick={() => back("c.explore")} aria-label="Close the tour" className="grid size-11 shrink-0 place-items-center rounded-full bg-black/45 ring-1 ring-white/15 backdrop-blur-xl hover:bg-black/60"><Icon name="x" className="size-5" /></button>
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="truncate text-[17px] font-semibold leading-tight">{p.building}</div>
          <div className="truncate text-[13px] text-white/70">{p.beds ? `${p.beds} bed` : "Studio"} · {p.area.toLocaleString("en-US")} sq ft · {p.community}</div>
        </div>
        <button type="button" onClick={() => setTools(!tools)} aria-expanded={tools} aria-label="Tour settings" className={cn("grid size-11 shrink-0 place-items-center rounded-full ring-1 backdrop-blur-xl sm:hidden", tools ? "bg-white text-[#062d1b] ring-white" : "bg-black/45 ring-white/15")}><Icon name="sliders-horizontal" className="size-5" /></button>
        <div className="hidden rounded-full bg-black/45 p-1 ring-1 ring-white/15 backdrop-blur-xl sm:flex">
          <ModeBtn cur={mode} set={(m) => { closeHint(); e?.setMode(m); }} m="building" icon="building-2" label="Building" /><ModeBtn cur={mode} set={(m) => { closeHint(); e?.setMode(m); }} m="dollhouse" icon="box" label="Dollhouse" /><ModeBtn cur={mode} set={(m) => { closeHint(); e?.setMode(m); }} m="walk" icon="footprints" label="Walk" />
        </div>
      </div>
      <div className="absolute inset-x-0 top-[calc(max(12px,env(safe-area-inset-top))+56px)] flex justify-center sm:hidden">
        <div className="flex rounded-full bg-black/45 p-1 ring-1 ring-white/15 backdrop-blur-xl"><ModeBtn lid="tour-mode-m" cur={mode} set={(m) => { closeHint(); e?.setMode(m); }} m="building" icon="building-2" label="Building" /><ModeBtn lid="tour-mode-m" cur={mode} set={(m) => { closeHint(); e?.setMode(m); }} m="dollhouse" icon="box" label="Rooms" /><ModeBtn lid="tour-mode-m" cur={mode} set={(m) => { closeHint(); e?.setMode(m); }} m="walk" icon="footprints" label="Walk" /></div>
      </div>

      {/* Right rail. */}
      <div className="absolute end-5 top-1/2 hidden -translate-y-1/2 flex-col gap-2 sm:flex">
        <Rail icon={light === "day" ? "sun" : light === "sunset" ? "sunset" : "moon"} label={`Light: ${light}. Change`} onClick={() => void e?.applyLight(light === "day" ? "sunset" : light === "sunset" ? "night" : "day")} />
        <Rail icon="sofa" label={furnished ? "Hide furniture" : "Show furniture"} on={furnished} onClick={() => { setFurnished(!furnished); e?.setFurnished(!furnished); }} />
        <Rail icon="map" label={plan ? "Hide floor plan" : "Show floor plan"} on={plan} onClick={() => setPlan(!plan)} />
        <Rail icon="scan-line" label="View in AR" onClick={() => void startAR()} />
        <Rail icon="glasses" label="View in VR" onClick={() => void startVR()} />
      </div>

      {/* Phone: the same controls in a small panel under the settings button, so nothing sits over the view. */}
      <AnimatePresence>
        {tools && (
          <>
            <motion.div key="tb" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[5] sm:hidden" onClick={() => setTools(false)} />
            <motion.div key="tp" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ type: "spring", stiffness: 520, damping: 36 }}
              className="absolute end-3 top-[calc(max(12px,env(safe-area-inset-top))+52px)] z-[6] w-[232px] origin-top-right rounded-[20px] bg-[#071811]/92 p-2 ring-1 ring-white/12 backdrop-blur-2xl sm:hidden">
              <div className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">Light</div>
              <div className="grid grid-cols-3 gap-1 rounded-[14px] bg-white/[0.06] p-1">
                {(["day", "sunset", "night"] as const).map((l) => <button key={l} type="button" onClick={() => void e?.applyLight(l)} aria-pressed={light === l} className={cn("flex h-9 items-center justify-center gap-1 rounded-[10px] text-[12px] font-semibold capitalize", light === l ? "bg-white text-[#062d1b]" : "text-white/75")}><Icon name={l === "day" ? "sun" : l === "sunset" ? "sunset" : "moon"} className="size-3.5" />{l}</button>)}
              </div>
              {([["sofa", "Furniture", furnished, () => { setFurnished(!furnished); e?.setFurnished(!furnished); }], ["map", "Floor plan", plan, () => setPlan(!plan)]] as const).map(([ic, l, on, f]) => (
                <button key={l} type="button" onClick={f} className="mt-1 flex h-11 w-full items-center gap-3 rounded-[12px] px-2.5 text-[14px] font-semibold hover:bg-white/[0.06]">
                  <Icon name={ic} className="size-[18px] text-white/70" /><span className="flex-1 text-start">{l}</span>
                  <span className={cn("relative h-6 w-10 rounded-full transition-colors", on ? "bg-[#30d158]" : "bg-white/20")}><span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", on ? "left-[18px]" : "left-0.5")} /></span>
                </button>
              ))}
              <div className="my-1 h-px bg-white/10" />
              <div className="grid grid-cols-2 gap-1">
                <button type="button" onClick={() => { setTools(false); void startAR(); }} className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-white/[0.06] text-[13px] font-semibold"><Icon name="scan-line" className="size-4" />View in AR</button>
                <button type="button" onClick={() => { setTools(false); void startVR(); }} className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-white/[0.06] text-[13px] font-semibold"><Icon name="glasses" className="size-4" />View in VR</button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* The walking stick, drawn where the thumb is. */}
      {stick && (
        <div aria-hidden className="pointer-events-none absolute z-[4]" style={{ left: stick.ox - 64, top: stick.oy - 64 }}>
          <div className="relative size-32 rounded-full bg-white/10 ring-1 ring-white/30 backdrop-blur-md">
            <div className="absolute inset-[22%] rounded-full border border-dashed border-white/25" />
            <div className="absolute left-1/2 top-1/2 size-14 rounded-full bg-white/85 shadow-[0_8px_24px_-6px_rgb(0_0_0/0.6)] ring-4 ring-white/20" style={{ transform: `translate(calc(-50% + ${stick.x * 56}px), calc(-50% + ${stick.y * 56}px))` }}>
              <Icon name="footprints" className="absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-[#062d1b]" />
            </div>
          </div>
        </div>
      )}
      <AnimatePresence>
        {coach && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="pointer-events-none absolute inset-x-0 top-1/2 z-[3] flex -translate-y-1/2 justify-between px-6">
            {([["footprints", "Hold and move", "to walk"], ["rotate-3d", "Drag", "to look around"]] as const).map(([ic, a, b], i) => (
              <div key={a} className="flex w-[44%] flex-col items-center gap-2 text-center">
                <motion.span animate={i === 0 ? { y: [0, -10, 0] } : { x: [0, 14, -14, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }} className="grid size-16 place-items-center rounded-full bg-black/45 ring-1 ring-white/25 backdrop-blur"><Icon name={ic} className="size-7" /></motion.span>
                <span className="rounded-full bg-black/45 px-3 py-1.5 text-[12.5px] font-semibold backdrop-blur">{a} <span className="font-normal text-white/70">{b}</span></span>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floor plan with where you stand. */}
      <AnimatePresence>
        {plan && e && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute start-3 top-[132px] w-[168px] rounded-[18px] bg-black/50 p-2.5 ring-1 ring-white/15 backdrop-blur-xl sm:start-5 sm:top-24 sm:w-[220px]">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.08em] text-white/60">
              <span className="flex items-center gap-1">Floor plan
                <button type="button" onClick={() => setNote(!note)} aria-expanded={note} aria-label="About this floor plan" className="grid size-5 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"><Icon name="info" className="size-3.5" /></button>
              </span>
              <span className="tabular normal-case tracking-normal">{Math.round(e.plan.areaSqm)} m²</span>
            </div>
            <svg viewBox={`-0.4 -2.3 ${W + 0.8} ${D + 2.7}`} className="w-full">
              {e.plan.rooms.map((r) => (
                <g key={r.id} onClick={() => e.goRoom(r.id)} className="cursor-pointer">
                  <rect x={r.x} y={r.z} width={r.w} height={r.d} rx={0.08} fill={r.id === room ? "rgb(223 196 43 / 0.55)" : r.floor === "wood" ? "rgb(255 255 255 / 0.16)" : "rgb(255 255 255 / 0.08)"} stroke="rgb(255 255 255 / 0.55)" strokeWidth={0.06} />
                </g>
              ))}
              <rect x={0} y={0} width={W} height={0.08} fill="#7fd1ff" opacity={0.8} />
              <g ref={coneRef} style={{ opacity: mode === "walk" ? 1 : 0 }}>
                <path d="M0 0 L-1.3 -2.4 A2.6 2.6 0 0 1 1.3 -2.4 Z" fill="rgb(223 196 43 / 0.45)" />
                <circle r={0.32} fill="#dfc42b" stroke="#fff" strokeWidth={0.1} />
              </g>
            </svg>
            <AnimatePresence>
              {note && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="absolute start-0 top-[calc(100%+8px)] w-full rounded-[14px] bg-[#f5f7f3] p-3 text-[12px] leading-snug text-[#24302a] shadow-[0_16px_36px_-12px_rgb(0_0_0/0.6)]">
                  <span className="mb-0.5 block text-[12.5px] font-semibold text-[#062d1b]">An indicative layout</span>
                  Laid out from the listing's bedrooms, bathrooms and area. The developer's floor plan in the documents is the reference. The view from the windows is a photograph of Dubai and shows the city, not this home's own outlook.
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom: rooms and actions. */}
      <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(0deg,rgb(0_0_0/0.7),transparent)] px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-12 sm:px-5">
        {mode !== "building" && (
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {rooms.map((r) => (
              <button key={r.id} type="button" onClick={() => e?.goRoom(r.id)} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold ring-1 transition-colors", r.id === room ? "bg-white text-[#062d1b] ring-white" : "bg-black/40 text-white ring-white/20 backdrop-blur hover:bg-black/60")}>{r.name}</button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2.5 rounded-[22px] bg-[#071811]/85 p-2.5 ring-1 ring-white/12 backdrop-blur-xl">
          <div className="min-w-0 flex-1 ps-1.5">
            {price ? (
              <>
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#dfc42b]/90">{priceLabel}</div>
                <div className="flex items-baseline gap-1 truncate"><span className="text-[18px] font-bold tabular tracking-[-0.015em] sm:text-[19px]">{price.value}</span>{price.suffix && <span className="text-[13px] font-medium text-white/60">{price.suffix}</span>}</div>
              </>
            ) : token ? (
              <>
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#dfc42b]/90">Property Share</div>
                <div className="text-[19px] font-bold tabular tracking-[-0.015em]">From AED 500</div>
              </>
            ) : null}
            <div className="mt-0.5 hidden truncate text-[12px] text-white/60 sm:block">
              {sale ? `Home finance from ${money(monthlyFinance(sale.price))}/mo` : rent ? "Pay by cheque or in monthly instalments" : ""}{token ? `${sale || rent ? " · " : ""}Property Share from AED 500` : ""}
            </div>
          </div>
          <button type="button" onClick={() => act("viewing")} className="hidden h-11 items-center gap-2 rounded-[14px] bg-white/10 px-4 text-[14px] font-semibold ring-1 ring-white/15 hover:bg-white/15 sm:inline-flex"><Icon name="calendar" className="size-4" />Viewing</button>
          <button type="button" onClick={() => setActions(true)} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[14px] bg-[#dfc42b] px-3.5 text-[14px] font-semibold text-[#1d1700] sm:gap-2 sm:px-5 sm:text-[15px] shadow-[0_10px_30px_-10px_rgb(223_196_43/0.8)]">Buy, rent or invest<Icon name="chevron-up" className="size-4" /></button>
        </div>
      </div>

      {/* Loading. */}
      <AnimatePresence>
        {(!ready || progress.k < 1) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={cn("pointer-events-none absolute", ready ? "bottom-[calc(max(14px,env(safe-area-inset-bottom))+132px)] start-3 sm:start-5" : "start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2")}>
            <div className="flex items-center gap-3 rounded-full bg-black/55 py-2 pe-4 ps-2 ring-1 ring-white/15 backdrop-blur-xl">
              <span className="relative grid size-8 place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15" fill="none" stroke="rgb(255 255 255 / 0.15)" strokeWidth="3" /><circle cx="18" cy="18" r="15" fill="none" stroke="#dfc42b" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${Math.max(0.04, progress.k) * 94.2} 94.2`} style={{ transition: "stroke-dasharray 300ms" }} /></svg>
                <Icon name="box" className="size-3.5" />
              </span>
              <span className="text-[13px] font-semibold">{progress.label}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* First-time hint. */}
      <AnimatePresence>
        {hint && ready && (
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="absolute start-1/2 top-1/2 w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-[22px] bg-[#071811]/90 p-5 text-center ring-1 ring-white/15 backdrop-blur-xl">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-white/10"><Icon name="rotate-3d" className="size-6" /></div>
            <div className="mt-3 text-[17px] font-semibold">Look around this home</div>
            <p className="mt-1.5 text-[14px] leading-relaxed text-white/70">{touch ? "Inside, hold the left side of the screen and move your thumb to walk, and drag on the right to look around. Tap a room or a ring on the floor to go straight there. Light, furniture, AR and VR are under the settings button." : "Drag to look around, and use W, A, S, D or the arrow keys to walk. Click a room or a ring on the floor to go straight there. The rail on the right changes the light, the furniture, AR and VR."}</p>
            <button type="button" onClick={closeHint} className="mt-4 h-11 w-full rounded-[14px] bg-white text-[15px] font-semibold text-[#062d1b]">Start the tour</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Actions. */}
      <AnimatePresence>
        {actions && (
          <>
            <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/40" onClick={() => setActions(false)} />
            <motion.div key="p" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 420, damping: 40 }} className="absolute inset-x-0 bottom-0 mx-auto max-w-[520px] rounded-t-[28px] bg-[#f5f7f3] p-5 pb-[max(20px,env(safe-area-inset-bottom))] text-[#062d1b]">
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-black/15" />
              <div className="text-[20px] font-bold tracking-[-0.02em]">What would you like to do?</div>
              <div className="mt-1 text-[14px] text-[#4e5852]">{p.building}, {p.beds ? `${p.beds} bed` : "studio"}</div>
              <div className="mt-4 space-y-2">
                {([["buy", "house", "Buy this home", sale ? `${p.status === "Off-plan" ? "Starting price" : "Asking price"} ${aed(sale.price)} · finance from ${money(monthlyFinance(sale.price))}/mo` : "Not for sale. See homes for sale nearby", !!sale], ["rent", "key-round", "Rent this home", rent ? `Annual rent ${money(rent.price)}` : "Not for rent. See homes to rent nearby", !!rent], ["invest", "pie-chart", "Invest with Property Share", token ? `Shares from AED 500 · ${token.netYield}% net yield` : "No shares on offer in this home", !!token], ["viewing", "calendar", "Book a viewing", "In person or by video", true]] as const).map(([k, ic, t, s, on]) => (
                  <button key={k} type="button" onClick={() => { setActions(false); if (k === "invest" && !token) return; act(k); }} disabled={k === "invest" && !token} className={cn("flex w-full items-center gap-3 rounded-[16px] bg-white p-3.5 text-start shadow-sm ring-1 ring-black/5 transition-transform active:scale-[0.99] disabled:opacity-55", !on && k !== "invest" && "bg-white/70")}>
                    <span className={cn("grid size-10 place-items-center rounded-[12px]", k === "invest" ? "bg-[#fcf7da] text-[#6e5c06]" : "bg-[#e2f0e8] text-[#0c653a]")}><Icon name={ic} className="size-5" /></span>
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{t}</span><span className="block truncate text-[13px] text-[#4e5852]">{s}</span></span>
                    <Icon name="chevron-right" className="size-4 text-[#7b847e]" />
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* AR or VR on another device. */}
      <AnimatePresence>
        {qr && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center bg-black/55 p-4" onClick={() => setQr(null)}>
            <motion.div initial={{ scale: 0.96, y: 8 }} animate={{ scale: 1, y: 0 }} onClick={(ev) => ev.stopPropagation()} className="w-full max-w-[360px] rounded-[24px] bg-[#f5f7f3] p-6 text-center text-[#062d1b]">
              <div className="mx-auto grid size-12 place-items-center rounded-full bg-[#e2f0e8] text-[#0c653a]"><Icon name={qr.kind === "ar" ? "scan-line" : "glasses"} className="size-6" /></div>
              <div className="mt-3 text-[19px] font-bold tracking-[-0.01em]">{qr.kind === "ar" ? "See this home on your table" : "Walk through in a headset"}</div>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#4e5852]">{qr.kind === "ar" ? "Scan with your phone's camera. AR works in Safari on iPhone and iPad and in Chrome on Android." : "Open this link in the browser of a VR headset, or scan with a phone and use a phone headset."}</p>
              <img src={qr.img} alt="QR code for this tour" className="mx-auto mt-4 size-[200px] rounded-[12px] ring-1 ring-black/10" />
              <button type="button" onClick={() => { void navigator.clipboard?.writeText(qr.url); toast.success("Link copied"); }} className="mt-4 h-11 w-full rounded-[14px] bg-[#0c653a] text-[15px] font-semibold text-white">Copy the link</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {phoneVR && <button type="button" onClick={phoneVR} className="absolute start-1/2 top-3 z-10 -translate-x-1/2 rounded-full bg-black/60 px-4 py-2 text-[13px] font-semibold">Exit VR</button>}
    </div>
  );
  return createPortal(ui, document.body);
}

/* Controls live outside the screen component, so they keep their identity (and focus) across re-renders. */
function ModeBtn({ cur, set, m, icon, label, lid = "tour-mode" }: { cur: Mode; set: (m: Mode) => void; m: Mode; icon: string; label: string; lid?: string }) {
  return (
    <button type="button" onClick={() => set(m)} aria-pressed={cur === m} className={cn("relative inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors", cur === m ? "text-[#062d1b]" : "text-white/80 hover:text-white")}>
      {cur === m && <motion.span layoutId={lid} className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
      <Icon name={icon} className="relative size-4" /><span className="relative">{label}</span>
    </button>
  );
}
function Rail({ icon, label, on, onClick }: { icon: string; label: string; on?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} aria-pressed={on} className={cn("grid size-11 place-items-center rounded-full backdrop-blur-xl transition-colors", on ? "bg-white text-[#062d1b]" : "bg-black/45 text-white ring-1 ring-white/15 hover:bg-black/60")}>
      <Icon name={icon} className="size-5" />
    </button>
  );
}

const ROOM_ICON: Record<string, string> = { living: "sofa", kitchen: "flame", entry: "door-closed", bedroom: "bed-double", master: "bed-double", bath: "bath", ensuite: "bath", balcony: "sun", store: "boxes", corridor: "route" };

export default Tour;
