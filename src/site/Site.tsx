import * as React from "react";
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "motion/react";
import Lenis from "lenis";
import { Icon } from "@/ui/icon";
import { cn } from "@/lib/utils";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { CATALOG } from "@/team/integrations";
import { logo } from "@/os/media";
import { Cursor, Eyebrow, Magnetic, SplitText, asset, reduced } from "./kit";
import { ClipReveal, Cylinder, Flythrough, GenieList, LiquidReveal, ProductFlip, useSectionProgress } from "./fx/dom-fx";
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
    <div className="fixed end-5 top-1/2 z-[110] hidden -translate-y-1/2 xl:block">
      <div className="relative flex flex-col gap-3">
        <div className="absolute end-[5px] top-0 h-full w-px bg-white/10"><motion.div className="w-px origin-top bg-[#DFC42B]" style={{ height: "100%", scaleY: h }} /></div>
        {NAV.map(([id, l]) => (
          <a key={id} href={`#${id}`} className="group relative flex items-center justify-end gap-3" data-cursor="hover">
            <span className={cn("text-[12px] font-medium transition-all", at === id ? "text-white opacity-100" : "translate-x-1 text-white/50 opacity-0 group-hover:translate-x-0 group-hover:opacity-100")}>{l}</span>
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
      <LiquidReveal video={asset("video/dubai-hero.mp4")} poster={asset("video/dubai-hero.jpg")} className="absolute inset-0">
        <span />
      </LiquidReveal>
      <motion.div style={{ y, opacity: o }} className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-16 md:px-10 md:pb-20">
        {loaded && <>
          <Eyebrow n="01">Dubai · Abu Dhabi · anywhere</Eyebrow>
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
  const words = ["Search", "Finance", "Buy", "Rent", "Own a share", "Trade"];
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
      <ClipReveal video={asset("video/reel-marina.mp4")} poster={asset("video/reel-marina.jpg")} left="Checked" right="Moving" />
    </section>
  );
}

/* --------------------------------------------- Own and earn --------------------------------------------- */

function OwnEarn() {
  return (
    <section id="own" className="relative">
      <ProductFlip steps={[
        { word: "Own", title: "Own a share of a home. From AED 2,000.", text: "Buy tokens in a rented Dubai home, registered with the Dubai Land Department. Your share of the rent arrives in your wallet each month." },
        { word: "Earn", title: "Rent paid to you, every month.", text: "The property manager collects the rent, pays the costs and sends each holder their share. You see every dirham on your statement." },
        { word: "Trade", title: "Sell when you choose.", text: "List your tokens on the resale market. A licensed liquidity provider quotes both sides, and settlement takes seconds." },
      ]} />
      <div className="mx-auto max-w-[1400px] px-5 py-24 md:px-10 md:py-36">
        <Eyebrow n="05">Six businesses</Eyebrow>
        <SplitText text="Built as businesses, not features." className="mt-4 max-w-[900px] text-[clamp(34px,5.4vw,76px)] font-bold leading-[1] tracking-[-0.045em]" />
        <p className="mt-5 max-w-[560px] text-[17px] text-white/60">Scroll fast and watch the cards bend; stop, and they settle. Each one opens in the demo.</p>
        <div className="mt-14">
          <GenieList items={[
            { title: "Property portal", text: "Verified listings, live chat with agents, viewings and offers.", img: asset("media/marina-cover.webp"), tag: "Portal", href: `${BASE}demo/?role=agent` },
            { title: "Sharia financing", text: "One application, offers from several Islamic banks.", img: asset("media/marina-interior.webp"), tag: "Financing", href: `${BASE}demo/?role=bank` },
            { title: "Tokenization", text: "From title check to minting, offer and register.", img: asset("media/bing-burj.webp"), tag: "Tokenization", href: `${BASE}team/#/o.tokenization` },
            { title: "Funds", text: "Sharia property funds with daily or monthly dealing.", img: asset("media/bing-skyrise.webp"), tag: "Funds", href: `${BASE}demo/?role=fundmgr` },
            { title: "Markets", text: "A resale market with a liquidity provider quoting both sides.", img: asset("media/marina-skyline.webp"), tag: "Markets", href: `${BASE}team/#/o.liquidity` },
            { title: "Amlak Care", text: "People who answer in the app, in English and Arabic.", img: asset("media/tower-abstract.webp"), tag: "Service", href: `${BASE}app/#/c.chats` },
          ]} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------ The OS ------------------------------------------------ */

function OsStory() {
  return (
    <section id="os" className="relative">
      <div className="mx-auto max-w-[1400px] px-5 pt-24 md:px-10 md:pt-36">
        <Eyebrow n="06">The operating system</Eyebrow>
        <SplitText text="One console runs every business." className="mt-4 max-w-[900px] text-[clamp(34px,5.4vw,76px)] font-bold leading-[1] tracking-[-0.045em]" />
        <p className="mt-5 max-w-[560px] text-[17px] text-white/60">Verification, approvals, markets, payments, reports and every connection, for the Amlak team only.</p>
      </div>
      <Flythrough pages={[
        { src: asset("site/console-home.jpg"), label: "Control centre" },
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
          <Eyebrow n="09">Start</Eyebrow>
          <div className="mt-4 text-[clamp(44px,8vw,120px)] font-bold leading-[0.92] tracking-[-0.055em]">Make a move.</div>
          <div className="mt-4 text-[15px] text-white/55">Click anywhere to scatter the pieces.</div>
          <div className="pointer-events-auto mt-9 flex flex-wrap justify-center gap-3">
            <Magnetic href={`${BASE}app/`}>Open the Amlak app<Icon name="arrow-right" className="size-5" /></Magnetic>
            <Magnetic href={`${BASE}team/`} tone="green">Team console</Magnetic>
            <Magnetic href={`${BASE}demo/`} tone="glass">Demo of every view</Magnetic>
          </div>
        </div>
      </div>
      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:px-10">
          <div className="flex items-center gap-3"><AmlakTile size={30} className="rounded-[8px]" /><span className="text-[13px] text-white/50">Amlak Finance PJSC · Dubai · Licensed by the Central Bank of the UAE</span></div>
          <span className="flex-1" />
          <div className="flex gap-5 text-[13px] text-white/60"><a href={`${BASE}app/`}>App</a><a href={`${BASE}team/`}>Team</a><a href={`${BASE}demo/`}>Demo</a></div>
          <PoweredByDao height={20} />
        </div>
      </footer>
    </section>
  );
}
