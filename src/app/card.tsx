/* The Amlak Card: a debit card on the Amlak wallet, issued with a licensed card partner. It spends the AED balance,
   rent received and investment returns, can round each purchase up into a Property Vault under a limit the customer
   sets, and can be frozen in one tap. Card art, controls and limits are designed here; the issuing partner, card
   network and its marks are set when the partner is chosen, so none is shown. */

import * as React from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { AmlakTile } from "@/brand/brand";
import { AppSheet, Btn } from "./ui";
import { useOS } from "@/os/store";

export interface CardState {
  issued: boolean;
  frozen: boolean;
  physical: "none" | "ordered" | "delivered";
  daily: number;
  online: boolean;
  abroad: boolean;
  roundUp: boolean;
  roundCap: number;
  last4: string;
}

const keyFor = (pid: string) => `amlak-card.${pid}`;
const DEFAULT = (pid: string): CardState => ({ issued: false, frozen: false, physical: "none", daily: 5000, online: true, abroad: true, roundUp: false, roundCap: 300, last4: String(1000 + ([...pid].reduce((n, c) => n + c.charCodeAt(0), 0) * 37) % 9000) });

export function useCard(pid: string): [CardState, (p: Partial<CardState>) => void] {
  const [s, setS] = React.useState<CardState>(() => { try { return { ...DEFAULT(pid), ...JSON.parse(localStorage.getItem(keyFor(pid)) ?? "{}") }; } catch { return DEFAULT(pid); } });
  const set = (p: Partial<CardState>) => setS((cur) => { const n = { ...cur, ...p }; try { localStorage.setItem(keyFor(pid), JSON.stringify(n)); } catch { /* */ } return n; });
  return [s, set];
}

