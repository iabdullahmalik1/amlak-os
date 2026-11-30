import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { useOS, usePersona, useRole } from "@/os/store";
import { useRoute, go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, Sheet } from "@/ui/kit";
import { Backdrop } from "@/ui/backdrop";
import { AccountChip, Rail, RailTopbar } from "./rail";
import { Copilot, useCopilotKey } from "@/team/copilot";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { Notifications, SearchPalette, useBadge, useCommandK } from "./common";
import { RoleList, RoleMark, switchRole, useIsMobile } from "./presenter";
import type { NavItem, RoleDef } from "@/os/roles";

/* --------------------------------- Consumer -------------------------------- */

export function ConsumerShell({ children }: { children: React.ReactNode }) {
  const role = useRole();
  const me = usePersona();
  const route = useRoute();
  const [profile, setProfile] = React.useState(false);
  const [search, setSearch] = React.useState(false);
  useCommandK(React.useCallback(() => setSearch(true), []));
  const scroller = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [route.screen, route.param]);
  const active = (n: NavItem) => route.screen === n.id || (n.id === "c.explore" && route.screen === "c.property") || (n.id === "c.invest" && (route.screen === "c.asset" || route.screen === "c.fund"));

  return (
    <div className="flex h-full flex-col">
      {/* Desktop and tablet bar */}
      <header className="glass sticky top-0 z-30 hidden h-[60px] shrink-0 items-center gap-6 border-b border-[var(--border)] px-6 md:flex">
        <button type="button" onClick={() => go(role.nav[0].id)} className="flex items-center gap-2.5">
          <AmlakTile size={30} />
          <span className="text-[18px] font-bold tracking-[-0.025em]">Amlak</span>
        </button>
        <nav className="flex items-center gap-1">
          {role.nav.map((n) => (
            <button key={n.id} type="button" onClick={() => go(n.id)} className={cn("relative h-9 rounded-full px-3.5 text-[14px] font-semibold transition-colors", active(n) ? "text-foreground" : "text-muted hover:text-foreground")}>
              {active(n) && <motion.span layoutId="cnav" className="absolute inset-0 rounded-full bg-surface-3" transition={{ type: "spring", bounce: 0.18, duration: 0.45 }} />}
              <span className="relative">{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1">
          <button type="button" onClick={() => setSearch(true)} className="hidden h-9 items-center gap-2 rounded-full bg-surface-3 px-3 text-[13px] text-muted lg:inline-flex"><Icon name="search" className="size-4" /> Search <kbd className="ms-3 rounded bg-surface px-1.5 text-[11px]">⌘K</kbd></button>
          <button type="button" onClick={() => go("c.journeys")} aria-label="My journeys" className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-3 hover:text-foreground"><Icon name="route" className="size-[18px]" /></button>
          <Notifications />
          <button type="button" onClick={() => setProfile(true)} className="ms-1 rounded-full ring-2 ring-transparent transition hover:ring-brand/30"><Avatar person={me} size={34} /></button>
        </div>
      </header>

      {/* Phone header */}
      <header className="glass sticky top-0 z-30 flex h-[54px] shrink-0 items-center gap-2 border-b border-[var(--border)] px-4 pt-[env(safe-area-inset-top)] md:hidden">
        <AmlakTile size={26} />
        <span className="text-[17px] font-bold tracking-[-0.02em]">Amlak</span>
        <div className="ms-auto flex items-center">
          <button type="button" onClick={() => setSearch(true)} aria-label="Search" className="grid size-9 place-items-center rounded-full text-muted"><Icon name="search" className="size-[19px]" /></button>
          <Notifications />
          <button type="button" onClick={() => setProfile(true)} className="ms-1"><Avatar person={me} size={32} /></button>
        </div>
      </header>

      <div ref={scroller} id="scroll" className="min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-thin">
        <main className="mx-auto w-full max-w-[1200px] px-4 pb-28 pt-5 md:px-6 md:pb-16 md:pt-7">{children}</main>
        <footer className="mx-auto hidden max-w-[1200px] items-center justify-between border-t border-[var(--border)] px-6 py-5 text-[12px] text-muted md:flex">
          <span>Amlak Finance PJSC · Sharia-compliant · CBUAE licensed finance company</span>
          <PoweredByDao tone="dark" height={20} />
        </footer>
      </div>

      {/* Phone tab bar */}
      <nav className="glass glass-strong absolute inset-x-0 bottom-0 z-30 flex border-t border-[var(--border)] px-1 pt-1.5 safe-b md:hidden">
        {role.nav.map((n) => (
          <button key={n.id} type="button" onClick={() => go(n.id)} className={cn("flex min-w-0 flex-1 flex-col items-center gap-0.5 py-1 text-[11px] font-semibold", active(n) ? "text-brand-ink" : "text-subtle")}>
            <Icon name={n.icon} className="size-[22px]" strokeWidth={active(n) ? 2.2 : 1.8} />
            <span className="truncate">{n.label}</span>
          </button>
        ))}
      </nav>

      <ProfileSheet open={profile} onOpenChange={setProfile} />
      <SearchPalette open={search} onOpenChange={setSearch} />
    </div>
  );
}

function ProfileSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const me = usePersona();
  const role = useRole();
  const theme = useOS((s) => s.theme);
  const setTheme = useOS((s) => s.setTheme);
  const mobile = useIsMobile();
  const [switching, setSwitching] = React.useState(false);
  const item = (icon: string, label: string, onClick: () => void, sub?: string) => (
    <button type="button" onClick={() => { onClick(); onOpenChange(false); }} className="flex w-full items-center gap-3 rounded-[14px] px-3 py-3 text-start hover:bg-surface-3">
      <span className="grid size-9 place-items-center rounded-[11px] bg-surface-3"><Icon name={icon} className="size-[18px]" /></span>
      <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{label}</span>{sub && <span className="block text-[13px] text-muted">{sub}</span>}</span>
      <Icon name="chevron-right" className="size-4 text-subtle" />
    </button>
  );
  return (
    <Sheet open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setSwitching(false); }} title={switching ? "View as" : me.name} sub={switching ? "Choose any stakeholder of Amlak OS" : me.title}>
      {switching ? (
        <RoleList onPick={(k) => { onOpenChange(false); setSwitching(false); switchRole(k); }} />
      ) : (
        <div>
          <div className="mb-3 flex items-center gap-3 rounded-[18px] bg-surface p-4 hairline">
            <Avatar person={me} size={52} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[15px] font-semibold">{me.name}{me.kyc === "verified" && <Icon name="badge-check" className="size-4 text-brand-ink" />}</div>
              <div className="truncate text-[13px] text-muted">{me.email}</div>
              <div className="mt-1 text-[12px] font-medium text-brand-ink">{me.uaePass ? "Verified with UAE Pass" : "Verified with passport and face check"}</div>
            </div>
          </div>
          {item("route", "My journeys", () => go("c.journeys"), "Every deal and where it stands")}
          {item("shield-check", "Consents and data", () => go("c.profile"), "Who can see what, and until when")}
          {item("file-text", "Documents", () => go("c.profile", "docs"), "Title deeds, contracts and statements")}
          {item(theme === "dark" ? "sun" : "moon", theme === "dark" ? "Light appearance" : "Dark appearance", () => setTheme(theme === "dark" ? "light" : "dark"))}
          {mobile && (
            <button type="button" onClick={() => setSwitching(true)} className="mt-2 flex w-full items-center gap-3 rounded-[14px] bg-deep px-3 py-3 text-start text-white">
              <RoleMark role={role} size={36} />
              <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">Switch stakeholder view</span><span className="block text-[12px] text-white/60">Now: {role.label}</span></span>
              <Icon name="chevron-right" className="size-4 text-white/60" />
            </button>
          )}
          <div className="mt-5 flex justify-center"><PoweredByDao tone="dark" height={20} /></div>
        </div>
      )}
    </Sheet>
  );
}

