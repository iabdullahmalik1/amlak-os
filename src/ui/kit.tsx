import * as React from "react";
import { Dialog as DialogP } from "radix-ui";
import { cn, initials } from "@/lib/utils";
import { Icon } from "./icon";
import { avatar, fallbackFor, logo, photo } from "@/os/media";
import type { Org, Person } from "@/os/types";

/* --------------------------------- Button --------------------------------- */

type Variant = "primary" | "secondary" | "outline" | "ghost" | "gold" | "danger" | "dark" | "white";
const VARIANT: Record<Variant, string> = {
  primary: "bg-brand text-brand-fg hover:bg-brand-hover shadow-[0_6px_16px_-8px_color-mix(in_oklab,var(--brand)_70%,transparent)]",
  secondary: "bg-brand-soft text-brand-ink hover:bg-[color-mix(in_oklab,var(--brand-soft)_80%,var(--brand)_8%)]",
  outline: "bg-surface text-foreground hairline hover:bg-surface-3",
  ghost: "text-foreground hover:bg-surface-3",
  gold: "bg-amlak-gold text-deep hover:brightness-105 shadow-[0_6px_16px_-8px_rgb(223_196_43/0.8)]",
  danger: "bg-danger-soft text-danger hover:brightness-95",
  dark: "bg-deep text-white hover:bg-[#032c2e]",
  white: "bg-white text-deep hover:bg-white/90",
};
const SIZE = { sm: "h-8 px-3 text-[13px] gap-1.5", md: "h-10 px-4 text-[14px] gap-2", lg: "h-12 px-5 text-[15px] gap-2" };

export const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof SIZE; icon?: string; iconRight?: string; loading?: boolean; full?: boolean }>(
  function Button({ variant = "primary", size = "md", icon, iconRight, loading, full, className, children, disabled, ...rest }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled || loading}
        className={cn(
          "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full font-semibold tracking-[-0.01em] transition-[background-color,transform,box-shadow,filter] duration-150 active:scale-[0.98] disabled:opacity-45",
          VARIANT[variant], SIZE[size], full && "w-full", className,
        )}
        {...rest}
      >
        {loading ? <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" /> : icon ? <Icon name={icon} className={size === "sm" ? "size-3.5" : "size-4"} /> : null}
        {children}
        {iconRight && !loading && <Icon name={iconRight} className={size === "sm" ? "size-3.5" : "size-4"} />}
      </button>
    );
  },
);

export function IconButton({ icon, label, className, onClick, badge }: { icon: string; label: string; className?: string; onClick?: () => void; badge?: number }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={cn("relative grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-foreground", className)}>
      <Icon name={icon} className="size-[18px]" />
      {!!badge && <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-white">{badge}</span>}
    </button>
  );
}

/* ---------------------------------- Card ---------------------------------- */

export function Card({ className, children, onClick, as: As = "div" }: { className?: string; children: React.ReactNode; onClick?: () => void; as?: "div" | "button" | "section" }) {
  return (
    <As
      onClick={onClick}
      className={cn("rounded-[14px] border border-[var(--border)] bg-surface shadow-1", onClick && "cursor-pointer text-start transition-[box-shadow,transform] duration-200 hover:shadow-2 active:scale-[0.995]", className)}
    >
      {children}
    </As>
  );
}

