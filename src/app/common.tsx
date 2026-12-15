import * as React from "react";
import { motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { COMMUNITIES } from "@/os/seed/properties";
import { useMoney, useT, useDate, useLang } from "@/lib/i18n";
import { cn, num } from "@/lib/utils";
import { listingPrice, monthlyFinance } from "@/lib/price";
import { go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Photo } from "@/ui/kit";
import type { Case, Listing, Property } from "@/os/types";

/* ---------------------------------- Data ---------------------------------- */

export function useMyCases() {
  const me = usePersona();
  const cases = useOS((s) => s.cases);
  return React.useMemo(() => cases.filter((c) => c.parties.customer === me.id || c.parties.landlord === me.id), [cases, me.id]);
}

export function useHoldings(personId: string) {
  const holdings = useOS((s) => s.holdings);
  const tokens = useOS((s) => s.tokens);
  const funds = useOS((s) => s.funds);
  const properties = useOS((s) => s.properties);
  return React.useMemo(() => holdings.filter((h) => h.personId === personId && h.units > 0).map((h) => {
    const t = tokens.find((x) => x.id === h.assetId);
    const f = funds.find((x) => x.id === h.assetId);
    const p = t ? properties.find((x) => x.id === t.propertyId) : undefined;
    const price = t ? (t.status === "Live" ? t.lastPrice : t.price) : f?.nav ?? 0;
    const value = h.units * price;
    return { ...h, token: t, fund: f, property: p, price, value, gain: value - h.cost, name: p?.building ?? f?.name ?? h.assetId, symbol: t?.symbol ?? f?.short ?? "" };
  }), [holdings, tokens, funds, properties, personId]);
}

export function useListingRows(filter?: (l: Listing, p: Property) => boolean) {
  const listings = useOS((s) => s.listings);
  const properties = useOS((s) => s.properties);
  return React.useMemo(() => listings.filter((l) => l.status === "live").map((l) => ({ l, p: properties.find((x) => x.id === l.propertyId)! })).filter((r) => r.p && (!filter || filter(r.l, r.p))), [listings, properties, filter]);
}

/** Price per square foot and an Amlak estimate range, from the property's own record. */
export function estimateFor(p: Property) {
  const mid = p.value;
  return { low: Math.round(mid * 0.955 / 1000) * 1000, mid, high: Math.round(mid * 1.05 / 1000) * 1000, psf: Math.round(mid / p.area) };
}

/* ------------------------------ Customer copy ------------------------------ */

type M = { en: string; ar: string; hide?: boolean };
/** How each step reads to the customer. Internal steps are hidden or folded into the next one. */
export const MILESTONES: Record<string, Record<string, M>> = {
  buy: {
    shortlist: { en: "Home shortlisted", ar: "تمت إضافة المنزل" }, budget: { en: "Budget confirmed", ar: "تم تأكيد الميزانية" }, viewing: { en: "Viewing", ar: "المعاينة" },
    offer: { en: "Offer sent", ar: "تم إرسال العرض" }, accept: { en: "Offer accepted, Form F signed", ar: "قبول العرض وتوقيع العقد" }, noc: { en: "Developer NOC", ar: "شهادة عدم ممانعة المطور" },
    funds: { en: "Deposit and funds", ar: "الدفعة والمبالغ" }, transfer: { en: "Transfer at the trustee", ar: "نقل الملكية لدى أمين التسجيل" }, title: { en: "Title deed issued", ar: "إصدار سند الملكية" },
  },
  rent: {
    find: { en: "Home chosen", ar: "تم اختيار المنزل" }, income: { en: "Income proof shared", ar: "مشاركة إثبات الدخل" }, accept: { en: "Landlord accepted", ar: "قبول المالك" },
    sign: { en: "Sign tenancy contract", ar: "توقيع عقد الإيجار" }, ejari: { en: "Ejari registered", ar: "تسجيل إيجاري" }, pay: { en: "First payment", ar: "الدفعة الأولى" }, movein: { en: "Keys", ar: "استلام المفاتيح" },
  },
  homefin: {
    request: { en: "Application", ar: "الطلب" }, consent: { en: "Bank data shared", ar: "مشاركة البيانات البنكية" }, screen: { en: "Checks", ar: "التحقق", hide: true },
    income: { en: "Income verified", ar: "التحقق من الدخل" }, route: { en: "Sent to banks", ar: "إرسال إلى البنوك" }, offers: { en: "Offers received", ar: "استلام العروض" },
    choose: { en: "Choose your offer", ar: "اختر العرض" }, valuation: { en: "Valuation", ar: "التقييم" }, approval: { en: "Final offer letter", ar: "خطاب العرض النهائي" },
    takaful: { en: "Home and life takaful", ar: "التكافل" }, register: { en: "Mortgage registered", ar: "تسجيل الرهن" }, service: { en: "Funds released", ar: "صرف التمويل" },
  },
  rentfin: {
    choose: { en: "Monthly plan chosen", ar: "اختيار الدفع الشهري" }, salary: { en: "Salary confirmed", ar: "تأكيد الراتب" }, approve: { en: "Approved", ar: "الموافقة" },
    fund: { en: "Landlord paid for the year", ar: "دفع الإيجار السنوي للمالك" }, collect: { en: "Monthly payments", ar: "الدفعات الشهرية" },
  },
  offplan: { reserve: { en: "Unit reserved", ar: "حجز الوحدة" }, deposit: { en: "Booking payment", ar: "دفعة الحجز" }, oqood: { en: "Sale and purchase agreement", ar: "اتفاقية البيع والشراء" }, confirm: { en: "Registered with DLD", ar: "التسجيل لدى الدائرة" }, plan: { en: "Payment plan active", ar: "خطة الدفع" } },
  movein: { request: { en: "Services chosen", ar: "اختيار الخدمات" }, dewa: { en: "DEWA in your name", ar: "تفعيل ديوا" }, internet: { en: "Internet installed", ar: "تركيب الإنترنت" }, done: { en: "All set", ar: "اكتمل" } },
  invest: { order: { en: "Order placed", ar: "تم الطلب" }, eligibility: { en: "Checks", ar: "التحقق", hide: true }, cash: { en: "Payment held", ar: "حجز المبلغ" }, allocate: { en: "Tokens in your wallet", ar: "الرموز في محفظتك" }, reconcile: { en: "DLD certificate", ar: "شهادة الدائرة" } },
  resale: { list: { en: "Sell order", ar: "أمر البيع" }, match: { en: "Matched", ar: "تمت المطابقة" }, rules: { en: "Checks", ar: "التحقق", hide: true }, settle: { en: "Settled", ar: "تمت التسوية" } },
  fund: { subscribe: { en: "Subscription", ar: "الاكتتاب" }, checks: { en: "Checks", ar: "التحقق", hide: true }, allot: { en: "Units allotted", ar: "تخصيص الوحدات" }, register: { en: "On the register", ar: "التسجيل" } },
  tokenize: {
    submit: { en: "Submitted", ar: "تم التقديم" }, kyb: { en: "Ownership verified", ar: "التحقق من الملكية" }, valuation: { en: "Valuation", ar: "التقييم" }, terms: { en: "Terms", ar: "الشروط" },
    manage: { en: "Management agreement", ar: "اتفاقية الإدارة" }, sharia: { en: "Sharia review", ar: "المراجعة الشرعية" }, compliance: { en: "Offer approved", ar: "الموافقة على الطرح" },
    mint: { en: "Tokens issued", ar: "إصدار الرموز" }, certificate: { en: "DLD certificate", ar: "شهادة الدائرة" }, open: { en: "Offer open", ar: "الطرح مفتوح" },
  },
};

export const JOURNEY_NAME: Record<string, [string, string]> = {
  buy: ["Purchase", "الشراء"], rent: ["Rental", "الإيجار"], homefin: ["Home finance", "التمويل العقاري"], rentfin: ["Monthly rent", "الإيجار الشهري"], offplan: ["Off-plan purchase", "شراء على الخارطة"],
  movein: ["Move-in", "الانتقال"], invest: ["Investment", "الاستثمار"], resale: ["Sale", "البيع"], fund: ["Fund", "الصندوق"], tokenize: ["Tokenization", "الترميز"],
};

export function useMilestones(c?: Case) {
  const lang = useLang();
  if (!c) return [];
  const map = MILESTONES[c.journey] ?? {};
  return c.steps.filter((s) => !map[s.key]?.hide).map((s) => ({ ...s, label: map[s.key] ? (lang === "ar" ? map[s.key].ar : map[s.key].en) : s.key }));
}

/** A deal on the home screen: where it stands and what is next. */
export function DealCard({ c, className }: { c: Case; className?: string }) {
  const t = useT();
  const lang = useLang();
  const properties = useOS((s) => s.properties);
  const p = properties.find((x) => x.id === c.propertyId);
  const ms = useMilestones(c);
  const done = ms.filter((m) => m.status === "done").length;
  const next = ms.find((m) => m.status === "active");
  const me = usePersona();
  const yours = next && Object.entries(c.parties).some(([role, id]) => id === me.id && (role === "customer" || role === "landlord")) && (c.steps.find((s) => s.status === "active")?.key ?? "") in YOUR_STEPS;
  const name = JOURNEY_NAME[c.journey] ?? [c.journey, c.journey];
  return (
    <button type="button" onClick={() => go("c.deal", c.id)} className={cn("block w-full overflow-hidden rounded-[18px] bg-surface text-start edge transition-transform active:scale-[0.99]", className)}>
      <div className="flex items-center gap-3 p-3.5">
        {p ? <Photo k={p.images[0]} className="size-14 shrink-0 rounded-[12px]" w={200} /> : <span className="grid size-14 place-items-center rounded-[12px] bg-brand-soft text-brand-ink"><Icon name="landmark" className="size-6" /></span>}
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-subtle">{lang === "ar" ? name[1] : name[0]}</span>
          <span className="mt-0.5 block truncate text-[16px] font-semibold">{p?.building ?? c.title}</span>
          <span className={cn("mt-0.5 block truncate text-[14px]", yours ? "font-semibold text-brand-ink" : "text-muted")}>{c.status === "done" ? t("Complete", "مكتمل") : yours ? `${t("Your turn", "دورك")}: ${next!.label}` : next?.label}</span>
        </span>
        <Icon name="chevron-right" className="size-5 shrink-0 text-gray-8 rtl:rotate-180" />
      </div>
      <div className="flex gap-1 px-3.5 pb-3.5">
        {ms.map((m) => <span key={m.key} className={cn("h-1 flex-1 rounded-full", m.status === "done" ? "bg-brand" : m.status === "active" ? "bg-amlak-gold" : "bg-surface-3")} />)}
      </div>
      <span className="sr-only">{done} of {ms.length}</span>
    </button>
  );
}

/** Steps the customer takes in the app. Everything else moves on its own. */
export const YOUR_STEPS: Record<string, true> = { budget: true, offer: true, funds: true, income: true, sign: true, choose: true, request: true, consent: true, reserve: true, submit: true };

/* --------------------------------- Visuals --------------------------------- */

/** A listing as a card: photo, price, size and place. */
export function HomeCard({ l, p, wide, onOpen }: { l: Listing; p: Property; wide?: boolean; onOpen?: () => void }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const saved = useOS((s) => (s.saved[me.id] ?? []).includes(l.id));
  const toggle = useOS((s) => s.toggleSave);
  // A home that also has Property Share on offer says so on its card.
  const share = useOS((s) => s.tokens.find((x) => x.propertyId === p.id && (x.status === "Offer open" || x.status === "Live")));
  const [i, setI] = React.useState(0);
  const x0 = React.useRef<number | null>(null);
  const swiped = React.useRef(false);
  const days = Math.max(0, Math.round((Date.now() - new Date(l.createdAt).getTime()) / 864e5));
  const checked = days === 0 ? t("today", "اليوم") : days === 1 ? t("1d ago", "أمس") : `${Math.min(days, 30)}${t("d ago", " يوم")}`;
  const open = onOpen ?? (() => go("c.property", p.id));
  const pp = listingPrice(l, p, useLang());
  return (
    <div className={cn("overflow-hidden rounded-[20px] bg-surface edge", wide ? "w-[280px] shrink-0" : "w-full")}>
      <div className="relative touch-pan-y"
        onPointerDown={(e) => { x0.current = e.clientX; swiped.current = false; }}
        onPointerUp={(e) => { if (x0.current === null) return; const dx = e.clientX - x0.current; x0.current = null; if (Math.abs(dx) > 36 && p.images.length > 1) { swiped.current = true; setI((v) => (v + (dx < 0 ? 1 : p.images.length - 1)) % p.images.length); } }}>
        <button type="button" onClick={() => { if (!swiped.current) open(); }} className="block w-full" aria-label={`${p.building}, ${pp.label} ${pp.full}`}>
          <Photo k={p.images[i % p.images.length]} className={wide ? "aspect-[4/3]" : "aspect-[16/11]"} w={700} />
        </button>
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
          <span className="flex gap-1.5">
            {l.checks.title && l.checks.permit && <span className="inline-flex h-6 items-center gap-1 rounded-full bg-black/55 px-2 text-[12px] font-semibold text-white backdrop-blur-md"><Icon name="badge-check" className="size-3.5 text-[#7be3ad]" />{t("Checked", "تم التحقق")} {checked}</span>}
            {p.status === "Off-plan" && <span className="inline-flex h-6 items-center rounded-full bg-amlak-gold px-2 text-[12px] font-semibold text-[#1d1700]">{p.handover}</span>}
          </span>
          <button type="button" aria-label={t("Save", "حفظ")} onClick={() => toggle(me.id, l.id)} className="grid size-9 place-items-center rounded-full bg-black/35 text-white backdrop-blur-md">
            <motion.span key={String(saved)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
              <Icon name="heart" className={cn("size-[18px]", saved && "fill-[#ff5a6e] text-[#ff5a6e]")} />
            </motion.span>
          </button>
        </div>
        {share && (
          <button type="button" onClick={() => go("c.asset", share.id)} className="absolute bottom-2.5 start-2.5 inline-flex h-7 items-center gap-1.5 rounded-full bg-[#dfc42b] ps-1.5 pe-2.5 text-[12px] font-semibold text-[#1d1700] shadow-[0_6px_16px_-6px_rgb(0_0_0/0.6)]" aria-label={t("Property Share on offer", "حصص متاحة")}>
            <span className="grid size-5 place-items-center rounded-full bg-[#1d1700]/12"><Icon name="chart-pie" className="size-3.5" /></span>{t("Shares from AED 500", "حصص من 500 درهم")}
          </button>
        )}
        {p.images.length > 1 && (
          <div className={cn("pointer-events-none absolute inset-x-0 bottom-2 flex gap-1", share ? "justify-end pe-3" : "justify-center")}>
            {p.images.slice(0, 5).map((_, k) => <span key={k} className={cn("h-1.5 rounded-full transition-all duration-300", k === i % p.images.length ? "w-3.5 bg-white" : "w-1.5 bg-white/50")} />)}
          </div>
        )}
      </div>
      <button type="button" onClick={open} className="block w-full p-3.5 text-start">
        <div className="truncate text-[17px] font-semibold tracking-[-0.015em]">{p.building}</div>
        <div className="mt-0.5 flex items-center gap-1 truncate text-[13.5px] text-subtle"><Icon name="map-pin" className="size-3.5 shrink-0" /><span className="truncate">{p.community}</span></div>
        <div className="mt-2 flex items-center gap-3 text-[13.5px] text-muted">
          <span className="inline-flex items-center gap-1"><Icon name="bed-double" className="size-4" />{p.beds ? `${p.beds} ${t("bed", "غرف")}` : t("Studio", "استوديو")}</span>
          <span className="inline-flex items-center gap-1"><Icon name="bath" className="size-4" />{p.baths} {t("bath", "حمام")}</span>
          <span className="inline-flex items-center gap-1"><Icon name="maximize" className="size-4" />{num(p.area)} {t("sq ft", "قدم²")}</span>
        </div>
        <div className="mt-3 flex items-end justify-between gap-3 border-t border-[var(--border)] pt-2.5">
          <span className="min-w-0">
            <span className="block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-subtle">{pp.label}</span>
            <span className="block text-[19px] font-bold leading-tight tracking-[-0.02em] tabular">{pp.value}{pp.suffix && <span className="ms-0.5 text-[13px] font-medium text-muted">{pp.suffix}</span>}</span>
          </span>
          {l.purpose === "sale" ? (
            <span className="min-w-0 text-end">
              <span className="block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-subtle">{t("Home finance", "التمويل")}</span>
              <span className="block text-[13.5px] font-semibold text-brand-ink tabular">{t("From", "من")} {money(monthlyFinance(l.price), { compact: false })}{t("/mo", "/شهر")}</span>
            </span>
          ) : share ? (
            <span className="text-end"><span className="block text-[11.5px] font-semibold uppercase tracking-[0.06em] text-subtle">{t("Property Share", "الحصص")}</span><span className="block text-[13.5px] font-semibold text-gold-ink">{t("From AED 500", "من 500 درهم")}</span></span>
          ) : null}
        </div>
        {share && l.purpose === "sale" && <div className="mt-2 flex items-center gap-1.5 text-[13px] text-muted"><Icon name="chart-pie" className="size-4 text-gold-ink" /><span className="truncate">{t("Also on Property Share", "متاح أيضاً كحصص")} · {t("from AED 500", "من 500 درهم")} · {share.netYield.toFixed(1)}% {t("net yield", "صافي العائد")}</span></div>}
      </button>
    </div>
  );
}

/** Dubai as a night map: sea, coastline, the Palm, the main roads and price pins. */
export function DubaiMap({ pins, active, onPick, className, focus }: { pins: { id: string; x: number; y: number; label: string }[]; active?: string; onPick?: (id: string) => void; className?: string; focus?: { x: number; y: number } }) {
  const lang = useLang();
  const zoom = focus ? 2.2 : 1;
  const tx = focus ? 50 - focus.x * zoom : 0;
  const ty = focus ? 50 - focus.y * zoom : 0;
  return (
    <div className={cn("relative overflow-hidden bg-[#0b1d1c]", className)}>
      <div className="absolute inset-0 transition-transform duration-700 ease-[var(--ease-decel)]" style={{ transform: `translate(${tx}%, ${ty}%) scale(${zoom})`, transformOrigin: "0 0" }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <defs>
            <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0b3340" /><stop offset="1" stopColor="#0a2a33" /></linearGradient>
            <pattern id="blocks" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#12201f" /><rect x="0.4" y="0.4" width="2.2" height="2.2" rx="0.3" fill="#162826" /></pattern>
          </defs>
          <rect width="100" height="100" fill="url(#blocks)" />
          <path d="M0 0 H100 V8 C 90 9, 84 10, 78 12 C 66 16, 56 20, 46 25 C 36 30, 26 36, 18 43 C 12 48, 6 53, 0 58 Z" fill="url(#sea)" />
          {/* the Palm */}
          <g fill="#162826" stroke="#24403c" strokeWidth="0.15">
            <path d="M19.5 41 L20.5 33" strokeWidth="0.9" stroke="#162826" />
            {[-3, -2, -1, 0, 1, 2, 3].map((k) => <path key={k} d={`M20 ${37 - Math.abs(k) * 0.4} q ${k * 1.2} -1.5 ${k * 2.2} -2.2`} fill="none" strokeWidth="0.55" stroke="#162826" />)}
            <path d="M14.5 33 A 6 4.5 0 0 1 25.5 33" fill="none" strokeWidth="0.5" stroke="#162826" />
          </g>
          {/* the creek */}
          <path d="M84 9.5 C 83 16, 80 22, 83 30 C 84 34, 82 38, 80 41" fill="none" stroke="#0b3340" strokeWidth="1.4" strokeLinecap="round" />
          {/* Sheikh Zayed Road, Al Khail Road, Emirates Road */}
          <path d="M0 70 C 12 62, 24 55, 38 46 C 50 38, 62 31, 74 23 C 79 20, 82 17, 86 15" fill="none" stroke="#c9a92a" strokeOpacity="0.55" strokeWidth="0.55" />
          <path d="M14 92 C 28 80, 42 66, 56 54 C 64 47, 72 42, 82 37" fill="none" stroke="#c9a92a" strokeOpacity="0.3" strokeWidth="0.4" />
          <path d="M30 100 C 46 86, 64 74, 100 58" fill="none" stroke="#c9a92a" strokeOpacity="0.22" strokeWidth="0.4" />
        </svg>
        {Object.entries(COMMUNITIES).map(([name, c]) => (
          <span key={name} className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-[8px] font-medium uppercase tracking-[0.06em] text-white/30" style={{ left: `${c.x}%`, top: `${c.y + 4}%`, direction: "ltr" }}>{lang === "ar" ? "" : name}</span>
        ))}
        {pins.map((p) => {
          const on = p.id === active;
          return (
            <button key={p.id} type="button" onClick={() => onPick?.(p.id)} className={cn("absolute -translate-x-1/2 -translate-y-full rounded-full px-2 py-[3px] text-[11px] font-bold tabular shadow-[0_6px_14px_-6px_rgb(0_0_0/0.8)] transition-[transform,background-color] duration-200", on ? "z-10 scale-110 bg-amlak-gold text-[#1d1700]" : "bg-white text-[#0b1d1c]")} style={{ left: `${p.x}%`, top: `${p.y}%`, direction: "ltr", transform: `translate(-50%, -100%) scale(${on ? 1.1 / zoom : 1 / zoom})` }}>
              {p.label}
              <span className={cn("absolute left-1/2 top-full size-1.5 -translate-x-1/2 -translate-y-[3px] rotate-45", on ? "bg-amlak-gold" : "bg-white")} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A price line you can scrub: drag across it to read any point. */
export function LineChart({ data, labels, height = 160, color = "var(--brand)", format, className }: { data: number[]; labels?: string[]; height?: number; color?: string; format: (n: number) => string; className?: string }) {
  const id = React.useId().replace(/:/g, "");
  const ref = React.useRef<HTMLDivElement>(null);
  const [hover, setHover] = React.useState<number | null>(null);
  if (data.length < 2) return null;
  const w = 300;
  const min = Math.min(...data) * 0.995;
  const max = Math.max(...data) * 1.005;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, height - 8 - ((v - min) / (max - min || 1)) * (height - 24)] as const);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const h = hover ?? data.length - 1;
  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    setHover(Math.round(x * (data.length - 1)));
  };
  return (
    <div className={cn("select-none", className)} dir="ltr">
      <div ref={ref} className="relative touch-none" style={{ height }} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <defs><linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.32" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
          <path d={`${d} L${w},${height} L0,${height} Z`} fill={`url(#g${id})`} />
          <motion.path d={d} fill="none" stroke={color} strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: [0.2, 0, 0, 1] }} />
        </svg>
        <span className={cn("pointer-events-none absolute top-0 h-full w-px bg-[var(--border-strong)] transition-opacity", hover === null && "opacity-0")} style={{ left: `${(pts[h][0] / w) * 100}%` }} />
        {hover !== null && (
          <span className="pointer-events-none absolute -top-2 z-10 -translate-y-full whitespace-nowrap rounded-[8px] bg-foreground px-2 py-1 text-[12px] font-semibold text-background tabular shadow-2" style={{ left: `clamp(0px, calc(${(pts[h][0] / w) * 100}% - 44px), calc(100% - 96px))` }}>
            {format(data[h])}{labels && <span className="ms-1.5 font-medium opacity-60">{labels[h]}</span>}
          </span>
        )}
        <span className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background" style={{ left: `${(pts[h][0] / w) * 100}%`, top: pts[h][1], background: color, boxShadow: `0 0 0 4px color-mix(in oklab, ${color} 25%, transparent)` }} />
      </div>
      {labels && (
        <div className="mt-1.5 flex justify-between px-0.5 text-[11px] font-medium text-subtle">
          {[0, Math.floor((labels.length - 1) / 3), Math.floor(((labels.length - 1) * 2) / 3), labels.length - 1].map((i, k) => <span key={k}>{labels[i]}</span>)}
        </div>
      )}
    </div>
  );
}

/** A swipeable photo pager with a counter. */
export function Gallery({ images, className, height = 330, children, overlap = 0 }: { images: string[]; className?: string; height?: number; children?: React.ReactNode; overlap?: number }) {
  const [i, setI] = React.useState(0);
  const ref = React.useRef<HTMLDivElement>(null);
  return (
    <div className={cn("relative", className)} style={{ height }}>
      <div ref={ref} onScroll={(e) => { const el = e.currentTarget; setI(Math.round(Math.abs(el.scrollLeft) / el.clientWidth)); }} className="flex h-full snap-x snap-mandatory overflow-x-auto scrollbar-none">
        {images.map((k, n) => <Photo key={k + n} k={k} className="h-full w-full shrink-0 snap-center" w={900} />)}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.45),transparent_28%,transparent_70%,rgb(0_0_0/0.35))]" />
      <span className="absolute end-3 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md tabular" style={{ direction: "ltr", bottom: 12 + overlap }}>{i + 1} / {images.length}</span>
      {children}
    </div>
  );
}

/** One line of a receipt or breakdown. */
export function Line({ k, v, strong, sub }: { k: React.ReactNode; v: React.ReactNode; strong?: boolean; sub?: React.ReactNode }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 py-2", strong && "border-t border-[var(--border)] pt-3")}>
      <span className={cn("text-[15px]", strong ? "font-semibold" : "text-muted")}>{k}{sub && <span className="block text-[12px] text-subtle">{sub}</span>}</span>
      <span className={cn("text-end text-[15px] tabular", strong ? "text-[17px] font-bold" : "font-medium")}>{v}</span>
    </div>
  );
}

export function useFmtDate() { return useDate(); }

/** Monthly instalment for a profit rate and tenor. */
export function monthly(principal: number, ratePct: number, years: number) {
  const r = ratePct / 100 / 12;
  const n = years * 12;
  return r ? (principal * r) / (1 - Math.pow(1 + r, -n)) : principal / n;
}
