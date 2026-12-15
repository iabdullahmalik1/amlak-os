import * as React from "react";
import { motion } from "motion/react";
import { Dialog as DialogP } from "radix-ui";
import { go, useRoute } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";

/* Building blocks for the business modules: a header with figures, tabs that live in the URL, tiles, a side drawer. */

export function ModuleHeader({ icon, title, kpis, actions, sub }: { icon: string; title: string; kpis?: [string, React.ReactNode, React.ReactNode?][]; actions?: React.ReactNode; tone?: "brand" | "gold"; sub?: string }) {
  return (
    <div className="mb-6 animate-enter">
      <div className="flex flex-wrap items-end gap-3">
        <div className="me-auto min-w-0">
          <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.032em] md:text-[28px] md:leading-9">{title}</h1>
          {sub && <p className="mt-1 text-[13.5px] text-muted">{sub}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {kpis && (
        <div className="mt-5 grid grid-cols-2 overflow-hidden rounded-[18px] border border-[var(--border)] bg-surface shadow-1 md:grid-flow-col md:auto-cols-fr md:grid-cols-none">
          {kpis.map(([k, v, s2], i) => (
            <div key={k} className={cn("min-w-0 p-4 md:p-5", i % 2 === 1 && "border-s border-[var(--border)]", i >= 2 && "border-t border-[var(--border)] md:border-t-0", i > 0 && "md:border-s")}>
              <div className="flex items-center gap-1.5 truncate text-[12.5px] font-medium text-muted">{i === 0 && <Icon name={icon} className="size-4 text-brand-ink" />}{k}</div>
              <div className={cn("mt-1.5 truncate font-semibold tracking-[-0.03em] tabular", kpis.length >= 6 ? "text-[20px] leading-7 xl:text-[clamp(18px,1.55vw,26px)] xl:leading-8" : "text-[22px] leading-7 md:text-[26px] md:leading-8")} title={typeof v === "string" || typeof v === "number" ? String(v) : undefined}>{v}</div>
              {s2 && <div className="mt-0.5 truncate text-[12px] text-subtle">{s2}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Tabs kept in the address (?tab=), so a tab can be linked and survives a refresh. */
export function useTab<T extends string>(def: T): [T, (t: T) => void] {
  const r = useRoute();
  const tab = (r.query.get("tab") as T) || def;
  return [tab, (t: T) => go(r.screen, r.param, { tab: t })];
}

export function Tabs<T extends string>({ value, onChange, tabs, className }: { value: T; onChange: (v: T) => void; tabs: [T, string, number?][]; className?: string }) {
  return (
    <div className={cn("mb-5", className)}>
      <div role="tablist" className="pill-tabs">
        {tabs.map(([v, l, n]) => {
          const on = value === v;
          return (
            <button key={v} role="tab" aria-selected={on} type="button" onClick={() => onChange(v)} className={cn("relative inline-flex h-8 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-150", on ? "text-brand-fg" : "text-foreground hover:bg-surface")}>
              {on && <motion.span layoutId="mod-tab" className="absolute inset-0 rounded-full bg-brand shadow-[0_4px_14px_-6px_color-mix(in_oklab,var(--brand)_70%,transparent)]" transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
              <span className="relative">{l}</span>
              {n !== undefined && <span className={cn("relative min-w-[22px] rounded-full px-1.5 text-center text-[11px] font-bold leading-[18px] tabular", on ? "bg-white/90 text-[#062818]" : "bg-foreground text-background")}>{n}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Panel({ title, action, children, className, pad = true }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cn("rounded-[16px] border border-[var(--border)] bg-surface shadow-1", className)}>
      {title && <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-3.5"><div className="me-auto text-[14px] font-semibold">{title}</div>{action}</div>}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function DataTable({ head, rows, onRow, empty = "Nothing here", align, className }: { head: string[]; rows: React.ReactNode[][]; onRow?: (i: number) => void; empty?: string; align?: ("l" | "r")[]; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-[16px] border border-[var(--border)] bg-surface shadow-1 scrollbar-thin", className)}>
      <table className="w-full min-w-[720px] text-[13.5px]">
        <thead><tr className="border-b border-[var(--border)] text-[12.5px] text-muted">{head.map((h, i) => <th key={i} className={cn("px-4 py-3 font-medium", align?.[i] === "r" ? "text-end" : "text-start")}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} onClick={onRow ? () => onRow(i) : undefined} className={cn("border-b border-[var(--border)] transition-colors last:border-0", onRow && "cursor-pointer hover:bg-surface-2")}>
              {r.map((c, j) => <td key={j} className={cn("h-12 px-4 py-2.5 align-middle", align?.[j] === "r" && "text-end tabular")}>{c}</td>)}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={head.length} className="px-4 py-12 text-center text-muted">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function Drawer({ open, onOpenChange, title, sub, children, footer, width = 560 }: { open: boolean; onOpenChange: (o: boolean) => void; title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  const container = typeof document !== "undefined" ? document.getElementById("frame-portal") ?? undefined : undefined;
  return (
    <DialogP.Root open={open} onOpenChange={onOpenChange}>
      <DialogP.Portal container={container}>
        <DialogP.Overlay className="fixed inset-0 z-[60] bg-black/40 data-[state=open]:animate-fade" />
        <DialogP.Content aria-describedby={undefined} className="fixed inset-y-0 end-0 z-[61] flex w-full flex-col bg-background shadow-3 outline-none data-[state=open]:animate-[sheet-left_380ms_var(--ease-decel)]" style={{ maxWidth: width }}>
          <div className="flex items-start gap-3 border-b border-[var(--border)] px-6 py-4">
            <div className="min-w-0 flex-1"><DialogP.Title className="truncate text-[19px] font-bold tracking-[-0.02em]">{title}</DialogP.Title>{sub && <div className="mt-0.5 text-[13px] text-muted">{sub}</div>}</div>
            <DialogP.Close className="grid size-9 place-items-center rounded-full bg-surface-3 text-muted hover:text-foreground" aria-label="Close"><Icon name="x" className="size-4" /></DialogP.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 scrollbar-thin">{children}</div>
          {footer && <div className="border-t border-[var(--border)] px-6 py-4">{footer}</div>}
        </DialogP.Content>
      </DialogP.Portal>
    </DialogP.Root>
  );
}

export function Pairs({ rows, className }: { rows: [React.ReactNode, React.ReactNode][]; className?: string }) {
  return (
    <div className={cn("divide-y divide-[var(--border)] rounded-[14px] bg-surface-2 hairline", className)}>
      {rows.map(([k, v], i) => <div key={i} className="flex items-start justify-between gap-4 px-4 py-2.5 text-[13px]"><span className="shrink-0 text-muted">{k}</span><span className="min-w-0 text-end font-medium">{v}</span></div>)}
    </div>
  );
}

export function StatusDot({ tone }: { tone: "green" | "gold" | "red" | "grey" | "blue" }) {
  return <span className={cn("inline-block size-2 rounded-full", tone === "green" ? "bg-[#30d158] shadow-[0_0_6px_#30d158]" : tone === "gold" ? "bg-amlak-gold" : tone === "red" ? "bg-danger" : tone === "blue" ? "bg-info" : "bg-gray-7")} />;
}

export function Bar({ value, tone = "brand", className }: { value: number; tone?: "brand" | "gold" | "danger"; className?: string }) {
  return <div className={cn("h-1.5 overflow-hidden rounded-full bg-surface-3", className)}><motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} transition={{ duration: 0.7, ease: [0.2, 0, 0, 1] }} className={cn("h-full rounded-full", tone === "gold" ? "bg-amlak-gold" : tone === "danger" ? "bg-danger" : "bg-brand")} /></div>;
}

export const aedK = (n: number) => (Math.abs(n) >= 1e9 ? `AED ${(n / 1e9).toFixed(2)}B` : Math.abs(n) >= 1e6 ? `AED ${(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `AED ${(n / 1e3).toFixed(0)}K` : `AED ${n.toFixed(0)}`);