/** The card itself: Amlak green with a brushed finish, the arch of the Amlak tile in gold, the full tile unaltered. */
export function AmlakCardArt({ name, last4, frozen, virtual, className, tilt = true }: { name: string; last4: string; frozen?: boolean; virtual?: boolean; className?: string; tilt?: boolean }) {
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [8, -8]), { stiffness: 160, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-10, 10]), { stiffness: 160, damping: 18 });
  const glare = useTransform(mx, [-0.5, 0.5], ["20%", "80%"]);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => { if (!tilt) return; const r = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - r.left) / r.width - 0.5); my.set((e.clientY - r.top) / r.height - 0.5); };
  return (
    <div className={cn("[perspective:1000px]", className)} onPointerMove={onMove} onPointerLeave={() => { mx.set(0); my.set(0); }}>
      <motion.div style={{ rotateX: rx, rotateY: ry }} className="relative aspect-[1.586] w-full overflow-hidden rounded-[18px] text-white shadow-[0_30px_60px_-24px_rgb(6_45_27/0.9),inset_0_1px_0_rgb(255_255_255/0.25)] [transform-style:preserve-3d]" aria-label={`Amlak Card ending ${last4}`} role="img">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#0f7a47_0%,#0C653A_32%,#063d24_68%,#032016_100%)]" />
        <div className="absolute inset-0 opacity-[0.16] [background-image:repeating-linear-gradient(90deg,rgb(255_255_255/0.5)_0px,rgb(255_255_255/0)_1px,rgb(255_255_255/0)_3px)]" />
        <svg className="absolute -right-[12%] -top-[30%] h-[150%] w-[80%] opacity-45" viewBox="0 0 100 120" fill="none" stroke="url(#acg)" strokeWidth="0.9" aria-hidden>
          <defs><linearGradient id="acg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f5e27a" /><stop offset="0.5" stopColor="#DFC42B" /><stop offset="1" stopColor="#8a7714" /></linearGradient></defs>
          {[14, 24, 34, 44, 54].map((r) => <path key={r} d={`M${50 - r} 120 V70 a${r} ${r} 0 0 1 ${r * 2} 0 V120`} />)}
        </svg>
        <motion.div className="pointer-events-none absolute inset-0 mix-blend-soft-light" style={{ background: useTransform(glare, (g) => `radial-gradient(120% 90% at ${g} 0%, rgb(255 255 255/0.45), transparent 55%)`) }} />
        <div className="absolute left-[6%] top-[9%] flex items-center gap-2.5">
          <AmlakTile size={34} className="rounded-[8px] shadow-[0_0_0_1.5px_#fff]" />
          <div className="leading-none"><div className="text-[15px] font-bold tracking-[-0.01em]">Amlak</div><div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-[#ead567]">{virtual ? "Virtual card" : "Debit"}</div></div>
        </div>
        {/* Chip and contactless mark */}
        <div className="absolute left-[7%] top-[43%] h-[17%] w-[13%] rounded-[5px] bg-[linear-gradient(135deg,#f7e48f,#c9a92a_55%,#f1dc7a)] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.18)]">
          <div className="absolute inset-[22%] rounded-[3px] border border-black/25" /><div className="absolute left-1/2 top-0 h-full w-px bg-black/20" /><div className="absolute left-0 top-1/2 h-px w-full bg-black/20" />
        </div>
        <svg className="absolute left-[23%] top-[45%] h-[13%] opacity-80" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M8.5 7.5a6 6 0 0 1 0 9" /><path d="M12 5a9.5 9.5 0 0 1 0 14" /><path d="M15.5 2.5a13 13 0 0 1 0 19" /></svg>
        <div className="absolute bottom-[10%] left-[7%] right-[7%] flex items-end justify-between gap-3">
          <div className="min-w-0"><div className="truncate text-[13px] font-semibold uppercase tracking-[0.12em] text-white/90">{name}</div><div className="mt-1 font-mono text-[14px] tracking-[0.18em] text-white/80">•••• {last4}</div></div>
          <div className="shrink-0 text-right text-[9px] font-semibold uppercase leading-tight tracking-[0.14em] text-white/55">Issued with<br />a licensed partner</div>
        </div>
        <AnimatePresence>{frozen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center bg-[#cfe6f5]/45 backdrop-blur-[3px]"><span className="flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[13px] font-semibold text-[#0a3a5c]"><Icon name="snowflake" className="size-4" />Frozen</span></motion.div>}</AnimatePresence>
      </motion.div>
    </div>
  );
}

/** The card in the wallet: issue it, use it, control it. */
export function CardSection({ personId, name }: { personId: string; name: string }) {
  const t = useT();
  const [c, set] = useCard(personId);
  const [open, setOpen] = React.useState<null | "limits" | "physical" | "issue">(null);
  if (!c.issued) {
    return (
      <div className="mx-4 mt-4 overflow-hidden rounded-[22px] bg-surface p-4 edge">
        <div className="flex items-center gap-4">
          {/* The full card drawn at its normal size and scaled down, so its text keeps its layout. */}
          <div className="relative aspect-[1.586] w-[42%] shrink-0 overflow-hidden rounded-[12px]" aria-hidden>
            <div className="absolute left-0 top-0 w-[340px] origin-top-left" style={{ transform: "scale(var(--s))", ["--s" as string]: "calc(var(--w) / 340)" }} ref={(el) => { if (el?.parentElement) el.style.setProperty("--w", String(el.parentElement.clientWidth)); }}>
              <AmlakCardArt name={name} last4={c.last4} virtual tilt={false} />
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[17px] font-bold tracking-[-0.01em]">{t("Get the Amlak Card", "احصل على بطاقة أملاك")}</div>
            <div className="mt-1 text-[13px] leading-snug text-muted">{t("Spend your rent and returns anywhere, or round up each purchase into a Property Vault. No annual fee.", "أنفق إيجارك وعوائدك في أي مكان")}</div>
          </div>
        </div>
        <Btn className="mt-3 w-full" onClick={() => setOpen("issue")}>{t("Get a virtual card now", "احصل على بطاقة افتراضية")}</Btn>
        <IssueSheet open={open === "issue"} onOpenChange={(o) => setOpen(o ? "issue" : null)} onIssue={() => { set({ issued: true }); setOpen(null); toast.success(t("Your Amlak Card is ready", "بطاقتك جاهزة"), { description: "Virtual card ready to use online and in your phone's wallet." }); }} />
      </div>
    );
  }
  return (
    <div className="mt-6">
      <div className="flex items-baseline justify-between px-5 pb-2"><span className="text-[20px] font-bold tracking-[-0.02em]">{t("Amlak Card", "بطاقة أملاك")}</span><span className="text-[12px] text-subtle">{c.physical === "ordered" ? t("Physical card on its way", "البطاقة في الطريق") : c.physical === "delivered" ? t("Physical and virtual", "فعلية وافتراضية") : t("Virtual", "افتراضية")}</span></div>
      <div className="px-4"><AmlakCardArt name={name} last4={c.last4} frozen={c.frozen} virtual={c.physical === "none"} /></div>
      <div className="mx-4 mt-3 grid grid-cols-4 gap-2">
        {[
          [c.frozen ? "sun" : "snowflake", c.frozen ? t("Unfreeze", "إلغاء التجميد") : t("Freeze", "تجميد"), () => { set({ frozen: !c.frozen }); toast(c.frozen ? "Card unfrozen" : "Card frozen", { description: c.frozen ? "Payments work again." : "No payments can be made until you unfreeze it." }); }],
          ["sliders-horizontal", t("Limits", "الحدود"), () => setOpen("limits")],
          ["smartphone", t("Phone wallet", "محفظة الهاتف"), () => toast.success("Added to your phone's wallet", { description: "Pay with your phone wherever contactless works. Sample flow." })],
          ["credit-card", c.physical === "none" ? t("Order card", "اطلب البطاقة") : t("Card", "البطاقة"), () => setOpen("physical")],
        ].map(([i, l, f]) => (
          <button key={String(l)} type="button" onClick={f as () => void} className="flex flex-col items-center gap-1.5 rounded-[18px] bg-surface py-3 edge active:scale-[0.98]"><span className="grid size-10 place-items-center rounded-full bg-surface-3 text-foreground"><Icon name={String(i)} className="size-5" /></span><span className="text-[12px] font-semibold">{String(l)}</span></button>
        ))}
      </div>
      <div className="mx-4 mt-3 overflow-hidden rounded-[18px] bg-surface edge">
        <Row icon="repeat" title={t("Round up into a Property Vault", "التقريب إلى خزينة عقارية")} sub={c.roundUp ? `${t("On, up to", "مفعّل حتى")} AED ${c.roundCap} ${t("a month", "شهرياً")}` : t("Each purchase rounds up to the next AED 10", "كل عملية تُقرّب إلى أقرب 10 دراهم")}>
          <Switch on={c.roundUp} onChange={(v) => { set({ roundUp: v }); toast(v ? "Round-ups on" : "Round-ups off", { description: v ? `Invested into the Income Vault each week, up to AED ${c.roundCap} a month. You can stop at any time.` : undefined }); }} label="Round up into a Property Vault" />
        </Row>
        <Row icon="wallet" title={t("Pays from", "يدفع من")} sub={t("AED wallet, including rent received and returns", "محفظة الدرهم")} />
        <Row icon="shield-check" title={t("Spending today", "إنفاق اليوم")} sub={`AED 0 ${t("of", "من")} ${c.daily.toLocaleString("en-US")}`} />
      </div>
      <LimitsSheet open={open === "limits"} onOpenChange={(o) => setOpen(o ? "limits" : null)} c={c} set={set} />
      <PhysicalSheet open={open === "physical"} onOpenChange={(o) => setOpen(o ? "physical" : null)} c={c} set={set} name={name} />
    </div>
  );
}

function Row({ icon, title, sub, children }: { icon: string; title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name={icon} className="size-[18px]" /></span>
      <div className="min-w-0 flex-1"><div className="text-[15px] font-medium">{title}</div>{sub && <div className="text-[12.5px] text-muted">{sub}</div>}</div>
      {children}
    </div>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-surface-3")}><span className={cn("absolute top-0.5 size-6 rounded-full bg-white shadow transition-[left]", on ? "left-[22px]" : "left-0.5")} /></button>;
}

function IssueSheet({ open, onOpenChange, onIssue }: { open: boolean; onOpenChange: (o: boolean) => void; onIssue: () => void }) {
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title="Your Amlak Card" footer={<Btn className="w-full" onClick={onIssue}>Agree and get my card</Btn>}>
      <ul className="space-y-3 px-1 text-[14.5px] leading-snug">
        {[
          ["badge-check", "Uses the identity you already verified. No new forms."],
          ["wallet", "Spends your AED wallet, including rent received and investment returns."],
          ["repeat", "Optional round-ups into a Property Vault, with a monthly cap you set."],
          ["snowflake", "Freeze, set limits and turn off online or overseas use in one tap."],
          ["file-text", "Issued with a licensed card partner under its terms, which you will see before the card goes live. Sample terms in this test."],
        ].map(([i, l]) => <li key={l} className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name={i} className="size-4" /></span><span className="pt-1">{l}</span></li>)}
      </ul>
    </AppSheet>
  );
}

function LimitsSheet({ open, onOpenChange, c, set }: { open: boolean; onOpenChange: (o: boolean) => void; c: CardState; set: (p: Partial<CardState>) => void }) {
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title="Limits and controls">
      <div className="space-y-4 px-1">
        <label className="block text-[14px] font-semibold">Daily spending limit: AED {c.daily.toLocaleString("en-US")}
          <input type="range" min={500} max={20000} step={500} value={c.daily} onChange={(e) => set({ daily: Number(e.target.value) })} className="mt-2 w-full accent-[#0C653A]" />
        </label>
        <label className="block text-[14px] font-semibold">Round-up cap each month: AED {c.roundCap}
          <input type="range" min={50} max={1000} step={50} value={c.roundCap} onChange={(e) => set({ roundCap: Number(e.target.value) })} className="mt-2 w-full accent-[#0C653A]" />
        </label>
        <div className="overflow-hidden rounded-[16px] bg-surface-2">
          <Row icon="globe" title="Online payments"><Switch on={c.online} onChange={(v) => set({ online: v })} label="Online payments" /></Row>
          <Row icon="plane" title="Payments abroad"><Switch on={c.abroad} onChange={(v) => set({ abroad: v })} label="Payments abroad" /></Row>
        </div>
      </div>
    </AppSheet>
  );
}

function PhysicalSheet({ open, onOpenChange, c, set, name }: { open: boolean; onOpenChange: (o: boolean) => void; c: CardState; set: (p: Partial<CardState>) => void; name: string }) {
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={c.physical === "none" ? "Order a physical card" : "Your physical card"}
      footer={c.physical === "none" ? <Btn className="w-full" onClick={() => { set({ physical: "ordered" }); onOpenChange(false); toast.success("Card ordered", { description: "Delivered to your registered address in 3 to 5 working days. Sample flow." }); }}>Order for free</Btn>
        : c.physical === "ordered" ? <Btn variant="secondary" className="w-full" onClick={() => { set({ physical: "delivered" }); onOpenChange(false); toast.success("Card activated"); }}>I have it: activate</Btn> : undefined}>
      <div className="px-1">
        <AmlakCardArt name={name} last4={c.last4} frozen={c.frozen} />
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{c.physical === "none" ? "A metal-finish card in Amlak green, delivered to the address on your verified identity." : c.physical === "ordered" ? "Your card is on its way. Activate it when it arrives; until then, use the virtual card." : "Your physical and virtual cards share one balance and one set of limits."}</p>
      </div>
    </AppSheet>
  );
}

