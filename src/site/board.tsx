/* The app section of the site, set as a brand board: a bento of cards in the metallic finishes, real screenshots of
   the Amlak app inside a realistic phone, the official store badges, the type and colour system, the app icon on a
   home screen and the tile on its construction grid. Screenshots are captured from the working app (public/site/shots).
   Neighbour icons on the home screen are invented and defocused; no other brand's icon is drawn. */
import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import QRCode from "qrcode";
import { Icon } from "@/ui/icon";
import { cn } from "@/lib/utils";
import { AmlakTile } from "@/brand/brand";
import { AppIcon, AppShot, MetalCard, Phone, StoreBadges, type Shot } from "@/brand/metal";
import { clipPoster } from "@/ui/video";
import { Kicker } from "./scenes";
import { SplitText, asset, reduced } from "./kit";

const EASE = [0.2, 0, 0, 1] as const;
const DECEL = [0.05, 0.7, 0.1, 1] as const;

/** A card that rises in as it enters the viewport. */
function Tile({ className, children, i = 0, as = "div" }: { className?: string; children: React.ReactNode; i?: number; as?: "div" | "article" }) {
  const M = as === "article" ? motion.article : motion.div;
  return (
    <M initial={{ opacity: 0, y: 28, scale: 0.98 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, margin: "-8% 0px" }} transition={{ duration: 0.75, delay: 0.06 * i, ease: DECEL }}
      className={cn("relative overflow-hidden rounded-[28px]", className)}>
      {children}
    </M>
  );
}

/** Pointer tilt for the hero phone, eased with a spring. */
function useTilt() {
  const x = useMotionValue(0), y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [7, -7]), { stiffness: 140, damping: 18 });
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-9, 9]), { stiffness: 140, damping: 18 });
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduced() || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5); y.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => { x.set(0); y.set(0); };
  return { rx, ry, onMove, onLeave };
}

/* ------------------------------------------------- Cards ------------------------------------------------- */

function StoryCard() {
  const [k, setK] = React.useState(0);
  React.useEffect(() => { if (reduced()) return; const t = setInterval(() => setK((v) => (v + 1) % 3), 4200); return () => clearInterval(t); }, []);
  const slides = [
    { img: clipPoster("p-couple"), line: "A home you can own, one share at a time." },
    { img: asset("media/marina-interior.webp"), line: "Your share of the rent, paid on the first of the month." },
    { img: asset("media/marina-skyline.webp"), line: "Titles checked with the Dubai Land Department." },
  ];
  return (
    <div className="group absolute inset-0 text-white">
      {slides.map((s, i) => (
        <motion.img key={s.img} src={s.img} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" initial={false} animate={{ opacity: i === k ? 1 : 0, scale: i === k ? 1.06 : 1 }} transition={{ opacity: { duration: 0.8 }, scale: { duration: 5, ease: "linear" } }} />
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.45)_0%,transparent_24%,transparent_48%,rgb(2_20_12/0.92)_100%)]" />
      <div className="absolute inset-x-3 top-3 flex gap-1">
        {slides.map((_, i) => (
          <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
            <motion.span className="block h-full origin-left bg-white" initial={false} animate={{ scaleX: i < k ? 1 : i === k ? 1 : 0 }} transition={i === k ? { duration: 4.2, ease: "linear" } : { duration: 0 }} key={`${i}-${k}`} />
          </span>
        ))}
      </div>
      <div className="absolute inset-x-3 top-6 flex items-center gap-2">
        <AppIcon size={30} />
        <span className="text-[13px] font-semibold">amlak</span>
        <Icon name="badge-check" className="size-4 text-[#7fd3ff]" />
        <span className="text-[12px] text-white/70">2h</span>
        <Icon name="ellipsis" className="ms-auto size-5 text-white/80" />
      </div>
      <div className="absolute inset-x-4 bottom-4">
        <motion.p key={k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: DECEL }} className="text-[24px] font-semibold leading-[1.08] tracking-[-0.02em]">{slides[k].line}</motion.p>
        <div className="mt-4 flex items-center gap-2">
          <span className="flex h-10 flex-1 items-center rounded-full px-4 text-[13px] text-white/75 ring-1 ring-white/45">Send a message</span>
          <Icon name="heart" className="size-6" /><Icon name="send" className="size-6" />
        </div>
      </div>
    </div>
  );
}

