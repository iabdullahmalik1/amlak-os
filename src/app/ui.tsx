import * as React from "react";
import { Dialog as DialogP } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { back, useRoute } from "@/lib/router";
import { useRole } from "@/os/store";
import { useT } from "@/lib/i18n";
import { Icon } from "@/ui/icon";

/* The Amlak app's own components. iOS proportions: 44pt targets, 17px body, inset grouped lists. */

const ScrollCtx = React.createContext<{ scrolled: boolean }>({ scrolled: false });

/** One app screen: a navigation bar that gains a title and a material once the large title scrolls away. */
export function Screen({ title, large = true, backTo: backProp, right, children, className, bleed, bar = true, tabbar: tabbarProp, onScroll }: {
  /** Where back leads when the screen was opened directly. Omit for the default; null hides back. */
  title?: React.ReactNode; large?: boolean; backTo?: string | null; right?: React.ReactNode; children: React.ReactNode; className?: string;
  /** Content starts under the status bar (hero images). */ bleed?: boolean; bar?: boolean; tabbar?: boolean; onScroll?: (y: number) => void;
}) {
  const route = useRoute();
  const role = useRole();
  // A tab's own screen has no back; every other screen always has one, so no screen is a dead end.
  const root = role.nav.some((t) => t.id === route.screen) && !route.param;
  const backTo = backProp === null ? undefined : backProp ?? (root ? undefined : "c.home");
  const tabbar = tabbarProp ?? root;
  const [y, setY] = React.useState(0);
  const scrolled = y > (large ? 44 : 4);
  return (
    <ScrollCtx.Provider value={{ scrolled }}>
      <div className="relative h-full">
        {bar && (
          <div className={cn("absolute inset-x-0 top-0 z-30 transition-[background-color,box-shadow] duration-200", scrolled ? "glass shadow-[0_1px_0_var(--border)]" : bleed ? "bg-transparent" : large ? "bg-transparent" : "glass shadow-[0_1px_0_var(--border)]")} style={{ paddingTop: "var(--status-h)" }}>
            <div className="flex h-11 items-center gap-1 px-2">
              <div className="flex min-w-[72px] items-center">
                {backTo !== undefined && (
                  <button type="button" aria-label="Back" onClick={() => back(backTo)} className={cn("flex h-9 items-center gap-0.5 rounded-full pe-2 ps-1 text-[17px] text-brand-ink", bleed && !scrolled && "bg-black/35 px-2 text-white backdrop-blur-md")}>
                    <Icon name="chevron-left" className="size-6 rtl:rotate-180" />
                  </button>
                )}
              </div>
              <div className={cn("min-w-0 flex-1 truncate text-center text-[17px] font-semibold transition-opacity duration-200", scrolled || (!large && !bleed) ? "opacity-100" : "opacity-0")}>{title}</div>
              <div className="flex min-w-[72px] items-center justify-end gap-1">{right}</div>
            </div>
          </div>
        )}
        <div
          data-app-scroll
          onScroll={(e) => { const v = (e.target as HTMLDivElement).scrollTop; setY(v); onScroll?.(v); }}
          className={cn("h-full overflow-y-auto overscroll-contain scrollbar-none", className)}
          style={{ paddingTop: bleed || !bar ? 0 : `calc(var(--status-h) + 44px)`, paddingBottom: tabbar ? 96 : 34 }}
        >
          {large && title && !bleed && <h1 className="px-5 pb-2 pt-1 text-[34px] font-bold leading-[1.1] tracking-[-0.025em]">{title}</h1>}
          {children}
        </div>
      </div>
    </ScrollCtx.Provider>
  );
}

export function useScrolled() {
  return React.useContext(ScrollCtx).scrolled;
}