/* Reinvest my rent: a standing mandate the customer sets and can cancel at any time (Phase 3 of the automation plan).
   It needs approval before it can move money, so the app saves the mandate and says plainly that it starts once
   approved. Amlak's kill switch in the admin panel pauses it. */
interface Mandate { on: boolean; pct: number; cap: number }
export function RentMandate({ personId }: { personId: string }) {
  const t = useT();
  const k = `amlak-mandate.${personId}`;
  const [m, setM] = React.useState<Mandate>(() => { try { return { on: false, pct: 50, cap: 2000, ...JSON.parse(localStorage.getItem(k) ?? "{}") }; } catch { return { on: false, pct: 50, cap: 2000 }; } });
  const paused = useOS((s) => !!(s.paused["all-money"] || s.paused["auto-invest"]));
  const [open, setOpen] = React.useState(false);
  const save = (p: Partial<Mandate>) => setM((v) => { const n = { ...v, ...p }; try { localStorage.setItem(k, JSON.stringify(n)); } catch { /* storage off */ } return n; });
  return (
    <div className="mx-4 mt-3 overflow-hidden rounded-[18px] bg-surface edge" data-testid="rent-mandate">
      <Row icon="repeat" title={t("Reinvest my rent", "إعادة استثمار الإيجار")} sub={m.on ? (paused ? t("Paused by Amlak for now", "متوقف مؤقتاً من أملاك") : `${m.pct}% ${t("of each rent payment, up to", "من كل دفعة إيجار، حتى")} AED ${m.cap.toLocaleString("en-US")} ${t("a month", "شهرياً")}`) : t("Put part of each rent payment into a Property Vault", "ضع جزءاً من كل دفعة إيجار في خزينة عقارية")}>
        <Switch on={m.on} onChange={(v) => { if (v) setOpen(true); else { save({ on: false }); toast(t("Mandate cancelled", "أُلغي التفويض")); } }} label={t("Reinvest my rent", "إعادة استثمار الإيجار")} />
      </Row>
      {m.on && <div className="flex items-center gap-2 border-t border-[var(--border)] px-4 py-2.5 text-[12.5px] text-muted"><span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold-ink">{t("Needs approval", "بانتظار الموافقة")}</span>{t("Saved. It starts once the service is approved; we will tell you first.", "محفوظ. يبدأ بعد الموافقة على الخدمة وسنخبرك أولاً.")}</div>}
      <AppSheet open={open} onOpenChange={setOpen} title={t("Reinvest my rent", "إعادة استثمار الإيجار")} footer={<Btn className="w-full" onClick={() => { save({ on: true }); setOpen(false); toast.success(t("Mandate saved", "تم حفظ التفويض"), { description: t("You can change or cancel it here at any time.", "يمكنك تعديله أو إلغاؤه هنا في أي وقت.") }); }}>{t("Save my mandate", "احفظ التفويض")}</Btn>}>
        <p className="text-[14px] text-muted">{t("Each time rent reaches your wallet, this share goes into the Income Vault. Nothing else moves without you.", "عند وصول الإيجار إلى محفظتك، تذهب هذه النسبة إلى خزينة الدخل.")}</p>
        <div className="mt-4 text-[13px] font-semibold">{t("Share of each rent payment", "نسبة كل دفعة إيجار")}</div>
        <div className="mt-2 grid grid-cols-4 gap-2">{[25, 50, 75, 100].map((p) => <button key={p} type="button" onClick={() => save({ pct: p })} className={cn("h-11 rounded-[12px] text-[15px] font-semibold", m.pct === p ? "bg-brand text-white" : "bg-surface-3")}>{p}%</button>)}</div>
        <div className="mt-4 text-[13px] font-semibold">{t("Most in one month", "الحد الأقصى في الشهر")}</div>
        <div className="mt-2 grid grid-cols-4 gap-2">{[500, 1000, 2000, 5000].map((c) => <button key={c} type="button" onClick={() => save({ cap: c })} className={cn("h-11 rounded-[12px] text-[14px] font-semibold tabular", m.cap === c ? "bg-brand text-white" : "bg-surface-3")}>{c.toLocaleString("en-US")}</button>)}</div>
        <ul className="mt-4 space-y-1.5 text-[13px] text-muted">
          {[t("Cancel any time, here, with one tap.", "ألغِ في أي وقت بنقرة واحدة."), t("Every reinvestment shows in your activity with its reason.", "كل عملية تظهر في نشاطك مع سببها."), t("Investments can fall as well as rise.", "قد تنخفض قيمة الاستثمارات كما قد ترتفع.")].map((x) => <li key={x} className="flex gap-2"><Icon name="circle-check" className="mt-0.5 size-4 shrink-0 text-brand-ink" />{x}</li>)}
        </ul>
      </AppSheet>
    </div>
  );
}