/* -------------------------------- Workspace -------------------------------- */

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const role = useRole();
  const route = useRoute();
  const me = usePersona();
  const org = useOS((s) => s.orgs.find((o) => o.id === me.orgId));
  const [mobileNav, setMobileNav] = React.useState(false);
  const [search, setSearch] = React.useState(false);
  const [ai, setAi] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  useCommandK(React.useCallback(() => setSearch(true), []));
  useCopilotKey(React.useCallback(() => setAi(true), []));
  const scroller = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { scroller.current?.scrollTo({ top: 0 }); setMobileNav(false); }, [route.screen, route.param]);
  const isActive = (n: NavItem) => route.screen === n.id || (route.screen === "case" && n.id.endsWith("journeys"));
  const sub = role.group === "amlak" ? "Operator console" : role.group === "government" ? "Supervisory view" : "Partner workspace";
  const orgCard = org && role.group !== "amlak" ? { name: org.name, sub: org.licence ?? org.what, logo: org.logo, color: org.color, short: org.short } : undefined;
  const rail = (c: boolean, toggle?: () => void) => <Rail nav={role.nav} role={role} product={role.product} sub={sub} collapsed={c} onToggle={toggle} onAsk={() => setAi(true)} org={orgCard} isActive={isActive} />;

  return (
    <div className="relative flex h-full">
      <aside className={cn("night-rail relative hidden h-full shrink-0 border-e border-white/[0.05] transition-[width] duration-300 ease-[var(--ease-standard)] lg:flex lg:flex-col", collapsed ? "w-[76px]" : "w-[264px]")}>
        {rail(collapsed, () => setCollapsed((c) => !c))}
      </aside>
      <AnimatePresence>
        {mobileNav && (
          <>
            <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setMobileNav(false)} />
            <motion.aside key="r" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 420, damping: 40 }} className="night-rail fixed inset-y-0 start-0 z-50 flex w-[288px] max-w-[85vw] flex-col shadow-3 lg:hidden">{rail(false)}</motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <Backdrop />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <RailTopbar onMenu={() => setMobileNav(true)} onSearch={() => setSearch(true)} onToggle={() => setCollapsed((c) => !c)} title={role.product}
            right={<button type="button" onClick={() => setSwitching(true)} className="me-1 inline-flex h-9 items-center gap-2 rounded-full bg-surface-3 ps-1 pe-3 text-[13px] font-semibold md:hidden"><RoleMark role={role} size={28} /> Switch</button>}
            account={<AccountChip sub={role.label} />} />
          <div ref={scroller} id="scroll" className="min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-thin">
            <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-5 md:px-6 md:pt-6 lg:px-8 lg:pb-16">{children}</main>
          </div>
        </div>
        <WorkspaceTabs role={role} onMore={() => setMobileNav(true)} />
      </div>
      <SearchPalette open={search} onOpenChange={setSearch} />
      <Copilot open={ai} onClose={() => setAi(false)} />
      <Sheet open={switching} onOpenChange={setSwitching} title="View as" sub="Choose any stakeholder of Amlak OS">
        <RoleList onPick={(k) => { setSwitching(false); switchRole(k); }} />
      </Sheet>
    </div>
  );
}

