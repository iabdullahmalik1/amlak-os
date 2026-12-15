import * as React from "react";
import { LiveLayer } from "@/chat/call";
import { AnimatePresence, motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { roleByKey, TEAM_NAV } from "@/os/roles";
import { useRoute, go, resetTo } from "@/lib/router";
import { useAuth, writeSession, clearSession, readSession } from "@/lib/otp";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { LivingBackground } from "@/brand/start";
import { OsStory } from "@/brand/story";
import { EmailCodeFlow } from "@/auth/auth";
import { SearchPalette, useCommandK } from "@/shell/common";
import { AccountChip, Rail, RailTopbar } from "@/shell/rail";
import { Backdrop } from "@/ui/backdrop";
import { Video } from "@/ui/video";
import { SCREENS } from "@/screens";
import { Copilot, useCopilotKey } from "./copilot";
import { ShortcutHelp, useGoKeys } from "./queue";
import { SPACE_SCREENS, readSpace, spaceFor, writeSpace } from "./spaces";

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
      <AnimatePresence>{opening && <OsStory key="o" variant="short" title="Amlak team" onDone={() => { sessionStorage.setItem("amlak-team.opened", "1"); setOpening(false); }} />}</AnimatePresence>
    </>
  );
}

function TeamSignIn() {
  const addStaff = useOS((s) => s.addStaff);
  const onVerified = (email: string) => {
    const p = addStaff(email);
    writeSession("team", { email, personId: p.id, name: p.name });
    resetTo("o.launch");
  };
  return (
    <div className="dark fixed inset-0 overflow-y-auto bg-[#020d0a] text-white">
      <Video clip="skyline" lazy={false} className="absolute inset-0 size-full opacity-30 [filter:saturate(0.7)]" />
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

const CARE_EXTRA = ["p_care"];

function TeamShell() {
  const route = useRoute();
  const [menu, setMenu] = React.useState(false);
  const [search, setSearch] = React.useState(false);
  const [ai, setAi] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  useCommandK(() => setSearch(true));
  useCopilotKey(React.useCallback(() => setAi(true), []));
  const [keysHelp, setKeysHelp] = React.useState(false);
  useGoKeys(React.useCallback(() => setKeysHelp(true), []));
  const ok = !!SCREENS[route.screen] && (SPACE_SCREENS.has(route.screen) || TEAM_NAV.some((n) => n.id === route.screen));
  React.useEffect(() => { if (!ok) go("o.launch", undefined, undefined, { replace: true }); }, [ok]);
  React.useEffect(() => setMenu(false), [route.screen]);
  const launcher = route.screen === "o.launch";
  // Each business has its own console: the rail shows only that business, with a way back to every business.
  const space = spaceFor(route.screen, readSpace());
  React.useEffect(() => { if (!launcher && route.screen !== "case" && route.screen !== "property") writeSpace(space.id); }, [launcher, space.id, route.screen]);
  const Screen = ok ? SCREENS[route.screen] : SCREENS["o.launch"];
  const role = roleByKey("osadmin");
  const title = launcher ? "All ventures" : space.nav.find((n) => n.id === route.screen)?.label ?? TEAM_NAV.find((n) => n.id === route.screen)?.label ?? (route.screen === "case" ? "Case" : "");
  const rail = (c: boolean, toggle?: () => void) => <Rail nav={space.nav} role={role} product={space.short === "Group" ? "Amlak OS" : space.name} sub={space.short === "Group" ? "Group overview" : "Amlak OS"} collapsed={c} onToggle={toggle} onAsk={() => setAi(true)} />;
  return (
    <div className="flex h-dvh bg-background text-foreground">
      {!launcher && <aside className={cn("night-rail hidden shrink-0 border-e border-white/[0.05] transition-[width] duration-300 ease-[var(--ease-standard)] lg:flex lg:flex-col", collapsed ? "w-[76px]" : "w-[264px]")}>{rail(collapsed, () => setCollapsed((x) => !x))}</aside>}
      <AnimatePresence>
        {menu && (
          <>
            <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMenu(false)} />
            <motion.aside key="r" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 420, damping: 40 }} className="night-rail fixed inset-y-0 start-0 z-50 flex w-[288px] max-w-[85vw] flex-col shadow-3 lg:hidden">{rail(false)}</motion.aside>
          </>
        )}
      </AnimatePresence>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Backdrop />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <RailTopbar onMenu={() => setMenu(true)} onSearch={() => setSearch(true)} onToggle={launcher ? undefined : () => setCollapsed((x) => !x)} title={title} right={<LivePill />} account={<TeamAccount />} />
          <main className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
            <div className="mx-auto max-w-[1520px] px-4 py-6 md:px-8 md:py-7">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={`${route.screen}:${route.param ?? ""}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                  <React.Suspense fallback={<ScreenSkeleton />}>{Screen ? <Screen param={route.param} query={route.query} /> : null}</React.Suspense>
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>
      </div>
      <SearchPalette open={search} onOpenChange={setSearch} />
      <Copilot open={ai} onClose={() => setAi(false)} />
      <ShortcutHelp open={keysHelp} onOpenChange={setKeysHelp} />
      <div id="frame-portal" />
      <LiveLayer extra={CARE_EXTRA} />
    </div>
  );
}

function LivePill() {
  const [pulse, setPulse] = React.useState(0);
  // Flash when another tab, device or the app changes the shared data.
  React.useEffect(() => { const f = (e: StorageEvent) => { if (e.key === "amlak-os.v1") setPulse((n) => n + 1); }; window.addEventListener("storage", f); return () => window.removeEventListener("storage", f); }, []);
  return <span key={pulse} className="me-1 hidden items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[12px] font-semibold text-success sm:inline-flex"><span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-success opacity-60" /><span className="relative size-2 rounded-full bg-success" /></span>Live</span>;
}

function TeamAccount() {
  const me = usePersona();
  const auth = useAuth("team");
  const [open, setOpen] = React.useState(false);
  const left = auth ? Math.max(0, Math.round((auth.exp - Date.now()) / 60000)) : 0;
  return (
      <div className="relative">
        <AccountChip sub={me.title ?? "Amlak team"} onClick={() => setOpen(!open)} />
        <AnimatePresence>
          {open && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
              <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }} className="absolute end-0 top-12 z-50 w-72 overflow-hidden rounded-[16px] border border-[var(--border)] bg-surface shadow-3">
                <div className="flex items-center gap-3 border-b border-[var(--border)] p-4"><Avatar person={me} size={40} /><div className="min-w-0"><div className="truncate text-[14px] font-semibold">{me.name}</div><div className="truncate text-[12px] text-muted">{auth?.email}</div></div></div>
                <div className="p-1.5 text-[13.5px]">
                  <div className="flex items-center justify-between px-3 py-2 text-muted"><span>Session</span><span className="tabular">{Math.floor(left / 60)}h {left % 60}m left</span></div>
                  <a href={`${import.meta.env.BASE_URL}app/`} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 hover:bg-surface-2"><Icon name="smartphone" className="size-4" />Open the Amlak app</a>
                  <a href={`${import.meta.env.BASE_URL}demo/`} className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 hover:bg-surface-2"><Icon name="layout-grid" className="size-4" />Platform views</a>
                  <a href={`${import.meta.env.BASE_URL}brand/`} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 hover:bg-surface-2"><Icon name="sparkle" className="size-4" />Brand kit</a>
                  <a href={import.meta.env.BASE_URL} className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 hover:bg-surface-2"><Icon name="globe" className="size-4" />Public site</a>
                  <button type="button" onClick={() => { clearSession("team"); useOS.setState({ as: null }); resetTo("o.launch"); }} className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-danger hover:bg-surface-2"><Icon name="log-out" className="size-4" />Sign out</button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
  );
}
