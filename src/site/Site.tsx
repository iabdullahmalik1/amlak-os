import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import Lenis from "lenis";
import { Icon } from "@/ui/icon";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { CATALOG } from "@/team/integrations";
import { logo } from "@/os/media";
import { Cursor, SplitText, asset, reduced } from "./kit";
import { Checked, Header, Hero, Homes, Journey, Kicker, Start, Ventures } from "./scenes";
import { Cylinder, Flythrough, ProductFlip } from "./fx/dom-fx";
import { AgenticBuild } from "./fx/agents";

/* The public Amlak site. One story in ten scenes: the city, the journey, homes, the checks, Property Share,
   the six ventures, the platform, partners, Amlak AI and the start. Scenes live in ./scenes. */


const BASE = import.meta.env.BASE_URL;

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
      <Header />
      <Hero loaded={loaded} />
      <Journey />
      <Homes />
      <Checked />
      <OwnEarn />
      <Ventures />
      <OsStory />
      <Partners />
      <AiSection />
      <section id="start" className="relative pt-10">
        <Start />
        <Footer />
      </section>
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

/* --------------------------------------------- Own and earn --------------------------------------------- */

function OwnEarn() {
  return (
    <section id="own" className="relative">
      <ProductFlip steps={[
        { word: "Own", title: "Own a share of a home. From AED 500.", text: "Buy shares in a ready, rented home in Dubai, recorded with the Dubai Land Department. Your share of the rent arrives in your wallet each month." },
        { word: "Earn", title: "Rent paid to you, every month.", text: "The property manager collects the rent, pays the costs and sends each holder their share. You see every dirham on your statement." },
        { word: "Sell", title: "Sell when you choose.", text: "List your shares on the resale market. A licensed liquidity provider quotes both sides, and settlement takes seconds." },
      ]} />
    </section>
  );
}

/* ------------------------------------------------ The OS ------------------------------------------------ */

function OsStory() {
  return (
    <section id="os" className="relative">
      <div className="mx-auto max-w-[1400px] px-5 pt-24 md:px-10 md:pt-36">
        <Kicker icon="blocks">The operating system</Kicker>
        <SplitText text="One console runs every venture." className="mt-4 max-w-[900px] text-[clamp(34px,5.4vw,76px)] font-bold leading-[1] tracking-[-0.045em]" />
        <p className="mt-5 max-w-[560px] text-[17px] text-white/60">Each venture opens its own console with its revenue, rules and limits. Verification, payments, reports and every connection are shared underneath.</p>
      </div>
      <Flythrough pages={[
        { src: asset("site/console-home.jpg"), label: "Every venture, one launcher" },
        { src: asset("site/console-tokenization.jpg"), label: "Tokenization Platform" },
        { src: asset("site/console-markets.jpg"), label: "Strategic Capital" },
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
        <Kicker icon="cable">Connected</Kicker>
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
        <Kicker icon="sparkles">Amlak AI</Kicker>
        <SplitText text="Agents do the paperwork while you decide." className="mt-4 max-w-[980px] text-[clamp(34px,5.4vw,76px)] font-bold leading-[1] tracking-[-0.045em]" />
        <p className="mt-5 max-w-[620px] text-[17px] text-white/60">Valuation, verification and finance agents assemble a purchase step by step. Open this page in a second tab and your other cursor joins them.</p>
        <div className="mt-12"><AgenticBuild /></div>
      </div>
    </section>
  );
}

/* ------------------------------------------------ Footer ------------------------------------------------ */

const FOOT: [string, [string, string][]][] = [
  ["The app", [["Open the app", "app/"], ["Search homes", "app/#/discover"], ["Property Share", "app/#/discover?purpose=shares"], ["Reels", "app/#/reels"], ["Amlak AI", "app/#/assistant"], ["Brand kit", "brand/"]]],
  ["Ventures", [["Amlak OS", "team/#/os"], ["Property Portal", "team/#/portal"], ["Tokenization Platform", "team/#/tokenization"], ["Investment Products", "team/#/investment-products"], ["Strategic Capital", "team/#/strategic-capital"]]],
  ["On this page", [["How it works", "#journey"], ["Homes", "#homes"], ["Property Share", "#own"], ["Ventures", "#ventures"], ["Partners", "#partners"]]],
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
            <p className="mt-4 max-w-[380px] text-[15px] leading-relaxed text-white/60">Homes, Property Share and Property Vaults in one verified account, run on one operating system.</p>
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
          <PoweredByDao height={34} />
        </div>
      </div>
    </footer>
  );
}

declare global { interface Window { __lenis?: { scrollTo: (y: number | string, o?: object) => void } } }
