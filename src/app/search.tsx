import * as React from "react";
import { OfferCard, useEligible } from "./invest";
import { LearnRow } from "./blocks";
import { AnimatePresence, motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT } from "@/lib/i18n";
import { go, type Route } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Photo } from "@/ui/kit";
import { AppSheet, Btn, Chip, Screen, Segment, Slider } from "./ui";
import { DubaiMap, HomeCard, useListingRows } from "./common";
import type { Listing, Property } from "@/os/types";

type Purpose = "sale" | "rent" | "offplan" | "shares";
interface Filters { purpose: Purpose; min: number; max: number; beds: number[]; types: string[]; verified: boolean; q: string }
const RANGES: Record<Purpose, [number, number]> = { sale: [500000, 15000000], rent: [40000, 600000], offplan: [500000, 8000000], shares: [500, 1000000] };

function matches(f: Filters, l: Listing, p: Property) {
  if (f.purpose === "rent" ? l.purpose !== "rent" : l.purpose !== "sale") return false;
  if (f.purpose === "offplan" && p.status !== "Off-plan") return false;
  if (l.price < f.min || l.price > f.max) return false;
  if (f.beds.length && !f.beds.includes(Math.min(4, p.beds))) return false;
  if (f.types.length && !f.types.includes(p.type)) return false;
  if (f.verified && !(l.checks.title && l.checks.permit)) return false;
  if (f.q && !`${p.building} ${p.community} ${p.title}`.toLowerCase().includes(f.q.toLowerCase())) return false;
  return true;
}

/** Property Share inside the portal: the same homes, offered a share at a time. */
function SharesList() {
  const t = useT();
  const { tokens } = useEligible();
  const open = tokens.filter((x) => x.status === "Offer open" || x.status === "Live");
  return (
    <div className="h-full overflow-y-auto overscroll-contain px-4 scrollbar-none" style={{ paddingTop: "calc(var(--status-h) + 118px)", paddingBottom: 150 }}>
      <LearnRow className="mb-4" />
      <div className="mb-2 flex items-center justify-between px-1 text-[14px]"><span className="font-semibold">{open.length} {t("properties", "عقارات")}</span><span className="text-muted">{t("From AED 500 a share", "من 500 درهم للحصة")}</span></div>
      <div className="space-y-4">{open.map((x) => <OfferCard key={x.id} a={x} />)}</div>
      <button type="button" onClick={() => go("c.invest")} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-surface-3 text-[15px] font-semibold">{t("Your shares and vaults", "حصصك وخزائنك")}<Icon name="chevron-right" className="size-4 rtl:rotate-180" /></button>
    </div>
  );
}

