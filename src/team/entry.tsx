import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { roleByKey, TEAM_NAV, type NavItem } from "@/os/roles";
import { useRoute, go } from "@/lib/router";
import { useAuth, writeSession, clearSession, readSession } from "@/lib/otp";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { LivingBackground, OpeningScreen } from "@/brand/start";
import { EmailCodeFlow } from "@/auth/auth";
import { Notifications, SearchPalette, useBadge, useCommandK } from "@/shell/common";
import { SCREENS } from "@/screens";
import { AiBrief, Copilot, useCopilotKey } from "./copilot";

/* The Amlak team console: its own address, its own sign-in, and nothing a customer or partner sees. */

function useTheme() {
  const theme = useOS((s) => s.theme);
  React.useEffect(() => {
    const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  }, [theme]);
}

export function TeamConsole() {
  useTheme();
  const auth = useAuth("team");
  const person = useOS((s) => (auth?.personId ? s.people.find((p) => p.id === auth.personId) : undefined));
  const [opening, setOpening] = React.useState(() => !sessionStorage.getItem("amlak-team.opened"));
  React.useEffect(() => {
    if (auth?.personId) useOS.setState({ role: "osadmin", as: auth.personId });
  }, [auth?.personId]);
  // Sessions end after eight hours, checked once a minute.
  React.useEffect(() => { const t = setInterval(() => { if (auth && !readSession("team")) clearSession("team"); }, 60000); return () => clearInterval(t); }, [auth]);
  return (
    <>
      {auth?.personId && person ? <TeamShell /> : <TeamSignIn />}
      <AnimatePresence>{opening && <OpeningScreen key="o" title="Amlak team" onDone={() => { sessionStorage.setItem("amlak-team.opened", "1"); setOpening(false); }} />}</AnimatePresence>
    </>
  );
}

function TeamSignIn() {
  const addStaff = useOS((s) => s.addStaff);
  const onVerified = (email: string) => {
    const p = addStaff(email);
    writeSession("team", { email, personId: p.id, name: p.name });
    go("o.home");
  };
  return (
    <div className="dark fixed inset-0 overflow-y-auto bg-[#020d0a] text-white">
      <video src={`${import.meta.env.BASE_URL}video/dubai-hero.mp4`} autoPlay muted loop playsInline className="absolute inset-0 size-full object-cover opacity-25 [filter:saturate(0.6)]" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,#020d0a_30%,rgb(2_13_10/0.6))]" />
      <LivingBackground className="opacity-70" density={60} />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgb(12_101_58/0.35),transparent_60%)]" />
      <div className="relative mx-auto grid min-h-full max-w-[1100px] items-center gap-12 px-6 py-12 lg:grid-cols-[1fr_440px]">
        <div>
          <div className="flex items-center gap-3"><AmlakTile size={44} className="rounded-[12px]" /><span className="text-[20px] font-semibold tracking-[-0.02em]">Amlak team console</span></div>
          <h1 className="mt-10 max-w-[560px] text-[44px] font-bold leading-[1.05] tracking-[-0.035em] md:text-[56px]">Run every Amlak business from one place.</h1>
          <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed text-white/65">Portal, financing, tokenization, funds and markets, with verification, Amlak Care, payments, reports and every connection behind them.</p>
          <div className="mt-8 grid max-w-[520px] grid-cols-2 gap-3 text-[14px]">
            {[["shield-check", "Email code sign-in, eight hour sessions"], ["key-round", "Maker and checker on every money movement"], ["history", "Every action logged with who and when"], ["globe", "Hosted in the UAE"]].map(([i, l]) => <div key={l} className="flex items-center gap-2.5 text-white/75"><Icon name={i} className="size-[18px] shrink-0 text-[#4fd18e]" />{l}</div>)}
          </div>
        </div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15, ease: [0.2, 0, 0, 1] }} className="rounded-[28px] border border-white/[0.08] bg-[#0b1512]/85 p-7 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.7)] backdrop-blur-2xl">
          <div className="text-[24px] font-bold tracking-[-0.02em]">Sign in</div>
          <div className="mb-6 mt-1 text-[14px] text-white/60">Use your Amlak or DAO Proptech email. We'll send you a six-digit code.</div>
          <EmailCodeFlow mode="team" tone="team" onVerified={onVerified} />
          <div className="mt-6 border-t border-white/[0.08] pt-5 text-[12px] leading-relaxed text-white/45">For Amlak staff and the platform team only. Customers use the <a href={`${import.meta.env.BASE_URL}app/`} className="font-semibold text-white/70 underline-offset-2 hover:underline">Amlak app</a>.</div>
        </motion.div>
        <div className="flex items-center justify-between text-[12px] text-white/45 lg:col-span-2"><span>Amlak Finance PJSC · Dubai</span><PoweredByDao height={20} /></div>
      </div>
    </div>
  );
}

