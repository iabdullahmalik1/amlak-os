import * as React from "react";
import { Popover as PopoverP } from "radix-ui";
import { useOS, useRole, tasksFor, approvalsFor } from "@/os/store";
import type { AppEvent } from "@/os/types";
import { ago, cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Badge, Empty } from "@/ui/kit";
import { go } from "@/lib/router";
import type { NavItem, RoleDef } from "@/os/roles";

/** Events this role should hear about. */
export function useRoleEvents(): AppEvent[] {
  const role = useRole();
  const events = useOS((s) => s.events);
  return React.useMemo(() => {
    if (role.all || role.group === "amlak") return events.slice(0, 40);
    return events.filter((e) => e.actors.some((a) => role.actors.includes(a))).slice(0, 30);
  }, [events, role]);
}

export function useBadge(item: NavItem, role: RoleDef): number {
  const cases = useOS((s) => s.cases);
  const people = useOS((s) => s.people);
  const approvals = useOS((s) => s.approvals);
  const leads = useOS((s) => s.leads);
  const kyc = useOS((s) => s.kyc);
  const care = useOS((s) => s.messages.filter((m) => m.chatId.startsWith("ch_care_") && m.from !== "p_care" && !m.readBy?.includes("p_care")).length);
  return React.useMemo(() => {
    switch (item.badge) {
      case "tasks": return tasksFor(role, cases, people).length;
      case "approvals": return approvalsFor(role, approvals).length;
      case "leads": {
        const me = people.find((p) => p.id === role.personId);
        return leads.filter((l) => l.stage === "new" && (l.agentId === role.personId || (role.key === "agency" && people.find((p) => p.id === l.agentId)?.orgId === me?.orgId))).length;
      }
      case "kyc": return kyc.filter((k) => k.status === "submitted" || k.status === "review").length;
      case "inbox": return care;
      default: return 0;
    }
  }, [item.badge, role, cases, people, approvals, leads, kyc, care]);
}

export function Notifications({ tone = "app" }: { tone?: "app" | "dark" }) {
  const events = useRoleEvents();
  const [seen, setSeen] = React.useState(0);
  const unread = Math.max(0, Math.min(9, events.filter((e) => Date.now() - new Date(e.at).getTime() < 6 * 36e5).length - seen));
  return (
    <PopoverP.Root onOpenChange={(o) => o && setSeen((s) => s + unread)}>
      <PopoverP.Trigger asChild>
        <button type="button" aria-label="Notifications" className={cn("relative grid size-9 place-items-center rounded-full transition-colors", tone === "dark" ? "text-white/80 hover:bg-white/10" : "text-muted hover:bg-surface-3 hover:text-foreground")}>
          <Icon name="bell" className="size-[18px]" />
          {unread > 0 && <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-white">{unread}</span>}
        </button>
      </PopoverP.Trigger>
      <PopoverP.Portal container={document.getElementById("frame-portal") ?? undefined}>
        <PopoverP.Content align="end" sideOffset={8} collisionPadding={12} className="z-[70] w-[min(380px,calc(100vw-24px))] rounded-[20px] bg-surface p-1.5 text-foreground shadow-3 hairline outline-none data-[state=open]:animate-enter">
          <div className="flex items-center justify-between px-3 pb-1 pt-2"><span className="text-[15px] font-semibold">Notifications</span><Badge tone="brand">{events.length}</Badge></div>
          <div className="max-h-[60vh] overflow-y-auto scrollbar-thin">
            {events.length === 0 && <Empty icon="bell" title="All caught up" text="New activity on your journeys appears here." />}
            {events.map((e) => (
              <button key={e.id} type="button" onClick={() => e.link && (window.location.hash = e.link)} className="flex w-full gap-3 rounded-[14px] px-3 py-2.5 text-start hover:bg-surface-3">
                <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full", e.tone === "success" ? "bg-success-soft text-success" : e.tone === "warning" ? "bg-warning-soft text-warning" : "bg-info-soft text-info")}>
                  <Icon name={e.tone === "success" ? "circle-check" : e.tone === "warning" ? "triangle-alert" : "info"} className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold leading-snug">{e.title}</span>
                  <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-muted">{e.detail}</span>
                  <span className="mt-1 block text-[12px] text-subtle">{ago(e.at)}</span>
                </span>
              </button>
            ))}
          </div>
        </PopoverP.Content>
      </PopoverP.Portal>
    </PopoverP.Root>
  );
}

/** Command palette: jump to any screen of this role, any property or any journey. */
export function useCommandK(open: () => void) {
  React.useEffect(() => {
    const on = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); } };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open]);
}

export function SearchPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const role = useRole();
  const props = useOS((s) => s.properties);
  const cases = useOS((s) => s.cases);
  const [q, setQ] = React.useState("");
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => { if (open) { setQ(""); setTimeout(() => ref.current?.focus(), 30); } }, [open]);
  if (!open) return null;
  const ql = q.toLowerCase();
  const navHits = role.nav.filter((n) => n.label.toLowerCase().includes(ql)).slice(0, 6);
  const propHits = q ? props.filter((p) => `${p.title} ${p.community}`.toLowerCase().includes(ql)).slice(0, 5) : [];
  const caseHits = q ? cases.filter((c) => `${c.title} ${c.ref}`.toLowerCase().includes(ql)).slice(0, 5) : [];
  const close = () => onOpenChange(false);
  return (
    <div className="absolute inset-0 z-[70] flex items-start justify-center bg-[rgb(0_20_18/0.35)] p-4 pt-[12vh] backdrop-blur-[2px]" onClick={close}>
      <div className="w-full max-w-[560px] overflow-hidden rounded-[20px] bg-surface shadow-3 hairline animate-enter" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-4">
          <Icon name="search" className="size-4 text-muted" />
          <input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && close()} placeholder="Search screens, homes and journeys" className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-subtle" />
          <kbd className="rounded-md bg-surface-3 px-1.5 py-0.5 text-[11px] text-muted">Esc</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-1.5 scrollbar-thin">
          {navHits.length > 0 && <Group title="Go to">{navHits.map((n) => <Row key={n.id} icon={n.icon} label={n.label} onClick={() => { go(n.id); close(); }} />)}</Group>}
          {propHits.length > 0 && <Group title="Homes">{propHits.map((p) => <Row key={p.id} icon="house" label={p.title} sub={p.community} onClick={() => { go(role.app === "consumer" ? "c.property" : "property", p.id); close(); }} />)}</Group>}
          {caseHits.length > 0 && <Group title="Journeys">{caseHits.map((c) => <Row key={c.id} icon="route" label={c.title} sub={c.ref} onClick={() => { go("case", c.id); close(); }} />)}</Group>}
          {q && !navHits.length && !propHits.length && !caseHits.length && <Empty icon="search" title="No results" text="Try a community, a building or a reference." />}
        </div>
      </div>
    </div>
  );
}
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="mb-1"><div className="px-3 pb-1 pt-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-subtle">{title}</div>{children}</div>;
}
function Row({ icon, label, sub, onClick }: { icon: string; label: string; sub?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-[12px] px-3 py-2 text-start hover:bg-surface-3">
      <Icon name={icon} className="size-4 text-muted" />
      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{label}</span>
      {sub && <span className="truncate text-[12px] text-muted">{sub}</span>}
    </button>
  );
}
