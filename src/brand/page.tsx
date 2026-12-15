/* The Amlak app brand kit, as a living page: every token here is read by the app, the console and the site, so what
   this page shows is what ships. Source of truth: src/styles.css; written rules: docs/BRAND-KIT.md. */
import * as React from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Badge, Button } from "@/ui/kit";
import { Backdrop } from "@/ui/backdrop";
import { AmlakTile, PoweredByDao } from "./brand";
import { DeedStack, FloatCard, MiniListing, PhoneStage, ShareTower } from "@/app/three-d";
import { AppIcon, AppShot, MetalCard, StoreBadges } from "./metal";

const GREEN = ["#f3f9f5", "#e6f2ea", "#d2e8da", "#b8dac5", "#96c6a9", "#6aab85", "#3f8d63", "#1f774b", "#0c653a", "#0a5631", "#0b5e37", "#062d1b"];
const GOLD = ["#fefcf0", "#fcf7da", "#f8edb4", "#f2e188", "#e9d35c", "#dfc42b", "#c7a90f", "#a88e0b", "#8a7409", "#6e5c06", "#574804", "#2e2602"];
const SAGE = ["#fbfcfb", "#f5f8f6", "#eef2ef", "#e6ebe7", "#dde3df", "#d2d9d4", "#c3cbc5", "#a8b1aa", "#7f8981", "#6f7871", "#4e5852", "#04140d"];
const STEP_USE = ["App background", "Subtle fill", "Component", "Hover", "Pressed", "Divider", "Border", "Strong border", "Solid fill", "Solid hover", "Low-contrast text", "High-contrast text"];

const SECTIONS = [["logo", "Logo"], ["colour", "Colour"], ["surfaces", "Surfaces"], ["type", "Type"], ["icons", "Icons"], ["components", "Components"], ["visuals", "3D visuals"], ["marketing", "Marketing"], ["motion", "Motion"], ["voice", "Voice"]] as const;

const copy = (v: string) => { void navigator.clipboard?.writeText(v); toast.success("Copied", { description: v }); };

