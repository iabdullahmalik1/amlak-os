/* Site scenes, v7.
   Direction: Apple product-page rhythm on Amlak's green and gold. Real footage and real app moments carry
   each section; motion explains what a step does. One living layer per section, transforms and opacity only,
   and a still frame under reduced motion. */
import * as React from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { Icon } from "@/ui/icon";
import { cn } from "@/lib/utils";
import { AmlakTile } from "@/brand/brand";
import { photo } from "@/os/media";
import { useOS } from "@/os/store";
import { Video, clipPoster, clipUrl } from "@/ui/video";
import type { ClipKey } from "@/os/videos";
import { Magnetic, SplitText, reduced } from "./kit";

const BASE = import.meta.env.BASE_URL;
const EASE = [0.16, 1, 0.3, 1] as const;
const GOLD = "#DFC42B";

/* ------------------------------------------------ Shared ------------------------------------------------ */

/** Section label: a small pill with an icon. */
export function Kicker({ icon, children, light }: { icon: string; children: React.ReactNode; light?: boolean }) {
  return (
    <span className={cn("inline-flex h-8 items-center gap-2 rounded-full px-3 text-[13px] font-semibold", light ? "bg-[#0C653A]/10 text-[#0C653A]" : "bg-white/[0.07] text-white/85 ring-1 ring-white/10 backdrop-blur")}>
      <Icon name={icon} className="size-4" style={{ color: light ? undefined : GOLD }} />{children}
    </span>
  );
}

function useProgress(ref: React.RefObject<HTMLElement | null>, offset: ["start start", "end end"] | ["start end", "end start"] = ["start start", "end end"]) {
  const { scrollYProgress } = useScroll({ target: ref, offset });
  return scrollYProgress;
}

/* ------------------------------------------------ Header ------------------------------------------------ */

export const NAV: [string, string][] = [["home", "Home"], ["journey", "How it works"], ["homes", "Homes"], ["own", "Property Share"], ["ventures", "Ventures"], ["os", "Platform"], ["partners", "Partners"], ["start", "Start"]];

