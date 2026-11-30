import * as React from "react";
import { motion } from "motion/react";
import { Dialog as DialogP } from "radix-ui";
import { go, useRoute } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";

/* Building blocks for the business modules: a header with figures, tabs that live in the URL, tiles, a side drawer. */

export function ModuleHeader({ icon, title, kpis, actions, tone = "brand" }: { icon: string; title: string; kpis?: [string, React.ReactNode, React.ReactNode?][]; actions?: React.ReactNode; tone?: "brand" | "gold" }) {
  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className={cn("grid size-11 place-items-center rounded-[14px]", tone === "gold" ? "bg-amlak-gold text-deep" : "bg-brand text-white")}><Icon name={icon} className="size-[22px]" /></span>
        <h1 className="me-auto text-[28px] font-bold tracking-[-0.025em]">{title}</h1>
        {actions}
      </div>
      {kpis && (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {kpis.map(([k, v, sub]) => (
            <div key={k} className="rounded-[16px] bg-surface p-4 hairline">
              <div className="truncate text-[12px] font-medium text-muted">{k}</div>
              <div className="mt-1 truncate text-[22px] font-bold tracking-[-0.02em] tabular">{v}</div>
              {sub && <div className="mt-0.5 truncate text-[12px] text-subtle">{sub}</div>}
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
    <div className={cn("mb-5 flex gap-1 overflow-x-auto border-b border-[var(--border)] scrollbar-none max-md:fade-x", className)}>
      {tabs.map(([v, l, n]) => (
        <button key={v} type="button" onClick={() => onChange(v)} className={cn("relative h-11 shrink-0 px-3.5 text-[14px] font-semibold transition-colors", value === v ? "text-foreground" : "text-muted hover:text-foreground")}>
          <span className="inline-flex items-center gap-2">{l}{n !== undefined && n > 0 && <span className="rounded-full bg-surface-3 px-1.5 text-[11px] tabular text-muted">{n}</span>}</span>
          {value === v && <motion.span layoutId="mod-tab" className="absolute inset-x-2 -bottom-px h-[2.5px] rounded-full bg-brand" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
        </button>
      ))}
    </div>
  );
}

export function Panel({ title, action, children, className, pad = true }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cn("rounded-[18px] bg-surface hairline", className)}>
      {title && <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-3.5"><div className="me-auto text-[15px] font-semibold">{title}</div>{action}</div>}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function DataTable({ head, rows, onRow, empty = "Nothing here", align, className }: { head: string[]; rows: React.ReactNode[][]; onRow?: (i: number) => void; empty?: string; align?: ("l" | "r")[]; className?: string }) {
  return (
    <div className={cn("overflow-x-auto rounded-[18px] bg-surface hairline", className)}>
      <table className="w-full min-w-[720px] text-[13px]">
        <thead><tr className="border-b border-[var(--border)] text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{head.map((h, i) => <th key={i} className={cn("px-4 py-3 font-semibold", align?.[i] === "r" ? "text-end" : "text-start")}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} onClick={onRow ? () => onRow(i) : undefined} className={cn("border-b border-[var(--border)] last:border-0", onRow && "cursor-pointer hover:bg-surface-2")}>
              {r.map((c, j) => <td key={j} className={cn("px-4 py-3 align-middle", align?.[j] === "r" && "text-end tabular")}>{c}</td>)}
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
  return <span className={cn("inline-block size-2 rounded-full", tone === "green" ? "bg-[#30d158] shadow-[0_0_6px_#30d158]" : tone === "gold" ? "bg-amlak-gold" : tone === "red" ? "bg-danger" : tone === "blue" ? "bg-[#3b82f6]" : "bg-gray-7")} />;
}

export function Bar({ value, tone = "brand", className }: { value: number; tone?: "brand" | "gold" | "danger"; className?: string }) {
  return <div className={cn("h-1.5 overflow-hidden rounded-full bg-surface-3", className)}><motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} transition={{ duration: 0.7, ease: [0.2, 0, 0, 1] }} className={cn("h-full rounded-full", tone === "gold" ? "bg-amlak-gold" : tone === "danger" ? "bg-danger" : "bg-brand")} /></div>;
}

export const aedK = (n: number) => (Math.abs(n) >= 1e9 ? `AED ${(n / 1e9).toFixed(2)}B` : Math.abs(n) >= 1e6 ? `AED ${(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `AED ${(n / 1e3).toFixed(0)}K` : `AED ${n.toFixed(0)}`);