function HeroCard() {
  const t = useTilt();
  return (
    <MetalCard finish="dawn" sheen className="absolute inset-0" >
      <div className="absolute inset-0 p-6 md:p-9" onPointerMove={t.onMove} onPointerLeave={t.onLeave}>
        <div className="flex items-center gap-2.5"><AppIcon size={34} /><span className="text-[15px] font-semibold">Amlak</span><span className="rounded-full bg-white/12 px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-white/85 ring-1 ring-white/15">iPhone and Android</span></div>
        <h3 className="mt-6 max-w-[330px] text-[clamp(30px,3.4vw,46px)] font-bold leading-[1.02] tracking-[-0.04em]">Own a share of Dubai, from AED 500.</h3>
        <p className="mt-3 max-w-[300px] text-[15px] leading-relaxed text-white/75">Buy, rent and own shares of ready, rented homes. One account, verified once with UAE Pass.</p>
        <StoreBadges height={42} className="mt-6" />
        <motion.div className="pointer-events-none absolute bottom-[-250px] end-[-24px] sm:bottom-[-150px] sm:end-[-8px] md:end-6" style={{ rotateX: t.rx, rotateY: t.ry, transformPerspective: 1000 }}>
          <motion.div animate={reduced() ? undefined : { y: [0, -8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
            <AppShot shot="home" width={236} finish="gold" alt="The Amlak app home screen with stories, tasks and the wallet" className="rotate-[6deg]" />
          </motion.div>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.6, duration: 0.6, ease: DECEL }}
          className="absolute end-[28px] top-[44%] hidden w-[230px] rounded-[20px] bg-white/85 p-3 text-[#062d1b] shadow-[0_24px_50px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/60 backdrop-blur-xl lg:block">
          <div className="flex items-start gap-2.5">
            <AppIcon size={34} />
            <div className="min-w-0">
              <div className="flex items-center text-[11px] font-semibold uppercase tracking-[0.06em] text-[#062d1b]/55">Amlak<span className="ms-auto normal-case tracking-normal">now</span></div>
              <div className="text-[14px] font-semibold leading-snug">Rent received</div>
              <div className="text-[13px] leading-snug text-[#062d1b]/70">AED 21.33 for your shares in Marina Gate 1.</div>
            </div>
          </div>
        </motion.div>
      </div>
    </MetalCard>
  );
}

function LogoCard() {
  return (
    <div className="absolute inset-0 flex flex-col justify-between bg-[linear-gradient(160deg,#f7f5ee,#ebe7da)] p-6 text-[#062d1b]">
      <div className="flex items-center justify-between text-[12px] font-semibold uppercase tracking-[0.08em] text-[#062d1b]/50"><span>App icon</span><span>Amlak Finance PJSC</span></div>
      <div className="flex items-center gap-4">
        <motion.span whileHover={{ rotate: -6, scale: 1.04 }} transition={{ type: "spring", stiffness: 300, damping: 16 }}><AppIcon size={84} glow /></motion.span>
        <span className="text-[44px] font-semibold leading-none tracking-[-0.045em]">Amlak</span>
      </div>
      <div className="flex items-center gap-2 text-[12.5px] text-[#062d1b]/60"><Icon name="shield-check" className="size-4 text-[#0c653a]" />Listed on the Dubai Financial Market</div>
    </div>
  );
}

function TypeCard() {
  const colours: [string, string][] = [["#0C653A", "Green"], ["#062D1B", "Deep"], ["#DFC42B", "Gold"], ["#D8CC20", "Lime"], ["#F4F6F1", "Canvas"]];
  return (
    <div className="absolute inset-0 grid grid-cols-[1fr_auto] gap-4 bg-white p-6 text-[#062d1b]">
      <div className="flex min-w-0 flex-col justify-between">
        <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#062d1b]/50">Inter · SF Pro</div>
        <div className="flex items-end gap-3"><span className="text-[68px] font-semibold leading-[0.8] tracking-[-0.05em]">Aa</span><span lang="ar" dir="rtl" className="pb-0.5 text-[24px] font-semibold leading-none" style={{ fontFamily: "var(--font-ar)" }}>أملاك</span></div>
        <div className="text-[14px] font-medium tracking-[-0.01em] text-[#062d1b]/70">ABC abc 123<br />AED 4,131.07</div>
      </div>
      <div className="flex h-full gap-1">
        {colours.map(([c, n], i) => (
          <motion.span key={c} title={`${n} ${c}`} initial={{ scaleY: 0.3, opacity: 0 }} whileInView={{ scaleY: 1, opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.15 + i * 0.07, duration: 0.6, ease: DECEL }}
            className="block h-full w-3.5 origin-bottom rounded-full ring-1 ring-black/5" style={{ background: c }} />
        ))}
      </div>
    </div>
  );
}

function AppUiCard() {
  const rows: [string, string, string, string][] = [
    ["Marina Gate 1", "40 shares · rented", "+AED 21.33", "badge-check"],
    ["Sobha Creek Vistas", "Offer open · 74% funded", "AED 500", "chart-pie"],
    ["Alvorada 4", "3D tour · 4 bed villa", "View", "rotate-3d"],
  ];
  return (
    <MetalCard finish="green" sheen className="absolute inset-0">
      <div className="absolute inset-0 p-6">
        <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white/60">Inside the app</div>
        <div className="mt-2 max-w-[260px] text-[24px] font-semibold leading-[1.1] tracking-[-0.025em]">Your homes, shares and rent, together.</div>
        <div className="absolute -bottom-[210px] start-1/2 -translate-x-1/2 sm:start-[58%]">
          <AppShot shot="property" width={260} finish="graphite" alt="A home in the Amlak app with its price, facts and a 3D tour" />
        </div>
        <div className="absolute inset-x-5 bottom-5 space-y-2 sm:end-auto sm:w-[270px]">
          {rows.map(([t, s, v, ic], i) => (
            <motion.div key={t} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.1, duration: 0.6, ease: DECEL }}
              className="flex items-center gap-3 rounded-[18px] bg-white/[0.14] p-2.5 pe-3.5 ring-1 ring-white/20 backdrop-blur-xl">
              <span className="grid size-10 place-items-center rounded-[12px] bg-white/90 text-[#0c653a]"><Icon name={ic} className="size-5" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{t}</span><span className="block truncate text-[12px] text-white/65">{s}</span></span>
              <span className="text-[13px] font-semibold tabular text-[#f3e27a]">{v}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </MetalCard>
  );
}

/* Official app icons of UAE government services, banks and everyday apps an Amlak customer already has, taken from their
   Google Play listings (public/site/apps). Laid out on Apple's home screen grid for a 390 pt wide iPhone: 60 pt icons,
   27 pt side margins, 92 pt column pitch, 12 pt labels and a dock of four. */
const APPS: { k: string; label: string }[][] = [
  [{ k: "uaepass", label: "UAE PASS" }, { k: "dubainow", label: "DubaiNow" }, { k: "dubairest", label: "Dubai REST" }, { k: "rta", label: "RTA Dubai" }],
  [{ k: "dewa", label: "DEWA" }, { k: "amlak", label: "Amlak" }, { k: "icp", label: "UAEICP" }, { k: "salik", label: "Salik" }],
  [{ k: "enbd", label: "ENBD X" }, { k: "dib", label: "DIB alt" }, { k: "adib", label: "ADIB" }, { k: "ei", label: "EI+" }],
];
const DOCK = ["careem", "eand", "du", "mashreq"];

function HomeIcon({ k, size }: { k: string; size: number }) {
  if (k === "amlak") return <AppIcon size={size} />;
  return <img src={asset(`site/apps/${k}.webp`)} alt="" draggable={false} className="block select-none bg-white object-cover" style={{ width: size, height: size, borderRadius: size * 0.2237, boxShadow: "inset 0 0 0 0.5px rgb(0 0 0 / 0.12)" }} />;
}

/** A home screen at true iOS proportions, scaled to whatever phone it sits in. */
export function HomeScreen() {
  const ref = React.useRef<HTMLDivElement>(null);
  const [w, setW] = React.useState(216);
  React.useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const s = w / 390, icon = 60 * s;
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <img src={asset("media/marina-skyline.webp")} alt="" className="absolute inset-0 size-full scale-110 object-cover blur-[2px]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(3_20_13/0.55),rgb(3_20_13/0.25)_40%,rgb(3_20_13/0.6))]" />
      {APPS.map((row, r) => row.map((a, c) => (
        <div key={a.k} className="absolute flex flex-col items-center" style={{ left: (27 + c * 92) * s, top: (78 + r * 104) * s, width: icon }}>
          <HomeIcon k={a.k} size={icon} />
          <span className="mt-[0.3em] w-[160%] truncate text-center font-medium leading-none text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.45)]" style={{ fontSize: 12 * s, letterSpacing: "-0.01em" }}>{a.label}</span>
        </div>
      )))}
      <div className="absolute left-1/2 flex -translate-x-1/2 gap-[0.5em]" style={{ bottom: 124 * s, fontSize: 7 * s }}>{[0, 1, 2].map((i) => <span key={i} className={cn("size-[1em] rounded-full", i === 0 ? "bg-white" : "bg-white/40")} />)}</div>
      <div className="absolute flex items-center justify-around bg-white/20 backdrop-blur-xl" style={{ left: 10 * s, right: 10 * s, bottom: 10 * s, height: 96 * s, borderRadius: 34 * s, paddingInline: 10 * s }}>
        {DOCK.map((k) => <HomeIcon key={k} k={k} size={icon} />)}
      </div>
    </div>
  );
}

function CloseUpCard() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(120%_90%_at_30%_10%,#2a2f2c_0%,#0b0e0d_60%)]">
      <div className="absolute start-[50%] top-[54%] [perspective:1400px]">
        <motion.div initial={{ rotateY: -30, rotateX: 16, rotateZ: -12, scale: 1.35, x: "-50%", y: "-42%" }} whileInView={{ rotateY: -20, rotateX: 12, rotateZ: -10, scale: 1.5 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: EASE }} style={{ transformStyle: "preserve-3d" }}>
          <Phone width={240} finish="natural" dark glare>
            <HomeScreen />
          </Phone>
        </motion.div>
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgb(0_0_0/0.65))]" />
      <div className="absolute inset-x-6 bottom-5 flex items-end justify-between text-white">
        <div><div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white/55">On your home screen</div><div className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">Amlak, one tap away.</div></div>
      </div>
    </div>
  );
}