export function Header() {
  const [at, setAt] = React.useState("home");
  const [open, setOpen] = React.useState(false);
  const { scrollY } = useScroll();
  const [solid, setSolid] = React.useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setSolid(y > 40));
  React.useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAt(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  React.useEffect(() => { document.documentElement.style.overflow = open ? "hidden" : ""; }, [open]);
  const links = NAV.slice(1, 6);
  return (
    <header className="fixed inset-x-0 top-0 z-[120] px-3 pt-3 md:px-5 md:pt-4">
      <div className={cn("mx-auto flex h-14 max-w-[1200px] items-center gap-2 rounded-full ps-2.5 pe-2 transition-[background-color,box-shadow,backdrop-filter] duration-300 md:h-[60px]",
        solid || open ? "bg-[#03150f]/75 shadow-[0_10px_40px_-14px_rgb(0_0_0/0.7)] ring-1 ring-white/10 backdrop-blur-2xl backdrop-saturate-150" : "bg-transparent")}>
        <a href="#home" className="flex items-center gap-2.5 rounded-full py-1 pe-3 ps-1" aria-label="Amlak, back to top">
          <AmlakTile size={34} className="rounded-[10px]" />
          <span className="text-[17px] font-semibold tracking-[-0.02em]">Amlak</span>
        </a>
        <nav aria-label="Sections" className="relative mx-auto hidden items-center gap-0.5 rounded-full bg-white/[0.04] p-1 ring-1 ring-white/[0.06] lg:flex">
          {links.map(([id, l]) => (
            <a key={id} href={`#${id}`} className={cn("relative rounded-full px-3.5 py-1.5 text-[14px] font-medium transition-colors", at === id ? "text-[#062818]" : "text-white/70 hover:text-white")}>
              {at === id && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span className="relative">{l}</span>
            </a>
          ))}
        </nav>
        <span className="flex-1 lg:hidden" />
        <a href={`${BASE}team/`} className="hidden h-10 items-center rounded-full px-3.5 text-[14px] font-medium text-white/75 transition-colors hover:bg-white/[0.06] hover:text-white md:inline-flex">Team</a>
        <a href={`${BASE}app/`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#DFC42B] ps-4 pe-3 text-[14px] font-semibold text-[#062818] transition-transform active:scale-[0.97]">
          Open the app<Icon name="arrow-up-right" className="size-4" />
        </a>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} className="grid size-10 place-items-center rounded-full bg-white/[0.07] ring-1 ring-white/10 lg:hidden">
          <Icon name={open ? "x" : "menu"} className="size-5" />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.25, ease: EASE }}
            className="mx-auto mt-2 grid max-w-[1200px] gap-1 rounded-[28px] bg-[#03150f]/90 p-3 ring-1 ring-white/10 backdrop-blur-2xl lg:hidden">
            {NAV.slice(1).map(([id, l], i) => (
              <motion.a key={id} href={`#${id}`} onClick={() => setOpen(false)} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}
                className={cn("flex items-center justify-between rounded-[18px] px-4 py-3.5 text-[18px] font-semibold", at === id ? "bg-white/[0.08]" : "hover:bg-white/[0.05]")}>
                {l}<Icon name="chevron-right" className="size-5 text-white/40" />
              </motion.a>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <a href={`${BASE}team/`} className="flex h-12 items-center justify-center rounded-[16px] bg-white/[0.07] text-[15px] font-semibold">Team console</a>
              <a href={`${BASE}demo/`} className="flex h-12 items-center justify-center rounded-[16px] bg-white/[0.07] text-[15px] font-semibold">Every view</a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ------------------------------------------------- Hero ------------------------------------------------- */

const MOMENTS: { icon: string; title: string; body: string; tone: "gold" | "green" | "white" }[] = [
  { icon: "badge-check", title: "Title checked with the Dubai Land Department", body: "Marina Gate 1, unit 2404. Permit 7114 valid.", tone: "green" },
  { icon: "coins", title: "Rent received", body: "AED 412.50 for your 120 shares in Marina Gate 1.", tone: "gold" },
  { icon: "file-signature", title: "Offer accepted", body: "Park Heights 2, 2 bed. Signed with UAE Pass.", tone: "white" },
  { icon: "chart-pie", title: "Shares bought", body: "40 shares in Sobha Creek Vistas, 74% funded.", tone: "gold" },
  { icon: "key-round", title: "Keys on Thursday", body: "Transfer booked at the Dubai Land Department.", tone: "green" },
];

export function Hero({ loaded }: { loaded: boolean }) {
  const ref = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const fade = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  return (
    <section id="home" ref={ref} className="relative h-[100svh] min-h-[680px] overflow-hidden">
      <motion.div style={{ scale }} className="absolute inset-0 origin-center">
        <video poster={clipPoster("hero")} autoPlay muted loop playsInline preload="auto" className="size-full object-cover"><source src={clipUrl("hero")} type="video/mp4" /></video>
      </motion.div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(2_13_10/0.55)_0%,rgb(2_13_10/0.05)_30%,rgb(2_13_10/0.25)_60%,#020d0a_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_15%_85%,rgb(12_101_58/0.55),transparent_60%)]" />
      <motion.div style={{ y, opacity: fade }} className="relative z-10 mx-auto grid h-full max-w-[1200px] items-end gap-10 px-5 pb-14 md:px-8 md:pb-20 lg:grid-cols-[1.25fr_1fr]">
        {loaded && (
          <div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}><Kicker icon="map-pin">Dubai, from anywhere</Kicker></motion.div>
            <SplitText as="h1" text="Own the city, a share at a time." className="mt-5 max-w-[760px] text-[clamp(46px,7.4vw,108px)] font-bold leading-[0.95] tracking-[-0.045em]" delay={0.1} />
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.7, ease: EASE }} className="mt-5 max-w-[520px] text-[18px] leading-relaxed text-white/75">
              Search, rent, buy and own shares of Dubai homes in one verified account, with titles checked at the Dubai Land Department.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.7, ease: EASE }} className="mt-8 flex flex-wrap gap-3">
              <Magnetic href={`${BASE}app/`}>Open an account<Icon name="arrow-right" className="size-5" /></Magnetic>
              <Magnetic href="#journey" tone="glass">See how it works</Magnetic>
            </motion.div>
          </div>
        )}
        {loaded && <MomentStack />}
      </motion.div>
      <a href="#journey" aria-label="Scroll to the next section" className="absolute bottom-5 start-1/2 z-10 hidden -translate-x-1/2 md:block">
        <span className="flex h-10 w-6 justify-center rounded-full ring-1 ring-white/35"><motion.span animate={{ y: [6, 18, 6], opacity: [1, 0.2, 1] }} transition={{ duration: 1.8, repeat: Infinity }} className="mt-0 h-2 w-1 rounded-full bg-white" /></span>
      </a>
    </section>
  );
}

