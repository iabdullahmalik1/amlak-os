import * as React from "react";
/* Shared app blocks for v8 (docs/DESIGN-AUDIT-V8.md): icon tiles, Needs you, the Property Share entry and the
   DAO Proptech Consultants credit. Each block answers one question for the person and opens one place. */
import { motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { useT, useMoney } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn, sum } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Photo } from "@/ui/kit";
import { asset } from "@/site/kit";
import { useActions } from "./notify";
import { useHoldings } from "./common";
import { homeBrief } from "@/ai/insights";

/* ------------------------------------------------ Icon tile ------------------------------------------------ */

export type Tone = "brand" | "gold" | "blue" | "rose" | "violet" | "teal" | "neutral" | "orange";
const TONE: Record<Tone, string> = {
  brand: "bg-[#0c653a] text-white",
  gold: "bg-[#dfc42b] text-[#1d1700]",
  blue: "bg-[#005a50] text-white",
  rose: "bg-[#cc3333] text-white",
  violet: "bg-[#1b8f7f] text-white",
  teal: "bg-[#3f8d63] text-white",
  orange: "bg-[#a8670c] text-white",
  neutral: "bg-surface-3 text-foreground",
};

/** A rounded square with one icon, the way iOS Settings marks each row. */
export function IconTile({ icon, tone = "brand", size = 36, className }: { icon: string; tone?: Tone; size?: 28 | 32 | 36 | 44; className?: string }) {
  const r = size <= 28 ? "rounded-[8px]" : size <= 36 ? "rounded-[10px]" : "rounded-[12px]";
  const s = size === 28 ? "size-7" : size === 32 ? "size-8" : size === 36 ? "size-9" : "size-11";
  return <span className={cn("grid shrink-0 place-items-center", s, r, TONE[tone], className)}><Icon name={icon} className={size >= 44 ? "size-6" : size >= 36 ? "size-5" : "size-4"} /></span>;
}