export function BarButton({ icon, label, onClick, tone, badge }: { icon: string; label: string; onClick?: () => void; tone?: "light"; badge?: number }) {
  return (
    <button type="button" aria-label={badge ? `${label}, ${badge} new` : label} onClick={onClick}
      className={cn("relative grid size-10 shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-150 active:scale-[0.94]",
        tone === "light" ? "bg-black/40 text-white ring-1 ring-white/15 backdrop-blur-xl" : "bg-surface-3 text-foreground ring-1 ring-[var(--border)] hover:bg-surface-2")}>
      <Icon name={icon} className="size-5" />
      {!!badge && <span className="absolute -end-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-[5px] text-[11px] font-semibold leading-none text-white ring-2 ring-background tabular">{badge > 9 ? "9+" : badge}</span>}
    </button>
  );
}

/* --------------------------------- Lists ---------------------------------- */

export function Group({ title, children, className, footer, action }: { title?: React.ReactNode; children: React.ReactNode; className?: string; footer?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className={cn("mx-4 mt-6", className)}>
      {(title || action) && (
        <div className="mb-2 flex items-end justify-between px-1">
          {title && <h2 className="text-[20px] font-bold tracking-[-0.02em]">{title}</h2>}
          {action}
        </div>
      )}
      <div className="overflow-hidden rounded-[16px] bg-surface edge">{children}</div>
      {footer && <div className="mt-1.5 px-4 text-[13px] text-subtle">{footer}</div>}
    </section>
  );
}

export function Row({ icon, iconBg, leading, title, sub, value, valueSub, chevron = true, onClick, danger, className }: {
  icon?: string; iconBg?: string; leading?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; value?: React.ReactNode; valueSub?: React.ReactNode;
  chevron?: boolean; onClick?: () => void; danger?: boolean; className?: string;
}) {
  const As = onClick ? "button" : "div";
  return (
    <As type={onClick ? "button" : undefined} onClick={onClick} className={cn("group flex w-full items-center gap-3 ps-4 text-start transition-colors", onClick && "active:bg-surface-3", className)}>
      {leading ?? (icon && <span className="grid size-[30px] shrink-0 place-items-center rounded-[8px] text-white" style={{ background: iconBg ?? "var(--brand)" }}><Icon name={icon} className="size-[17px]" /></span>)}
      <span className="flex min-w-0 flex-1 items-center gap-3 border-b border-[var(--border)] py-3 pe-4 group-last:border-0">
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-[16px] leading-snug", danger && "text-danger")}>{title}</span>
          {sub && <span className="mt-0.5 block truncate text-[13px] text-muted">{sub}</span>}
        </span>
        {(value || valueSub) && (
          <span className="shrink-0 text-end">
            {value && <span className="block text-[15px] text-muted tabular">{value}</span>}
            {valueSub && <span className="block text-[12px] text-subtle tabular">{valueSub}</span>}
          </span>
        )}
        {chevron && onClick && <Icon name="chevron-right" className="size-[18px] shrink-0 text-gray-8 rtl:rotate-180" />}
      </span>
    </As>
  );
}

export function SectionHead({ title, action, onAction, className }: { title: React.ReactNode; action?: string; onAction?: () => void; className?: string }) {
  return (
    <div className={cn("flex items-end justify-between px-5 pb-2.5 pt-7", className)}>
      <h2 className="text-[20px] font-bold tracking-[-0.02em]">{title}</h2>
      {action && <button type="button" onClick={onAction} className="text-[15px] text-brand-ink">{action}</button>}
    </div>
  );
}