export function BrandKit() {
  const [active, setActive] = React.useState<string>("logo");
  React.useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-40% 0px -55% 0px" });
    SECTIONS.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      <Backdrop className="fixed" />
      <header className="relative overflow-hidden text-white" style={{ background: "var(--grad-deep)" }}>
        <div className="pointer-events-none absolute -end-40 -top-40 size-[520px] rounded-full opacity-30 blur-3xl" style={{ background: "radial-gradient(closest-side, #dfc42b, transparent)" }} />
        <div className="relative mx-auto max-w-[1180px] px-5 pb-14 pt-10 md:px-8 md:pb-20 md:pt-14">
          <div className="flex items-center gap-3"><AmlakTile size={40} /><span className="text-[15px] font-semibold text-white/80">Amlak brand kit</span><span className="ms-auto whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold">v10 · Dec 2026</span></div>
          <h1 className="mt-10 max-w-[760px] text-[40px] font-bold leading-[1.05] tracking-[-0.035em] md:text-[60px]">One look for the app, the console and the site.</h1>
          <p className="mt-4 max-w-[620px] text-[17px] leading-relaxed text-white/75">Amlak's green and gold, set in lighter shades for a bright, calm product. Every value on this page is the token the product reads, so copying it here gives you exactly what ships.</p>
          <div className="mt-7 flex flex-wrap gap-2">
            {[["Amlak Green", "#0c653a"], ["Amlak Gold", "#dfc42b"], ["Deep Green", "#062d1b"], ["Canvas", "#f5f7f3"]].map(([n, h]) => (
              <button key={n} type="button" onClick={() => copy(h)} className="inline-flex h-10 items-center gap-2 rounded-full bg-white/10 pe-4 ps-1.5 text-[13.5px] font-semibold ring-1 ring-white/15 hover:bg-white/15"><span className="size-7 rounded-full ring-1 ring-white/25" style={{ background: h }} />{n}<span className="font-mono text-[12px] text-white/60">{h}</span></button>
            ))}
          </div>
        </div>
      </header>

      <nav className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bar)] backdrop-blur-xl" aria-label="Sections">
        <div className="mx-auto flex max-w-[1180px] gap-1 overflow-x-auto px-3 py-2 scrollbar-none md:px-6">
          {SECTIONS.map(([id, label]) => <a key={id} href={`#${id}`} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[13.5px] font-semibold leading-9 transition-colors", active === id ? "bg-foreground text-background" : "text-muted hover:text-foreground")}>{label}</a>)}
        </div>
      </nav>

      <main className="relative mx-auto max-w-[1180px] px-5 pb-24 md:px-8">
        <Section id="logo" title="Logo" lead="The full Amlak tile, never recoloured or taken apart. The DAO Proptech Consultants credit sits in every footer and in the app's account screen.">
          <div className="grid gap-4 md:grid-cols-3">
            <Panel className="grid place-items-center bg-surface py-10"><AmlakTile size={96} /><Caption>On light: keep the white keyline</Caption></Panel>
            <Panel className="grid place-items-center py-10 text-white" style={{ background: "var(--grad-deep)" }}><AmlakTile size={96} /><Caption light>On deep green</Caption></Panel>
            <Panel className="grid place-items-center bg-surface py-10">
              <div className="grid place-items-center p-5 outline-dashed outline-1 outline-[var(--border-strong)]"><AmlakTile size={64} /></div>
              <Caption>Clear space of a quarter of the tile on every side. Minimum 24 px on screen.</Caption>
            </Panel>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Panel className="flex flex-wrap items-center gap-5 bg-surface p-6"><span className="inline-flex items-center gap-2.5"><AmlakTile size={34} /><span className="text-[18px] font-bold tracking-[-0.02em]">Amlak</span></span><span className="h-8 w-px bg-[var(--border)]" /><PoweredByDao tone="dark" height={28} /><Caption className="w-full">Footer lockup: Amlak first, the credit after a hairline</Caption></Panel>
            <Panel className="space-y-2.5 bg-surface p-6 text-[14px]">
              {[["check", "Use the tile at its own proportions, with its keyline."], ["check", "Pair it with Inter or the Apple system font, never a display face."], ["x", "No recolouring, outlines, shadows or rotation."], ["x", "No tile on busy photos without a deep-green scrim."]].map(([i, t]) => <div key={t} className="flex gap-2.5"><span className={cn("grid size-5 shrink-0 place-items-center rounded-full", i === "check" ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}><Icon name={i} className="size-3" /></span>{t}</div>)}
            </Panel>
          </div>
        </Section>

        <Section id="colour" title="Colour" lead="Two brand hues in 12 steps each, on sage neutrals. Step 9 is the brand colour; steps 11 and 12 are for text. Text on gold is always deep green. Tap any swatch to copy it.">
          <Scale name="Green" token="--green" values={GREEN} />
          <Scale name="Gold" token="--gold" values={GOLD} dark={[0, 1, 2, 3, 4, 5, 6]} />
          <Scale name="Sage" token="--gray" values={SAGE} />
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[["Success", "--success", "#0f8a5c", "Money in, checks passed"], ["Warning", "--warning", "#a8670c", "Needs attention soon"], ["Danger", "--danger", "#cc3333", "Errors, irreversible actions"], ["Info", "--info", "#1f6f8b", "Neutral news"]].map(([n, t, h, use]) => (
              <button key={n} type="button" onClick={() => copy(h)} className="rounded-[18px] bg-surface p-3 text-start hairline hover:shadow-2"><span className="block h-14 rounded-[12px]" style={{ background: h }} /><span className="mt-2.5 block text-[14px] font-semibold">{n}</span><span className="block font-mono text-[12px] text-muted">{t} · {h}</span><span className="mt-1 block text-[12.5px] text-muted">{use}</span></button>
            ))}
          </div>
          <h3 className="mt-10 text-[18px] font-semibold">Gradients</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-4">
            {[["Dawn", "--grad-dawn", "Hero cards, the welcome"], ["Deep", "--grad-deep", "Money card, headers, membership"], ["Gold light", "--grad-gold", "Highlights, your shares"], ["Canvas", "--grad-canvas", "App background, over #f5f7f3"]].map(([n, v, use]) => (
              <button key={n} type="button" onClick={() => copy(`var(${v})`)} className="rounded-[18px] bg-surface p-3 text-start hairline hover:shadow-2"><span className="block h-24 rounded-[12px] ring-1 ring-black/5" style={{ background: n === "Canvas" ? `var(${v}), #f5f7f3` : `var(${v})` }} /><span className="mt-2.5 block text-[14px] font-semibold">{n}</span><span className="block font-mono text-[12px] text-muted">{v}</span><span className="mt-1 block text-[12.5px] text-muted">{use}</span></button>
            ))}
          </div>
        </Section>

        <Section id="surfaces" title="Surfaces and depth" lead="Depth comes from surface tiers first, then from soft green-tinted shadows. Three shadows cover everything.">
          <div className="grid gap-4 rounded-[24px] p-6 md:grid-cols-4" style={{ background: "var(--grad-canvas), var(--background)" }}>
            {[["Background", "bg-background", "--background #f5f7f3", ""], ["Surface", "bg-surface", "--surface #ffffff", "shadow-1"], ["Raised", "bg-surface", "--shadow-2", "shadow-2"], ["Overlay", "bg-surface", "--shadow-3, sheets and menus", "shadow-3"]].map(([n, bg, t, sh]) => (
              <div key={n} className={cn("rounded-[18px] p-4 hairline", bg, sh)}><div className="text-[14px] font-semibold">{n}</div><div className="mt-8 font-mono text-[11.5px] text-muted">{t}</div></div>
            ))}
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-5">
            {[["Controls", "12 px"], ["Cards", "18 px"], ["Sheets", "24 px"], ["Phone frame", "44 px"], ["Pills", "full"]].map(([n, r]) => <div key={n} className="flex items-center gap-3 rounded-[18px] bg-surface p-3 hairline"><span className="size-10 border-2 border-brand bg-brand-soft" style={{ borderRadius: r === "full" ? 999 : Number(r.split(" ")[0]) / 1.6 }} /><span><span className="block text-[14px] font-semibold">{n}</span><span className="block text-[12.5px] text-muted">radius {r}</span></span></div>)}
          </div>
        </Section>

        <Section id="type" title="Type" lead="The Apple system font on Apple devices and Inter everywhere else, so the app feels native. Noto Kufi Arabic for Arabic. Figures are tabular wherever they line up.">
          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-[20px] bg-surface hairline">
            {[["Display", "44 / 48 · bold · -0.035em", "text-[44px] font-bold leading-[1.1] tracking-[-0.035em]", "Own a share of Dubai"], ["Title", "29 / 32 · bold · -0.03em", "text-[29px] font-bold leading-[1.1] tracking-[-0.03em]", "Homes you can trust"], ["Heading", "20 / 26 · bold · -0.02em", "text-[20px] font-bold tracking-[-0.02em]", "Needs you"], ["Body large", "17 / 26", "text-[17px] leading-relaxed", "Your part of the rent arrives every month."], ["Body", "15 / 22", "text-[15px]", "Title checked with the Dubai Land Department."], ["Label", "13 / 18 · semibold", "text-[13px] font-semibold", "Checked 2 days ago"], ["Figure", "30 · bold · tabular", "text-[30px] font-bold tabular tracking-[-0.03em]", "AED 28,844.00"]].map(([n, spec, cls, sample]) => (
              <div key={n} className="grid items-center gap-2 px-5 py-4 md:grid-cols-[180px_1fr]"><div><div className="text-[13px] font-semibold">{n}</div><div className="font-mono text-[11.5px] text-muted">{spec}</div></div><div className={cn("min-w-0 truncate", cls)}>{sample}</div></div>
            ))}
            <div className="grid items-center gap-2 px-5 py-4 md:grid-cols-[180px_1fr]"><div><div className="text-[13px] font-semibold">Arabic</div><div className="font-mono text-[11.5px] text-muted">Noto Kufi Arabic</div></div><div dir="rtl" className="font-ar text-[26px] font-bold">امتلك حصة في دبي من ٥٠٠ درهم</div></div>
          </div>
        </Section>

        <Section id="icons" title="Icons" lead="Lucide line icons on a 24 px grid, 2 px stroke in controls and 1.75 at feature size. Icons sit in soft tiles that carry their meaning by colour.">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-10">
            {["home", "search", "building-2", "coins", "wallet", "pie-chart", "shield-check", "badge-check", "scan-face", "landmark", "key-round", "file-check", "message-circle", "bell", "sparkles", "trending-up", "calendar", "map-pin", "users", "settings"].map((i) => <button key={i} type="button" onClick={() => copy(i)} className="grid aspect-square place-items-center rounded-[14px] bg-surface hairline hover:shadow-2" title={i}><Icon name={i} className="size-6" /></button>)}
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            {[["brand", "home", "bg-brand-soft text-brand-ink"], ["gold", "coins", "bg-gold-soft text-gold-ink"], ["info", "scan-face", "bg-info-soft text-info"], ["success", "check", "bg-success-soft text-success"], ["warning", "clock", "bg-warning-soft text-warning"], ["danger", "triangle-alert", "bg-danger-soft text-danger"]].map(([n, i, c]) => <span key={n} className="inline-flex items-center gap-2 rounded-full bg-surface py-1.5 pe-3 ps-1.5 text-[13px] font-semibold hairline"><span className={cn("grid size-8 place-items-center rounded-[10px]", c)}><Icon name={i} className="size-4" /></span>{n}</span>)}
          </div>
        </Section>

        <Section id="components" title="Components" lead="One primary action per screen. Buttons say what happens. Every control has hover, pressed, focus, disabled and loading states.">
          <div className="grid gap-4 md:grid-cols-2">
            <Panel className="space-y-4 bg-surface p-6">
              <div className="flex flex-wrap gap-2"><Button>Make an offer</Button><Button variant="secondary">Viewing</Button><Button variant="outline">Details</Button><Button variant="ghost">Skip</Button></div>
              <div className="flex flex-wrap gap-2"><Button variant="gold">See open offers</Button><Button variant="dark">Continue</Button><Button variant="danger">Decline</Button><Button loading>Saving</Button><Button disabled>Unavailable</Button></div>
              <div className="flex flex-wrap gap-2"><Badge tone="brand" icon="badge-check">Checked 2 days ago</Badge><Badge tone="gold">Shares from AED 500</Badge><Badge tone="success" dot>Live</Badge><Badge tone="warning">Waiting</Badge><Badge tone="danger">Possible match</Badge></div>
              <div className="flex flex-wrap gap-2"><span className="inline-flex h-6 items-center gap-1 rounded-full bg-success-soft px-2 text-[11.5px] font-semibold text-success"><Icon name="sparkles" className="size-3" weight="fill" />Routine: approve</span><span className="inline-flex h-6 items-center gap-1 rounded-full bg-danger-soft px-2 text-[11.5px] font-semibold text-danger"><Icon name="sparkles" className="size-3" weight="fill" />Call back first</span><Caption className="w-full !mt-1 !text-start">Amlak AI chips: a sparkle, a verdict, and reasons one tap away</Caption></div>
            </Panel>
            <Panel className="space-y-3 bg-surface p-6">
              <label className="block"><span className="mb-1.5 block text-[13px] font-semibold">Amount</span><input defaultValue="AED 5,000" className="h-12 w-full rounded-[12px] bg-surface-2 px-3.5 text-[16px] font-semibold tabular outline-none hairline focus:ring-2 focus:ring-[var(--ring)]" /></label>
              <div className="flex items-center gap-3 rounded-[16px] bg-surface-2 p-3 hairline"><span className="grid size-10 place-items-center rounded-[12px] bg-brand-soft text-brand-ink"><Icon name="shield-check" className="size-5" /></span><span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">Info row</span><span className="block text-[13px] text-muted">Icon tile, one line of title, one of detail.</span></span><Icon name="chevron-right" className="size-4 text-subtle" /></div>
              <div className="rounded-[20px] p-4 text-white" style={{ background: "var(--grad-deep)" }}><div className="text-[13px] text-white/70">Your money in Amlak</div><div className="mt-1 text-[28px] font-bold tabular tracking-[-0.03em]">AED 28,844.00</div><div className="mt-3 flex gap-2"><span className="grid size-10 place-items-center rounded-full bg-amlak-gold text-[#1d1700]"><Icon name="plus" className="size-5" /></span><span className="grid size-10 place-items-center rounded-full bg-white/10"><Icon name="pie-chart" className="size-5" /></span></div></div>
            </Panel>
          </div>
        </Section>

        <Section id="visuals" title="3D visuals" lead="Explainers use three drawn 3D scenes in brand colours, sharp at any size and still under reduced motion: a home made of 100 shares, the app in a phone, and the records behind a share.">
          <div className="grid gap-4 md:grid-cols-3">
            <Panel className="grid place-items-center overflow-hidden py-6" style={{ background: "var(--grad-canvas), var(--background)" }}><ShareTower unit={18} /><Caption>Property Share: 100 blocks, yours in gold</Caption></Panel>
            <Panel className="grid place-items-center overflow-hidden py-2" style={{ background: "var(--grad-canvas), var(--background)" }}><div className="origin-center scale-[0.85]"><PhoneStage floats={[<FloatCard key="a" icon="badge-check" title="Title checked" sub="2 days ago" />]}><MiniListing /></PhoneStage></div><Caption>The app, with what it checked</Caption></Panel>
            <Panel className="grid place-items-center overflow-hidden py-2 text-white" style={{ background: "var(--grad-deep)" }}><div className="origin-center scale-[0.85]"><DeedStack /></div><Caption light>Title, register and custody</Caption></Panel>
          </div>
        </Section>

        <Section id="marketing" title="Marketing finishes" lead="For the site, store pages and social posts: green and gold as metal, the app icon, real screenshots in a realistic phone, and the official store badges. Product screens stay flat; metal is for marketing.">
          <div className="grid gap-3 md:grid-cols-5">
            {([["dawn", "Dawn", "Hero cards"], ["green", "Green", "Feature cards"], ["gold", "Gold", "Brand moments"], ["deep", "Deep", "Night scenes"], ["canvas", "Canvas", "Light cards"]] as const).map(([f, n, use]) => (
              <button key={f} type="button" onClick={() => copy(`var(--metal-${f})`)} className="text-start">
                <MetalCard finish={f} sheen className="h-32 rounded-[20px]"><span className="absolute bottom-3 start-3 text-[13px] font-semibold">{n}</span></MetalCard>
                <span className="mt-1.5 block font-mono text-[11.5px] text-muted">--metal-{f}</span><span className="block text-[12.5px] text-muted">{use}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Panel className="flex flex-col items-center justify-center gap-4 bg-surface p-6">
              <div className="flex items-end gap-4">{[96, 60, 40, 29].map((n) => <AppIcon key={n} size={n} />)}</div>
              <Caption className="mt-0">App icon: the full tile in a continuous-corner mask at 22.37% of the side. Never recoloured, never on a busy photo without its card.</Caption>
            </Panel>
            <Panel className="grid place-items-center overflow-hidden bg-[linear-gradient(160deg,#eef3ec,#dfe7dd)] pt-6">
              <div className="h-[300px] overflow-hidden"><AppShot shot="home" width={200} finish="natural" alt="The Amlak app home screen in a phone" /></div>
            </Panel>
            <Panel className="flex flex-col justify-center gap-4 bg-surface p-6">
              <StoreBadges height={42} />
              <p className="text-[13.5px] leading-relaxed text-muted">The official Apple and Google badges, unmodified, at the same height, black, with clear space of at least a quarter of their height. Use them only where the app is listed in that store; until then the prototype links them to the web app.</p>
            </Panel>
          </div>
          <Panel className="mt-4 grid gap-3 bg-surface p-6 text-[14.5px] md:grid-cols-2">
            {["Openings: the brand reveal on the site and the app (grid, ring, the tile turning in metal, home screen, browser tab, lockup), and the loading story on the platform views and the team console (automations, console, Amlak AI, finished tasks).", "Both run once per session, skip on tap, Escape or Enter, and fall back to a still lockup under reduced motion.", "Phones show real screenshots of the app, captured from the working build, under an iOS status bar.", "Neighbour icons on a home screen are invented and defocused. No other company's icon, character or mark is drawn."].map((t) => <div key={t} className="flex gap-2.5"><Icon name="check" className="mt-0.5 size-4 shrink-0 text-brand-ink" />{t}</div>)}
          </Panel>
        </Section>

        <Section id="motion" title="Motion" lead="Movement explains what changed and never makes anyone wait. Animate transform and opacity only.">
          <div className="grid gap-3 md:grid-cols-4">
            {[["Press", "150 ms", "--ease-standard"], ["Enter", "250 ms", "--ease-decel"], ["Panels and sheets", "400 ms", "spring 380 / 38"], ["Leave", "200 ms", "--ease-accel"]].map(([n, d, e]) => <MotionDemo key={n} name={n} dur={d} ease={e} />)}
          </div>
        </Section>

        <Section id="voice" title="Voice" lead="Plain, calm and exact. The product explains, then lets the person decide.">
          <div className="grid gap-4 md:grid-cols-2">
            <Panel className="space-y-2.5 bg-surface p-6 text-[14.5px]">
              {["Complete sentences in plain English and Arabic.", "Buttons say what happens, such as “Sell for AED 4,131.07”.", "Name risks next to the action: values can go down as well as up.", "Scenarios are Conservative, Base and Target.", "Home finance comes from partner banks; Amlak compares offers and runs the paperwork.", "Shares never imply residency or a visa."].map((t) => <div key={t} className="flex gap-2.5"><Icon name="check" className="mt-0.5 size-4 shrink-0 text-brand-ink" />{t}</div>)}
            </Panel>
            <Panel className="space-y-2.5 bg-surface p-6 text-[14.5px]">
              {["No dashes as punctuation; use commas, colons or a new sentence.", "No hype words: seamless, robust, revolutionary, unlock.", "No trading language for resale: no order book, bids or asks.", "No legal opinions, and no figures that are not checked.", "No emoji as icons."].map((t) => <div key={t} className="flex gap-2.5"><Icon name="x" className="mt-0.5 size-4 shrink-0 text-danger" />{t}</div>)}
            </Panel>
          </div>
        </Section>
      </main>

      <footer className="relative border-t border-[var(--border)] bg-surface">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-5 px-5 py-8 md:px-8"><span className="inline-flex items-center gap-2.5"><AmlakTile size={30} /><span className="text-[15px] font-bold">Amlak</span></span><span className="h-7 w-px bg-[var(--border)]" /><PoweredByDao tone="dark" height={26} /><span className="ms-auto text-[12.5px] text-muted">Tokens live in src/styles.css; rules in docs/BRAND-KIT.md.</span></div>
      </footer>
    </div>
  );
}

function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 pt-16">
      <h2 className="text-[30px] font-bold tracking-[-0.03em] md:text-[36px]">{title}</h2>
      <p className="mt-2 max-w-[680px] text-[16px] leading-relaxed text-muted">{lead}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}
function Panel({ className, style, children }: { className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return <div className={cn("relative rounded-[22px] hairline", className)} style={style}>{children}</div>;
}
function Caption({ children, light, className }: { children: React.ReactNode; light?: boolean; className?: string }) {
  return <div className={cn("mt-4 text-center text-[12.5px] font-medium", light ? "text-white/65" : "text-muted", className)}>{children}</div>;
}
function Scale({ name, token, values, dark = [0, 1, 2, 3, 4] }: { name: string; token: string; values: string[]; dark?: number[] }) {
  return (
    <div className="mt-5">
      <div className="mb-2 flex items-baseline gap-2"><span className="text-[15px] font-semibold">{name}</span><span className="font-mono text-[12px] text-muted">{token}-1 to {token}-12</span></div>
      <div className="grid grid-cols-6 gap-1.5 md:grid-cols-12">
        {values.map((h, i) => (
          <button key={h} type="button" onClick={() => copy(h)} title={`${token}-${i + 1} · ${STEP_USE[i]}`} className="group text-start">
            <span className={cn("grid h-16 place-items-end rounded-[12px] p-1.5 ring-1 ring-black/5 transition-transform group-hover:-translate-y-0.5", (i === 8 && name === "Green") || (i === 5 && name === "Gold") ? "ring-2 ring-offset-2 ring-offset-background ring-foreground/60" : "")} style={{ background: h }}>
              <span className={cn("text-[10.5px] font-semibold", dark.includes(i) ? "text-[#062d1b]" : "text-white")}>{i + 1}</span>
            </span>
            <span className="mt-1 block truncate font-mono text-[10.5px] text-muted">{h}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
function MotionDemo({ name, dur, ease }: { name: string; dur: string; ease: string }) {
  const [on, setOn] = React.useState(false);
  const ms = parseInt(dur, 10) || 400;
  return (
    <button type="button" onClick={() => setOn((x) => !x)} className="rounded-[18px] bg-surface p-4 text-start hairline hover:shadow-2">
      <span className="relative block h-12 rounded-[12px] bg-surface-3"><span className="absolute top-1.5 size-9 rounded-[10px] bg-brand shadow-2" style={{ insetInlineStart: on ? "calc(100% - 42px)" : 6, transition: `inset-inline-start ${ms}ms ${ease.startsWith("--") ? `var(${ease})` : "cubic-bezier(0.2, 0, 0, 1)"}` }} /></span>
      <span className="mt-2.5 block text-[14px] font-semibold">{name}</span>
      <span className="block font-mono text-[12px] text-muted">{dur} · {ease}</span>
    </button>
  );
}
