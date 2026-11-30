import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { go, useRoute } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, OrgLogo } from "@/ui/kit";
import { GlintMark } from "@/ui/backdrop";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { useSound } from "@/lib/sound";
import { Notifications, useBadge } from "./common";
import type { NavItem, RoleDef } from "@/os/roles";

/* The night rail and top bar shared by the platform views and the team console, built on the Fasset Infinity
   pattern: brand lockup, top level links, collapsible groups with nested links on a guide line, counts, the
   assistant launcher and the "Powered by" credit. */

const SECTION_ICON: Record<string, string> = {
  Businesses: "layers", Customers: "users", Money: "wallet", Control: "shield-check", Platform: "sliders-horizontal",
  "Amlak OS": "cable", Work: "briefcase", Market: "store", Reports: "file-text",
};

type Group = { label: string; icon: string; items: NavItem[] };
function grouped(nav: NavItem[]): (NavItem | Group)[] {
  const first = nav[0]?.section;
  const out: (NavItem | Group)[] = [];
  for (const n of nav) {
    if (!n.section || n.section === first || n.section === "Overview") { out.push(n); continue; }
    const g = out.find((x): x is Group => "items" in x && x.label === n.section);
    if (g) g.items.push(n); else out.push({ label: n.section, icon: SECTION_ICON[n.section] ?? n.icon, items: [n] });
  }
  return out;
}

const linkBase = "group relative flex h-9 w-full items-center gap-2.5 rounded-full px-3 text-[13.5px] transition-[background-color,color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-white/40";
const activeCls = "bg-[color-mix(in_oklab,var(--night-brand)_13%,transparent)] font-medium text-white shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--night-brand)_26%,transparent),0_6px_22px_-10px_color-mix(in_oklab,var(--night-brand)_70%,transparent)]";

function Count({ n, accent }: { n: number; accent?: boolean }) {
  if (n <= 0) return null;
  return <span className={cn("rounded-full px-1.5 text-[11px] font-semibold leading-[18px] tabular", accent ? "bg-night-brand text-[#062818]" : "bg-white/10 text-night-text")}>{n}</span>;
}

export function Rail({ nav, role, product, sub, collapsed = false, onToggle, onAsk, org, isActive }: {
  nav: NavItem[]; role: RoleDef; product: string; sub: string; collapsed?: boolean; onToggle?: () => void; onAsk?: () => void;
  org?: { name: string; sub?: string; logo?: string; color?: string; short?: string }; isActive?: (n: NavItem) => boolean;
}) {
  const route = useRoute();
  const on = isActive ?? ((n: NavItem) => route.screen === n.id);
  const items = grouped(nav);
  return (
    <nav aria-label="Primary" className="flex h-full min-h-0 flex-col">
      <div className={cn("px-4 pb-3 pt-4", collapsed && "px-2")}>
        <button type="button" onClick={() => go(nav[0].id)} className={cn("flex min-h-12 w-full items-center gap-2.5 rounded-xl px-1 text-start", collapsed && "justify-center px-0")} aria-label={`${product} home`}>
          <AmlakTile size={collapsed ? 30 : 34} className="rounded-[8px]" />
          {!collapsed && (
            <span className="min-w-0 leading-none">
              <span className="block text-[17px] font-bold tracking-[-0.03em] text-white">{product}</span>
              <span className="mt-1 block truncate text-[10.5px] font-semibold uppercase tracking-[0.14em] text-night-brand/80">{sub}</span>
            </span>
          )}
        </button>
      </div>
      {!collapsed && org && (
        <div className="mx-3 mb-2 flex items-center gap-2.5 rounded-[14px] bg-white/[0.04] p-2 ring-1 ring-white/[0.06]">
          <OrgLogo org={org} size={30} />
          <span className="min-w-0 leading-tight"><span className="block truncate text-[12.5px] font-semibold text-white">{org.name}</span>{org.sub && <span className="block truncate text-[11px] text-night-muted">{org.sub}</span>}</span>
        </div>
      )}
      <div className="mx-4 h-px bg-night-line" aria-hidden />
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-4 pt-3 [scrollbar-color:var(--night-4)_transparent] scrollbar-thin">
        {items.map((it) => "items" in it
          ? <RailGroup key={it.label} group={it} role={role} on={on} collapsed={collapsed} />
          : <li key={it.id}><RailLink item={it} role={role} active={on(it)} collapsed={collapsed} /></li>)}
      </ul>
      {onAsk && (
        <div className={cn("px-3 pb-2", collapsed && "px-2")}>
          <button type="button" onClick={onAsk} className={cn("group flex h-11 w-full items-center gap-2.5 rounded-[14px] bg-white/[0.04] px-2 text-start ring-1 ring-white/[0.07] transition-colors hover:bg-white/[0.07]", collapsed && "justify-center px-0")}>
            <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_30%_30%,#f6e27a,#dfc42b_45%,#0c653a)] shadow-[0_0_16px_-2px_rgb(223_196_43/0.7)]"><span className="absolute inset-0 animate-ping rounded-full bg-[#dfc42b]/20 [animation-duration:3s]" /></span>
            {!collapsed && <><span className="flex-1 text-[13.5px] font-semibold text-white">Ask Amlak AI</span><Icon name="sparkles" className="size-4 text-night-muted transition-colors group-hover:text-night-brand" /></>}
          </button>
        </div>
      )}
      <div className={cn("flex items-center gap-2 border-t border-night-line px-4 py-3", collapsed && "justify-center px-0")}>
        {!collapsed && <PoweredByDao height={15} className="opacity-80" />}
        {onToggle && <button type="button" onClick={onToggle} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} className="ms-auto grid size-7 place-items-center rounded-full text-night-muted hover:bg-white/10 hover:text-white"><Icon name="panel-left" className="size-4" /></button>}
      </div>
    </nav>
  );
}

