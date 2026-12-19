import * as React from "react";
import { Popover as PopoverP } from "radix-ui";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { useOS } from "@/os/store";
import { GROUPS, ROLES, roleByKey, type RoleDef } from "@/os/roles";
import { go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, OrgLogo } from "@/ui/kit";
import { AmlakTile, PoweredByDao } from "@/brand/brand";

export function useIsMobile() {
  const q = "(max-width: 767px)";
  return React.useSyncExternalStore((cb) => { const m = matchMedia(q); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); }, () => matchMedia(q).matches, () => false);
}

/** Switch to a role and open its first screen. */
export function switchRole(key: string, screen?: string, param?: string) {
  const role = roleByKey(key);
  useOS.getState().setRole(key);
  go(screen ?? role.nav[0].id, param);
}

/** The platform inside a frame. The bar above it picks whose view is shown. */
export function Presenter({ children }: { children: React.ReactNode }) {
  const present = useOS((s) => s.present);
  const setPresent = useOS((s) => s.setPresent);
  const mobile = useIsMobile();
  const reduce = useReducedMotion();
  const bare = present || mobile;

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !useOS.getState().present) return;
      if (document.querySelector('[role="dialog"][data-state="open"], [data-radix-popper-content-wrapper]')) return;
      setPresent(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPresent]);

  return (
    <div className="presenter-canvas fixed inset-0 flex flex-col overflow-hidden">
      <AnimatePresence initial={false}>
        {!bare && (
          <motion.div key="bar" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.32, ease: [0.2, 0, 0, 1] }} className="shrink-0 overflow-hidden">
            <PresenterBar onPresent={() => setPresent(true)} />
          </motion.div>
        )}
      </AnimatePresence>
      <div className={cn("relative min-h-0 flex-1 transition-[padding] duration-300", bare ? "p-0" : "px-2 pb-2 sm:px-4 sm:pb-4 md:px-5 md:pb-5")}>
        <div id="frame" className={cn("presenter-frame relative h-full overflow-hidden bg-background text-foreground [contain:layout_paint] [transform:translateZ(0)]", bare ? "rounded-none border-0" : "rounded-[18px] sm:rounded-[22px]")}>
          {children}
          <div id="frame-portal" className="pointer-events-none absolute inset-0 z-[60] [&>*]:pointer-events-auto" />
        </div>
      </div>
      {present && !mobile && (
        <button type="button" onClick={() => setPresent(false)} className="group fixed left-1/2 top-2 z-[90] inline-flex h-7 -translate-x-1/2 items-center overflow-hidden rounded-full border border-white/15 bg-black/70 px-2 text-[12px] font-medium text-white/80 opacity-70 backdrop-blur-xl transition-[opacity,padding] hover:px-3 hover:opacity-100">
          <Icon name="minimize-2" className="size-3.5" />
          <span className="max-w-0 overflow-hidden whitespace-nowrap transition-[max-width,margin] duration-200 group-hover:ms-1.5 group-hover:max-w-[160px]">Exit presentation</span>
        </button>
      )}
    </div>
  );
}

function PresenterBar({ onPresent }: { onPresent: () => void }) {
  return (
    <header className="flex h-[60px] items-center gap-2 px-3 text-white sm:gap-2.5 sm:px-4 md:h-[66px] md:px-5">
      <span className="hidden shrink-0 items-center gap-2.5 pe-2 lg:flex">
        <AmlakTile size={32} className="rounded-[8px]" />
        <span className="leading-none">
          <span className="block text-[18px] font-bold tracking-[-0.03em]">Amlak OS</span>
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ead567]/80">Platform views</span>
        </span>
      </span>
      <span className="grid size-9 shrink-0 place-items-center lg:hidden"><AmlakTile size={30} className="rounded-[8px]" /></span>
      <span aria-hidden className="mx-1 hidden h-7 w-px bg-white/10 lg:block" />
      <SidesNav here="demo" />
      <ViewPicker />
      <div className="ms-auto flex shrink-0 items-center gap-1.5">
        <span className="me-2 hidden xl:inline-flex"><PoweredByDao height={20} /></span>
        <MoreMenu />
        <button type="button" onClick={onPresent} className="inline-flex h-9 items-center gap-2 rounded-full bg-[#DFC42B] px-3 text-[13px] font-semibold text-[#062818] shadow-[0_0_0_1px_rgb(223_196_43/0.4),0_8px_24px_-10px_rgb(223_196_43/0.7)] transition-[filter,transform] duration-150 hover:brightness-105 active:scale-[0.98] md:px-4" aria-label="Present">
          <Icon name="maximize-2" className="size-4" /> <span className="hidden md:inline">Present</span>
        </button>
      </div>
    </header>
  );
}