function WorkspaceTabs({ role, onMore }: { role: RoleDef; onMore: () => void }) {
  const route = useRoute();
  const items = role.nav.slice(0, 4);
  return (
    <nav className="glass glass-strong absolute inset-x-0 bottom-0 z-30 flex border-t border-[var(--border)] px-1 pt-1.5 safe-b lg:hidden">
      {items.map((n) => <TabBtn key={n.id} item={n} role={role} on={route.screen === n.id} />)}
      <button type="button" onClick={onMore} className="flex min-w-0 flex-1 flex-col items-center gap-0.5 py-1 text-[11px] font-semibold text-subtle"><Icon name="ellipsis" className="size-[22px]" /><span>More</span></button>
    </nav>
  );
}
function TabBtn({ item, role, on }: { item: NavItem; role: RoleDef; on: boolean }) {
  const count = useBadge(item, role);
  return (
    <button type="button" onClick={() => go(item.id)} className={cn("relative flex min-w-0 flex-1 flex-col items-center gap-0.5 py-1 text-[11px] font-semibold", on ? "text-brand-ink" : "text-subtle")}>
      <Icon name={item.icon} className="size-[22px]" strokeWidth={on ? 2.2 : 1.8} />
      <span className="w-full truncate px-1">{item.label}</span>
      {count > 0 && <span className="absolute right-[22%] top-0 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-white">{count}</span>}
    </button>
  );
}

/* ---------------------------- Role change moment --------------------------- */

export function RoleTransition() {
  const roleKey = useOS((s) => s.role);
  const role = useRole();
  const me = usePersona();
  const [show, setShow] = React.useState(false);
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) { first.current = false; return; }
    setShow(true);
    const t = setTimeout(() => setShow(false), 950);
    return () => clearTimeout(t);
  }, [roleKey]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div key={roleKey} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0 z-[55] grid place-items-center bg-deep/92 text-white backdrop-blur-sm">
          <motion.div initial={{ y: 10, scale: 0.97 }} animate={{ y: 0, scale: 1 }} transition={{ duration: 0.4, ease: [0.05, 0.7, 0.1, 1] }} className="flex flex-col items-center text-center">
            <RoleMark role={role} size={64} />
            <div className="mt-4 text-[13px] font-medium uppercase tracking-[0.12em] text-[#ead567]">{role.product}</div>
            <div className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">{role.label}</div>
            <div className="mt-1 text-[14px] text-white/60">{me.name}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
