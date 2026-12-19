/* v11 sections of the public site, in the marketing system of the app section (metal finishes, real screens in a
   realistic phone, official marks):
   - OneAccount: the journey from search to sale on a 3D phone that turns with the scroll, screens push like iOS,
     and glass cards float in front of it with the figure that matters at each step.
   - Checks: the four checks every listing passes, on a listing photo with a scanning light and the authority behind
     each check.
   - ShareStory: Property Share in three steps (own, earn, sell) with the share tower and real screens.
   - Connected: one card per institution, in its own colour, with its official mark.
   Screens are captured from the working app (public/site/shots). Partner marks are the institutions' own app icons or
   site icons (public/site/partners). Connections in the prototype are illustrative. */
import * as React from "react";
import { AnimatePresence, motion, useAnimationFrame, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { Icon } from "@/ui/icon";
import { cn } from "@/lib/utils";
import { AmlakTile } from "@/brand/brand";
import { AppIcon, AppShot, MetalCard, type Shot } from "@/brand/metal";
import { photo } from "@/os/media";
import { useOS } from "@/os/store";
import { ShareTower } from "@/app/three-d";
import { Kicker } from "./scenes";
import { SplitText, asset, reduced } from "./kit";

const EASE = [0.2, 0, 0, 1] as const;
const DECEL = [0.05, 0.7, 0.1, 1] as const;
const BASE = import.meta.env.BASE_URL;

/* --------------------------------------------- One account --------------------------------------------- */

type Step = { key: string; icon: string; title: string; text: string; shot: Shot; card: { icon: string; k: string; v: string; tone: "green" | "gold" | "white" } };
const STEPS: Step[] = [
  { key: "Search", icon: "search", title: "Every listing checked before you see it.", text: "Search homes to buy or rent, new launches and shares. Each listing shows when its title, permit and agent were last checked.", shot: "j-search", card: { icon: "badge-check", k: "Title checked with DLD", v: "10 days ago", tone: "green" } },
  { key: "Offer", icon: "file-signature", title: "Make an offer from the listing.", text: "Choose your price against the asking price and the Amlak estimate. The agent and the owner answer in the app.", shot: "j-buy", card: { icon: "tag", k: "Your offer", v: "AED 620,000", tone: "gold" } },
  { key: "Finance", icon: "landmark", title: "Home finance from partner banks.", text: "One application reaches partner banks, who compete with Sharia-compliant offers. Amlak compares them for you.", shot: "j-follow", card: { icon: "landmark", k: "Home finance", v: "From AED 7,080 a month", tone: "white" } },
  { key: "Transfer", icon: "key-round", title: "Follow every step to the keys.", text: "Deposit, NOC, valuation and the trustee appointment are tracked in one deal room, with Amlak AI telling you what comes next.", shot: "j-follow", card: { icon: "check-check", k: "Steps done", v: "6 of 9", tone: "green" } },
  { key: "Rent", icon: "calendar", title: "Rent paid monthly, Ejari included.", text: "Tenants pay rent each month from the wallet in place of cheques, with the Ejari and the tenancy in the same screen.", shot: "j-rent", card: { icon: "calendar-check", k: "Next payment", v: "AED 7,073 · 1 Dec", tone: "white" } },
  { key: "Own a share", icon: "chart-pie", title: "Own part of a rented home.", text: "Buy shares in a ready, rented home from AED 500. Your part of the rent arrives in your wallet each month.", shot: "j-share", card: { icon: "coins", k: "Net yield", v: "5.1% · 74% funded", tone: "gold" } },
  { key: "Sell", icon: "repeat", title: "Sell when you choose.", text: "Sell now at a licensed liquidity provider's quote, or list your shares at your own price for other owners to buy.", shot: "j-sell", card: { icon: "wallet", k: "You receive", v: "AED 1,032.57", tone: "green" } },
];

export function OneAccount() {
  const ref = React.useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [step, setStep] = React.useState(0);
  const [dir, setDir] = React.useState(1);
  useMotionValueEvent(p, "change", (v) => {
    const n = Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length * 0.999)));
    setStep((o) => { if (n !== o) setDir(n > o ? 1 : -1); return n; });
  });
  const ry = useSpring(useTransform(p, [0, 1], [-22, 18]), { stiffness: 80, damping: 22 });
  const rx = useSpring(useTransform(p, [0, 0.5, 1], [10, 4, 10]), { stiffness: 80, damping: 22 });
  const lift = useSpring(useTransform(p, [0, 1], [30, -30]), { stiffness: 80, damping: 22 });
  const bar = useSpring(p, { stiffness: 140, damping: 30 });
  const s = STEPS[step];
  const jump = (k: number) => { const el = ref.current; if (!el) return; const top = el.offsetTop + (k / STEPS.length) * (el.offsetHeight - innerHeight) + 4; const L = (window as unknown as { __lenis?: { scrollTo: (n: number) => void } }).__lenis; if (L) L.scrollTo(top); else scrollTo({ top, behavior: "smooth" }); };
  return (
    <section id="journey" ref={ref} className="relative" style={{ height: `${STEPS.length * 80 + 60}vh` }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden pt-16">
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_72%_52%,rgb(12_101_58/0.42),transparent_70%),radial-gradient(40%_40%_at_80%_90%,rgb(223_196_43/0.12),transparent_70%)]" />
        <div className="relative mx-auto hidden w-full max-w-[1240px] items-center gap-6 px-5 md:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
          <div className="max-w-[540px]">
            <Kicker icon="layers">One account</Kicker>
            <h2 className="mt-5 text-[clamp(32px,4.4vw,58px)] font-bold leading-[1.02] tracking-[-0.04em]">Every step of owning a home, in one app.</h2>
            <ol className="mt-7 space-y-0.5" aria-label="Steps">
              {STEPS.map((x, k) => (
                <li key={x.key}>
                  <button type="button" onClick={() => jump(k)} className={cn("group flex w-full items-start gap-4 rounded-[18px] px-3.5 py-2.5 text-start transition-colors", k === step ? "bg-white/[0.06] ring-1 ring-white/10" : "hover:bg-white/[0.03]")}>
                    <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-[11px] transition-all duration-300", k === step ? "metal-gold text-[#2b2200] shadow-[0_8px_20px_-10px_rgb(223_196_43/0.9)]" : "bg-white/[0.06] text-white/55")}><Icon name={x.icon} className="size-[18px]" /></span>
                    <span className="min-w-0">
                      <span className={cn("block text-[16.5px] font-semibold transition-colors", k === step ? "text-white" : "text-white/50")}>{x.key}</span>
                      <AnimatePresence initial={false}>{k === step && <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: EASE }} className="block overflow-hidden"><span className="block pt-1 text-[15px] font-semibold text-white/90">{x.title}</span><span className="block pt-0.5 text-[14.5px] leading-relaxed text-white/60">{x.text}</span></motion.span>}</AnimatePresence>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* The phone, in 3D. */}
          <div className="relative mx-auto hidden h-[min(720px,86vh)] w-full items-center justify-center [perspective:1600px] lg:flex">
            <motion.div style={{ rotateY: ry, rotateX: rx, y: lift, transformStyle: "preserve-3d" }} className="relative">
              <div className="relative" style={{ transformStyle: "preserve-3d" }}>
                <div className="relative overflow-hidden" style={{ borderRadius: 300 * 0.155 }}>
                  <PushScreens shot={s.shot} k={s.key} dir={dir} width={300} />
                </div>
                {/* Floating glass card, in front of the screen. */}
                <AnimatePresence mode="popLayout">
                  <motion.div key={s.key} initial={{ opacity: 0, x: 40, z: 40 }} animate={{ opacity: 1, x: 0, z: 110 }} exit={{ opacity: 0, x: -30, z: 60 }} transition={{ duration: 0.55, ease: DECEL }}
                    className="absolute -end-[150px] top-[22%] w-[250px] rounded-[20px] bg-white/80 p-3.5 text-[#062d1b] shadow-[0_30px_60px_-24px_rgb(0_0_0/0.65)] ring-1 ring-white/70 backdrop-blur-xl" style={{ transformStyle: "preserve-3d" }}>
                    <div className="flex items-center gap-3">
                      <span className={cn("grid size-10 shrink-0 place-items-center rounded-[12px]", s.card.tone === "gold" ? "metal-gold text-[#2b2200]" : s.card.tone === "green" ? "bg-[#0c653a] text-white" : "bg-[#062d1b] text-white")}><Icon name={s.card.icon} className="size-5" /></span>
                      <span className="min-w-0"><span className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#062d1b]/55">{s.card.k}</span><span className="block text-[17px] font-bold tracking-[-0.02em] tabular">{s.card.v}</span></span>
                    </div>
                  </motion.div>
                </AnimatePresence>
                <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} className="absolute -start-[120px] bottom-[18%] flex items-center gap-2.5 rounded-full bg-[#062d1b]/85 py-2 pe-4 ps-2 text-white shadow-[0_24px_50px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/15 backdrop-blur-xl" style={{ transform: "translateZ(70px)" }}>
                  <AppIcon size={30} /><span className="text-[13px] font-semibold">Verified once with UAE Pass</span>
                </motion.div>
              </div>
            </motion.div>
            {/* floor shadow */}
            <div aria-hidden className="absolute bottom-[2%] h-10 w-[300px] rounded-[50%] bg-black/60 blur-2xl" />
            <div className="absolute -end-2 top-1/2 h-[56%] w-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/10"><motion.div style={{ scaleY: bar }} className="h-full w-full origin-top bg-[linear-gradient(#f2e188,#c7a90f)]" /></div>
          </div>
        </div>
        {/* Phones and tablets: title, a row of steps, the step's words, then the phone, each in its own band so nothing overlaps. */}
        <MobileJourney step={step} dir={dir} jump={jump} />
      </div>
    </section>
  );
}