/** App moments stacked like notifications on a lock screen: the newest slides in, older ones step back. */
function MomentStack() {
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => setI((v) => v + 1), 3200);
    return () => clearInterval(id);
  }, []);
  const order = [0, 1, 2].map((k) => MOMENTS[(i - k + MOMENTS.length * 10) % MOMENTS.length]);
  return (
    <div className="relative hidden h-[230px] w-full max-w-[400px] justify-self-end lg:block" aria-live="off">
      {order.map((m, k) => (
        <motion.div key={`${m.title}-${i - k}`} layout initial={{ opacity: 0, y: -40, scale: 1 }} animate={{ opacity: k === 2 ? 0.45 : 1 - k * 0.18, y: k * 16, scale: 1 - k * 0.05, zIndex: 10 - k }} exit={{ opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          className="absolute inset-x-0 bottom-[70px] origin-top rounded-[24px] bg-[rgb(16_28_22/0.62)] p-4 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.75)] ring-1 ring-white/12 backdrop-blur-2xl backdrop-saturate-150">
          <div className="flex items-start gap-3">
            <AmlakTile size={40} className="shrink-0 rounded-[11px]" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[12px] text-white/55"><span className="font-semibold uppercase tracking-[0.06em] text-white/70">Amlak</span><span className="ms-auto">now</span></div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[15px] font-semibold leading-snug"><Icon name={m.icon} className="size-4 shrink-0" style={{ color: m.tone === "gold" ? GOLD : m.tone === "green" ? "#4ade80" : "#fff" }} />{m.title}</div>
              <div className="mt-0.5 text-[14px] leading-snug text-white/70">{m.body}</div>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ----------------------------------------------- Journey ------------------------------------------------ */

const STEPS: { key: string; icon: string; title: string; text: string; clip: ClipKey }[] = [
  { key: "Search", icon: "search", title: "Search verified homes.", text: "Every listing carries a valid permit, and its title is checked with the Dubai Land Department before it goes live.", clip: "p-marina" },
  { key: "Follow", icon: "route", title: "Follow every step.", text: "One deal status for you, the agent, the bank and the registry, from the first viewing to the keys.", clip: "p-viewing" },
  { key: "Rent", icon: "key-round", title: "Rent and pay in the app.", text: "Sign the tenancy with UAE Pass, register it with Ejari and pay rent monthly from your wallet.", clip: "p-living" },
  { key: "Buy", icon: "house", title: "Buy with one account.", text: "Your identity, income and deposit are verified once. Offers, finance from partner banks and transfer run in one place.", clip: "p-handover" },
  { key: "Own a share", icon: "chart-pie", title: "Own a share from AED 500.", text: "Buy shares in a ready, rented home. Your part of the rent arrives in your wallet every month.", clip: "p-burj" },
  { key: "Sell", icon: "repeat", title: "Sell when you choose.", text: "List your shares on the resale market. A licensed liquidity provider quotes both sides.", clip: "p-waterfront" },
];

export function Journey() {
  const ref = React.useRef<HTMLElement>(null);
  const p = useProgress(ref);
  const [step, setStep] = React.useState(0);
  useMotionValueEvent(p, "change", (v) => setStep(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length * 0.999)))));
  const bar = useSpring(p, { stiffness: 140, damping: 30 });
  const s = STEPS[step];
  return (
    <section id="journey" ref={ref} className="relative" style={{ height: `${STEPS.length * 90 + 40}vh` }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_75%_50%,rgb(12_101_58/0.35),transparent_70%)]" />
        <div className="relative mx-auto grid w-full max-w-[1200px] items-center gap-8 px-5 md:px-8 lg:grid-cols-[1fr_auto]">
          <div className="max-w-[560px]">
            <Kicker icon="layers">One account</Kicker>
            <h2 className="mt-4 text-[clamp(32px,4.6vw,60px)] font-bold leading-[1.02] tracking-[-0.04em]">Every step of owning a home, in one place.</h2>
            <ol className="mt-8 space-y-1" aria-label="Steps">
              {STEPS.map((x, k) => (
                <li key={x.key}>
                  <a href="#journey" onClick={(e) => { e.preventDefault(); const el = ref.current; if (!el) return; const top = el.offsetTop + (k / STEPS.length) * (el.offsetHeight - innerHeight) + 4; window.__lenis ? window.__lenis.scrollTo(top) : scrollTo({ top, behavior: "smooth" }); }}
                    className={cn("group flex items-start gap-4 rounded-[18px] px-4 py-3 transition-colors", k === step ? "bg-white/[0.06]" : "hover:bg-white/[0.03]")}>
                    <span className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-[11px] transition-colors", k === step ? "bg-[#DFC42B] text-[#062818]" : "bg-white/[0.06] text-white/60")}><Icon name={x.icon} className="size-5" /></span>
                    <span className="min-w-0">
                      <span className={cn("block text-[17px] font-semibold transition-colors", k === step ? "text-white" : "text-white/55")}>{x.key}</span>
                      <AnimatePresence initial={false}>{k === step && <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="block overflow-hidden text-[15px] leading-relaxed text-white/65">{x.text}</motion.span>}</AnimatePresence>
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
          <div className="relative hidden lg:block">
            <Phone>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={s.key} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }} className="absolute inset-0">
                  <Video clip={s.clip} className="absolute inset-0 size-full object-cover" />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.35),transparent_30%,transparent_45%,rgb(2_13_10/0.92))]" />
                  <StepCard k={s.key} />
                </motion.div>
              </AnimatePresence>
            </Phone>
            <div className="absolute -end-10 top-1/2 h-[60%] w-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/10"><motion.div style={{ scaleY: bar }} className="h-full w-full origin-top bg-[#DFC42B]" /></div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 lg:hidden">
          <div className="relative mx-5 mb-5 h-[44vh] overflow-hidden rounded-[28px] ring-1 ring-white/10">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={s.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0">
                <Video clip={s.clip} className="absolute inset-0 size-full object-cover" />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgb(2_13_10/0.92))]" />
                <StepCard k={s.key} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-[min(640px,78vh)] w-[min(310px,37vh)] rounded-[48px] bg-[#0b0f0d] p-[10px] shadow-[0_50px_120px_-30px_rgb(0_0_0/0.9),inset_0_0_0_1.5px_rgb(255_255_255/0.14)]">
      <div className="relative size-full overflow-hidden rounded-[39px] bg-[#04130e]">
        {children}
        <div className="absolute start-1/2 top-2.5 z-20 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  );
}

/** The app moment for each step, drawn as the app draws it. */
function StepCard({ k }: { k: string }) {
  const card = "absolute inset-x-3 bottom-3 rounded-[22px] bg-[rgb(10_22_17/0.78)] p-4 ring-1 ring-white/10 backdrop-blur-xl";
  const row = (l: string, v: string, gold?: boolean) => <div className="flex items-center justify-between py-1 text-[13px]"><span className="text-white/60">{l}</span><span className={cn("font-semibold tabular", gold && "text-[#DFC42B]")}>{v}</span></div>;
  if (k === "Search") return (
    <>
      <div className="absolute inset-x-3 top-12 flex h-11 items-center gap-2 rounded-[14px] bg-white/90 px-3 text-[14px] text-[#062818]"><Icon name="search" className="size-4" />2 bed in Dubai Marina<span className="ms-auto rounded-[8px] bg-[#0c653a] px-1.5 py-0.5 text-[11px] font-semibold text-white">142</span></div>
      <div className={card}><div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#4ade80]"><Icon name="badge-check" className="size-4" />Permit and title checked</div><div className="mt-1 text-[22px] font-bold tracking-[-0.02em]">AED 2,250,000</div><div className="text-[13px] text-white/65">Marina Gate 1 · 2 bed · 1,290 sq ft</div></div>
    </>
  );
  if (k === "Follow") return (
    <div className={card}>
      <div className="text-[13px] font-semibold text-white/70">Park Heights 2 · Purchase</div>
      {[["Offer accepted", 1], ["Finance approved", 1], ["NOC from developer", 1], ["Transfer at DLD", 0]].map(([l, d]) => (
        <div key={l as string} className="mt-2 flex items-center gap-2.5 text-[14px]"><span className={cn("grid size-5 place-items-center rounded-full", d ? "bg-[#DFC42B] text-[#062818]" : "ring-1.5 ring-white/40")}>{d ? <Icon name="check" className="size-3" /> : null}</span><span className={d ? "" : "text-white/60"}>{l as string}</span></div>
      ))}
    </div>
  );
  if (k === "Rent") return (
    <div className={card}><div className="text-[13px] text-white/65">Rent due 1 January</div><div className="mt-0.5 text-[26px] font-bold tracking-[-0.02em]">AED 17,500</div>{row("Ejari", "Registered")}{row("Paid from", "Amlak wallet")}<div className="mt-3 flex h-10 items-center justify-center rounded-[12px] bg-[#DFC42B] text-[14px] font-semibold text-[#062818]">Pay rent</div></div>
  );
  if (k === "Buy") return (
    <div className={card}><div className="text-[13px] text-white/65">You can buy up to</div><div className="mt-0.5 text-[26px] font-bold tracking-[-0.02em]">AED 1,878,000</div>{row("Identity", "UAE Pass")}{row("Income", "Verified")}{row("Partner bank offers", "3")}</div>
  );
  if (k === "Own a share") return (
    <div className={card}><div className="flex items-center justify-between"><span className="text-[15px] font-semibold">Sobha Creek Vistas</span><span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold">SCV</span></div>{row("Net yield", "5.1%", true)}{row("From", "AED 500")}<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[74%] rounded-full bg-[linear-gradient(90deg,#0c653a,#DFC42B)]" /></div><div className="mt-1.5 text-[12px] text-white/60">74% funded · 188 investors</div></div>
  );
  return (
    <div className={card}><div className="text-[15px] font-semibold">Sell 40 SCV shares</div>{row("Best bid", "AED 10.42", true)}{row("Best ask", "AED 10.48")}{row("Settles", "In seconds")}<div className="mt-3 flex h-10 items-center justify-center rounded-[12px] bg-white text-[14px] font-semibold text-[#062818]">Place sell order</div></div>
  );
}

/* ------------------------------------------------ Homes ------------------------------------------------- */

export function Homes() {
  const ref = React.useRef<HTMLElement>(null);
  const p = useProgress(ref);
  const listings = useOS((s) => s.listings);
  const properties = useOS((s) => s.properties);
  const rows = React.useMemo(() => listings.filter((l) => l.purpose === "sale" && l.status === "live").slice(0, 9).map((l) => ({ l, p: properties.find((x) => x.id === l.propertyId) })).filter((r) => r.p), [listings, properties]);
  const x = useTransform(p, [0.05, 0.95], ["2%", `-${Math.max(0, rows.length * 25 - 60)}%`]);
  return (
    <section id="homes" ref={ref} className="relative h-[320vh]">
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className="mx-auto w-full max-w-[1200px] px-5 md:px-8">
          <Kicker icon="house">Homes</Kicker>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <h2 className="max-w-[700px] text-[clamp(32px,4.6vw,60px)] font-bold leading-[1.02] tracking-[-0.04em]">Homes you can trust before you visit.</h2>
            <a href={`${BASE}app/#/discover`} className="inline-flex h-11 items-center gap-2 rounded-full bg-white/[0.07] px-5 text-[14px] font-semibold ring-1 ring-white/10 hover:bg-white/[0.1]">Search every home<Icon name="arrow-right" className="size-4" /></a>
          </div>
        </div>
        <motion.div style={{ x }} className="mt-10 flex gap-5 ps-[max(20px,calc((100vw-1200px)/2+32px))] will-change-transform">
          {rows.map(({ l, p: pr }, k) => <HomeTile key={l.id} k={k} title={pr!.building} area={pr!.community} beds={pr!.beds} size={pr!.area} price={l.price} img={pr!.images[0]} />)}
        </motion.div>
      </div>
    </section>
  );
}

function HomeTile({ k, title, area, beds, size, price, img }: { k: number; title: string; area: string; beds: number; size: number; price: number; img: string }) {
  return (
    <a href={`${BASE}app/#/discover`} className="group relative h-[min(460px,56vh)] w-[min(360px,78vw)] shrink-0 overflow-hidden rounded-[28px] bg-[#07140e] ring-1 ring-white/10">
      <img src={photo(img, 900)} alt="" loading={k < 3 ? "eager" : "lazy"} className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.25),transparent_30%,transparent_50%,rgb(2_13_10/0.92))]" />
      <span className="absolute start-4 top-4 inline-flex h-7 items-center gap-1.5 rounded-full bg-white/90 px-2.5 text-[12px] font-semibold text-[#0c653a]"><Icon name="badge-check" className="size-3.5" />Title checked</span>
      <div className="absolute inset-x-5 bottom-5">
        <div className="text-[24px] font-bold tracking-[-0.02em] tabular">AED {price.toLocaleString("en-US")}</div>
        <div className="mt-1 text-[15px] font-medium">{title}</div>
        <div className="mt-0.5 flex items-center gap-3 text-[13px] text-white/65"><span>{area}</span><span>{beds ? `${beds} bed` : "Studio"}</span><span>{size.toLocaleString("en-US")} sq ft</span></div>
      </div>
    </a>
  );
}