function ScreenSkeleton() {
  return (
    <div aria-busy className="space-y-4">
      <div className="h-11 w-64 animate-pulse rounded-[12px] bg-surface-3" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-[92px] animate-pulse rounded-[16px] bg-surface-3" />)}</div>
      <div className="h-72 animate-pulse rounded-[18px] bg-surface-3" />
    </div>
  );
}

function TeamShell() {
  const route = useRoute();
  const [menu, setMenu] = React.useState(false);
  const [search, setSearch] = React.useState(false);
  const [ai, setAi] = React.useState(false);
  useCommandK(() => setSearch(true));
  useCopilotKey(React.useCallback(() => setAi(true), []));
  const ok = !!SCREENS[route.screen] && (TEAM_NAV.some((n) => n.id === route.screen) || route.screen === "case" || route.screen === "property");
  React.useEffect(() => { if (!ok) go("o.home"); }, [ok]);
  React.useEffect(() => setMenu(false), [route.screen]);
  const Screen = ok ? SCREENS[route.screen] : SCREENS["o.home"];
  return (
    <div className="flex h-dvh bg-background text-foreground">
      <aside className="hidden w-[264px] shrink-0 border-e border-[var(--border)] bg-surface-2 lg:flex lg:flex-col"><Rail /></aside>
      <AnimatePresence>
        {menu && (
          <>
            <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMenu(false)} />
            <motion.aside key="r" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 420, damping: 40 }} className="fixed inset-y-0 start-0 z-50 flex w-[284px] flex-col bg-surface-2 shadow-3 lg:hidden"><Rail /></motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setMenu(true)} onSearch={() => setSearch(true)} onAi={() => setAi(true)} />
        <main className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          <div className="mx-auto max-w-[1520px] px-4 py-6 md:px-8 md:py-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={`${route.screen}:${route.param ?? ""}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
                {route.screen === "o.home" && <AiBrief onAsk={() => setAi(true)} />}
                <React.Suspense fallback={<ScreenSkeleton />}>{Screen ? <Screen param={route.param} query={route.query} /> : null}</React.Suspense>
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
      <SearchPalette open={search} onOpenChange={setSearch} />
      <Copilot open={ai} onClose={() => setAi(false)} />
      <div id="frame-portal" />
    </div>
  );
}

function Rail() {
  const route = useRoute();
  const groups = TEAM_NAV.reduce<[string, NavItem[]][]>((a, n) => {
    const sec = n.section ?? "Overview";
    const g = a.find((x) => x[0] === sec);
    if (g) g[1].push(n); else a.push([sec, [n]]);
    return a;
  }, []);
  return (
    <>
      <div className="flex h-16 shrink-0 items-center gap-2.5 px-5"><AmlakTile size={32} className="rounded-[9px]" /><span className="text-[16px] font-semibold tracking-[-0.02em]">Amlak <span className="text-muted">Team</span></span></div>
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 scrollbar-none">
        {groups.map(([sec, items]) => (
          <div key={sec} className="mt-4 first:mt-1">
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">{sec}</div>
            {items.map((n) => <RailItem key={n.id} n={n} active={route.screen === n.id} />)}
          </div>
        ))}
      </nav>
      <div className="border-t border-[var(--border)] px-5 py-4"><DaoMark /></div>
    </>
  );
}

function DaoMark() {
  const theme = useOS((s) => s.theme);
  const dark = theme === "dark" || (theme === "system" && typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches);
  return <PoweredByDao tone={dark ? "light" : "dark"} height={18} className="opacity-80" />;
}