export function CardHeader({ title, sub, icon, action, className }: { title: React.ReactNode; sub?: React.ReactNode; icon?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start gap-3 px-5 pb-3 pt-4", className)}>
      {icon && <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand-ink"><Icon name={icon} className="size-[17px]" /></span>}
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold tracking-[-0.015em]">{title}</div>
        {sub && <div className="mt-0.5 text-[13px] leading-snug text-muted">{sub}</div>}
      </div>
      {action}
    </div>
  );
}

/* --------------------------------- Badges --------------------------------- */

export type Tone = "neutral" | "brand" | "gold" | "success" | "warning" | "danger" | "info" | "dark";
const TONE: Record<Tone, string> = {
  neutral: "bg-surface-3 text-muted",
  brand: "bg-brand-soft text-brand-ink",
  gold: "bg-gold-soft text-gold-ink",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  dark: "bg-deep text-white",
};
export function Badge({ tone = "neutral", children, icon, dot, className }: { tone?: Tone; children: React.ReactNode; icon?: string; dot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex h-[22px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[11.5px] font-medium", TONE[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {icon && <Icon name={icon} className="size-3" />}
      {typeof children === "string" ? children.charAt(0).toUpperCase() + children.slice(1).replace(/-/g, " ") : children}
    </span>
  );
}

/* --------------------------- People, orgs, photos ------------------------- */

const AV_COLORS = ["#0c653a", "#005a50", "#7a6608", "#3a5a8a", "#7a3a5a", "#4a6a3a", "#2f4f4f", "#8a5a2a"];
export function Avatar({ person, size = 36, className, ring }: { person?: Pick<Person, "name" | "avatar">; size?: number; className?: string; ring?: boolean }) {
  const [err, setErr] = React.useState(false);
  if (!person) return <span className={cn("inline-block shrink-0 rounded-full bg-surface-3", className)} style={{ width: size, height: size }} />;
  const src = avatar(person.avatar);
  const color = AV_COLORS[person.name.length % AV_COLORS.length];
  return src && !err ? (
    <img src={src} alt="" onError={() => setErr(true)} width={size} height={size} className={cn("shrink-0 rounded-full object-cover", ring && "ring-2 ring-surface", className)} style={{ width: size, height: size }} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white", ring && "ring-2 ring-surface", className)} style={{ width: size, height: size, background: color, fontSize: Math.max(10, size * 0.36) }}>
      {initials(person.name)}
    </span>
  );
}

export function OrgLogo({ org, size = 36, className }: { org?: Pick<Org, "name" | "short" | "logo" | "color">; size?: number; className?: string }) {
  const [err, setErr] = React.useState(false);
  if (!org) return <span className={cn("inline-block shrink-0 rounded-[10px] bg-surface-3", className)} style={{ width: size, height: size }} />;
  const src = logo(org.logo);
  const r = Math.round(size * 0.26);
  return src && !err ? (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden bg-white hairline", className)} style={{ width: size, height: size, borderRadius: r, padding: Math.round(size * 0.1) }}>
      <img src={src} alt="" onError={() => setErr(true)} className="size-full object-contain" />
    </span>
  ) : (
    <span className={cn("grid shrink-0 place-items-center font-bold text-white", className)} style={{ width: size, height: size, borderRadius: r, background: org.color ?? "#1d1d1f", fontSize: Math.max(10, size * 0.34) }}>
      {(org.short ?? org.name).replace(/[^A-Za-z& ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
    </span>
  );
}

export function Photo({ k, alt = "", className, w = 1200, children, overlay }: { k: string; alt?: string; className?: string; w?: number; children?: React.ReactNode; overlay?: boolean }) {
  const [src, setSrc] = React.useState(() => photo(k, w));
  const [loaded, setLoaded] = React.useState(false);
  React.useEffect(() => { setSrc(photo(k, w)); setLoaded(false); }, [k, w]);
  return (
    <div className={cn("relative overflow-hidden bg-[linear-gradient(135deg,#0c653a22,#dfc42b22)]", className)}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => { const f = fallbackFor(k); if (src !== f) setSrc(f); }}
        className={cn("absolute inset-0 size-full object-cover transition-[opacity,transform] duration-500", loaded ? "opacity-100" : "opacity-0")}
      />
      {overlay && <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_20_16/0.72),rgb(0_20_16/0.08)_55%,transparent)]" />}
      {children}
    </div>
  );
}

/* ---------------------------------- Stats --------------------------------- */

export function Stat({ label, value, sub, icon, tone = "brand", trend, className }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: string; tone?: Tone; trend?: number; className?: string }) {
  return (
    <div className={cn("min-w-0 rounded-[14px] border border-[var(--border)] bg-surface p-4 shadow-1", className)}>
      <div className="flex items-center gap-2 text-[12.5px] font-medium text-muted">
        {icon && <Icon name={icon} className={cn("size-4", tone === "gold" || tone === "brand" ? "text-brand-ink" : "")} />}
        <span className="line-clamp-2 leading-tight sm:truncate">{label}</span>
      </div>
      <div className="mt-1.5 truncate text-[24px] font-semibold leading-8 tracking-[-0.03em] tabular">{value}</div>
      {(sub || trend !== undefined) && (
        <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
          {trend !== undefined && <span className={cn("inline-flex items-center font-semibold", trend >= 0 ? "text-success" : "text-danger")}><Icon name={trend >= 0 ? "arrow-up-right" : "trending-down"} className="size-3.5" />{Math.abs(trend).toFixed(1)}%</span>}
          {sub && <span className="truncate">{sub}</span>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Navigation -------------------------------- */

export function Segmented<T extends string>({ options, value, onChange, className, size = "md" }: { options: { value: T; label: string; icon?: string; count?: number }[]; value: T; onChange: (v: T) => void; className?: string; size?: "sm" | "md" }) {
  return (
    <div role="tablist" className={cn("pill-tabs", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} role="tab" aria-selected={on} type="button" onClick={() => onChange(o.value)}
            className={cn("inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[background-color,color,box-shadow] duration-150", size === "sm" ? "h-7 px-3 text-[12.5px]" : "h-8 px-3.5 text-[13px]", on ? "bg-brand text-brand-fg shadow-[0_4px_14px_-6px_color-mix(in_oklab,var(--brand)_70%,transparent)]" : "text-foreground hover:bg-surface")}>
            {o.icon && <Icon name={o.icon} className="size-3.5" />}
            {o.label}
            {o.count !== undefined && <span className={cn("min-w-[22px] rounded-full px-1.5 text-center text-[11px] font-bold leading-[18px] tabular", on ? "bg-white/90 text-[#062818]" : "bg-foreground text-background")}>{o.count.toLocaleString("en-US")}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Chips<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cn("h-8 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition-colors", o.value === value ? "bg-foreground text-background" : "bg-surface text-muted hairline hover:text-foreground")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------ Progress, misc ----------------------------- */

export function Progress({ value, tone = "brand", className, thin }: { value: number; tone?: "brand" | "gold" | "success" | "warning" | "danger"; className?: string; thin?: boolean }) {
  const bg = { brand: "bg-brand", gold: "bg-amlak-gold", success: "bg-success", warning: "bg-warning", danger: "bg-danger" }[tone];
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-surface-3", thin ? "h-1.5" : "h-2", className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-700 ease-[var(--ease-decel)]", bg)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Empty({ icon = "inbox", title, text, action, className }: { icon?: string; title: string; text?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="grid size-12 place-items-center rounded-2xl bg-surface-3 text-muted"><Icon name={icon} className="size-5" /></span>
      <div className="mt-3 text-[15px] font-semibold">{title}</div>
      {text && <p className="mt-1 max-w-sm text-[13px] text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, sub, actions, className }: { eyebrow?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-5 flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[13px] font-medium text-muted">{eyebrow}</div>}
        <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.032em] md:text-[28px] md:leading-9">{title}</h1>
        {sub && <p className="mt-1.5 max-w-2xl text-[14px] text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Section({ title, action, children, className, sub }: { title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; sub?: React.ReactNode }) {
  return (
    <section className={cn("mt-7", className)}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{title}</h2>
          {sub && <p className="mt-0.5 text-[13px] text-muted">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function LinkBtn({ children, onClick, icon = "chevron-right" }: { children: React.ReactNode; onClick?: () => void; icon?: string }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-0.5 text-[14px] font-semibold text-brand-ink hover:underline">
      {children}<Icon name={icon} className="size-4" />
    </button>
  );
}

export function KV({ rows, className }: { rows: [React.ReactNode, React.ReactNode][]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-[var(--border)]", className)}>
      {rows.map(([k, v], i) => (
        <div key={i} className="flex items-start justify-between gap-4 py-2.5 text-[14px]">
          <dt className="shrink-0 text-muted">{k}</dt>
          <dd className="min-w-0 text-end font-medium tabular">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cn("relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors duration-200", on ? "bg-brand" : "bg-gray-6")}>
      <span className={cn("absolute top-[3px] size-5 rounded-full bg-white shadow-1 transition-[left] duration-200", on ? "left-[21px]" : "left-[3px]")} />
    </button>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[13px] font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls = "h-10 w-full rounded-[10px] border border-[var(--border-strong)] bg-surface px-3 text-[14px] outline-none transition-[border-color,box-shadow] placeholder:text-subtle hover:border-gray-8 focus:border-brand focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand)_20%,transparent)]";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputCls, props.className)} />;
}
export function Select({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputCls, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%236e6e73%22 stroke-width=%222.5%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[position:right_14px_center] bg-no-repeat pe-9", props.className)}>{children}</select>;
}

/* ---------------------------------- Sheets --------------------------------- */

export function Sheet({ open, onOpenChange, title, sub, children, footer, wide }: { open: boolean; onOpenChange: (o: boolean) => void; title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const container = typeof document !== "undefined" ? document.getElementById("frame-portal") : null;
  return (
    <DialogP.Root open={open} onOpenChange={onOpenChange}>
      <DialogP.Portal container={container ?? undefined}>
        <DialogP.Overlay className="absolute inset-0 z-[60] bg-[rgb(0_20_18/0.38)] backdrop-blur-[2px] data-[state=open]:animate-fade" />
        <DialogP.Content
          className={cn(
            "absolute z-[61] flex flex-col bg-background shadow-3 outline-none",
            "inset-x-0 bottom-0 max-h-[92%] rounded-t-[26px] data-[state=open]:animate-[sheet-up_380ms_var(--ease-decel)]",
            "md:inset-y-3 md:left-auto md:right-3 md:max-h-none md:rounded-[24px] md:data-[state=open]:animate-[sheet-left_380ms_var(--ease-decel)]",
            wide ? "md:w-[min(720px,calc(100%-24px))]" : "md:w-[min(480px,calc(100%-24px))]",
          )}
        >
          <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-gray-6 md:hidden" />
          <div className="flex items-start gap-3 px-5 pb-3 pt-4 md:pt-5">
            <div className="min-w-0 flex-1">
              <DialogP.Title className="text-[19px] font-semibold tracking-[-0.02em]">{title}</DialogP.Title>
              {sub ? <DialogP.Description className="mt-0.5 text-[13px] text-muted">{sub}</DialogP.Description> : <DialogP.Description className="sr-only">Details</DialogP.Description>}
            </div>
            <DialogP.Close className="grid size-8 place-items-center rounded-full bg-surface-3 text-muted hover:text-foreground" aria-label="Close"><Icon name="x" className="size-4" /></DialogP.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 scrollbar-thin">{children}</div>
          {footer && <div className="border-t border-[var(--border)] px-5 py-3.5 safe-b">{footer}</div>}
        </DialogP.Content>
      </DialogP.Portal>
    </DialogP.Root>
  );
}

/* ---------------------------------- Charts --------------------------------- */

export function Sparkline({ data, className, color = "var(--brand)", fill = true, height = 40 }: { data: number[]; className?: string; color?: string; fill?: boolean; height?: number }) {
  const id = React.useId();
  if (data.length < 2) return <div className={className} style={{ height }} />;
  const w = 120;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, height - 3 - ((v - min) / (max - min || 1)) * (height - 6)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className={cn("w-full", className)} style={{ height }}>
      {fill && (
        <>
          <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.22" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
          <path d={`${d} L${w},${height} L0,${height} Z`} fill={`url(#${id})`} />
        </>
      )}
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function Donut({ parts, size = 120, thickness = 14, center }: { parts: { value: number; color: string }[]; size?: number; thickness?: number; center?: React.ReactNode }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={thickness} />
        {parts.map((p, i) => {
          const len = (p.value / total) * c;
          const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={thickness} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-off} strokeLinecap="round" />;
          off += len;
          return el;
        })}
      </svg>
      {center && <div className="absolute inset-0 grid place-items-center text-center">{center}</div>}
    </div>
  );
}

export function Bars({ data, labels, color = "var(--brand)", height = 120, format }: { data: number[]; labels?: string[]; color?: string; height?: number; format?: (n: number) => string }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-1.5" style={{ height }}>
      {data.map((v, i) => (
        <div key={i} className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <div className="relative w-full rounded-t-[6px] transition-[height] duration-700" style={{ height: `${(v / max) * (height - 18)}px`, background: color, opacity: 0.35 + 0.65 * ((i + 1) / data.length) }}>
            {format && <span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 text-[11px] font-semibold text-background group-hover:block">{format(v)}</span>}
          </div>
          {labels && <span className="w-full truncate text-center text-[10px] text-subtle">{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------- Table ---------------------------------- */

export function Table({ head, children, className }: { head: React.ReactNode[]; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto scrollbar-thin", className)}>
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[14px]">
        <thead>
          <tr>{head.map((h, i) => <th key={i} className="sticky top-0 border-b border-[var(--border)] bg-surface px-4 py-2.5 text-start text-[12px] font-semibold uppercase tracking-[0.04em] text-subtle first:ps-5 last:pe-5">{h}</th>)}</tr>
        </thead>
        <tbody className="[&_td.tabular]:whitespace-nowrap [&>tr:hover]:bg-surface-2 [&>tr>td]:border-b [&>tr>td]:border-[var(--border)] [&>tr:last-child>td]:border-0 [&>tr>td]:px-4 [&>tr>td]:py-3 [&>tr>td:first-child]:ps-5 [&>tr>td:last-child]:pe-5">{children}</tbody>
      </table>
    </div>
  );
}

export function Dot({ tone = "success", pulse }: { tone?: "success" | "warning" | "danger" | "neutral" | "gold"; pulse?: boolean }) {
  const c = { success: "bg-success", warning: "bg-warning", danger: "bg-danger", neutral: "bg-gray-8", gold: "bg-amlak-gold" }[tone];
  return (
    <span className="relative inline-flex size-2 shrink-0">
      {pulse && <span className={cn("absolute inset-0 rounded-full ping-soft", c)} />}
      <span className={cn("relative size-2 rounded-full", c)} />
    </span>
  );
}