/** The tile on its construction grid: circles, diagonals and the quarter-width clear space. The tile itself is untouched. */
function PatternCard() {
  return (
    <MetalCard finish="gold" sheen className="absolute inset-0">
      <svg aria-hidden viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <g fill="none" stroke="rgb(255 255 255 / 0.55)" strokeWidth={0.7}>
          {Array.from({ length: 21 }, (_, i) => <line key={`v${i}`} x1={i * 20} x2={i * 20} y1={0} y2={260} opacity={0.35} />)}
          {Array.from({ length: 14 }, (_, i) => <line key={`h${i}`} y1={i * 20} y2={i * 20} x1={0} x2={400} opacity={0.35} />)}
          <rect x={150} y={80} width={100} height={100} strokeDasharray="3 3" />
          <rect x={125} y={55} width={150} height={150} strokeDasharray="1 4" />
          <circle cx={200} cy={130} r={50} /><circle cx={200} cy={130} r={71} /><circle cx={200} cy={130} r={110} opacity={0.6} />
          <line x1={0} y1={-70} x2={400} y2={330} opacity={0.6} /><line x1={400} y1={-70} x2={0} y2={330} opacity={0.6} />
          <line x1={200} y1={0} x2={200} y2={260} /><line x1={0} y1={130} x2={400} y2={130} />
        </g>
      </svg>
      <div className="absolute start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 shadow-[0_20px_40px_-14px_rgb(70_55_0/0.6)]">
        <AmlakTile size={92} />
      </div>
      <div className="absolute inset-x-5 bottom-4 flex justify-between text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#3d3100]/70"><span>Clear space ¼</span><span>Full tile only</span></div>
    </MetalCard>
  );
}