function MobileJourney({ step, dir, jump }: { step: number; dir: number; jump: (k: number) => void }) {
  const s = STEPS[step];
  const row = React.useRef<HTMLDivElement>(null);
  const [h, setH] = React.useState(() => (typeof window === "undefined" ? 800 : window.innerHeight));
  React.useEffect(() => { const f = () => setH(window.innerHeight); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  // Keep the active step in view by scrolling the row itself; scrollIntoView would also scroll the page sideways.
  React.useEffect(() => { const r = row.current, el = r?.children[step] as HTMLElement | undefined; if (r && el) r.scrollTo({ left: el.offsetLeft - r.clientWidth / 2 + el.offsetWidth / 2, behavior: "smooth" }); }, [step]);
  // The phone takes the height that is left after the words, between 150 and 240 points wide.
  const width = Math.round(Math.max(150, Math.min(240, (h - 64 - 250) / 2.1667)));
  return (
    <div className="relative flex h-full w-full flex-col px-5 pb-4 pt-4 lg:hidden">
      <Kicker icon="layers">One account</Kicker>
      <h2 className="mt-3 text-[clamp(26px,7vw,40px)] font-bold leading-[1.04] tracking-[-0.035em]">Every step of owning a home, in one app.</h2>
      <div ref={row} className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-none" role="tablist" aria-label="Steps">
        {STEPS.map((x, k) => (
          <button key={x.key} type="button" role="tab" aria-selected={k === step} onClick={() => jump(k)} className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold transition-colors", k === step ? "metal-gold text-[#2b2200]" : "bg-white/[0.07] text-white/65 ring-1 ring-white/10")}>
            <Icon name={x.icon} className="size-4" />{x.key}
          </button>
        ))}
      </div>
      <div className="relative mt-3 h-[66px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={s.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease: EASE }} className="absolute inset-0">
            <div className="text-[16px] font-semibold leading-snug text-white">{s.title}</div>
            <div className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug text-white/60">{s.text}</div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="relative mt-2 flex flex-1 items-center justify-center">
        <div className="relative">
          <div className="relative overflow-hidden shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)]" style={{ borderRadius: width * 0.155 }}><PushScreens shot={s.shot} k={s.key} dir={dir} width={width} /></div>
          <AnimatePresence mode="popLayout">
            <motion.div key={s.key} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.45, ease: DECEL }}
              className="absolute bottom-[9%] left-1/2 w-[min(64vw,232px)] -translate-x-1/2 rounded-[16px] bg-white/90 p-2.5 text-[#062d1b] shadow-[0_24px_48px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/70 backdrop-blur-xl">
              <div className="flex items-center gap-2.5">
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-[10px]", s.card.tone === "gold" ? "metal-gold text-[#2b2200]" : s.card.tone === "green" ? "bg-[#0c653a] text-white" : "bg-[#062d1b] text-white")}><Icon name={s.card.icon} className="size-4" /></span>
                <span className="min-w-0"><span className="block truncate text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#062d1b]/55">{s.card.k}</span><span className="block truncate text-[14px] font-bold tracking-[-0.02em] tabular">{s.card.v}</span></span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/** Screens change the way iOS pushes a view: the new one slides in from the side, the old one moves back and dims. */
function PushScreens({ shot, k, dir, width }: { shot: Shot; k: string; dir: number; width: number }) {
  return (
    <div className="relative" style={{ width, height: width * 2.1667 }}>
      <AnimatePresence initial={false} custom={dir}>
        <motion.div key={k} custom={dir} className="absolute inset-0"
          variants={{ enter: (d: number) => ({ x: d > 0 ? "100%" : "-30%", filter: d > 0 ? "brightness(1)" : "brightness(0.7)", zIndex: d > 0 ? 2 : 1 }), center: { x: "0%", filter: "brightness(1)", zIndex: 2 }, exit: (d: number) => ({ x: d > 0 ? "-30%" : "100%", filter: d > 0 ? "brightness(0.7)" : "brightness(1)", zIndex: d > 0 ? 1 : 2 }) }}
          initial="enter" animate="center" exit="exit" transition={{ duration: 0.55, ease: [0.32, 0.72, 0, 1] }}>
          <AppShot shot={shot} width={width} finish="natural" alt={`The Amlak app: ${k}`} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------ Checks ------------------------------------------------ */

const CHECKS: { logo: string; icon: string; name: string; source: string; detail: string }[] = [
  { logo: "dld", icon: "landmark", name: "Title deed", source: "Dubai Land Department · Dubai REST", detail: "Owner, unit and title number match the register." },
  { logo: "dld", icon: "file-check", name: "Advertising permit", source: "Trakheesi · Dubai Land Department", detail: "Permit 7114 is valid for this listing and this price." },
  { logo: "uaepass", icon: "user-check", name: "Owner and agent", source: "UAE PASS · RERA broker card", detail: "The owner signed with UAE PASS; the agent's BRN is active." },
  { logo: "amlak", icon: "scale", name: "Price and media", source: "Amlak estimate · recent DLD sales", detail: "Price within the range of recent sales; photos match the unit." },
];

export function Checks() {
  const ref = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "center 40%"] });
  const [n, setN] = React.useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setN(Math.min(4, Math.floor(v * 5))));
  const scan = useTransform(scrollYProgress, [0, 1], ["-10%", "105%"]);
  const img = useOS((st) => st.properties.find((x) => x.id === "pr01")?.images[0]);
  return (
    <section id="checks" ref={ref} className="relative px-3 py-24 md:px-5 md:py-32">
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-wrap items-end justify-between gap-6 px-2">
          <div>
            <Kicker icon="shield-check">Checked</Kicker>
            <SplitText text="Four checks on every listing before it goes live." className="mt-4 max-w-[760px] text-[clamp(32px,4.6vw,62px)] font-bold leading-[1.02] tracking-[-0.04em]" />
          </div>
          <p className="max-w-[380px] text-[16px] leading-relaxed text-white/60">Each check runs against the authority that holds the record, again whenever the listing changes.</p>
        </div>
        <div className="mt-10 grid gap-3 md:gap-4 lg:grid-cols-12">
          {/* The listing being checked. */}
          <div className="relative h-[480px] overflow-hidden rounded-[28px] lg:col-span-7 lg:h-[560px]">
            <img src={img ? photo(img, 1400) : asset("media/marina-skyline.webp")} onError={(e) => { (e.currentTarget as HTMLImageElement).src = asset("media/marina-skyline.webp"); }} alt="" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(2_13_10/0.2),transparent_40%,rgb(2_13_10/0.88))]" />
            {!reduced() && <motion.div aria-hidden style={{ top: scan }} className="absolute inset-x-0 h-24 -translate-y-1/2 bg-[linear-gradient(180deg,transparent,rgb(111_220_165/0.22),transparent)]"><span className="absolute inset-x-0 top-1/2 h-px bg-[#6fdca5]/80 shadow-[0_0_18px_2px_rgb(111_220_165/0.7)]" /></motion.div>}
            <div className="absolute start-5 top-5 flex items-center gap-2 rounded-full bg-black/45 py-1.5 pe-3 ps-1.5 text-[13px] font-semibold backdrop-blur-md ring-1 ring-white/15"><AppIcon size={26} />Marina Gate 1 · unit 2404</div>
            <div className="absolute inset-x-5 bottom-5 space-y-2">
              {CHECKS.map((c, i) => (
                <motion.div key={c.name} initial={false} animate={{ opacity: i < n ? 1 : 0.35, x: i < n ? 0 : -6 }} transition={{ duration: 0.4, ease: DECEL }}
                  className="flex items-center gap-3 rounded-[16px] bg-white/[0.12] p-2.5 pe-4 ring-1 ring-white/15 backdrop-blur-xl">
                  <PartnerMark k={c.logo} size={34} />
                  <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-semibold">{c.name}</span><span className="block truncate text-[12.5px] text-white/65">{c.source}</span></span>
                  <AnimatePresence>{i < n && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 18 }} className="grid size-7 place-items-center rounded-full bg-[#1fa463] text-white"><Icon name="check" className="size-4" strokeWidth={3} /></motion.span>}</AnimatePresence>
                </motion.div>
              ))}
            </div>
          </div>
          {/* The result and the four checks. */}
          <div className="grid gap-3 md:gap-4 sm:grid-cols-2 lg:col-span-5">
            <MetalCard finish="deep" className="rounded-[28px] p-6 sm:col-span-2">
              <div className="text-[12px] font-semibold uppercase tracking-[0.1em] text-white/55">This listing</div>
              <div className="mt-2 flex items-end gap-3"><span className="text-[64px] font-bold leading-none tracking-[-0.05em] tabular">{n}<span className="text-white/35">/4</span></span><span className="pb-2 text-[15px] text-white/70">checks passed</span></div>
              <div className="mt-4 flex gap-1.5">{[0, 1, 2, 3].map((i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-500", i < n ? "bg-[#1fa463]" : "bg-white/12")} />)}</div>
              <div className="mt-3 text-[13px] text-white/55">{n === 4 ? "Live on Amlak. Checked again whenever the listing changes." : "Checking against the records…"}</div>
            </MetalCard>
            {CHECKS.map((c, i) => (
              <motion.div key={c.name} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.08, ease: DECEL }}
                className="rounded-[24px] bg-white/[0.04] p-5 ring-1 ring-white/10">
                <div className="flex items-center justify-between"><span className="grid size-10 place-items-center rounded-[12px] bg-white/[0.07] text-[#f2e188]"><Icon name={c.icon} className="size-5" /></span><PartnerMark k={c.logo} size={28} /></div>
                <div className="mt-4 text-[17px] font-semibold tracking-[-0.01em]">{c.name}</div>
                <p className="mt-1 text-[13.5px] leading-relaxed text-white/60">{c.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------- Property Share --------------------------------------------- */

const SHARE: { n: string; word: string; title: string; text: string; shot: Shot; stat: [string, string] }[] = [
  { n: "01", word: "Own", title: "Own part of a rented home, from AED 500.", text: "Each home is divided into shares from AED 500, linked to its title at the Dubai Land Department and recorded in your name.", shot: "j-share", stat: ["Net yield", "5.1%"] },
  { n: "02", word: "Earn", title: "Your part of the rent, every month.", text: "The property manager collects the rent, pays the costs and sends each holder their share. Every dirham is on your statement.", shot: "wallet", stat: ["Paid this month", "AED 21.33"] },
  { n: "03", word: "Sell", title: "Sell when you choose.", text: "Sell now at a licensed liquidity provider's quote, or list at your own price for other owners to buy.", shot: "j-sell", stat: ["Settles in", "minutes"] },
];

export function ShareStory() {
  const ref = React.useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [i, setI] = React.useState(0);
  useMotionValueEvent(p, "change", (v) => setI(Math.min(2, Math.max(0, Math.floor(v * 3 * 0.999)))));
  const rot = useSpring(useTransform(p, [0, 1], [-14, 10]), { stiffness: 80, damping: 22 });
  const s = SHARE[i];
  return (
    <section id="own" ref={ref} className="relative" style={{ height: "320vh" }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden pt-16">
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_30%_50%,rgb(223_196_43/0.14),transparent_70%),radial-gradient(50%_50%_at_80%_60%,rgb(12_101_58/0.35),transparent_70%)]" />
        <div className="relative mx-auto grid w-full max-w-[1240px] items-center gap-10 px-5 md:px-8 lg:grid-cols-2">
          <div>
            <Kicker icon="chart-pie">Property Share</Kicker>
            <div className="mt-6 flex items-center gap-5">
              {SHARE.map((x, k) => (
                <span key={x.n} className={cn("text-[15px] font-semibold tracking-[0.02em] transition-colors duration-300", k === i ? "text-white" : "text-white/35")}>
                  <span className={cn("me-1.5 tabular", k === i ? "text-metal-gold" : "")}>{x.n}</span>{x.word}
                </span>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={s.n} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: DECEL }}>
                <h2 className="mt-5 max-w-[560px] text-[clamp(34px,4.6vw,62px)] font-bold leading-[1.02] tracking-[-0.04em]">{s.title}</h2>
                <p className="mt-5 max-w-[480px] text-[17px] leading-relaxed text-white/65">{s.text}</p>
                <div className="mt-7 inline-flex items-center gap-4 rounded-[20px] bg-white/[0.05] p-4 pe-6 ring-1 ring-white/10">
                  <span className="metal-gold grid size-12 place-items-center rounded-[14px] text-[#2b2200]"><Icon name={i === 0 ? "chart-pie" : i === 1 ? "coins" : "zap"} className="size-6" /></span>
                  <span><span className="block text-[12px] font-semibold uppercase tracking-[0.1em] text-white/50">{s.stat[0]}</span><span className="block text-[26px] font-bold tracking-[-0.03em] tabular">{s.stat[1]}</span></span>
                </div>
              </motion.div>
            </AnimatePresence>
            <p className="mt-8 max-w-[480px] text-[12.5px] leading-relaxed text-white/40">Values can go down as well as up. Shares give a part of the rent and the sale price; they do not give residency or a visa.</p>
          </div>
          <div className="relative hidden h-[min(700px,84vh)] items-center justify-center [perspective:1600px] lg:flex">
            <motion.div className="absolute start-0 top-[14%] origin-bottom-left scale-[0.95]" animate={{ opacity: i === 0 ? 1 : 0.35, y: i === 0 ? 0 : 20 }} transition={{ duration: 0.6, ease: EASE }}>
              <ShareTower unit={20} />
            </motion.div>
            <motion.div style={{ rotateY: rot, rotateX: 6, transformStyle: "preserve-3d" }} className="relative ms-[30%]">
              <div className="overflow-hidden" style={{ borderRadius: 290 * 0.155 }}><PushScreens shot={s.shot} k={s.n} dir={1} width={290} /></div>
              <motion.div key={`n-${i}`} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5, ease: DECEL }} className="absolute -start-[110px] top-[12%] w-[240px] rounded-[20px] bg-white/85 p-3 text-[#062d1b] shadow-[0_30px_60px_-24px_rgb(0_0_0/0.7)] ring-1 ring-white/70 backdrop-blur-xl" style={{ transform: "translateZ(90px)" }}>
                <div className="flex items-start gap-2.5"><AppIcon size={32} /><div className="min-w-0"><div className="flex text-[11px] font-semibold uppercase tracking-[0.06em] text-[#062d1b]/55">Amlak<span className="ms-auto normal-case tracking-normal">now</span></div><div className="text-[13.5px] font-semibold leading-snug">{i === 0 ? "60 shares in Sobha Creek Vistas" : i === 1 ? "Rent received: AED 21.33" : "Sold 10 shares for AED 1,032.57"}</div></div></div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------- Connected ----------------------------------------------- */

type Partner = { k: string; name: string; what: string; group: string; color: string };
const PARTNERS: Partner[] = [
  { k: "uaepass", name: "UAE PASS", what: "Sign-in, identity and digital signature", group: "Government", color: "#0c8454" },
  { k: "dld", name: "Dubai Land Department", what: "Title, Ejari, Oqood, Mollak, Trakheesi and token certificates", group: "Government", color: "#b5121b" },
  { k: "cbuae", name: "Central Bank of the UAE", what: "Open Finance (Al Tareq), with consent", group: "Government", color: "#0f2d52" },
  { k: "vara", name: "VARA", what: "Virtual asset licensing and reporting", group: "Government", color: "#141414" },
  { k: "icp", name: "ICP", what: "Emirates ID validation", group: "Government", color: "#3d4a5c" },
  { k: "dewa", name: "DEWA", what: "Move-in accounts by Ejari number", group: "Government", color: "#2f7a5c" },
  { k: "aecb", name: "Etihad Credit Bureau", what: "Credit reports for home finance", group: "Government", color: "#1f3b4d" },
  { k: "dib", name: "Dubai Islamic Bank", what: "Home finance and off-plan finance", group: "Banks", color: "#0c3c3c" },
  { k: "adib", name: "Abu Dhabi Islamic Bank", what: "Home finance offers", group: "Banks", color: "#0a5eb0" },
  { k: "ei", name: "Emirates Islamic", what: "Home finance offers", group: "Banks", color: "#3c2454" },
  { k: "mashreq", name: "Mashreq Al Islami", what: "Home finance offers", group: "Banks", color: "#e65c00" },
  { k: "zand", name: "Zand", what: "Client money, escrow and transfers", group: "Banks", color: "#1a1a1a" },
  { k: "aani", name: "Aani", what: "Instant payments in dirhams", group: "Payments", color: "#0c3c54" },
  { k: "checkout", name: "Checkout.com", what: "Cards, Apple Pay and Google Pay", group: "Payments", color: "#1f5ce0" },
  { k: "netint", name: "Network International", what: "Local card acquiring", group: "Payments", color: "#0c5e9e" },
  { k: "applepay", name: "Apple Pay", what: "Wallet payments on iPhone", group: "Payments", color: "#111111" },
  { k: "googlepay", name: "Google Pay", what: "Wallet payments on Android", group: "Payments", color: "#2b2f36" },
  { k: "sumsub", name: "Sumsub", what: "Document checks and liveness", group: "Identity", color: "#0f6e5a" },
  { k: "uqudo", name: "uqudo", what: "Emirates ID and passport by NFC", group: "Identity", color: "#1f5ce0" },
  { k: "lseg", name: "LSEG World-Check", what: "Sanctions and PEP screening", group: "Identity", color: "#0a1fd6" },
  { k: "ctrlalt", name: "Ctrl Alt", what: "Licensed token issuer and DLD sync", group: "Tokens", color: "#2f45e0" },
  { k: "xrpl", name: "XRP Ledger", what: "Token records and settlement", group: "Tokens", color: "#23292f" },
  { k: "valustrat", name: "ValuStrat", what: "RICS valuations", group: "Property", color: "#0c5e9e" },
  { k: "knightfrank", name: "Knight Frank", what: "Valuations and research", group: "Property", color: "#b30c36" },
  { k: "matterport", name: "Matterport", what: "3D tours on listings", group: "Property", color: "#d93348" },
  { k: "kaizen", name: "Kaizen AMS", what: "Property management and rent", group: "Property", color: "#7a1f36" },
  { k: "eand", name: "e&", what: "Number checks and SIM-swap alerts", group: "Telco", color: "#d40c0c" },
];

/** An institution's mark on a white plate, as its app icon or site icon. */
export function PartnerMark({ k, size = 40 }: { k: string; size?: number }) {
  if (k === "amlak") return <AppIcon size={size} />;
  const src = k === "applepay" ? asset("logos/pay/applepay.svg") : k === "googlepay" ? asset("logos/pay/googlepay.svg") : asset(`site/partners/${k}.webp`);
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden bg-white shadow-[0_6px_16px_-8px_rgb(0_0_0/0.5)]" style={{ width: size, height: size, borderRadius: size * 0.2237 }}>
      <img src={src} alt="" loading="lazy" className={cn("block", k === "applepay" || k === "googlepay" ? "w-[78%]" : "size-full object-contain")} />
    </span>
  );
}

type PartnerT = (typeof PARTNERS)[number];
/** A ring of partner cards in 3D, each in the institution's own colours with its mark. It turns slowly on its own,
    follows the scroll, and can be dragged with momentum; it rests while off screen. */
function BrandRing({ items, speed, offset = 0 }: { items: PartnerT[]; speed: number; offset?: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [vw, setVw] = React.useState(() => (typeof window === "undefined" ? 1200 : window.innerWidth));
  React.useEffect(() => { const f = () => setVw(window.innerWidth); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const spin = useMotionValue(offset);
  const vel = React.useRef(0);
  const drag = React.useRef<{ x: number } | null>(null);
  const seen = React.useRef(false);
  React.useEffect(() => { const el = ref.current; if (!el) return; const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; }); io.observe(el); return () => io.disconnect(); }, []);
  const still = reduced();
  useAnimationFrame((_, dt) => {
    if (!seen.current || drag.current) return;
    const step = Math.min(dt, 50) / 16.7;
    spin.set(spin.get() + (still ? 0 : speed * step) + vel.current * step);
    vel.current *= 0.94;
  });
  const rot = useTransform([scrollYProgress, spin] as MotionValue<number>[], (v: number[]) => -v[0] * 90 * Math.sign(speed || 1) + v[1]);
  const W = vw < 640 ? 168 : 214, H = Math.round(W * 1.3);
  const n = Math.max(items.length, 8);
  const R = Math.round((W / 2 + 10) / Math.tan(Math.PI / n));
  return (
    <div ref={ref} className="relative select-none overflow-hidden touch-pan-y" style={{ height: H + 70, perspective: vw < 640 ? 720 : 1600 }}
      onPointerDown={(e) => { drag.current = { x: e.clientX }; vel.current = 0; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ended */ } }}
      onPointerMove={(e) => { if (!drag.current) return; const dx = e.clientX - drag.current.x; spin.set(spin.get() + dx * 0.22); vel.current = dx * 0.22; drag.current.x = e.clientX; }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <motion.div style={{ rotateY: rot, z: -R, width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2 }} className="absolute left-1/2 top-1/2 [transform-style:preserve-3d]">
        {items.map((p, i) => (
          <a key={p.k} href={`${BASE}admin/#/os/integrations`} draggable={false} onClick={(e) => { if (Math.abs(vel.current) > 0.5) e.preventDefault(); }}
            className="absolute inset-0 flex flex-col overflow-hidden rounded-[24px] p-4 text-white shadow-[0_30px_70px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/15 [backface-visibility:hidden]"
            style={{ transform: `rotateY(${(360 / n) * i}deg) translateZ(${R}px)`, background: `radial-gradient(120% 90% at 100% 0%, ${p.color}d9, transparent 62%), linear-gradient(165deg, ${p.color} 0%, color-mix(in oklab, ${p.color} 52%, #020d0a) 100%)` }}>
            <span aria-hidden className="grain pointer-events-none absolute inset-0" />
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgb(255_255_255/0.16)_45%,transparent_60%)]" />
            <div className="relative flex items-start justify-between">
              <PartnerMark k={p.k} size={vw < 640 ? 44 : 52} />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-2 py-1 text-[10.5px] font-semibold text-white/85"><span className="size-1.5 rounded-full bg-[#5be39a]" />Connected</span>
            </div>
            <div className="relative mt-auto">
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-white/60">{p.group}</div>
              <div className="mt-0.5 text-[16px] font-semibold leading-tight tracking-[-0.01em] md:text-[18px]">{p.name}</div>
              <div className="mt-1 line-clamp-3 text-[12.5px] leading-snug text-white/75">{p.what}</div>
            </div>
          </a>
        ))}
      </motion.div>
    </div>
  );
}

export function Connected() {
  const groups = Array.from(new Set(PARTNERS.map((p) => p.group)));
  const [g, setG] = React.useState<string>("All");
  const list = g === "All" ? PARTNERS : PARTNERS.filter((p) => p.group === g);
  return (
    <section id="partners" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-[1240px] px-3 md:px-5">
        <div className="px-2">
          <Kicker icon="cable">Connected</Kicker>
          <SplitText text="The institutions behind every transaction." className="mt-4 max-w-[900px] text-[clamp(34px,5vw,68px)] font-bold leading-[1] tracking-[-0.045em]" />
          <p className="mt-5 max-w-[560px] text-[17px] text-white/60">Registries, banks, payment rails, identity, custody and property services, each connected once and shared by every venture.</p>
        </div>
        <div className="mt-8 flex flex-wrap gap-2 px-2" role="tablist" aria-label="Groups">
          {["All", ...groups].map((x) => (
            <button key={x} type="button" role="tab" aria-selected={g === x} onClick={() => setG(x)} className={cn("relative h-10 rounded-full px-4 text-[14px] font-semibold transition-colors", g === x ? "text-[#062818]" : "text-white/70 ring-1 ring-white/12 hover:text-white")}>
              {g === x && <motion.span layoutId="partner-tab" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 480, damping: 36 }} />}
              <span className="relative">{x}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="relative mt-4">
        {g === "All" ? (
          <>
            <BrandRing key="a1" items={PARTNERS.slice(0, Math.ceil(PARTNERS.length / 2))} speed={0.06} />
            <BrandRing key="a2" items={PARTNERS.slice(Math.ceil(PARTNERS.length / 2))} speed={-0.05} offset={14} />
          </>
        ) : <BrandRing key={g} items={list} speed={0.08} />}
      </div>
      <div className="mx-auto max-w-[1240px]">
        <div className="mt-2 text-center text-[13px] font-medium text-white/45">Drag a ring to turn it. Each card is the institution in its own colours.</div>
        <div className="mt-6 flex items-center justify-center gap-2 px-5 text-center text-[12px] text-white/40"><AmlakTile size={14} />Names and marks belong to their owners and show the institutions the platform is designed to connect to. Connections in this prototype are illustrative.</div>
      </div>
    </section>
  );
}