/** A row of round actions with labels under them, as in Wallet and banking apps. */
export function QuickActions({ items, dark }: { items: { icon: string; label: string; onClick: () => void; primary?: boolean }[]; dark?: boolean }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((a) => (
        <button key={a.label} type="button" onClick={a.onClick} className="group flex flex-col items-center gap-1.5">
          <span className={cn("grid size-12 place-items-center rounded-full transition-transform group-active:scale-[0.92]",
            a.primary ? "bg-[#dfc42b] text-[#1d1700]" : dark ? "bg-white/12 text-white ring-1 ring-white/15" : "bg-surface-3 text-foreground ring-1 ring-[var(--border)]")}>
            <Icon name={a.icon} className="size-5" />
          </span>
          <span className={cn("text-[12px] font-medium", dark ? "text-white/85" : "text-foreground")}>{a.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------ Your money ------------------------------------------------ */

/** One number for all the person's money in Amlak: wallet, other currencies and Property Share. */
export function MoneyCard() {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const cash = useOS((s) => s.wallets[me.id] ?? 0);
  const holdings = useHoldings(me.id);
  const shares = sum(holdings, (h) => h.value);
  const total = cash + shares;
  return (
    <div className="relative mx-5 mt-4 overflow-hidden rounded-[24px] p-5 text-white" style={{ background: "radial-gradient(120% 90% at 100% 0%, rgb(223 196 43 / 0.20), transparent 52%), linear-gradient(160deg,#0b4a33,#052a20 62%,#03170f)" }}>
      <button type="button" onClick={() => go("c.wallet")} className="block w-full text-start">
        <span className="flex items-center gap-1.5 text-[13px] font-medium text-white/70">{t("Your money in Amlak", "أموالك في أملاك")}<Icon name="chevron-right" className="size-4 rtl:rotate-180" /></span>
        <span className="mt-1 block text-[34px] font-bold leading-none tracking-[-0.03em] tabular">{money(total, { decimals: true })}</span>
        <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-white/70 tabular">
          <span className="inline-flex items-center gap-1"><Icon name="wallet" className="size-3.5" />{t("Wallet", "المحفظة")} {money(cash)}</span>
          {shares > 0 && <span className="inline-flex items-center gap-1"><Icon name="chart-pie" className="size-3.5" />{t("Shares", "الحصص")} {money(shares)}</span>}
        </span>
      </button>
      <div className="mt-5">
        <QuickActions dark items={[
          { icon: "plus", label: t("Add money", "إضافة"), onClick: () => go("c.wallet", undefined, { add: "1" }), primary: true },
          { icon: "chart-pie", label: t("Property Share", "حصص"), onClick: () => go("c.explore", undefined, { purpose: "shares" }) },
          { icon: "arrow-up-right", label: t("Withdraw", "سحب"), onClick: () => go("c.wallet") },
          { icon: "clock", label: t("Activity", "النشاط"), onClick: () => go("c.activity") },
        ]} />
      </div>
    </div>
  );
}

/* ------------------------------------------------ Needs you ------------------------------------------------ */

const STEP_ICON: [RegExp, string, Tone][] = [
  [/pay|deposit|fund/i, "credit-card", "gold"], [/offer/i, "file-signature", "blue"], [/sign/i, "pen-line", "violet"],
  [/view/i, "calendar-check", "teal"], [/document|upload|proof|income/i, "file-text", "orange"],
];
const iconFor = (title: string): [string, Tone] => { const m = STEP_ICON.find(([re]) => re.test(title)); return m ? [m[1], m[2]] : ["circle-alert", "gold"]; };

/** The steps that are waiting for this person, each with the place to do it. Hidden when there are none. */
export function NeedsYou({ max = 2 }: { max?: number }) {
  const t = useT();
  const items = useActions();
  if (!items.length) return null;
  return (
    <section className="mt-6 px-5" aria-label={t("Needs you", "بانتظارك")}>
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[20px] font-bold tracking-[-0.02em]">{t("Needs you", "بانتظارك")}<span className="grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1.5 text-[12px] font-semibold text-white tabular">{items.length}</span></h2>
        {items.length > max && <button type="button" onClick={() => go("c.notifications")} className="text-[15px] font-medium text-brand-ink">{t("See all", "عرض الكل")}</button>}
      </div>
      <div className="overflow-hidden rounded-[18px] bg-surface edge">
        {items.slice(0, max).map((n) => {
          const [ic, tone] = iconFor(n.title);
          return (
            <button key={n.id} type="button" onClick={() => go(n.link[0], n.link[1])} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-4 py-3 text-start last:border-0 active:bg-surface-3">
              <IconTile icon={ic} tone={tone} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-semibold">{n.title}</span><span className="block truncate text-[13px] text-muted">{n.body}</span></span>
              <span className="inline-flex h-8 items-center rounded-full bg-brand px-3 text-[13px] font-semibold text-white">{t("Open", "فتح")}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------ Property Share ------------------------------------------------ */

const LEARNED = "amlak-learn.property-share";
export const learnedShare = () => { try { return localStorage.getItem(LEARNED) === "1"; } catch { return false; } };
export const markLearnedShare = () => { try { localStorage.setItem(LEARNED, "1"); } catch { /* private mode */ } };

/** The way into Property Share from Home: the idea in one line, a short explainer, and the open offers. */
export function ShareEntry({ variant = "buyer" }: { variant?: "buyer" | "owner" }) {
  const t = useT();
  const token = useOS((s) => s.tokens.find((x) => x.status === "Offer open"));
  const p = useOS((s) => s.properties.find((x) => x.id === token?.propertyId));
  const owner = variant === "owner";
  return (
    <section className="mx-5 mt-6 overflow-hidden rounded-[24px] bg-surface edge" aria-label="Property Share">
      <div className="relative">
        <Photo k={p?.images[0] ?? "c1"} className="h-[150px]" w={800} overlay />
        <span className="absolute start-4 top-4 inline-flex h-7 items-center gap-1.5 rounded-full bg-black/55 px-2.5 text-[12px] font-semibold text-white backdrop-blur-md"><Icon name="chart-pie" className="size-3.5 text-[#dfc42b]" />Property Share</span>
        <div className="absolute inset-x-4 bottom-3 text-white">
          <div className="text-[21px] font-bold leading-tight tracking-[-0.02em]">{owner ? t("Offer shares in a home you own.", "اعرض حصصاً في منزل تملكه.") : t("Own part of a rented home, from AED 500.", "امتلك جزءاً من منزل مؤجر بدءاً من 500 درهم.")}</div>
        </div>
      </div>
      <div className="grid grid-cols-3 divide-x divide-[var(--border)] border-b border-[var(--border)] py-3 text-center rtl:divide-x-reverse">
        {(owner
          ? [["coins", t("Raise cash", "سيولة")], ["users", t("Keep control", "تحكم")], ["badge-check", t("DLD recorded", "مسجل")]]
          : [["coins", t("From AED 500", "من 500")], ["calendar", t("Rent monthly", "إيجار شهري")], ["repeat", t("Sell any time", "بيع متى شئت")]]
        ).map(([ic, l]) => <div key={l} className="flex flex-col items-center gap-1 px-1"><Icon name={ic} className="size-5 text-brand-ink" /><span className="text-[12px] font-medium">{l}</span></div>)}
      </div>
      <div className="flex gap-2 p-3">
        <button type="button" onClick={() => go("c.learn", "property-share")} className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-surface-3 text-[15px] font-semibold"><Icon name="circle-play" className="size-5" />{t("How it works", "كيف يعمل")}</button>
        <button type="button" onClick={() => (owner ? go("c.owner") : go("c.explore", undefined, { purpose: "shares" }))} className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-brand text-[15px] font-semibold text-white">{owner ? t("Your homes", "منازلك") : t("See offers", "العروض")}<Icon name="arrow-right" className="size-4 rtl:rotate-180" /></button>
      </div>
    </section>
  );
}

/** A slim row that opens the explainer, for lists and detail pages. */
export function LearnRow({ className }: { className?: string }) {
  const t = useT();
  return (
    <button type="button" onClick={() => go("c.learn", "property-share")} className={cn("flex w-full items-center gap-3 rounded-[18px] bg-surface p-3 text-start edge active:scale-[0.99]", className)}>
      <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-[14px] bg-[linear-gradient(140deg,#0c653a,#03281a)] text-[#dfc42b]">
        <Icon name="circle-play" className="size-6" />
        <motion.span aria-hidden className="absolute inset-0 rounded-[14px] ring-2 ring-[#dfc42b]/60" animate={{ opacity: [0.8, 0, 0.8] }} transition={{ duration: 2.4, repeat: Infinity }} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold">{t("How Property Share works", "كيف تعمل حصص العقار")}</span>
        <span className="block text-[13px] text-muted">{t("Five short steps, about a minute", "خمس خطوات قصيرة، دقيقة واحدة")}</span>
      </span>
      <Icon name="chevron-right" className="size-5 text-subtle rtl:rotate-180" />
    </button>
  );
}

/* ------------------------------------------------ Credit ------------------------------------------------ */

/** The team that built Amlak OS, shown in footers and About. */
export function DaoCredit({ className, compact }: { className?: string; compact?: boolean }) {
  const dark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  return (
    <a href="https://daoproptech.com" target="_blank" rel="noreferrer" className={cn("flex flex-col items-center gap-2 text-center", className)} aria-label="Built by DAO Proptech Consultants">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">Built by</span>
      <img src={asset(dark ? "brand/dao-logo-w.png" : "brand/dao-logo.png")} alt="DAO Proptech Consultants" className={cn("w-auto", compact ? "h-7" : "h-9")} />
    </a>
  );
}

/* ------------------------------------------------ Amlak AI card ------------------------------------------------ */

/** A short Amlak AI read-out: what it noticed, what it is based on, and questions the person can ask next. */
export function AiCard({ title = "Amlak AI", basis, lines, questions, askHint, onAsk, className }: { title?: string; basis: string; lines: { icon: string; text: string; tone?: "good" | "note" }[]; questions?: string[]; askHint?: string; onAsk?: (q: string) => void; className?: string }) {
  if (!lines.length) return null;
  return (
    <div className={cn("relative overflow-hidden rounded-[18px] bg-surface p-4 edge", className)}>
      <div className="ai-gradient pointer-events-none absolute -end-16 -top-16 size-40 rounded-full opacity-[0.12] blur-2xl" />
      <div className="relative flex items-center gap-2">
        <span className="ai-gradient grid size-7 place-items-center rounded-full"><Icon name="sparkles" className="size-4 text-white" weight="fill" /></span>
        <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold leading-tight">{title}</span><span className="block text-[12px] text-muted">{basis}</span></span>
      </div>
      <ul className="relative mt-3 space-y-2.5">
        {lines.map((l) => (
          <li key={l.text} className="flex gap-2.5 text-[14px] leading-snug">
            <span className={cn("mt-px grid size-6 shrink-0 place-items-center rounded-full", l.tone === "good" ? "bg-brand-soft text-brand-ink" : l.tone === "note" ? "bg-gold-soft text-gold-ink" : "bg-surface-3 text-muted")}><Icon name={l.icon} className="size-3.5" /></span>
            <span>{l.text}</span>
          </li>
        ))}
      </ul>
      {questions && onAsk && askHint && <div className="relative mt-3.5 text-[12px] font-semibold text-muted">{askHint}</div>}
      {questions && onAsk && (
        <div className={cn("relative flex gap-1.5 overflow-x-auto scrollbar-none", askHint ? "mt-1.5" : "mt-3.5")}>
          {questions.map((q) => <button key={q} type="button" onClick={() => onAsk(q)} className="h-8 shrink-0 rounded-full bg-surface-3 px-3 text-[13px] font-medium active:scale-[0.97]">{q}</button>)}
        </div>
      )}
    </div>
  );
}

/** Today's brief on Home: up to three things Amlak AI noticed in the person's own holdings, offers and saved homes. */
export function AiBrief() {
  const me = usePersona();
  const holdings = useOS((s) => s.holdings);
  const tokens = useOS((s) => s.tokens);
  const saved = useOS((s) => s.saved);
  const listings = useOS((s) => s.listings);
  const tenancies = useOS((s) => s.tenancies);
  const lines = React.useMemo(() => homeBrief(me.id), [me.id, holdings, tokens, saved, listings, tenancies]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!lines.length) return null;
  return (
    <section className="mx-5 mt-4 overflow-hidden rounded-[20px] bg-surface edge" aria-label="Today, from Amlak AI">
      <button type="button" onClick={() => go("c.assistant")} className="flex w-full items-center gap-2 px-4 pt-3.5 text-start">
        <span className="ai-gradient grid size-6 place-items-center rounded-full"><Icon name="sparkles" className="size-3.5 text-white" weight="fill" /></span>
        <span className="flex-1 text-[14px] font-semibold">Today, from Amlak AI</span>
        <span className="text-[13px] font-semibold text-brand-ink">Ask</span>
      </button>
      <div className="mt-1.5 divide-y divide-[var(--border)]">
        {lines.map((l) => (
          <button key={l.text} type="button" onClick={() => go(l.to[0], l.to[1], l.to[2])} className="flex w-full items-center gap-3 px-4 py-3 text-start active:bg-surface-2">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", l.tone === "good" ? "bg-brand-soft text-brand-ink" : l.tone === "note" ? "bg-gold-soft text-gold-ink" : "bg-surface-3 text-muted")}><Icon name={l.icon} className="size-4" /></span>
            <span className="min-w-0 flex-1 text-[14.5px] leading-snug">{l.text}</span>
            <Icon name="chevron-right" className="size-4 shrink-0 text-gray-8 rtl:rotate-180" />
          </button>
        ))}
      </div>
    </section>
  );
}