export function RoleMark({ role, size = 34 }: { role: RoleDef; size?: number }) {
  const person = useOS((s) => s.people.find((p) => p.id === role.personId));
  const org = useOS((s) => s.orgs.find((o) => o.id === person?.orgId));
  if (role.group === "government" && org) return <OrgLogo org={org} size={size} />;
  return <Avatar person={person} size={size} />;
}

const BASE = import.meta.env.BASE_URL;

/** The sides of the platform, as in the Fasset Infinity header: the investor app, the admin panel and every institution.
    Used above the platform views and the admin panel. */
export function SidesNav({ here }: { here: "demo" | "team" }) {
  const role = roleByKey(useOS((s) => s.role));
  const [open, setOpen] = React.useState(false);
  const active = here === "team" ? "admin" : role.group === "customers" ? "investor" : role.group === "amlak" ? "admin" : "inst";
  const open_ = (k: string) => {
    if (roleByKey(k).group === "amlak" && k === "osadmin") { if (here === "team") go("o.launch"); else location.href = `${BASE}admin/`; return; }
    if (here === "demo") switchRole(k); else location.href = `${BASE}demo/?role=${k}`;
  };
  const seg = (on: boolean) => cn("inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-2.5 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/40 sm:px-3", on ? "bg-[#DFC42B] text-[#062818] shadow-[0_6px_18px_-8px_rgb(223_196_43/0.8)]" : "text-white/70 hover:bg-white/[0.07] hover:text-white");
  return (
    <div role="tablist" aria-label="Side of the platform" className="flex shrink-0 items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.04] p-1">
      <button type="button" role="tab" aria-selected={active === "investor"} onClick={() => open_(role.group === "customers" ? role.key : "investor")} className={seg(active === "investor")}><Icon name="smartphone" className="size-4" /><span className="hidden sm:inline">Investor app</span></button>
      <button type="button" role="tab" aria-selected={active === "admin"} onClick={() => open_("osadmin")} className={seg(active === "admin")}><Icon name="shield-check" className="size-4" /><span className="hidden sm:inline">Admin panel</span></button>
      <PopoverP.Root open={open} onOpenChange={setOpen}>
        <PopoverP.Trigger asChild>
          <button type="button" role="tab" aria-selected={active === "inst"} className={seg(active === "inst")}><Icon name="landmark" className="size-4" /><span className="hidden sm:inline">Institutions</span><Icon name="chevron-down" className="size-3.5 opacity-70" /></button>
        </PopoverP.Trigger>
        <PopoverP.Portal>
          <PopoverP.Content align="start" sideOffset={8} collisionPadding={10} className="dark z-[90] w-[min(400px,calc(100vw-20px))] rounded-[18px] border border-white/10 bg-[#07140e]/95 p-1.5 text-white shadow-[0_30px_80px_-16px_rgb(0_0_0/0.85)] outline-none backdrop-blur-2xl">
            <RoleList onPick={(k) => { setOpen(false); open_(k); }} tone="dark" />
          </PopoverP.Content>
        </PopoverP.Portal>
      </PopoverP.Root>
    </div>
  );
}

function ViewPicker() {
  const role = roleByKey(useOS((s) => s.role));
  const person = useOS((s) => s.people.find((p) => p.id === role.personId));
  const [open, setOpen] = React.useState(false);
  return (
    <PopoverP.Root open={open} onOpenChange={setOpen}>
      <PopoverP.Trigger asChild>
        <button type="button" aria-label={`Viewing as ${role.label}. Change view`} className="group flex h-11 min-w-0 items-center gap-2.5 rounded-[14px] border border-white/10 bg-white/[0.03] py-1 ps-1 pe-2.5 text-start outline-none transition-[background-color,border-color] hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-[#DFC42B]/60 data-[state=open]:border-white/25 data-[state=open]:bg-white/[0.06]">
          <RoleMark role={role} />
          <span className="min-w-0 leading-tight">
            <span className="block max-w-[220px] truncate text-[13.5px] font-semibold text-white">{role.product}</span>
            <span className="block max-w-[220px] truncate text-[11.5px] text-[#9aa49d]">{role.label}</span>
          </span>
          <Icon name="chevron-down" className="size-4 shrink-0 text-white/50 transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </PopoverP.Trigger>
      <PopoverP.Portal>
        <PopoverP.Content align="start" sideOffset={8} collisionPadding={10} className="z-[80] w-[min(400px,calc(100vw-20px))] rounded-[18px] border border-white/10 bg-[#07140e]/95 p-1.5 text-white shadow-[0_30px_80px_-16px_rgb(0_0_0/0.85)] outline-none backdrop-blur-xl data-[state=open]:animate-enter">
          <RoleList onPick={(k) => { setOpen(false); switchRole(k); }} tone="dark" />
        </PopoverP.Content>
      </PopoverP.Portal>
    </PopoverP.Root>
  );
}