export function HScroll({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 scrollbar-none [&>*]:snap-start", className)}>{children}</div>;
}

/* -------------------------------- Controls --------------------------------- */

export function Btn({ children, onClick, variant = "primary", icon, disabled, loading, className, size = "lg" }: {
  children: React.ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "plain" | "gold" | "light" | "danger"; icon?: string; disabled?: boolean; loading?: boolean; className?: string; size?: "lg" | "md" | "sm";
}) {
  const v = {
    primary: "bg-brand text-white shadow-[0_10px_24px_-12px_color-mix(in_oklab,var(--brand)_90%,transparent)]",
    secondary: "bg-surface-3 text-foreground",
    plain: "text-brand-ink",
    gold: "bg-[linear-gradient(180deg,#ecd453,#d4b81f)] text-[#1d1700] shadow-[0_10px_24px_-12px_rgb(223_196_43/0.9)]",
    light: "bg-white text-black",
    danger: "bg-danger-soft text-danger",
  }[variant];
  const s = { lg: "h-[52px] rounded-[14px] px-5 text-[17px]", md: "h-11 rounded-[12px] px-4 text-[15px]", sm: "h-8 rounded-full px-3.5 text-[14px]" }[size];
  return (
    <button type="button" onClick={() => { haptic(); onClick?.(); }} disabled={disabled || loading} className={cn("press inline-flex select-none items-center justify-center gap-2 font-semibold transition-[transform,filter,opacity] duration-150 active:scale-[0.97] active:brightness-95 disabled:opacity-40", v, s, className)}>
      {loading ? <span className="size-5 animate-spin rounded-full border-2 border-current border-r-transparent" /> : icon && <Icon name={icon} className={size === "sm" ? "size-4" : "size-5"} />}
      {children}
    </button>
  );
}

/** Light tap feedback on phones that support it. */
export const haptic = (ms = 8) => { try { if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(ms); } catch { /* not supported */ } };

/** Share a screen: the phone's share sheet where there is one, otherwise the link is copied. */
export async function shareLink(title: string, text: string) {
  haptic();
  const url = location.href;
  try {
    if (navigator.share) { await navigator.share({ title, text, url }); return; }
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast.success("Link copied", { description: "Paste it into WhatsApp, Instagram or an email." });
  } catch { /* the person closed the share sheet */ }
}

/** A designed empty state: what will appear here, and the one action that fills it. */
export function AppEmpty({ icon, title, text, action, onAction, className }: { icon: string; title: string; text?: string; action?: string; onAction?: () => void; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }} className={cn("flex flex-col items-center px-8 py-12 text-center", className)}>
      <span className="relative grid size-20 place-items-center">
        <motion.span aria-hidden className="absolute inset-0 rounded-full bg-brand/15" animate={{ scale: [1, 1.18, 1], opacity: [0.7, 0.2, 0.7] }} transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }} />
        <span className="relative grid size-16 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name={icon} className="size-7" /></span>
      </span>
      <div className="mt-5 text-[19px] font-semibold tracking-[-0.01em]">{title}</div>
      {text && <div className="mt-1.5 max-w-[280px] text-[15px] leading-relaxed text-muted">{text}</div>}
      {action && <Btn size="md" className="mt-6" onClick={onAction}>{action}</Btn>}
    </motion.div>
  );
}

/** The action area that sits above the home indicator. */
export function Dock({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("absolute inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-background/90 px-4 pb-[30px] pt-3 backdrop-blur-xl", className)}>{children}</div>;
}

export function Segment<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: [T, string][]; className?: string }) {
  return (
    <div className={cn("relative grid rounded-[10px] bg-surface-3 p-[2px]", className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)} className={cn("relative z-10 h-8 truncate rounded-[8px] px-2 text-[13px] font-semibold transition-colors", value === v ? "text-foreground" : "text-muted")}>
          {value === v && <motion.span layoutId={`seg-${options.map((o) => o[0]).join("")}`} className="absolute inset-0 -z-10 rounded-[8px] bg-surface shadow-[0_3px_8px_rgb(0_0_0/0.12),0_0_0_0.5px_rgb(0_0_0/0.04)] dark:bg-gray-6" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          {label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ on, children, onClick, icon }: { on?: boolean; children: React.ReactNode; onClick?: () => void; icon?: string }) {
  return (
    <button type="button" onClick={onClick} className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium transition-colors", on ? "bg-foreground text-background" : "bg-surface text-foreground edge")}>
      {icon && <Icon name={icon} className="size-4" />}
      {children}
    </button>
  );
}

export function Ring({ value, size = 64, stroke = 6, color = "var(--brand)", track = "var(--surface-3)", children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(1, value))) }} transition={{ duration: 1.1, ease: [0.2, 0, 0, 1] }} />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center text-center">{children}</div>}
    </div>
  );
}

