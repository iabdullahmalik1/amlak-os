import * as React from "react";
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "motion/react";
import { Video, clipPoster, clipUrl } from "@/ui/video";
import type { ClipKey } from "@/os/videos";
import Lenis from "lenis";
import { Icon } from "@/ui/icon";
import { cn } from "@/lib/utils";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { CATALOG } from "@/team/integrations";
import { logo } from "@/os/media";
import { Cursor, Eyebrow, Magnetic, SplitText, asset, reduced } from "./kit";
import { ClipReveal, Cylinder, Flythrough, LiquidReveal, ProductFlip, useSectionProgress } from "./fx/dom-fx";
import { AgenticBuild } from "./fx/agents";

/* The public Amlak site. One story in nine scenes, each built on one of the motion ideas in the reference reel,
   used to say something about Amlak rather than to decorate it. */

const Particles = React.lazy(() => import("./fx/scenes").then((m) => ({ default: m.ParticleCanvas })));
const Tunnel = React.lazy(() => import("./fx/scenes").then((m) => ({ default: m.TunnelCanvas })));
const Momentum = React.lazy(() => import("./fx/scenes").then((m) => ({ default: m.MomentumCanvas })));

const BASE = import.meta.env.BASE_URL;
const NAV: [string, string][] = [["home", "Amlak"], ["one", "One account"], ["homes", "Homes"], ["own", "Own and earn"], ["os", "The OS"], ["partners", "Partners"], ["ai", "Amlak AI"], ["start", "Start"]];

export function Site() {
  const [loaded, setLoaded] = React.useState(false);
  React.useEffect(() => {
    if (reduced()) return;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true });
    let raf = requestAnimationFrame(function f(t) { lenis.raf(t); raf = requestAnimationFrame(f); });
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, []);
  return (
    <div className="dark min-h-screen bg-[#020d0a] text-white antialiased selection:bg-[#DFC42B] selection:text-[#1d1700]">
      <Cursor />
      <AnimatePresence>{!loaded && <Preloader key="p" onDone={() => setLoaded(true)} />}</AnimatePresence>
      <TopBar />
      <SectionNav />
      <Hero loaded={loaded} />
      <OneAccount />
      <Homes />
      <OwnEarn />
      <OsStory />
      <Partners />
      <AiSection />
      <Start />
    </div>
  );
}

/* ---------------------------------------------- Preloader ---------------------------------------------- */

function Preloader({ onDone }: { onDone: () => void }) {
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    const t0 = performance.now(), D = reduced() ? 200 : 1900;
    let raf = requestAnimationFrame(function f(t) { const p = Math.min(1, (t - t0) / D); setN(Math.round((1 - Math.pow(1 - p, 3)) * 100)); if (p < 1) raf = requestAnimationFrame(f); else setTimeout(onDone, 350); });
    return () => cancelAnimationFrame(raf);
  }, [onDone]);
  return (
    <motion.div className="fixed inset-0 z-[150] flex flex-col justify-between bg-[#020d0a] p-6 md:p-10" exit={{ clipPath: "inset(0 0 100% 0)" }} initial={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}>
      <div className="flex items-center gap-3"><AmlakTile size={36} className="rounded-[9px]" /><span className="text-[15px] font-semibold text-white/80">Amlak</span></div>
      <div className="flex items-end justify-between">
        <div className="max-w-[420px] text-[15px] leading-relaxed text-white/50">Property, finance and investment in one account, on one operating system.</div>
        <div className="text-[clamp(80px,16vw,220px)] font-bold leading-none tracking-[-0.06em] tabular text-white">{n}<span className="text-[#DFC42B]">%</span></div>
      </div>
      <motion.div className="absolute bottom-0 left-0 h-[3px] bg-[#DFC42B]" style={{ width: `${n}%` }} />
    </motion.div>
  );
}

/* ------------------------------------------------ Chrome ------------------------------------------------ */