export function Explore({ query }: { query: Route["query"] }) {
  const t = useT();
  const money = useMoney();
  const purpose0 = (query.get("purpose") as Purpose) ?? "sale";
  const init: Filters = { purpose: purpose0, min: RANGES[purpose0][0], max: Number(query.get("max")) || RANGES[purpose0][1], beds: [], types: [], verified: false, q: query.get("q") ?? "" };
  const [f, setF] = React.useState<Filters>(init);
  const [view, setView] = React.useState<"list" | "map">("list");
  const [sheet, setSheet] = React.useState<null | "filters" | "ai">(null);
  const [active, setActive] = React.useState<string | undefined>();
  const filter = React.useCallback((l: Listing, p: Property) => matches(f, l, p), [f]);
  const rows = useListingRows(filter);
  const sel = rows.find((r) => r.p.id === active) ?? rows[0];
  const count = (f.beds.length ? 1 : 0) + (f.types.length ? 1 : 0) + (f.verified ? 1 : 0) + (f.min !== RANGES[f.purpose][0] || f.max !== RANGES[f.purpose][1] ? 1 : 0);
  const setPurpose = (purpose: Purpose) => setF({ ...f, purpose, min: RANGES[purpose][0], max: RANGES[purpose][1] });
  // Opening Explore again with a purpose (for example Property Share from Home) switches the open tab.
  const qp = query.get("purpose") as Purpose | null;
  React.useEffect(() => { if (qp && qp !== f.purpose && RANGES[qp]) setF((v) => ({ ...v, purpose: qp, min: RANGES[qp][0], max: RANGES[qp][1] })); }, [qp]); // eslint-disable-line react-hooks/exhaustive-deps
  // Explore is for whole homes (buy, rent, off-plan); shares in rented homes live in Invest, so the two never show the
  // same property twice (S2 product session, 16 Dec 2026). Old links to shares open Invest.
  React.useEffect(() => { if (f.purpose === "shares") go("c.invest", undefined, undefined, { replace: true }); }, [f.purpose]);

  return (
    <div className="relative h-full">
      <div className="absolute inset-x-0 top-0 z-30 border-b border-[var(--border)] glass px-4 pb-3" style={{ paddingTop: "calc(var(--status-h) + 6px)" }}>
        <div className="flex items-center gap-2">
          <label className="flex h-11 flex-1 items-center gap-2 rounded-[12px] bg-surface-3 px-3">
            <Icon name="search" className="size-[18px] text-muted" />
            <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder={t("Area, building or project", "منطقة أو مبنى أو مشروع")} className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-subtle" />
            <button type="button" aria-label={t("Describe it", "صِف ما تريد")} onClick={() => setSheet("ai")} className="grid size-8 place-items-center rounded-[9px] bg-[linear-gradient(135deg,#0c653a,#dfc42b)] text-white"><Icon name="sparkles" className="size-4" /></button>
          </label>
          <button type="button" aria-label={t("Filters", "الفلاتر")} onClick={() => setSheet("filters")} className={cn("relative grid size-11 place-items-center rounded-[12px] bg-surface-3", f.purpose === "shares" && "hidden")}>
            <Icon name="sliders-horizontal" className="size-5" />
            {count > 0 && <span className="absolute -end-1 -top-1 grid size-5 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">{count}</span>}
          </button>
        </div>
        <Segment className="mt-2.5" value={f.purpose} onChange={setPurpose} options={[["sale", t("Buy", "شراء")], ["rent", t("Rent", "إيجار")], ["offplan", t("Off-plan", "على الخارطة")]]} />
      </div>

      {f.purpose === "shares" ? (
        <SharesList />
      ) : view === "list" ? (
        <div className="h-full overflow-y-auto overscroll-contain px-4 scrollbar-none" style={{ paddingTop: "calc(var(--status-h) + 118px)", paddingBottom: 150 }}>
          <div className="flex items-center justify-between px-1 pb-3 text-[14px]">
            <span className="font-semibold">{rows.length} {t("homes", "منزل")}</span>
            <span className="inline-flex items-center gap-1 text-muted"><Icon name="arrow-up-down" className="size-4" />{t("Newest", "الأحدث")}</span>
          </div>
          <div className="space-y-4">
            {rows.slice(0, 2).map(({ l, p }) => <HomeCard key={l.id} l={l} p={p} />)}
            {rows.length > 2 && f.purpose !== "rent" && (
              <button type="button" onClick={() => go("c.invest")} className="flex w-full items-center gap-3 rounded-[18px] bg-[linear-gradient(135deg,#0c653a,#063d24)] p-3.5 text-start text-white">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/12"><Icon name="chart-pie" className="size-5" /></span>
                <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{t("Not ready to buy a whole home?", "لست مستعداً لشراء منزل كامل؟")}</span><span className="block text-[13px] text-white/70">{t("Own a share of a rented home from AED 500 in Invest.", "امتلك حصة في منزل مؤجر من 500 درهم")}</span></span>
                <Icon name="chevron-right" className="size-5 text-white/70" />
              </button>
            )}
            {rows.slice(2).map(({ l, p }) => <HomeCard key={l.id} l={l} p={p} />)}
            {!rows.length && <div className="py-16 text-center text-[15px] text-muted">{t("No homes match. Widen the price or remove a filter.", "لا توجد نتائج. وسّع السعر أو أزل فلتراً.")}</div>}
          </div>
        </div>
      ) : (
        <div className="absolute inset-0" style={{ paddingTop: "calc(var(--status-h) + 112px)" }}>
          <DubaiMap className="h-full" pins={rows.map(({ l, p }) => ({ id: p.id, x: p.x, y: p.y, label: money(l.price, { compact: true }).replace("AED ", "") }))} active={sel?.p.id} onPick={setActive} />
          <AnimatePresence>
            {sel && (
              <motion.div key={sel.p.id} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-x-4 bottom-[150px]">
                <button type="button" onClick={() => go("c.property", sel.p.id)} className="flex w-full items-center gap-3 rounded-[18px] bg-surface p-2.5 text-start shadow-3 edge">
                  <Photo k={sel.p.images[0]} className="size-[84px] shrink-0 rounded-[12px]" w={240} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-semibold">{sel.p.building}</span>
                    <span className="block truncate text-[13.5px] text-subtle">{sel.p.community} · {sel.p.beds || t("Studio", "استوديو")} {sel.p.beds ? t("bed", "غرف") : ""} · {sel.p.area} {t("sq ft", "قدم²")}</span>
                    <span className="mt-0.5 block text-[17px] font-bold tabular">{sel.l.purpose === "sale" && sel.p.status === "Off-plan" ? `${t("From", "من")} ` : ""}{money(sel.l.price, { compact: sel.l.purpose === "sale" })}{sel.l.purpose === "rent" ? <span className="text-[13px] font-medium text-muted">/{t("year", "سنة")}</span> : null}</span>
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {f.purpose !== "shares" && <button type="button" onClick={() => setView(view === "list" ? "map" : "list")} className="absolute bottom-[104px] left-1/2 z-30 inline-flex h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-5 text-[15px] font-semibold text-background shadow-3">
        <Icon name={view === "list" ? "map" : "list"} className="size-[18px]" />{view === "list" ? t("Map", "الخريطة") : t("List", "القائمة")}
      </button>}

      <FilterSheet open={sheet === "filters"} onOpenChange={(o) => !o && setSheet(null)} f={f} setF={setF} />
      <AiSheet open={sheet === "ai"} onOpenChange={(o) => !o && setSheet(null)} onApply={(patch) => { setF({ ...f, ...patch }); setSheet(null); }} />
    </div>
  );
}

function FilterSheet({ open, onOpenChange, f, setF }: { open: boolean; onOpenChange: (o: boolean) => void; f: Filters; setF: (f: Filters) => void }) {
  const t = useT();
  const money = useMoney();
  const [d, setD] = React.useState(f);
  React.useEffect(() => { if (open) setD(f); }, [open, f]);
  const all = useListingRows(React.useCallback((l: Listing, p: Property) => matches(d, l, p), [d]));
  const [lo, hi] = RANGES[d.purpose];
  const step = d.purpose === "rent" ? 5000 : 50000;
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={t("Filters", "الفلاتر")} full footer={
      <div className="flex gap-2">
        <Btn variant="secondary" className="flex-1" onClick={() => setD({ ...d, min: lo, max: hi, beds: [], types: [], verified: false })}>{t("Clear", "مسح")}</Btn>
        <Btn className="flex-[2]" onClick={() => { setF(d); onOpenChange(false); }}>{t(`Show ${all.length} homes`, `عرض ${all.length} منزل`)}</Btn>
      </div>}>
      <div className="space-y-6">
        <div>
          <div className="flex items-baseline justify-between"><span className="text-[17px] font-semibold">{t("Price", "السعر")}</span><span className="text-[15px] text-muted tabular">{money(d.min, { compact: true })} to {money(d.max, { compact: true })}</span></div>
          <div className="mt-3 space-y-1">
            <Slider value={d.min} min={lo} max={hi} step={step} onChange={(v) => setD({ ...d, min: Math.min(v, d.max - step) })} />
            <Slider value={d.max} min={lo} max={hi} step={step} onChange={(v) => setD({ ...d, max: Math.max(v, d.min + step) })} />
          </div>
        </div>
        <div>
          <div className="text-[17px] font-semibold">{t("Bedrooms", "غرف النوم")}</div>
          <div className="mt-3 flex flex-wrap gap-2">{[[0, t("Studio", "استوديو")], [1, "1"], [2, "2"], [3, "3"], [4, "4+"]].map(([v, l]) => <Chip key={v} on={d.beds.includes(v as number)} onClick={() => setD({ ...d, beds: toggle(d.beds, v as number) })}>{l}</Chip>)}</div>
        </div>
        <div>
          <div className="text-[17px] font-semibold">{t("Type", "النوع")}</div>
          <div className="mt-3 flex flex-wrap gap-2">{[["Apartment", t("Apartment", "شقة")], ["Villa", t("Villa", "فيلا")], ["Townhouse", t("Townhouse", "تاون هاوس")], ["Penthouse", t("Penthouse", "بنتهاوس")]].map(([v, l]) => <Chip key={v} on={d.types.includes(v)} onClick={() => setD({ ...d, types: toggle(d.types, v) })}>{l}</Chip>)}</div>
        </div>
        <button type="button" onClick={() => setD({ ...d, verified: !d.verified })} className="flex w-full items-center gap-3 rounded-[16px] bg-surface p-4 text-start edge">
          <Icon name="badge-check" className="size-6 text-brand-ink" />
          <span className="flex-1"><span className="block text-[16px] font-semibold">{t("Verified only", "الموثّقة فقط")}</span><span className="block text-[13px] text-muted">{t("Title and permit checked", "تم التحقق من السند والتصريح")}</span></span>
          <span className={cn("relative h-[31px] w-[51px] rounded-full transition-colors", d.verified ? "bg-brand" : "bg-gray-6")}><span className={cn("absolute top-[2px] size-[27px] rounded-full bg-white shadow transition-[inset-inline-start]", d.verified ? "start-[22px]" : "start-[2px]")} /></span>
        </button>
      </div>
    </AppSheet>
  );
}

/** Search by describing the home. Reads beds, budget, place and purpose from plain words. */
function AiSheet({ open, onOpenChange, onApply }: { open: boolean; onOpenChange: (o: boolean) => void; onApply: (p: Partial<Filters>) => void }) {
  const t = useT();
  const [q, setQ] = React.useState("");
  const [thinking, setThinking] = React.useState(false);
  const ideas = [t("2 bed in Dubai Marina under 2.5M with sea view", "غرفتان في دبي مارينا أقل من 2.5 مليون"), t("Villa in Arabian Ranches to rent", "فيلا للإيجار في المرابع العربية"), t("Studio near the metro under 900k", "استوديو قرب المترو أقل من 900 ألف")];
  const run = (text: string) => {
    setQ(text);
    setThinking(true);
    setTimeout(() => {
      const s = text.toLowerCase();
      const beds = /(\d)\s*(bed|br|غرف)/.exec(s)?.[1];
      const mill = /([\d.]+)\s*(m|million|مليون)/.exec(s)?.[1];
      const k = /([\d.]+)\s*k/.exec(s)?.[1];
      const rent = /rent|إيجار|للإيجار/.test(s);
      const place = ["dubai marina", "downtown", "dubai hills", "jvc", "arabian ranches", "business bay", "palm", "creek", "jlt"].find((p) => s.includes(p));
      const patch: Partial<Filters> = { purpose: rent ? "rent" : "sale" };
      if (beds) patch.beds = [Number(beds)];
      if (/studio|استوديو/.test(s)) patch.beds = [0];
      if (/villa|فيلا/.test(s)) patch.types = ["Villa"];
      const max = mill ? Number(mill) * 1e6 : k ? Number(k) * 1000 : undefined;
      patch.min = RANGES[patch.purpose!][0];
      patch.max = max ?? RANGES[patch.purpose!][1];
      patch.q = place === "jvc" ? "Jumeirah Village" : place === "palm" ? "Palm" : place === "jlt" ? "Lake Towers" : place ? place.replace(/\b\w/g, (c) => c.toUpperCase()) : "";
      setThinking(false);
      onApply(patch);
    }, 1100);
  };
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={t("Describe your home", "صِف منزلك")}>
      <div className="rounded-[16px] bg-surface p-3 edge">
        <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={3} placeholder={t("Two bedrooms near a good school, under 2 million", "غرفتان قرب مدرسة جيدة، أقل من مليونين")} className="w-full resize-none bg-transparent text-[17px] outline-none placeholder:text-subtle" />
        <div className="flex justify-end"><Btn size="md" loading={thinking} disabled={!q} icon="sparkles" onClick={() => run(q)}>{t("Search", "بحث")}</Btn></div>
      </div>
      <div className="mt-4 space-y-2">
        {ideas.map((i) => <button key={i} type="button" onClick={() => run(i)} className="flex w-full items-center gap-2.5 rounded-[14px] bg-surface-2 px-3.5 py-3 text-start text-[15px] edge"><Icon name="sparkles" className="size-4 text-gold-ink" />{i}</button>)}
      </div>
    </AppSheet>
  );
}

export function Saved() {
  const t = useT();
  const me = usePersona();
  const saved = useOS((s) => s.saved[me.id] ?? []);
  const rows = useListingRows().filter((r) => saved.includes(r.l.id));
  return (
    <Screen title={t("Saved", "المحفوظة")}>
      <div className="space-y-4 px-4 pt-2">
        {rows.map(({ l, p }) => <HomeCard key={l.id} l={l} p={p} />)}
        {!rows.length && <div className="py-20 text-center text-[15px] text-muted"><Icon name="heart" className="mx-auto mb-3 size-10 text-gray-8" />{t("Tap the heart on a home to keep it here.", "اضغط على القلب لحفظ المنزل هنا.")}</div>}
      </div>
      <div className="mx-4 mt-6 rounded-[18px] bg-surface p-4 edge">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name="bell-ring" className="size-5" /></span>
          <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{t("2 bed, Dubai Hills, under 2M", "غرفتان، دبي هيلز، أقل من مليونين")}</span><span className="block text-[13px] text-muted">{t("3 new this week", "٣ جديدة هذا الأسبوع")}</span></span>
          <button type="button" onClick={() => go("c.explore", undefined, { q: "Dubai Hills", max: "2000000" })} className="text-[15px] font-semibold text-brand-ink">{t("Open", "فتح")}</button>
        </div>
      </div>
    </Screen>
  );
}