/** Counts up to a number once on mount. */
export function CountUp({ value, format, duration = 900 }: { value: number; format: (n: number) => string; duration?: number }) {
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(value); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setN(value * (1 - Math.pow(2, -10 * p)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{format(n)}</>;
}

export function Keypad({ onKey }: { onKey: (k: string) => void }) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "del"];
  return (
    <div className="grid grid-cols-3 gap-1 px-2">
      {keys.map((k) => (
        <button key={k} type="button" onClick={() => onKey(k)} className="grid h-[52px] place-items-center rounded-[12px] text-[24px] font-medium transition-colors active:bg-surface-3">
          {k === "del" ? <Icon name="delete" className="size-6 rtl:rotate-180" /> : k}
        </button>
      ))}
    </div>
  );
}

/** Wizard progress: thin segments and a step count. */
export function Steps({ at, total, className }: { at: number; total: number; className?: string }) {
  return (
    <div className={cn("flex gap-1", className)}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-surface-3">
          <motion.span className="block h-full rounded-full bg-brand" initial={false} animate={{ width: i < at ? "100%" : i === at ? "45%" : "0%" }} transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }} />
        </span>
      ))}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block px-1 text-[13px] font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block px-1 text-[12px] text-subtle">{hint}</span>}
    </label>
  );
}
export const inputCls = "h-[50px] w-full rounded-[14px] bg-surface px-4 text-[17px] edge outline-none transition-shadow placeholder:text-subtle focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand)_30%,transparent)]";

/** A range control with a filled track. */
export function Slider({ value, min, max, step = 1, onChange }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <input type="range" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))}
      className="amlak-range h-7 w-full cursor-pointer appearance-none bg-transparent"
      style={{ ["--pct" as string]: `${pct}%` }} />
  );
}

/* --------------------------------- Sheets ---------------------------------- */

/** A bottom sheet inside the phone, with a grabber and a detent that fits its content. */
export function AppSheet({ open, onOpenChange, title, children, footer, full }: { open: boolean; onOpenChange: (o: boolean) => void; title?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; full?: boolean }) {
  const container = typeof document !== "undefined" ? document.getElementById("app-portal") : null;
  const t = useT();
  return (
    <DialogP.Root open={open} onOpenChange={onOpenChange}>
      <DialogP.Portal container={container ?? undefined}>
        <DialogP.Overlay className="absolute inset-0 z-[80] bg-black/45 data-[state=open]:animate-fade" />
        <DialogP.Content aria-describedby={undefined} className={cn("absolute inset-x-0 bottom-0 z-[81] flex flex-col rounded-t-[22px] bg-background shadow-3 outline-none data-[state=open]:animate-[sheet-up_420ms_var(--ease-decel)]", full ? "top-[54px]" : "max-h-[88%]")}>
          <div className="mx-auto mt-2 h-[5px] w-9 shrink-0 rounded-full bg-gray-6" />
          <div className="flex shrink-0 items-center gap-2 px-4 pb-1 pt-2">
            <DialogP.Title className="min-w-0 flex-1 truncate ps-1 text-[20px] font-bold tracking-[-0.02em]">{title ?? ""}</DialogP.Title>
            <DialogP.Close aria-label={t("Close", "إغلاق")} className="grid size-8 place-items-center rounded-full bg-surface-3 text-muted"><Icon name="x" className="size-4" /></DialogP.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-2 scrollbar-none">{children}</div>
          {footer && <div className="shrink-0 border-t border-[var(--border)] px-4 pb-[30px] pt-3">{footer}</div>}
        </DialogP.Content>
      </DialogP.Portal>
    </DialogP.Root>
  );
}