/** Every stakeholder view, grouped, in the Fasset Infinity role picker pattern: the two main sides as cards, then each
    party as a group that opens to its people. Used by the presenter bar and the in-app switcher on phones. */
export function RoleList({ onPick, tone = "app" }: { onPick: (key: string) => void; tone?: "dark" | "app" }) {
  const current = useOS((s) => s.role);
  const cur = roleByKey(current);
  const [q, setQ] = React.useState("");
  const [openGroup, setOpenGroup] = React.useState<string | null>(cur.group === "amlak" || cur.group === "customers" ? null : cur.group);
  const dark = tone === "dark";
  const people = useOS((s) => s.people);
  const match = (r: RoleDef) => {
    if (!q) return true;
    const p = people.find((x) => x.id === r.personId);
    return `${r.label} ${r.sub} ${p?.name} ${r.product}`.toLowerCase().includes(q.toLowerCase());
  };
  const sides: [string, string, string, string, string][] = [["amlak", "osadmin", "shield-check", "Amlak team", "Run the platform"], ["customers", "investor", "users", "Customer", "Buy, rent and invest"]];
  const line = dark ? "rgb(255 255 255 / 0.08)" : "var(--border)";
  return (
    <div>
      <div className="mb-1.5 grid grid-cols-2 gap-1.5">
        {sides.map(([g, k, icon, title, sub]) => {
          const on = cur.group === g;
          return (
            <button key={g} type="button" onClick={() => onPick(on ? current : k)} className={cn("flex items-center gap-2.5 rounded-[14px] p-2.5 text-start transition-colors", on ? (dark ? "bg-[#DFC42B]/12 ring-1 ring-[#DFC42B]/45" : "bg-brand-soft ring-1 ring-brand/30") : dark ? "bg-white/[0.04] ring-1 ring-white/[0.07] hover:bg-white/[0.07]" : "bg-surface-3 hover:bg-surface-2")}>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-[11px]", on ? "bg-[#DFC42B] text-[#062818]" : dark ? "bg-white/[0.07] text-white" : "bg-surface text-foreground")}><Icon name={icon} className="size-[18px]" /></span>
              <span className="min-w-0 leading-tight"><span className="block text-[13.5px] font-semibold">{title}</span><span className={cn("block truncate text-[11.5px]", dark ? "text-white/55" : "text-muted")}>{sub}</span></span>
            </button>
          );
        })}
      </div>
      <div className={cn("mb-1.5 flex items-center gap-2 rounded-[12px] px-3", dark ? "bg-white/[0.04] ring-1 ring-white/[0.06]" : "bg-surface-3")}>
        <Icon name="search" className={cn("size-4", dark ? "text-white/45" : "text-muted")} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${ROLES.filter((r) => !r.hidden).length} views`} className={cn("h-9 w-full bg-transparent text-[13.5px] outline-none", dark ? "placeholder:text-white/40" : "placeholder:text-subtle")} />
      </div>
      <div className="max-h-[min(60vh,520px)] space-y-1 overflow-y-auto overscroll-contain pe-0.5 scrollbar-thin">
        {GROUPS.map((g) => {
          const roles = ROLES.filter((r) => r.group === g.key && !r.hidden && match(r));
          if (!roles.length) return null;
          const expanded = !!q || openGroup === g.key;
          const sel = roles.find((r) => r.key === current);
          return (
            <div key={g.key} className={cn("overflow-hidden rounded-[14px]", dark ? "bg-white/[0.025] ring-1 ring-white/[0.06]" : "bg-surface-2 hairline")}>
              <button type="button" onClick={() => setOpenGroup(expanded && !q ? null : g.key)} aria-expanded={expanded} className={cn("flex w-full items-center gap-3 px-2.5 py-2 text-start transition-colors", dark ? "hover:bg-white/[0.04]" : "hover:bg-surface-3")}>
                <span className={cn("grid size-8 place-items-center rounded-[10px]", sel ? "bg-[#DFC42B]/15 text-[#ead567]" : dark ? "bg-white/[0.06] text-white/80" : "bg-brand-soft text-brand-ink")}><Icon name={g.icon} className="size-4" /></span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-[13.5px] font-semibold">{g.title}</span>
                  <span className={cn("block truncate text-[11.5px]", sel ? "text-[#ead567]" : dark ? "text-white/50" : "text-muted")}>{sel ? `Selected: ${sel.label}` : `${g.sub} · ${roles.length}`}</span>
                </span>
                <Icon name="chevron-down" className={cn("size-4 transition-transform", dark ? "text-white/40" : "text-subtle", expanded && "rotate-180")} />
              </button>
              {expanded && (
                <div className="ms-6 me-1.5 mb-1.5 space-y-0.5 border-s ps-2.5" style={{ borderColor: line }}>
                  {roles.map((r) => {
                    const p = people.find((x) => x.id === r.personId);
                    const on = r.key === current;
                    return (
                      <button key={r.key} type="button" onClick={() => onPick(r.key)} className={cn("flex w-full items-center gap-2.5 rounded-[12px] px-2 py-1.5 text-start transition-colors", on ? (dark ? "bg-[#DFC42B]/12 ring-1 ring-[#DFC42B]/30" : "bg-brand-soft") : dark ? "hover:bg-white/[0.05]" : "hover:bg-surface-3")}>
                        <RoleMark role={r} size={30} />
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="flex items-center gap-1.5 text-[13px] font-semibold">{r.label}{r.all && <span className={cn("rounded-full px-1.5 text-[10px] font-bold", dark ? "bg-[#DFC42B]/20 text-[#ead567]" : "bg-gold-soft text-gold-ink")}>All access</span>}</span>
                          <span className={cn("block truncate text-[11.5px]", dark ? "text-white/50" : "text-muted")}>{p?.name} · {r.sub}</span>
                        </span>
                        {on && <Icon name="check" className={cn("size-4", dark ? "text-[#ead567]" : "text-brand-ink")} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MoreMenu() {
  const reset = useOS((s) => s.reset);
  const [confirm, setConfirm] = React.useState(false);
  return (
    <PopoverP.Root onOpenChange={(o) => !o && setConfirm(false)}>
      <PopoverP.Trigger asChild>
        <button type="button" aria-label="More" className="grid size-9 place-items-center rounded-full text-white/70 hover:bg-white/[0.07] hover:text-white"><Icon name="ellipsis" className="size-[18px]" /></button>
      </PopoverP.Trigger>
      <PopoverP.Portal>
        <PopoverP.Content align="end" sideOffset={8} className="z-[80] w-[270px] rounded-[18px] border border-white/10 bg-[#07140e]/95 p-1.5 text-white shadow-[0_30px_80px_-16px_rgb(0_0_0/0.85)] backdrop-blur-xl data-[state=open]:animate-enter">
          {!confirm ? (
            <button type="button" onClick={() => setConfirm(true)} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-[13px] font-medium hover:bg-white/[0.06]">
              <Icon name="rotate-ccw" className="size-4 text-white/55" /> Restore the starting records
            </button>
          ) : (
            <div className="p-2">
              <div className="text-[13px] font-semibold">Restore the starting records?</div>
              <p className="mt-1 text-[12px] leading-relaxed text-white/60">Journeys, orders, approvals and balances return to this morning's position.</p>
              <button type="button" onClick={() => { reset(); toast.success("Records restored"); setConfirm(false); }} className="mt-2.5 inline-flex h-9 w-full items-center justify-center gap-2 rounded-full bg-white text-[13px] font-semibold text-black">
                <Icon name="rotate-ccw" className="size-4" /> Restore
              </button>
            </div>
          )}
          <div className="mt-1 border-t border-white/10 px-2.5 pb-1 pt-2.5"><PoweredByDao height={18} /></div>
        </PopoverP.Content>
      </PopoverP.Portal>
    </PopoverP.Root>
  );
}