function DownloadCard() {
  const [qr, setQr] = React.useState("");
  React.useEffect(() => {
    const url = new URL(`${import.meta.env.BASE_URL}app/`, window.location.href).toString();
    void QRCode.toDataURL(url, { margin: 1, width: 240, color: { dark: "#062d1b", light: "#ffffff" } }).then(setQr);
  }, []);
  return (
    <div className="absolute inset-0 flex flex-col justify-between bg-[linear-gradient(160deg,#ffffff,#eef3ec)] p-5 text-[#062d1b]">
      <div>
        <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#062d1b]/50">Get the app</div>
        <div className="mt-1 text-[19px] font-semibold leading-tight tracking-[-0.02em]">Scan to open Amlak on your phone.</div>
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-2"><StoreBadges height={34} className="flex-col items-start gap-2" /></div>
        <div className="shrink-0 rounded-[14px] bg-white p-1.5 shadow-[0_10px_30px_-12px_rgb(6_45_27/0.35)] ring-1 ring-black/5">
          {qr ? <img src={qr} alt="QR code that opens the Amlak app" width={92} height={92} className="size-[92px]" /> : <span className="block size-[92px] animate-pulse rounded-[10px] bg-[#eef3ec]" />}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------- Section ------------------------------------------------- */

export function AppBoard() {
  return (
    <section id="app" className="relative scroll-mt-24 px-3 pt-24 md:px-5 md:pt-32">
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-wrap items-end justify-between gap-6 px-2">
          <div>
            <Kicker icon="smartphone">The Amlak app</Kicker>
            <SplitText text="Everything you own in Dubai, in one app." className="mt-4 max-w-[760px] text-[clamp(34px,5vw,68px)] font-bold leading-[1] tracking-[-0.045em]" />
          </div>
          <p className="max-w-[360px] text-[16px] leading-relaxed text-white/60">Search homes, sign with UAE Pass, hold shares and watch rent arrive, on iPhone and Android.</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-6 md:gap-4 lg:grid-cols-12 lg:[grid-auto-rows:220px]">
          <Tile i={1} className="h-[600px] sm:col-span-6 lg:order-2 lg:col-span-6 lg:row-span-2 lg:h-auto"><HeroCard /></Tile>
          <Tile i={0} className="h-[520px] sm:col-span-3 lg:order-1 lg:col-span-3 lg:row-span-2 lg:h-auto"><StoryCard /></Tile>
          <Tile i={2} className="h-[240px] sm:col-span-3 lg:order-3 lg:col-span-3 lg:h-auto"><LogoCard /></Tile>
          <Tile i={3} className="h-[240px] sm:col-span-3 lg:order-4 lg:col-span-3 lg:h-auto"><TypeCard /></Tile>
          <Tile i={4} className="h-[520px] sm:col-span-3 lg:order-5 lg:col-span-4 lg:row-span-2 lg:h-auto"><AppUiCard /></Tile>
          <Tile i={5} className="h-[440px] sm:col-span-6 lg:order-6 lg:col-span-5 lg:row-span-2 lg:h-auto"><CloseUpCard /></Tile>
          <Tile i={6} className="h-[240px] sm:col-span-3 lg:order-7 lg:col-span-3 lg:h-auto"><PatternCard /></Tile>
          <Tile i={7} className="h-[220px] sm:col-span-3 lg:order-8 lg:col-span-3 lg:h-auto"><DownloadCard /></Tile>
        </div>

        {/* A row of real screens, for scale. */}
        <ScreenRow />
      </div>
    </section>
  );
}

function ScreenRow() {
  const screens: [Shot, string][] = [["explore", "Search homes"], ["share", "Property Share"], ["tour", "3D tour"], ["wallet", "Wallet"], ["community", "Community"]];
  return (
    <div className="relative mt-16 overflow-hidden pb-6 md:mt-24">
      <div className="flex snap-x snap-mandatory gap-6 overflow-x-auto px-2 pb-6 [scrollbar-width:none] md:justify-center md:gap-8 md:overflow-visible [&::-webkit-scrollbar]:hidden">
        {screens.map(([s, label], i) => (
          <motion.figure key={s} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: i % 2 ? 26 : 0 }} viewport={{ once: true, margin: "-10% 0px" }} transition={{ duration: 0.8, delay: 0.08 * i, ease: DECEL }} className="shrink-0 snap-center">
            <AppShot shot={s} width={210} finish={i % 2 ? "graphite" : "natural"} alt={`The Amlak app: ${label}`} />
            <figcaption className="mt-4 text-center text-[14px] font-medium text-white/65">{label}</figcaption>
          </motion.figure>
        ))}
      </div>
    </div>
  );
}