/** Full-screen confirmation with a drawn tick. */
export function Done({ title, sub, children, onDone, doneLabel }: { title: string; sub?: React.ReactNode; children?: React.ReactNode; onDone: () => void; doneLabel?: string }) {
  const t = useT();
  return (
    <div className="flex h-full flex-col items-center px-6 pb-[34px] text-center" style={{ paddingTop: "calc(var(--status-h) + 80px)" }}>
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="grid size-[88px] place-items-center rounded-full bg-brand text-white shadow-[0_20px_50px_-16px_var(--brand)]">
        <svg viewBox="0 0 24 24" className="size-11" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"><motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2, duration: 0.45 }} /></svg>
      </motion.div>
      <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-6 text-[28px] font-bold leading-tight tracking-[-0.025em]">{title}</motion.h1>
      {sub && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="mt-2 text-[16px] text-muted">{sub}</motion.p>}
      <div className="mt-6 w-full">{children}</div>
      <Btn className="mt-auto w-full" onClick={onDone}>{doneLabel ?? t("Done", "تم")}</Btn>
    </div>
  );
}

/** Sign with UAE Pass: the request goes to the UAE Pass app and comes back confirmed. */
export function UaePassSheet({ open, onOpenChange, title, lines, onConfirmed }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; lines: [string, string][]; onConfirmed: () => void }) {
  const t = useT();
  const [stage, setStage] = React.useState<"review" | "waiting" | "ok">("review");
  React.useEffect(() => { if (open) setStage("review"); }, [open]);
  const start = () => {
    setStage("waiting");
    setTimeout(() => setStage("ok"), 1900);
    setTimeout(() => { onConfirmed(); onOpenChange(false); }, 2700);
  };
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={title}
      footer={stage === "review" ? <Btn className="w-full !bg-[#1b1b1b] text-white dark:!bg-white dark:text-black" onClick={start}><img src={`${import.meta.env.BASE_URL}logos/x-uaepass.png`} alt="" className="size-6 rounded-[6px] bg-white object-contain p-0.5" />{t("Sign with UAE Pass", "التوقيع عبر الهوية الرقمية")}</Btn> : undefined}>
      <AnimatePresence mode="wait">
        {stage === "review" ? (
          <motion.dl key="r" exit={{ opacity: 0 }} className="overflow-hidden rounded-[16px] bg-surface edge">
            {lines.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3 text-[15px] last:border-0">
                <dt className="text-muted">{k}</dt><dd className="text-end font-semibold tabular">{v}</dd>
              </div>
            ))}
          </motion.dl>
        ) : (
          <motion.div key="w" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center py-8 text-center">
            <div className="relative grid size-24 place-items-center">
              <span className={cn("absolute inset-0 rounded-full border-2", stage === "ok" ? "border-brand" : "border-surface-3")} />
              {stage === "waiting" && <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand" />}
              {stage === "ok" ? <Icon name="check" className="size-10 text-brand" /> : <Icon name="fingerprint" className="size-10 text-muted" />}
            </div>
            <div className="mt-4 text-[17px] font-semibold">{stage === "ok" ? t("Signed", "تم التوقيع") : t("Approve in UAE Pass", "وافق في تطبيق الهوية الرقمية")}</div>
            <div className="mt-1 text-[14px] text-muted">{stage === "ok" ? t("Returning to Amlak", "العودة إلى أملاك") : t("A request is waiting on your phone", "طلب بانتظارك على هاتفك")}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppSheet>
  );
}

export function Pill({ children, tone = "neutral", className }: { children: React.ReactNode; tone?: "neutral" | "brand" | "gold" | "warning" | "danger" | "info" | "dark"; className?: string }) {
  const c = {
    neutral: "bg-surface-3 text-muted",
    brand: "bg-brand-soft text-brand-ink",
    gold: "bg-gold-soft text-gold-ink",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    info: "bg-info-soft text-info",
    dark: "bg-black/55 text-white backdrop-blur-md",
  }[tone];
  return <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold", c, className)}>{children}</span>;
}

export function Skel({ className }: { className?: string }) {
  return <span className={cn("skeleton block", className)} />;
}