function RailLink({ item, role, active, collapsed }: { item: NavItem; role: RoleDef; active: boolean; collapsed: boolean }) {
  const count = useBadge(item, role);
  return (
    <button type="button" onClick={() => go(item.id)} aria-current={active ? "page" : undefined} title={collapsed ? item.label : undefined}
      className={cn(linkBase, active ? activeCls : "text-night-text hover:bg-white/[0.05] hover:text-white", collapsed && "justify-center px-0")}>
      {active && !collapsed && <GlintMark size={9} className="absolute -left-0.5 top-1/2 -translate-y-1/2 text-night-brand drop-shadow-[0_0_6px_var(--night-brand)]" />}
      <Icon name={item.icon} className={cn("size-[17px] shrink-0 transition-colors", active ? "text-night-brand" : "text-night-muted group-hover:text-night-text")} />
      {!collapsed && <span className="min-w-0 flex-1 truncate text-start">{item.label}</span>}
      {!collapsed && <Count n={count} accent={item.badge === "kyc" || item.badge === "inbox" || item.badge === "approvals"} />}
      {collapsed && count > 0 && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-night-brand" />}
    </button>
  );
}

function GroupCount({ items, role }: { items: NavItem[]; role: RoleDef }) {
  // One hook call per item keeps the order stable; the list of a group never changes while mounted.
  const counts = items.map((n) => useBadge(n, role)); // eslint-disable-line react-hooks/rules-of-hooks
  return <Count n={counts.reduce((a, b) => a + b, 0)} />;
}

function RailGroup({ group, role, on, collapsed }: { group: Group; role: RoleDef; on: (n: NavItem) => boolean; collapsed: boolean }) {
  const holds = group.items.some(on);
  const [open, setOpen] = React.useState(holds);
  const reduce = useReducedMotion();
  React.useEffect(() => { if (holds) setOpen(true); }, [holds]);
  if (collapsed) {
    return (
      <li>
        <button type="button" onClick={() => go(group.items[0].id)} title={group.label} className={cn(linkBase, "justify-center px-0", holds ? activeCls : "text-night-text hover:bg-white/[0.05] hover:text-white")}>
          <Icon name={group.icon} className={cn("size-[17px] shrink-0", holds ? "text-night-brand" : "text-night-muted")} />
        </button>
      </li>
    );
  }
  return (
    <li>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={cn(linkBase, holds ? "font-medium text-white" : "text-night-text hover:bg-white/[0.05] hover:text-white")}>
        <Icon name={group.icon} className={cn("size-[17px] shrink-0 transition-colors", holds ? "text-night-brand" : "text-night-muted group-hover:text-night-text")} />
        <span className="min-w-0 flex-1 truncate text-start">{group.label}</span>
        {!open && <GroupCount items={group.items} role={role} />}
        <Icon name="chevron-down" className={cn("size-4 shrink-0 text-night-muted transition-transform duration-200", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.22, ease: [0.2, 0, 0, 1] }}
            className="relative ms-[21px] overflow-hidden border-s border-night-line ps-2">
            {group.items.map((c) => <SubLink key={c.id} item={c} role={role} active={on(c)} />)}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

function SubLink({ item, role, active }: { item: NavItem; role: RoleDef; active: boolean }) {
  const n = useBadge(item, role);
  return (
    <li className="py-px first:pt-1 last:pb-1">
      <button type="button" onClick={() => go(item.id)} aria-current={active ? "page" : undefined}
        className={cn("relative flex h-8 w-full items-center gap-2 rounded-full px-3 text-[13px] transition-colors duration-150", active ? "bg-[color-mix(in_oklab,var(--night-brand)_12%,transparent)] font-medium text-white" : "text-night-muted hover:bg-white/[0.04] hover:text-white")}>
        {active && <span className="absolute -start-[9px] top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-night-brand" aria-hidden />}
        <span className="min-w-0 flex-1 truncate text-start">{item.label}</span>
        <Count n={n} accent={item.badge === "kyc" || item.badge === "inbox" || item.badge === "approvals"} />
      </button>
    </li>
  );
}

/* ---------------------------------- Top bar ---------------------------------- */

export function RailTopbar({ onMenu, onSearch, onToggle, title, right, account }: { onMenu: () => void; onSearch: () => void; onToggle?: () => void; title?: string; right?: React.ReactNode; account?: React.ReactNode }) {
  const theme = useOS((s) => s.theme);
  const setTheme = useOS((s) => s.setTheme);
  const [muted, setMuted] = useSound();
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_92%,transparent)] px-3 backdrop-blur-xl md:gap-3 md:px-5">
      <button type="button" onClick={onMenu} className="grid size-9 place-items-center rounded-[10px] text-muted hover:bg-surface-3 lg:hidden" aria-label="Open navigation"><Icon name="menu" className="size-5" /></button>
      {onToggle && <button type="button" onClick={onToggle} className="hidden size-9 place-items-center rounded-[10px] text-muted hover:bg-surface-3 hover:text-foreground lg:grid" aria-label="Collapse navigation"><Icon name="panel-left" className="size-[18px]" /></button>}
      {title && <span className="truncate text-[15px] font-semibold lg:hidden">{title}</span>}
      <button type="button" onClick={onSearch} className="group hidden h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[var(--border)] bg-surface/80 px-3.5 text-start text-[13px] text-subtle shadow-1 transition-colors hover:border-[var(--border-strong)] md:flex md:max-w-[360px]">
        <Icon name="search" className="size-4 shrink-0" />
        <span className="truncate">Search</span>
        <span className="ms-auto hidden items-center gap-1 lg:flex"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
      </button>
      <div className="ms-auto flex items-center gap-1">
        {right}
        <button type="button" onClick={onSearch} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-3 md:hidden" aria-label="Search"><Icon name="search" className="size-[18px]" /></button>
        <button type="button" onClick={() => setMuted(!muted)} className="hidden size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-foreground sm:grid" aria-label={muted ? "Turn sounds on" : "Turn sounds off"} title={muted ? "Sounds off" : "Sounds on"}><Icon name={muted ? "volume-off" : "volume"} className="size-[18px]" /></button>
        <Notifications />
        <button type="button" onClick={() => setTheme(theme === "light" ? "dark" : "light")} className="hidden size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-foreground sm:grid" aria-label="Appearance"><Icon name={theme === "light" ? "moon" : "sun"} className="size-[18px]" /></button>
        {account}
      </div>
    </header>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-[var(--border-strong)] bg-surface-2 px-1 font-sans text-[11px] font-medium text-muted">{children}</kbd>;
}

export function AccountChip({ sub, onClick }: { sub: string; onClick?: () => void }) {
  const me = usePersona();
  return (
    <button type="button" onClick={onClick} className="ms-1 flex items-center gap-2.5 rounded-full p-0.5 transition-colors hover:bg-surface-3 md:pe-3" aria-label="Account">
      <Avatar person={me} size={36} ring />
      <span className="hidden text-start leading-tight md:block">
        <span className="block max-w-[160px] truncate text-[13px] font-semibold">{me.name}</span>
        <span className="block max-w-[160px] truncate text-[11.5px] text-muted">{sub}</span>
      </span>
    </button>
  );
}