function RailItem({ n, active }: { n: NavItem; active: boolean }) {
  const role = roleByKey("osadmin");
  const count = useBadge(n, role);
  return (
    <button type="button" onClick={() => go(n.id)} className={cn("relative flex h-9 w-full items-center gap-3 rounded-[10px] px-3 text-[14px] transition-colors", active ? "font-semibold text-foreground" : "text-muted hover:bg-surface-3 hover:text-foreground")}>
      {active && <motion.span layoutId="team-rail" className="absolute inset-0 rounded-[10px] bg-surface shadow-1 hairline" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
      <Icon name={n.icon} className={cn("relative size-[18px]", active && "text-brand-ink")} />
      <span className="relative flex-1 truncate text-start">{n.label}</span>
      {count > 0 && <span className={cn("relative min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold tabular", n.badge === "kyc" || n.badge === "inbox" ? "bg-brand text-white" : "bg-surface-3 text-muted")}>{count}</span>}
    </button>
  );
}

function TopBar({ onMenu, onSearch, onAi }: { onMenu: () => void; onSearch: () => void; onAi: () => void }) {
  const me = usePersona();
  const auth = useAuth("team");
  const theme = useOS((s) => s.theme);
  const setTheme = useOS((s) => s.setTheme);
  const route = useRoute();
  const [open, setOpen] = React.useState(false);
  const [pulse, setPulse] = React.useState(0);
  const title = TEAM_NAV.find((n) => n.id === route.screen)?.label ?? (route.screen === "case" ? "Case" : "");
  // Flash the live indicator when another tab or the app changes the shared data.
  React.useEffect(() => { const f = (e: StorageEvent) => { if (e.key === "amlak-os.v1") setPulse((n) => n + 1); }; window.addEventListener("storage", f); return () => window.removeEventListener("storage", f); }, []);
  const left = auth ? Math.max(0, Math.round((auth.exp - Date.now()) / 60000)) : 0;
  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-background/80 px-4 backdrop-blur-xl md:px-8">
      <button type="button" onClick={onMenu} className="grid size-9 place-items-center rounded-[10px] hover:bg-surface-3 lg:hidden" aria-label="Menu"><Icon name="panel-left" className="size-5" /></button>
      <div className="me-auto min-w-0 truncate text-[15px] font-semibold">{title}</div>
      <button type="button" onClick={onSearch} className="hidden h-9 w-72 items-center gap-2 whitespace-nowrap rounded-[10px] bg-surface-3 px-3 text-[13px] text-muted md:flex"><Icon name="search" className="size-4 shrink-0" /><span className="truncate">Search people, cases, tokens</span><kbd className="ms-auto rounded bg-surface px-1.5 font-sans text-[11px]">⌘K</kbd></button>
      <span key={pulse} className="hidden items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-semibold text-brand-ink sm:inline-flex"><span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-brand opacity-60" /><span className="relative size-2 rounded-full bg-brand" /></span>Live</span>
      <button type="button" onClick={onAi} className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-white ai-gradient"><Icon name="sparkles" className="size-4" weight="fill" /><span className="hidden sm:inline">Ask AI</span></button>
      <Notifications />
      <div className="relative">
        <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-full p-0.5 pe-2 hover:bg-surface-3"><Avatar person={me} size={32} /><span className="hidden text-[13px] font-semibold md:inline">{me.name.split(" ")[0]}</span><Icon name="chevron-down" className="size-3.5 text-muted" /></button>
        <AnimatePresence>
          {open && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
              <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }} className="absolute end-0 top-11 z-50 w-72 overflow-hidden rounded-[16px] bg-surface shadow-3 hairline">
                <div className="flex items-center gap-3 border-b border-[var(--border)] p-4"><Avatar person={me} size={40} /><div className="min-w-0"><div className="truncate text-[14px] font-semibold">{me.name}</div><div className="truncate text-[12px] text-muted">{auth?.email}</div></div></div>
                <div className="p-1.5 text-[14px]">
                  <div className="flex items-center justify-between px-3 py-2 text-muted"><span>Session</span><span className="tabular">{Math.floor(left / 60)}h {left % 60}m left</span></div>
                  <button type="button" onClick={() => setTheme(theme === "light" ? "dark" : "light")} className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 hover:bg-surface-2"><Icon name={theme === "light" ? "moon" : "sun"} className="size-4" />{theme === "light" ? "Dark appearance" : "Light appearance"}</button>
                  <a href={`${import.meta.env.BASE_URL}app/`} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 hover:bg-surface-2"><Icon name="smartphone" className="size-4" />Open the Amlak app</a>
                  <a href={`${import.meta.env.BASE_URL}demo/`} className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 hover:bg-surface-2"><Icon name="layout-grid" className="size-4" />Platform views</a>
                  <button type="button" onClick={() => { clearSession("team"); useOS.setState({ as: null }); }} className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-danger hover:bg-surface-2"><Icon name="log-out" className="size-4" />Sign out</button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