function TopBar() {
  const { scrollY } = useScroll();
  const bg = useTransform(scrollY, [0, 120], ["rgb(2 13 10 / 0)", "rgb(2 13 10 / 0.72)"]);
  const [open, setOpen] = React.useState(false);
  return (
    <motion.header style={{ backgroundColor: bg }} className="fixed inset-x-0 top-0 z-[120] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-5 md:h-20 md:px-10">
        <a href="#home" className="flex items-center gap-2.5" data-cursor="hover"><AmlakTile size={34} className="rounded-[9px]" /><span className="text-[18px] font-semibold tracking-[-0.02em]">Amlak</span></a>
        <nav className="ms-8 hidden gap-1 text-[14px] text-white/70 lg:flex">{NAV.slice(1, 7).map(([id, l]) => <a key={id} href={`#${id}`} className="rounded-full px-3 py-1.5 transition-colors hover:bg-white/[0.06] hover:text-white">{l}</a>)}</nav>
        <span className="flex-1" />
        <a href={`${BASE}team/`} className="hidden text-[14px] text-white/70 hover:text-white md:block">Team</a>
        <a href={`${BASE}demo/`} className="hidden text-[14px] text-white/70 hover:text-white md:block">Demo</a>
        <a href={`${BASE}app/`} className="rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-[#020d0a]" data-cursor="hover">Open the app</a>
        <button type="button" onClick={() => setOpen(!open)} className="grid size-10 place-items-center rounded-full bg-white/[0.06] lg:hidden" aria-label="Menu"><Icon name={open ? "x" : "list"} className="size-5" /></button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="grid gap-1 border-t border-white/10 bg-[#020d0a]/95 p-4 lg:hidden">
            {[...NAV.slice(1), ["demo", "Demo of every view"], ["team", "Team console"]].map(([id, l]) => <a key={id} href={id === "demo" || id === "team" ? `${BASE}${id}/` : `#${id}`} onClick={() => setOpen(false)} className="rounded-[12px] px-3 py-3 text-[17px] font-medium hover:bg-white/[0.06]">{l}</a>)}
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

function SectionNav() {
  const [at, setAt] = React.useState("home");
  React.useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAt(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    NAV.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  const { scrollYProgress } = useScroll();
  const h = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return (
    <div className="group/nav fixed end-4 top-1/2 z-[110] hidden -translate-y-1/2 xl:block">
      <div className="relative flex flex-col gap-3">
        <div className="absolute end-[5px] top-0 h-full w-px bg-white/10"><motion.div className="w-px origin-top bg-[#DFC42B]" style={{ height: "100%", scaleY: h }} /></div>
        {NAV.map(([id, l]) => (
          <a key={id} href={`#${id}`} className="group relative flex items-center justify-end gap-3" data-cursor="hover">
            <span className={cn("text-[12px] font-medium transition-all", at === id ? "text-white opacity-0 group-hover/nav:opacity-100" : "translate-x-1 text-white/50 opacity-0 group-hover:translate-x-0 group-hover:opacity-100")}>{l}</span>
            <span className={cn("relative size-[11px] rounded-full border transition-colors", at === id ? "border-[#DFC42B] bg-[#DFC42B]" : "border-white/30 bg-[#020d0a]")} />
          </a>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------- Hero ------------------------------------------------- */

function Hero({ loaded }: { loaded: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "28%"]);
  const o = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  return (
    <section id="home" ref={ref} className="relative h-[100svh] min-h-[640px]">
      <LiquidReveal video={clipUrl("hero")} poster={clipPoster("hero")} className="absolute inset-0">
        <span />
      </LiquidReveal>
      <motion.div style={{ y, opacity: o }} className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-16 md:px-10 md:pb-20">
        {loaded && <>
          <Eyebrow n="01">Dubai, from anywhere</Eyebrow>
          <SplitText as="h1" text="Own the city, a share at a time." className="mt-5 max-w-[1000px] text-[clamp(48px,9vw,136px)] font-bold leading-[0.92] tracking-[-0.055em]" delay={0.1} />
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="pointer-events-auto mt-8 flex flex-wrap items-center gap-3">
            <Magnetic href={`${BASE}app/`}>Open an account<Icon name="arrow-right" className="size-5" /></Magnetic>
            <Magnetic href="#one" tone="glass">See how it works</Magnetic>
            <span className="ms-2 hidden items-center gap-2 text-[13px] text-white/60 md:flex"><Icon name="cursor" className="size-4" />Move across the city to see what Amlak sees</span>
          </motion.div>
        </>}
      </motion.div>
      <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 2, repeat: Infinity }} className="absolute bottom-6 start-1/2 z-10 -translate-x-1/2 text-white/50"><Icon name="chevron-down" className="size-6" /></motion.div>
    </section>
  );
}

/* --------------------------------------------- One account --------------------------------------------- */

function OneAccount() {
  const ref = React.useRef<HTMLDivElement>(null);
  const p = useSectionProgress(ref);
  const [prog, setProg] = React.useState(0);
  React.useEffect(() => p.on("change", setProg), [p]);
  const words = ["Search", "Follow", "Rent", "Buy", "Own a share", "Sell"];
  return (
    <section id="one" ref={ref} className="relative h-[280vh]">
      <div className="sticky top-0 h-screen overflow-hidden">
        <React.Suspense fallback={null}><Particles progress={prog} /></React.Suspense>
        <div className="pointer-events-none absolute inset-x-0 top-24 mx-auto max-w-[1400px] px-5 md:top-28 md:px-10">
          <Eyebrow n="02">One account</Eyebrow>
          <SplitText text="Every step of owning a home, in one place." className="mt-4 max-w-[760px] text-[clamp(34px,5.4vw,76px)] font-bold leading-[1] tracking-[-0.045em]" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-10 mx-auto flex max-w-[1400px] flex-wrap gap-2 px-5 md:px-10">
          {words.map((w, i) => <motion.span key={w} animate={{ opacity: prog > i / words.length ? 1 : 0.25, y: prog > i / words.length ? 0 : 6 }} className="rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-[15px] font-medium backdrop-blur">{w}</motion.span>)}
          <span className="ms-auto hidden items-center gap-2 text-[13px] text-white/50 md:flex"><Icon name="cursor" className="size-4" />Point at the name to break it apart</span>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------ Homes ------------------------------------------------- */

function Homes() {
  const ref = React.useRef<HTMLDivElement>(null);
  const p = useSectionProgress(ref);
  const [prog, setProg] = React.useState(0);
  React.useEffect(() => p.on("change", setProg), [p]);
  const imgs = ["media/marina-cover.webp", "media/bing-burj.webp", "media/marina-interior.webp", "media/bing-skyrise.webp", "media/marina-skyline.webp", "media/tower-abstract.webp", "site/app-asset.jpg", "site/console-markets.jpg", "site/app-portfolio.jpg", "site/console-tokenization.jpg"].map(asset);
  return (
    <section id="homes" className="relative">
      <div ref={ref} className="relative h-[360vh]">
        <div className="sticky top-0 h-screen overflow-hidden">
          <React.Suspense fallback={null}><Tunnel progress={prog} images={imgs} /></React.Suspense>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <motion.div animate={{ opacity: prog < 0.15 || prog > 0.85 ? 1 : 0.15 }}>
              <Eyebrow n="03">Homes</Eyebrow>
              <div className="mt-4 text-[clamp(38px,6vw,96px)] font-bold leading-[0.95] tracking-[-0.05em]">{prog > 0.85 ? "Find yours." : "Thousands of homes."}</div>
              <div className="mx-auto mt-4 max-w-[480px] text-[17px] text-white/65">Every listing carries a valid permit and a title checked with the Dubai Land Department. Scroll to fly through them.</div>
            </motion.div>
          </div>
        </div>
      </div>
      <ClipReveal video={clipUrl("jbr")} poster={clipPoster("jbr")} left="Checked" right="Moving" />
    </section>
  );
}

/* --------------------------------------------- Own and earn --------------------------------------------- */

function OwnEarn() {
  return (
    <section id="own" className="relative">
      <ProductFlip steps={[
        { word: "Own", title: "Own a share of a home. From AED 500.", text: "Buy shares in a ready, rented home in Dubai, recorded with the Dubai Land Department. Your share of the rent arrives in your wallet each month." },
        { word: "Earn", title: "Rent paid to you, every month.", text: "The property manager collects the rent, pays the costs and sends each holder their share. You see every dirham on your statement." },
        { word: "Sell", title: "Sell when you choose.", text: "List your shares on the resale market. A licensed liquidity provider quotes both sides, and settlement takes seconds." },
      ]} />
      <Businesses />
    </section>
  );
}

/* ----------------------------------------- Six businesses ----------------------------------------- */

const BIZ: { title: string; text: string; icon: string; clip: ClipKey; facts: string[]; href: string; cta: string }[] = [
  { title: "Property portal", text: "Verified listings with permits and titles checked, reels from agents and developers, chat and calls, viewings and offers.", icon: "house", clip: "p-viewing", facts: ["Permit checked", "Reels with the listing tagged"], href: "app/#/c.explore", cta: "Search homes" },
  { title: "Property Share", text: "Shares in ready, rented homes from AED 500, recorded with the Dubai Land Department, with rent paid out monthly.", icon: "chart-pie", clip: "p-burj", facts: ["From AED 500", "Monthly rent payouts"], href: "app/#/c.invest", cta: "See open offers" },
  { title: "Membership", text: "One card with proofs you verify once and share with partners as answers, plus points, tiers and perks.", icon: "badge-check", clip: "p-handover", facts: ["Verify once", "Partners get answers, not documents"], href: "app/#/c.profile", cta: "See the card" },
  { title: "Funds", text: "Sharia property funds with daily or monthly dealing, for residents and investors abroad.", icon: "layers", clip: "p-apartment", facts: ["Daily or monthly dealing", "Sharia supervised"], href: "app/#/c.invest", cta: "Compare funds" },
  { title: "Markets", text: "A resale market for shares, with a licensed liquidity provider quoting both sides.", icon: "candlestick-chart", clip: "p-waterfront", facts: ["Quotes on both sides", "Settles in seconds"], href: "team/#/o.liquidity", cta: "Open the desk" },
  { title: "Amlak Care", text: "People who answer by chat or call, in English and Arabic, with Amlak AI for quick answers and finance from partner banks when needed.", icon: "headphones", clip: "p-family", facts: ["Chat and calls", "English and Arabic"], href: "app/#/c.chats", cta: "Talk to us" },
];

function Businesses() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-32">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Eyebrow n="05">Six businesses</Eyebrow>
          <SplitText text="Six businesses on one operating system." className="mt-4 max-w-[860px] text-[clamp(34px,5vw,68px)] font-bold leading-[1.02] tracking-[-0.045em]" />
          <p className="mt-5 max-w-[560px] text-[17px] text-white/60">Each one serves its own customers and shares identity, payments, records and partners with the others. Point at a card to see it move.</p>
        </div>
        <a href={`${BASE}demo/`} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-5 text-[14px] font-semibold text-white/85 transition-colors hover:bg-white/[0.06]">Open every view<Icon name="arrow-right" className="size-4" /></a>
      </div>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BIZ.map((b, i) => <BizCard key={b.title} b={b} i={i} />)}
      </div>
    </div>
  );
}

function BizCard({ b, i }: { b: (typeof BIZ)[number]; i: number }) {
  const v = React.useRef<HTMLVideoElement>(null);
  const play = () => { v.current?.play().catch(() => {}); };
  const stop = () => { v.current?.pause(); };
  return (
    <motion.a href={`${BASE}${b.href}`} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, delay: (i % 3) * 0.08, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop} data-cursor="hover"
      className="group relative flex min-h-[380px] flex-col overflow-hidden rounded-[24px] border border-white/10 bg-[#07140e] p-6 outline-none transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-[#DFC42B]/45 focus-visible:border-[#DFC42B]">
      <Video ref={v} clip={b.clip} autoPlay={false} className="absolute inset-0 size-full scale-105 opacity-55 transition-[opacity,transform] duration-700 group-hover:scale-100 group-hover:opacity-80" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(1_12_8/0.25)_0%,rgb(1_12_8/0.55)_45%,#010c08_92%)]" />
      <div className="relative flex items-center justify-between">
        <span className="grid size-11 place-items-center rounded-[14px] bg-[#DFC42B] text-[#062818] shadow-[0_10px_30px_-10px_rgb(223_196_43/0.8)]"><Icon name={b.icon} className="size-[22px]" /></span>
        <span className="text-[12px] font-semibold tabular text-white/45">0{i + 1}</span>
      </div>
      <div className="relative mt-auto">
        <h3 className="text-[26px] font-bold tracking-[-0.03em]">{b.title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-white/70">{b.text}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">{b.facts.map((f) => <span key={f} className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-1 text-[12px] font-medium text-white/85 backdrop-blur"><Icon name="check" className="size-3 text-[#DFC42B]" />{f}</span>)}</div>
        <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#ead567]">{b.cta}<Icon name="arrow-right" className="size-4 transition-transform group-hover:translate-x-1" /></span>
      </div>
    </motion.a>
  );
}

/* ------------------------------------------------ The OS ------------------------------------------------ */

function OsStory() {
  return (
    <section id="os" className="relative">
      <div className="mx-auto max-w-[1400px] px-5 pt-24 md:px-10 md:pt-36">
        <Eyebrow n="06">The operating system</Eyebrow>
        <SplitText text="One console runs every business." className="mt-4 max-w-[900px] text-[clamp(34px,5.4vw,76px)] font-bold leading-[1] tracking-[-0.045em]" />
        <p className="mt-5 max-w-[560px] text-[17px] text-white/60">Each business opens its own console with its revenue, rules and limits. Verification, payments, reports and every connection are shared underneath.</p>
      </div>
      <Flythrough pages={[
        { src: asset("site/console-home.jpg"), label: "Every business, one launcher" },
        { src: asset("site/console-tokenization.jpg"), label: "Tokenization" },
        { src: asset("site/console-markets.jpg"), label: "Markets" },
        { src: asset("site/console-kyc.jpg"), label: "Verification" },
        { src: asset("site/console-payments.jpg"), label: "Payments and treasury" },
        { src: asset("site/console-integrations.jpg"), label: "Integrations" },
      ]} />
    </section>
  );
}

/* ----------------------------------------------- Partners ----------------------------------------------- */

function Partners() {
  const cards = CATALOG.filter((c) => c.status !== "off" && c.logo).slice(0, 22).map((c) => ({ name: c.name.replace(/ \(.*\)/, ""), what: c.does, logo: logo(c.logo), group: c.group === "gov" ? "Government" : c.group === "banks" ? "Bank" : c.group === "payments" ? "Payments" : c.group === "identity" ? "Identity" : c.group === "tokens" ? "Tokenization" : c.group === "funds" ? "Funds" : c.group === "data" ? "Valuation" : c.group === "services" ? "Services" : c.group === "insurance" ? "Takaful" : c.group === "telco" ? "Telco" : "Payroll" }));
  return (
    <section id="partners" className="relative py-24 md:py-36">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <Eyebrow n="07">Connected</Eyebrow>
        <SplitText text="The institutions behind every transaction." className="mt-4 max-w-[900px] text-[clamp(34px,5.4vw,76px)] font-bold leading-[1] tracking-[-0.045em]" />
        <p className="mt-5 max-w-[560px] text-[17px] text-white/60">Registries, banks, payment rails, identity, custody and property services. Drag the ring.</p>
      </div>
      <div className="mt-10"><Cylinder cards={cards} /></div>
      <p className="mx-auto mt-4 max-w-[760px] px-5 text-center text-[12px] text-white/40">Partner names and logos show the institutions the platform is designed to connect to. Connections in this prototype are illustrative.</p>
    </section>
  );
}

/* ----------------------------------------------- Amlak AI ----------------------------------------------- */

function AiSection() {
  return (
    <section id="ai" className="relative py-24 md:py-36">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <Eyebrow n="08">Amlak AI</Eyebrow>
        <SplitText text="Agents do the paperwork while you decide." className="mt-4 max-w-[980px] text-[clamp(34px,5.4vw,76px)] font-bold leading-[1] tracking-[-0.045em]" />
        <p className="mt-5 max-w-[620px] text-[17px] text-white/60">Valuation, verification and finance agents assemble a purchase step by step. Open this page in a second tab and your other cursor joins them.</p>
        <div className="mt-12"><AgenticBuild /></div>
      </div>
    </section>
  );
}

/* ------------------------------------------------ Start ------------------------------------------------ */

function Start() {
  return (
    <section id="start" className="relative">
      <div className="relative h-[90vh] min-h-[620px] overflow-hidden">
        <React.Suspense fallback={null}><Momentum /></React.Suspense>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <div aria-hidden className="absolute left-1/2 top-1/2 h-[420px] w-[min(900px,90vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(1_12_8/0.85),transparent)]" />
          <span className="relative"><Eyebrow n="09">Start</Eyebrow></span>
          <div className="relative mt-4 text-[clamp(44px,8vw,120px)] font-bold leading-[0.92] tracking-[-0.055em]">Make a move.</div>
          <div className="relative mt-4 text-[15px] text-white/60">Open an account in minutes. Click anywhere to scatter the pieces.</div>
          <div className="pointer-events-auto relative mt-9 flex flex-wrap justify-center gap-3">
            <Magnetic href={`${BASE}app/`}>Open the Amlak app<Icon name="arrow-right" className="size-5" /></Magnetic>
            <Magnetic href={`${BASE}team/`} tone="green">Team console</Magnetic>
            <Magnetic href={`${BASE}demo/`} tone="glass">Demo of every view</Magnetic>
          </div>
        </div>
      </div>
      <Footer />
    </section>
  );
}

/* ------------------------------------------------ Footer ------------------------------------------------ */

const FOOT: [string, [string, string][]][] = [
  ["Products", [["The Amlak app", "app/"], ["Search homes", "app/#/c.explore"], ["Property Share", "app/#/c.invest"], ["Reels", "app/#/c.reels"], ["Amlak AI", "app/#/c.assistant"]]],
  ["Platform", [["Team console", "team/"], ["Platform views", "demo/"], ["Integrations", "team/#/o.partners"], ["Markets desk", "team/#/o.liquidity"], ["CRM", "team/#/o.crm"]]],
  ["On this page", [["One account", "#one"], ["Homes", "#homes"], ["Own and earn", "#own"], ["The operating system", "#os"], ["Partners", "#partners"]]],
];

function Footer() {
  const [email, setEmail] = React.useState("");
  const [sent, setSent] = React.useState(false);
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#010805]">
      <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/2 h-[420px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(12_101_58/0.35),transparent)]" />
      <div className="relative mx-auto max-w-[1400px] px-5 pb-10 pt-16 md:px-10 md:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <div className="flex items-center gap-3"><AmlakTile size={40} className="rounded-[10px]" /><span className="text-[22px] font-bold tracking-[-0.03em]">Amlak</span></div>
            <p className="mt-4 max-w-[380px] text-[15px] leading-relaxed text-white/60">Homes, Property Share and membership in one account, run on one operating system.</p>
            <form onSubmit={(e) => { e.preventDefault(); if (/^\S+@\S+\.\S+$/.test(email)) setSent(true); }} className="mt-7 max-w-[420px]">
              <label htmlFor="ft-email" className="text-[13px] font-semibold text-white/80">Market notes, once a month</label>
              {sent ? (
                <div className="mt-2 flex h-12 items-center gap-2 rounded-full bg-[#DFC42B]/10 px-4 text-[14px] text-[#ead567] ring-1 ring-[#DFC42B]/30"><Icon name="circle-check" className="size-4" />Subscribed. The first note arrives next month.</div>
              ) : (
                <div className="mt-2 flex h-12 items-center gap-1 rounded-full bg-white/[0.05] p-1 ps-4 ring-1 ring-white/10 focus-within:ring-[#DFC42B]/50">
                  <input id="ft-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-white/35" />
                  <button type="submit" className="h-10 shrink-0 rounded-full bg-[#DFC42B] px-4 text-[14px] font-semibold text-[#062818]">Subscribe</button>
                </div>
              )}
            </form>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOT.map(([h, links]) => (
              <div key={h}>
                <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/40">{h}</div>
                <ul className="mt-4 space-y-2.5">{links.map(([l, href]) => <li key={l}><a href={href.startsWith("#") ? href : `${BASE}${href}`} className="text-[15px] text-white/75 transition-colors hover:text-white">{l}</a></li>)}</ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 grid gap-4 rounded-[20px] border border-white/[0.08] bg-white/[0.02] p-5 text-[13px] leading-relaxed text-white/50 md:grid-cols-3">
          <div className="flex gap-3"><Icon name="landmark" className="mt-0.5 size-4 shrink-0 text-[#DFC42B]" />Amlak Finance PJSC is a Sharia-compliant finance company in Dubai, listed on the Dubai Financial Market.</div>
          <div className="flex gap-3"><Icon name="info" className="mt-0.5 size-4 shrink-0 text-[#DFC42B]" />This is a working prototype. Partner names show the institutions the platform is designed to connect to; figures and connections are illustrative.</div>
          <div className="flex gap-3"><Icon name="film" className="mt-0.5 size-4 shrink-0 text-[#DFC42B]" />Footage from Pexels contributors, used under the Pexels licence. Photography of Dubai projects from Amlak's project library.</div>
        </div>
        <div className="mt-8 flex flex-col gap-4 border-t border-white/[0.08] pt-6 text-[13px] text-white/45 md:flex-row md:items-center">
          <span>© {new Date().getFullYear()} Amlak Finance PJSC · Dubai, United Arab Emirates</span>
          <a href="https://www.amlakfinance.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">amlakfinance.com<Icon name="external-link" className="size-3.5" /></a>
          <button type="button" onClick={() => (window.__lenis ? window.__lenis.scrollTo(0) : scrollTo({ top: 0, behavior: "smooth" }))} className="inline-flex items-center gap-1 hover:text-white md:ms-auto">Back to top<Icon name="arrow-up" className="size-3.5" /></button>
          <PoweredByDao height={20} />
        </div>
      </div>
    </footer>
  );
}

declare global { interface Window { __lenis?: { scrollTo: (y: number | string, o?: object) => void } } }