/** A card that opens to full width as it scrolls in, showing what Amlak checks on every listing. */
export function Checked() {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const inset = useTransform(scrollYProgress, [0, 1], [12, 0]);
  const radius = useTransform(scrollYProgress, [0, 1], [40, 0]);
  const clip = useTransform([inset, radius] as MotionValue<number>[], ([i, r]) => `inset(${i}% ${i}% ${i}% ${i}% round ${r}px)`);
  const checks = [["file-check", "Listing permit", "Trakheesi permit valid"], ["landmark", "Title deed", "Matched with the Dubai Land Department"], ["user-check", "Owner", "Identity verified with UAE Pass"], ["scale", "Price", "Within the range of recent sales"]];
  return (
    <div ref={ref} className="relative h-[110vh]">
      <motion.div style={{ clipPath: clip }} className="sticky top-0 h-screen overflow-hidden">
        <Video clip="jbr" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(2_13_10/0.85),rgb(2_13_10/0.35)_60%,transparent)]" />
        <div className="relative mx-auto flex h-full max-w-[1200px] flex-col justify-center px-5 md:px-8">
          <Kicker icon="shield-check">Checked</Kicker>
          <h3 className="mt-4 max-w-[560px] text-[clamp(30px,4vw,52px)] font-bold leading-[1.04] tracking-[-0.035em]">Four checks run on every listing before it goes live.</h3>
          <div className="mt-8 grid max-w-[620px] gap-3 sm:grid-cols-2">
            {checks.map(([ic, t, d], k) => (
              <motion.div key={t} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-20%" }} transition={{ delay: 0.08 * k, duration: 0.5, ease: EASE }}
                className="flex items-start gap-3 rounded-[20px] bg-[rgb(10_22_17/0.6)] p-4 ring-1 ring-white/10 backdrop-blur-xl">
                <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-[#DFC42B] text-[#062818]"><Icon name={ic} className="size-5" /></span>
                <span><span className="block text-[15px] font-semibold">{t}</span><span className="block text-[13px] leading-snug text-white/65">{d}</span></span>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ----------------------------------------------- Ventures ----------------------------------------------- */

/* The six ventures as Amlak's Board pack sets them out. Customer products sit inside the venture that runs them. */
const VENTURES: { name: string; icon: string; line: string; products: string[]; clip: ClipKey; href: string; cta: string; later?: string; span?: string }[] = [
  { name: "Property Portal", icon: "house", line: "The marketplace for Dubai homes: verified listings, price data, reels from agents and developers, and every deal from offer to keys.", products: ["Buy", "Rent", "Off-plan", "Property Share", "Reels"], clip: "p-viewing", href: "app/#/discover", cta: "Search homes", span: "lg:col-span-2 lg:row-span-2" },
  { name: "Tokenization Platform", icon: "chart-pie", line: "Turns rented homes into shares linked to the title, pays rent to holders and runs regulated resale.", products: ["Property Share issuance", "Rent payouts", "Resale"], clip: "p-burj", href: "app/#/discover?purpose=shares", cta: "See open offers" },
  { name: "Investment Products", icon: "layers", line: "Property Vaults: one vault holds shares in many homes, grouped by place, type or income.", products: ["Property Vaults"], clip: "p-apartment", href: "app/#/invest?tab=funds", cta: "Compare vaults" },
  { name: "Amlak OS", icon: "blocks", line: "The shared base every venture runs on: verified identity, the property record, consent, payments and partner links.", products: ["Membership", "Wallet", "Amlak Care", "Amlak AI"], clip: "p-handover", href: "team/", cta: "Open the console" },
  { name: "Financing Marketplace", icon: "landmark", line: "One request reaches partner banks, who compete with Sharia-compliant offers.", products: ["Home finance"], clip: "p-family", href: "app/#/finance", cta: "How it will work", later: "Later, through partner banks" },
  { name: "Strategic Capital", icon: "candlestick-chart", line: "Anchor investor in new offers and a steady buyer and seller, so holders can sell when they choose.", products: ["Anchor stakes", "Two-way quotes"], clip: "p-waterfront", href: "team/#/strategic-capital", cta: "Open the desk" },
];

export function Ventures() {
  return (
    <section id="ventures" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-[1200px] px-5 md:px-8">
        <Kicker icon="blocks">Six ventures</Kicker>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
          <SplitText text="Six ventures on one operating system." className="max-w-[760px] text-[clamp(32px,4.6vw,60px)] font-bold leading-[1.02] tracking-[-0.04em]" />
          <p className="max-w-[420px] text-[16px] leading-relaxed text-white/60">Each venture serves its own customers and shares identity, payments, records and partners with the others.</p>
        </div>
        <div className="mt-12 grid auto-rows-[minmax(260px,auto)] gap-4 md:grid-cols-2 lg:grid-cols-4">
          {VENTURES.map((v, k) => <VentureCard key={v.name} v={v} k={k} />)}
        </div>
      </div>
    </section>
  );
}

function VentureCard({ v, k }: { v: (typeof VENTURES)[number]; k: number }) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const big = !!v.span;
  const play = () => { ref.current?.play().catch(() => {}); };
  const stop = () => { if (!big) ref.current?.pause(); };
  return (
    <motion.a href={`${BASE}${v.href}`} onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}
      initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, delay: (k % 4) * 0.06, ease: EASE }}
      className={cn("group relative flex flex-col overflow-hidden rounded-[28px] bg-[#07140e] p-6 ring-1 ring-white/10 transition-[box-shadow] duration-300 hover:ring-[#DFC42B]/40", v.span, (k === 1 || k === 2 || k === 3) && "lg:col-span-2")}>
      <Video ref={ref} clip={v.clip} autoPlay={big} className={cn("absolute inset-0 size-full object-cover transition-[opacity,transform] duration-700 group-hover:scale-[1.03]", big ? "opacity-70" : "opacity-35 group-hover:opacity-60")} />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(2_13_10/0.2),rgb(2_13_10/0.55)_45%,#03110b_95%)]" />
      <div className="relative flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-[14px] bg-white/10 ring-1 ring-white/15 backdrop-blur"><Icon name={v.icon} className="size-5" style={{ color: GOLD }} /></span>
        {v.later && <span className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-semibold text-white/80 backdrop-blur">{v.later}</span>}
      </div>
      <div className="relative mt-auto pt-10">
        <h3 className={cn("font-bold tracking-[-0.03em]", big ? "text-[clamp(30px,3.4vw,44px)]" : "text-[24px]")}>{v.name}</h3>
        <p className={cn("mt-2 leading-relaxed text-white/70", big ? "max-w-[480px] text-[17px]" : "text-[15px]")}>{v.line}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">{v.products.map((p) => <span key={p} className="rounded-full bg-white/[0.08] px-2.5 py-1 text-[12px] font-medium text-white/85 ring-1 ring-white/10 backdrop-blur">{p}</span>)}</div>
        <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold" style={{ color: GOLD }}>{v.cta}<Icon name="arrow-right" className="size-4 transition-transform group-hover:translate-x-1" /></span>
      </div>
    </motion.a>
  );
}

/* ------------------------------------------------ Start ------------------------------------------------- */

export function Start() {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  const r = useTransform(scrollYProgress, [0, 1], [40, 0]);
  return (
    <div ref={ref} className="relative px-3 md:px-5">
      <motion.div style={{ scale, borderRadius: r }} className="relative mx-auto flex h-[86vh] min-h-[560px] origin-bottom flex-col items-center justify-center overflow-hidden text-center">
        <Video clip="sunset" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_50%,rgb(2_13_10/0.55),rgb(2_13_10/0.85))]" />
        <div className="relative px-6">
          <Kicker icon="sparkles">Start</Kicker>
          <div className="mt-5 text-[clamp(48px,8vw,120px)] font-bold leading-[0.92] tracking-[-0.05em]">Make a move.</div>
          <p className="mx-auto mt-4 max-w-[460px] text-[17px] text-white/70">Open an account in minutes and verify once with UAE Pass.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Magnetic href={`${BASE}app/`}>Open the Amlak app<Icon name="arrow-right" className="size-5" /></Magnetic>
            <Magnetic href={`${BASE}team/`} tone="glass">Team console</Magnetic>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
