import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT, useDate, useLang } from "@/lib/i18n";
import { go } from "@/lib/router";
import { monthlyFinance } from "@/lib/price";
import { productFor, rankBanks } from "@/lib/finance";
import { callPerson } from "@/chat/contact";
import { scheduleReply } from "@/chat/thread";
import { cn, num } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, OrgLogo, Photo } from "@/ui/kit";
import { AppSheet, BarButton, Btn, Chip, Dock, Screen, Segment, Slider, Steps, UaePassSheet } from "./ui";
import { DubaiMap, Gallery, Line, LineChart, estimateFor } from "./common";
import type { Listing, Property } from "@/os/types";
import { propertyInsight } from "@/ai/insights";
import { AiCard } from "./blocks";

const AMENITY_ICON: Record<string, string> = { Pool: "waves", Gym: "dumbbell", Parking: "car", Balcony: "sun", "Sea view": "waves", Concierge: "bell-ring", "Kids play area": "baby", Security: "shield-check", "Built-in wardrobes": "door-closed", "Maid's room": "bed-double", "Private garden": "trees", "Study": "book-open", "Shared pool": "waves", "Private pool": "waves" };

export function PropertyPage({ param, query }: { param?: string; query?: URLSearchParams }) {
  const t = useT();
  const money = useMoney();
  const date = useDate();
  const lang = useLang();
  const me = usePersona();
  const p = useOS((s) => s.properties.find((x) => x.id === param));
  const l = useOS((s) => s.listings.find((x) => x.propertyId === param && (x.status === "live" || x.status === "offer")));
  const agent = useOS((s) => s.people.find((x) => x.id === l?.agentId));
  const agency = useOS((s) => s.orgs.find((x) => x.id === l?.agencyId));
  const saved = useOS((s) => !!l && (s.saved[me.id] ?? []).includes(l.id));
  const toggle = useOS((s) => s.toggleSave);
  const [sheet, setSheet] = React.useState<null | "viewing" | "offer" | "rent">(null);
  const [y, setY] = React.useState(0);
  const [tab, setTab] = React.useState<"features" | "prices" | "area">("features");
  const properties = useOS((s) => s.properties);
  const listings = useOS((s) => s.listings);
  const action = query?.get("action");
  // Arriving from the 3D tour with an action opens its sheet once.
  React.useEffect(() => { if (!l) return; if (action === "offer" && l.purpose === "sale") setSheet("offer"); else if (action === "rent" && l.purpose === "rent") setSheet("rent"); else if (action === "viewing") setSheet("viewing"); }, [action, l?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return <Screen title="" backTo="c.explore"><div /></Screen>;
  const est = estimateFor(p);
  const ai = propertyInsight(p, l, properties, listings);
  const price = l?.price ?? p.value;
  const sale = (l?.purpose ?? "sale") === "sale";
  const pos = Math.max(0, Math.min(1, (price - est.low) / (est.high - est.low)));
  const diff = ((price - est.mid) / est.mid) * 100;
  const hist = [0.81, 0.83, 0.86, 0.87, 0.9, 0.92, 0.93, 0.95, 0.97, 0.98, 1, 1.01].map((k) => Math.round(est.psf * k));
  const years = lang === "ar" ? ["٢٤ ديس", "٢٥ فبر", "٢٥ أبر", "٢٥ يون", "٢٥ أغس", "٢٥ أكت", "٢٥ ديس", "٢٦ فبر", "٢٦ أبر", "٢٦ يون", "٢٦ أغس", "٢٦ أكت"] : ["Dec 24", "Feb 25", "Apr 25", "Jun 25", "Aug 25", "Oct 25", "Dec 25", "Feb 26", "Apr 26", "Jun 26", "Aug 26", "Oct 26"];
  const tx = [[34, p.beds, Math.round(price * 0.97)], [71, p.beds, Math.round(price * 0.94)], [126, Math.max(0, p.beds - 1), Math.round(price * 0.71)], [190, p.beds, Math.round(price * 0.9)]] as const;
  return (
    <div className="relative h-full">
      <Screen bleed large={false} title={p.building} backTo="c.explore" onScroll={setY} tabbar={false}
        right={<><BarButton icon="share" label={t("Share", "مشاركة")} tone={y < 240 ? "light" : undefined} onClick={() => toast(t("Link copied", "تم نسخ الرابط"))} /><BarButton icon="heart" label={t("Save", "حفظ")} tone={y < 240 ? "light" : undefined} onClick={() => l && toggle(me.id, l.id)} /></>}>
        <Gallery images={p.images.length > 2 ? p.images : [...p.images, ...p.images]} height={360} overlap={20}>
          {p.type !== "Office" && (
            <button type="button" onClick={() => go("c.tour", p.id)} className="absolute start-3 inline-flex h-9 items-center gap-2 rounded-full bg-white/92 pe-3.5 ps-1.5 text-[13px] font-semibold text-[#062d1b] shadow-[0_8px_24px_-8px_rgb(0_0_0/0.5)] backdrop-blur-md active:scale-[0.97]" style={{ bottom: 32 }}>
              <span className="grid size-6 place-items-center rounded-full bg-[#0c653a] text-white"><Icon name="rotate-3d" className="size-3.5" /></span>{t("3D tour", "جولة ثلاثية الأبعاد")}
            </button>
          )}
        </Gallery>
        <div className="relative -mt-5 rounded-t-[24px] bg-background px-5 pb-36 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            {l?.checks.title && l.checks.permit && <span className="inline-flex h-6 items-center gap-1 rounded-full bg-brand-soft px-2 text-[12px] font-semibold text-brand-ink"><Icon name="badge-check" className="size-3.5" />{t("Verified", "موثّق")}</span>}
            {p.status === "Off-plan" && <span className="inline-flex h-6 items-center rounded-full bg-gold-soft px-2 text-[12px] font-semibold text-gold-ink">{t("Handover", "التسليم")} {p.handover}</span>}
            <span className="text-[13px] text-subtle">{t("Listed", "منشور")} {l ? date(l.createdAt) : ""}</span>
          </div>
          <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.025em]">{p.building}</h1>
          <div className="mt-0.5 flex items-center gap-1 text-[15px] text-muted"><Icon name="map-pin" className="size-4" />{p.title.split(",")[0]} · {p.community}</div>
          <div className="mt-3 flex items-end justify-between gap-3 rounded-[16px] bg-surface px-4 py-3 edge">
            <span>
              <span className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-subtle">{!sale ? t("Annual rent", "الإيجار السنوي") : p.status === "Off-plan" ? t("Starting price", "يبدأ من") : t("Asking price", "السعر المطلوب")}</span>
              <span className="block text-[26px] font-bold leading-tight tracking-[-0.03em] tabular">{money(price)}{!sale && <span className="ms-1 text-[15px] font-medium text-muted">/{t("year", "سنة")}</span>}</span>
            </span>
            {sale && <span className="text-end"><span className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-subtle">{t("Home finance", "التمويل العقاري")}</span><span className="block text-[15px] font-semibold text-brand-ink tabular">{t("From", "من")} {money(monthlyFinance(price))}/{t("mo", "شهر")}</span></span>}
          </div>
          <div className="mt-4 grid grid-cols-4 divide-x divide-[var(--border)] rounded-[16px] bg-surface py-3 text-center edge rtl:divide-x-reverse">
            {[["bed-double", p.beds || "S", t("Beds", "غرف")], ["bath", p.baths, t("Baths", "حمام")], ["maximize", num(p.area), t("sq ft", "قدم²")], ["building", p.floor ?? "G", t("Floor", "الطابق")]].map(([i, v, k]) => (
              <div key={k as string}><Icon name={i as string} className="mx-auto size-5 text-muted" /><div className="mt-1 text-[16px] font-bold tabular">{v}</div><div className="text-[12px] text-muted">{k}</div></div>
            ))}
          </div>

          {l && <PropertyPassport l={l} sale={sale} priceGap={sale ? diff : undefined} />}

          {sale && (
            <div className="mt-5 rounded-[18px] bg-surface p-4 edge">
              <div className="flex items-center justify-between"><span className="text-[16px] font-semibold">{t("Amlak estimate", "تقدير أملاك")}</span><span className="text-[13px] text-muted tabular">{money(est.psf)}/{t("sq ft", "قدم²")}</span></div>
              <div className="mt-1 text-[22px] font-bold tabular">{money(est.low, { compact: true })} to {money(est.high, { compact: true })}</div>
              <div className="relative mt-4 h-2 rounded-full bg-[linear-gradient(90deg,#1fa463,#dfc42b,#e8734a)]">
                <motion.span initial={{ insetInlineStart: "0%" }} animate={{ insetInlineStart: `${pos * 100}%` }} transition={{ duration: 0.9, ease: [0.2, 0, 0, 1] }} className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-background bg-foreground shadow rtl:translate-x-1/2" />
              </div>
              <div className="mt-2.5 text-[14px] text-muted">{Math.abs(diff) < 1 ? t("Asking price is in line with the estimate", "السعر المطلوب مطابق للتقدير") : diff < 0 ? t(`Asking price is ${Math.abs(diff).toFixed(1)}% below the estimate`, `السعر أقل بنسبة ${Math.abs(diff).toFixed(1)}٪ من التقدير`) : t(`Asking price is ${diff.toFixed(1)}% above the estimate`, `السعر أعلى بنسبة ${diff.toFixed(1)}٪ من التقدير`)}</div>
            </div>
          )}

          {p.type !== "Office" && <TourCard id={p.id} image={p.images[1] ?? p.images[0]} beds={p.beds} />}

          <AiCard className="mt-3" basis={t("Worked out from live listings and checks on Amlak", "محسوب من الإعلانات والفحوصات على أملاك")} lines={ai.lines} questions={l ? ai.questions : undefined} askHint={t("Tap a question to send it to the agent", "اضغط على سؤال لإرساله إلى الوكيل")} onAsk={(q) => l && messageAgent(me.id, l, p.building, q)} />

          {sale && <TopFinance price={price} offplan={p.status === "Off-plan"} overseas={me.residency === "overseas"} propertyId={p.id} />}

          <div className="sticky top-[calc(var(--status-h)+52px)] z-10 -mx-5 mt-7 bg-background/92 px-5 py-2 backdrop-blur-xl">
            <div role="tablist" className="grid grid-cols-3 rounded-[12px] bg-surface-3 p-1">
              {([["features", t("Features", "المزايا")], ["prices", t("Prices", "الأسعار")], ["area", t("Location", "الموقع")]] as const).map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("relative h-9 rounded-[9px] text-[14px] font-semibold transition-colors", tab === k ? "text-foreground" : "text-muted")}>
                  {tab === k && <motion.span layoutId="prop-tab" className="absolute inset-0 rounded-[9px] bg-surface shadow-1" transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
                  <span className="relative">{l}</span>
                </button>
              ))}
            </div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }} className="min-h-[260px]">
              {tab === "features" && (<>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {[...(p.view ? [p.view] : []), ...p.amenities].slice(0, 8).map((a) => (
              <div key={a} className="flex items-center gap-2.5 rounded-[14px] bg-surface px-3 py-2.5 text-[14px] edge"><Icon name={AMENITY_ICON[a] ?? (a === p.view ? "eye" : "check")} className="size-[18px] text-muted" /><span className="truncate">{a}</span></div>
            ))}
          </div>

</>)}
              {tab === "prices" && (<>
          <div className="mt-2 rounded-[18px] bg-surface p-4 edge"><LineChart data={hist} labels={years} height={120} format={(n) => `${money(n)}/${t("sq ft", "قدم²")}`} /></div>
          <div className="mt-3 overflow-hidden rounded-[18px] bg-surface edge">
            {tx.map(([d, beds, v]) => (
              <div key={d} className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
                <span className="grid size-9 place-items-center rounded-full bg-surface-3 text-muted"><Icon name="arrow-left-right" className="size-4" /></span>
                <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{beds ? `${beds} ${t("bed", "غرف")}` : t("Studio", "استوديو")} · {t("sold", "بيع")}</span><span className="block text-[13px] text-muted">{date(new Date(Date.now() - d * 864e5))}</span></span>
                <span className="text-[15px] font-semibold tabular">{money(v, { compact: true })}</span>
              </div>
            ))}
          </div>

</>)}
              {tab === "area" && (<>
          <DubaiMap className="mt-2 h-[200px] rounded-[18px]" pins={[{ id: p.id, x: p.x, y: p.y, label: p.building }]} active={p.id} focus={{ x: p.x, y: p.y }} />
          <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-none">
            {[["train-front", t("Metro 6 min", "المترو ٦ د")], ["graduation-cap", t("School 4 min", "مدرسة ٤ د")], ["shopping-bag", t("Mall 9 min", "مول ٩ د")], ["plane", t("Airport 24 min", "المطار ٢٤ د")]].map(([i, l]) => <span key={l} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 text-[13px] edge"><Icon name={i} className="size-4 text-muted" />{l}</span>)}
          </div>

</>)}
            </motion.div>
          </AnimatePresence>

          {agent && (
            <div className="mt-7 rounded-[18px] bg-surface p-4 edge">
              <div className="flex items-center gap-3">
                <Avatar person={agent} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[16px] font-semibold">{agent.name}<Icon name="badge-check" className="size-4 text-brand-ink" /></div>
                  <div className="flex items-center gap-1.5 text-[13px] text-muted"><OrgLogo org={agency} size={18} />{agency?.short ?? agency?.name}</div>
                  <div className="mt-0.5 flex items-center gap-1 text-[13px] text-muted"><Icon name="star" className="size-3.5 fill-amlak-gold text-amlak-gold" /><span className="tabular">4.9</span> · {t("replies in 9 min", "يرد خلال ٩ د")}</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Btn variant="secondary" size="md" icon="phone" onClick={() => callPerson(me.id, agent.id)}>{t("Call", "اتصال")}</Btn>
                <Btn variant="secondary" size="md" icon="message-circle" onClick={() => l && messageAgent(me.id, l, p.building)}>{t("Message", "رسالة")}</Btn>
              </div>
            </div>
          )}
          <div className="mt-4 flex items-center gap-2 text-[12px] text-subtle"><Icon name="qr-code" className="size-4" />{t("Permit", "التصريح")} {l?.permit} · {t("Title deed", "سند الملكية")} {p.titleDeed}</div>
        </div>
      </Screen>
      {l && (
        <Dock>
          <div className="flex gap-2">
            <Btn variant="secondary" className="flex-1" icon="calendar" onClick={() => setSheet("viewing")}>{t("Viewing", "معاينة")}</Btn>
            <Btn className="flex-[1.3]" onClick={() => setSheet(sale ? "offer" : "rent")}>{sale ? t("Make an offer", "قدّم عرضاً") : t("Apply to rent", "طلب استئجار")}</Btn>
          </div>
        </Dock>
      )}
      {l && <ViewingSheet open={sheet === "viewing"} onOpenChange={(o) => !o && setSheet(null)} l={l} p={p} />}
      {l && sale && <OfferSheet open={sheet === "offer"} onOpenChange={(o) => !o && setSheet(null)} l={l} p={p} />}
      {l && !sale && <RentSheet open={sheet === "rent"} onOpenChange={(o) => !o && setSheet(null)} l={l} p={p} />}
    </div>
  );
}

/* --------------------------------- Tour card --------------------------------- */

/** The way into the 3D tour: a picture of the home with the three ways to see it, each opening the tour where it
    should start (the building, a walk inside, or the headset view). */
function TourCard({ id, image, beds }: { id: string; image?: string; beds: number }) {
  const t = useT();
  const ways = [
    { icon: "rotate-3d", label: t("3D tour", "جولة ثلاثية"), q: undefined },
    { icon: "footprints", label: t("Walk inside", "تجول بالداخل"), q: { view: "walk" } },
    { icon: "scan-line", label: t("AR", "الواقع المعزز"), q: { ar: "1" } },
  ] as const;
  return (
    <div className="mt-3 overflow-hidden rounded-[20px] bg-[#071811] text-white edge">
      <button type="button" onClick={() => go("c.tour", id)} className="relative block h-[132px] w-full text-start">
        {image && <Photo k={image} w={700} className="!absolute inset-0 size-full opacity-60" />}
        <span className="absolute inset-0 bg-[linear-gradient(90deg,#071811_8%,rgb(7_24_17/0.55)_60%,rgb(7_24_17/0.2))]" />
        <span className="relative flex h-full flex-col justify-center px-4">
          <span className="inline-flex w-max items-center gap-1.5 rounded-full bg-[#dfc42b] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#1d1700]"><Icon name="box" className="size-3" />{t("3D", "ثلاثي الأبعاد")}</span>
          <span className="mt-2 text-[18px] font-semibold leading-tight">{t("See every room before you visit", "شاهد كل غرفة قبل الزيارة")}</span>
          <span className="mt-0.5 text-[13px] text-white/65">{beds ? t(`${beds} bed layout, day to night`, `${beds} غرف، نهاراً وليلاً`) : t("Studio layout, day to night", "استوديو، نهاراً وليلاً")}</span>
        </span>
      </button>
      <div className="grid grid-cols-3 border-t border-white/10">
        {ways.map((w) => (
          <button key={w.label} type="button" onClick={() => go("c.tour", id, w.q as Record<string, string> | undefined)} className="flex h-12 items-center justify-center gap-1.5 text-[13px] font-semibold text-white/90 transition-colors hover:bg-white/[0.06] [&:not(:first-child)]:border-s [&:not(:first-child)]:border-white/10">
            <Icon name={w.icon} className="size-4 text-[#ead567]" />{w.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------- Viewing --------------------------------- */

function ViewingSheet({ open, onOpenChange, l, p }: { open: boolean; onOpenChange: (o: boolean) => void; l: Listing; p: Property }) {
  const t = useT();
  const lang = useLang();
  const [day, setDay] = React.useState(1);
  const [slot, setSlot] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<"person" | "video">("person");
  const [done, setDone] = React.useState(false);
  React.useEffect(() => { if (open) { setDone(false); setSlot(null); } }, [open]);
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() + (i + 1) * 864e5));
  const wd = lang === "ar" ? ["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const slots = ["10:00", "11:30", "13:00", "16:00", "17:30", "19:00"];
  const busy = new Set([day % 3 === 0 ? "11:30" : "13:00", "19:00"]);
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={done ? undefined : t("Book a viewing", "احجز معاينة")} footer={!done ? <Btn className="w-full" disabled={!slot} onClick={() => setDone(true)}>{t("Confirm", "تأكيد")}</Btn> : <Btn className="w-full" onClick={() => onOpenChange(false)}>{t("Done", "تم")}</Btn>}>
      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key="f" exit={{ opacity: 0 }}>
            <Segment value={mode} onChange={setMode} options={[["person", t("In person", "حضورياً")], ["video", t("Video call", "مكالمة فيديو")]]} />
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {days.map((d, i) => (
                <button key={i} type="button" onClick={() => { setDay(i); setSlot(null); }} className={cn("flex w-[58px] shrink-0 flex-col items-center rounded-[14px] py-2.5 transition-colors", day === i ? "bg-brand text-white" : "bg-surface edge")}>
                  <span className={cn("text-[12px]", day === i ? "text-white/80" : "text-muted")}>{wd[d.getDay()]}</span>
                  <span className="text-[20px] font-bold tabular">{d.getDate()}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {slots.map((s) => <button key={s} type="button" disabled={busy.has(s)} onClick={() => setSlot(s)} className={cn("h-11 rounded-[12px] text-[15px] font-semibold tabular transition-colors disabled:text-gray-8 disabled:line-through", slot === s ? "bg-foreground text-background" : "bg-surface edge")}>{s}</button>)}
            </div>
          </motion.div>
        ) : (
          <motion.div key="d" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="py-6 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand text-white"><Icon name="calendar-check" className="size-8" /></span>
            <div className="mt-4 text-[22px] font-bold">{t("Viewing booked", "تم حجز المعاينة")}</div>
            <div className="mt-1 text-[16px] text-muted">{p.building} · {wd[days[day].getDay()]} {days[day].getDate()} · {slot}</div>
            <div className="mt-1 text-[14px] text-subtle">{mode === "video" ? t("The agent will call you on video", "سيتصل بك الوكيل بالفيديو") : t("Added to your calendar", "أضيفت إلى تقويمك")}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppSheet>
  );
}

/* ---------------------------------- Offer ---------------------------------- */

function OfferSheet({ open, onOpenChange, l, p }: { open: boolean; onOpenChange: (o: boolean) => void; l: Listing; p: Property }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const createCase = useOS((s) => s.createCase);
  const [step, setStep] = React.useState(0);
  const [amount, setAmount] = React.useState(l.price);
  const [finance, setFinance] = React.useState(true);
  const [days, setDays] = React.useState<30 | 60 | 90>(60);
  const [sign, setSign] = React.useState(false);
  React.useEffect(() => { if (open) { setStep(0); setAmount(Math.round(l.price * 0.97 / 5000) * 5000); } }, [open, l.price]);
  const fees = { dld: amount * 0.04, trustee: 4200, agency: amount * 0.02 * 1.05, deposit: amount * 0.1 };
  const titles = [t("Your offer", "عرضك"), t("Conditions", "الشروط"), t("Review", "المراجعة")];
  return (
    <>
      <AppSheet open={open && !sign} onOpenChange={onOpenChange} title={titles[step]} full footer={
        <div className="flex gap-2">
          {step > 0 && <Btn variant="secondary" className="flex-1" onClick={() => setStep(step - 1)}>{t("Back", "رجوع")}</Btn>}
          <Btn className="flex-[2]" onClick={() => (step < 2 ? setStep(step + 1) : setSign(true))}>{step < 2 ? t("Continue", "متابعة") : t("Sign and send", "وقّع وأرسل")}</Btn>
        </div>}>
        <Steps at={step} total={3} className="mb-5" />
        {step === 0 && (
          <div>
            <div className="text-center">
              <div className="text-[13px] text-muted">{t("Asking", "المطلوب")} {money(l.price)}</div>
              <div className="mt-1 text-[38px] font-bold tracking-[-0.03em] tabular">{money(amount)}</div>
              <div className={cn("text-[14px] font-semibold tabular", amount < l.price ? "text-brand-ink" : "text-muted")}>{amount === l.price ? t("At asking price", "بالسعر المطلوب") : `${(((amount - l.price) / l.price) * 100).toFixed(1)}%`}</div>
            </div>
            <div className="mt-5"><Slider value={amount} min={Math.round(l.price * 0.85)} max={Math.round(l.price * 1.05)} step={5000} onChange={setAmount} /></div>
            <div className="mt-4 grid grid-cols-3 gap-2">{[0.95, 0.97, 1].map((k) => <Chip key={k} on={amount === Math.round(l.price * k / 5000) * 5000} onClick={() => setAmount(Math.round(l.price * k / 5000) * 5000)}>{k === 1 ? t("Asking", "المطلوب") : `-${Math.round((1 - k) * 100)}%`}</Chip>)}</div>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-3">
            <button type="button" onClick={() => setFinance(!finance)} className="flex w-full items-center gap-3 rounded-[16px] bg-surface p-4 text-start edge">
              <Icon name="landmark" className="size-6 text-brand-ink" />
              <span className="flex-1"><span className="block text-[16px] font-semibold">{t("Subject to home finance", "مشروط بالتمويل")}</span><span className="block text-[13px] text-muted">{t("You are pre-approved up to AED 1.88M", "لديك موافقة مبدئية حتى 1.88 مليون")}</span></span>
              <span className={cn("relative h-[31px] w-[51px] rounded-full transition-colors", finance ? "bg-brand" : "bg-gray-6")}><span className={cn("absolute top-[2px] size-[27px] rounded-full bg-white shadow transition-[inset-inline-start]", finance ? "start-[22px]" : "start-[2px]")} /></span>
            </button>
            <div className="rounded-[16px] bg-surface p-4 edge">
              <div className="text-[16px] font-semibold">{t("Transfer within", "نقل الملكية خلال")}</div>
              <Segment className="mt-3" value={String(days) as "30" | "60" | "90"} onChange={(v) => setDays(Number(v) as 30 | 60 | 90)} options={[["30", t("30 days", "٣٠ يوماً")], ["60", t("60 days", "٦٠ يوماً")], ["90", t("90 days", "٩٠ يوماً")]]} />
            </div>
          </div>
        )}
        {step === 2 && (
          <div>
            <div className="rounded-[16px] bg-surface px-4 py-2 edge">
              <Line k={t("Offer", "العرض")} v={money(amount)} />
              <Line k={t("Deposit on signing Form F", "العربون عند توقيع النموذج F")} v={money(fees.deposit)} />
              <Line k={t("DLD transfer fee, 4%", "رسوم الدائرة ٤٪")} v={money(fees.dld)} />
              <Line k={t("Trustee office", "مكتب أمين التسجيل")} v={money(fees.trustee)} />
              <Line k={t("Agency fee, 2% + VAT", "عمولة الوسيط ٢٪ + ضريبة")} v={money(Math.round(fees.agency))} />
              <Line strong k={t("Cash you need", "النقد المطلوب")} v={money(Math.round(amount * (finance ? 0.2 : 1) + fees.dld + fees.trustee + fees.agency))} sub={finance ? t("20% down payment and fees", "دفعة ٢٠٪ والرسوم") : undefined} />
            </div>
            <div className="mt-3 flex items-start gap-2.5 rounded-[14px] bg-surface-2 p-3 text-[13px] text-muted edge"><Icon name="clock" className="mt-0.5 size-4 shrink-0" />{t("The seller has 48 hours to reply. You can withdraw until they accept.", "لدى البائع ٤٨ ساعة للرد. يمكنك السحب قبل القبول.")}</div>
          </div>
        )}
      </AppSheet>
      <UaePassSheet open={sign} onOpenChange={(o) => !o && setSign(false)} title={t("Sign your offer", "وقّع عرضك")} lines={[[t("Property", "العقار"), p.building], [t("Offer", "العرض"), money(amount)], [t("Transfer", "النقل"), `${days} ${t("days", "يوماً")}`]]} onConfirmed={() => {
        const c = createCase("buy", p.title, { customer: me.id, agent: l.agentId, agency: l.agencyId, landlord: p.ownerId ?? "c015", trustee: "conveyance" }, { propertyId: p.id, amount }, 4);
        onOpenChange(false);
        toast.success(t("Offer sent to the seller", "تم إرسال العرض للبائع"));
        go("c.deal", c.id);
      }} />
    </>
  );
}

/* ---------------------------------- Rent ----------------------------------- */

function RentSheet({ open, onOpenChange, l, p }: { open: boolean; onOpenChange: (o: boolean) => void; l: Listing; p: Property }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const createCase = useOS((s) => s.createCase);
  const [step, setStep] = React.useState(0);
  const [plan, setPlan] = React.useState<"monthly" | "4" | "1">("monthly");
  const [proof, setProof] = React.useState<"idle" | "loading" | "ok">("idle");
  const [sign, setSign] = React.useState(false);
  React.useEffect(() => { if (open) { setStep(0); setProof("idle"); } }, [open]);
  const monthlyAmt = Math.round((l.price * 1.035) / 12);
  const plans: { id: "monthly" | "4" | "1"; title: string; sub: string; amt: string }[] = [
    { id: "monthly", title: t("12 monthly payments", "١٢ دفعة شهرية"), sub: t("Paid by direct debit", "خصم مباشر"), amt: `${money(monthlyAmt)}/${t("mo", "ش")}` },
    { id: "4", title: t("4 cheques", "٤ شيكات"), sub: t("Every 3 months", "كل ٣ أشهر"), amt: money(l.price / 4) },
    { id: "1", title: t("1 payment", "دفعة واحدة"), sub: t("Up front", "مقدماً"), amt: money(l.price) },
  ];
  return (
    <>
      <AppSheet open={open && !sign} onOpenChange={onOpenChange} title={[t("How you'll pay", "طريقة الدفع"), t("Prove your income", "إثبات الدخل"), t("Review", "المراجعة")][step]} full footer={
        <div className="flex gap-2">
          {step > 0 && <Btn variant="secondary" className="flex-1" onClick={() => setStep(step - 1)}>{t("Back", "رجوع")}</Btn>}
          <Btn className="flex-[2]" disabled={step === 1 && proof !== "ok"} onClick={() => (step < 2 ? setStep(step + 1) : setSign(true))}>{step < 2 ? t("Continue", "متابعة") : t("Sign and send", "وقّع وأرسل")}</Btn>
        </div>}>
        <Steps at={step} total={3} className="mb-5" />
        {step === 0 && (
          <div className="space-y-2.5">
            {plans.map((o) => (
              <button key={o.id} type="button" onClick={() => setPlan(o.id)} className={cn("flex w-full items-center gap-3 rounded-[16px] bg-surface p-4 text-start transition-shadow", plan === o.id ? "shadow-[inset_0_0_0_2px_var(--brand)]" : "edge")}>
                <span className={cn("grid size-6 place-items-center rounded-full border-2", plan === o.id ? "border-brand bg-brand" : "border-gray-7")}>{plan === o.id && <Icon name="check" className="size-3.5 text-white" />}</span>
                <span className="flex-1"><span className="block text-[16px] font-semibold">{o.title}</span><span className="block text-[13px] text-muted">{o.sub}</span></span>
                <span className="text-[15px] font-semibold tabular">{o.amt}</span>
              </button>
            ))}
          </div>
        )}
        {step === 1 && (
          <div>
            <div className="space-y-2.5">
              {[["bayzat", t("Through your employer", "عبر جهة العمل"), t("Bayzat confirms your salary band", "بيزات تؤكد نطاق راتبك")], ["lean", t("From your bank", "من بنكك"), t("Read-only, 6 months", "قراءة فقط، ٦ أشهر")]].map(([id, title, sub], i) => (
                <button key={id} type="button" onClick={() => { setProof("loading"); setTimeout(() => setProof("ok"), 1600); }} className="flex w-full items-center gap-3 rounded-[16px] bg-surface p-4 text-start edge">
                  <span className="grid size-10 place-items-center rounded-[12px] bg-surface-3"><Icon name={i ? "landmark" : "briefcase-business"} className="size-5" /></span>
                  <span className="flex-1"><span className="block text-[16px] font-semibold">{title}</span><span className="block text-[13px] text-muted">{sub}</span></span>
                  <Icon name="chevron-right" className="size-5 text-gray-8 rtl:rotate-180" />
                </button>
              ))}
            </div>
            <AnimatePresence>
              {proof !== "idle" && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex items-center gap-3 rounded-[16px] bg-brand-soft p-4">
                  {proof === "loading" ? <span className="size-6 animate-spin rounded-full border-2 border-brand border-r-transparent" /> : <Icon name="circle-check" className="size-6 text-brand-ink" />}
                  <span className="flex-1"><span className="block text-[16px] font-semibold text-brand-ink">{proof === "loading" ? t("Checking", "جارٍ التحقق") : t("Income confirmed", "تم تأكيد الدخل")}</span>{proof === "ok" && <span className="block text-[13px] text-brand-ink/80">{t("AED 30,000 to 35,000 a month. The landlord sees the band only.", "٣٠ إلى ٣٥ ألف درهم شهرياً. يرى المالك النطاق فقط.")}</span>}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        {step === 2 && (
          <div className="rounded-[16px] bg-surface px-4 py-2 edge">
            <Line k={t("Home", "المنزل")} v={p.building} />
            <Line k={t("Annual rent", "الإيجار السنوي")} v={money(l.price)} />
            <Line k={t("Payment", "الدفع")} v={plans.find((x) => x.id === plan)!.amt} />
            <Line k={t("Security deposit, 5%", "التأمين ٥٪")} v={money(l.price * 0.05)} />
            <Line k={t("Ejari", "إيجاري")} v={money(177.75, { decimals: true })} />
            <Line strong k={t("Due on signing", "المستحق عند التوقيع")} v={money(Math.round((plan === "monthly" ? monthlyAmt : plan === "4" ? l.price / 4 : l.price) + l.price * 0.05 + 177.75))} />
          </div>
        )}
      </AppSheet>
      <UaePassSheet open={sign} onOpenChange={(o) => !o && setSign(false)} title={t("Sign your application", "وقّع طلبك")} lines={[[t("Home", "المنزل"), p.building], [t("Rent", "الإيجار"), money(l.price)], [t("Plan", "الخطة"), plans.find((x) => x.id === plan)!.title]]} onConfirmed={() => {
        const c = createCase("rent", p.title, { customer: me.id, agent: l.agentId, agency: l.agencyId, landlord: p.ownerId ?? "c025" }, { propertyId: p.id, amount: l.price, data: { plan } }, 2);
        if (plan === "monthly") createCase("rentfin", `Monthly rent for ${p.building}`, { customer: me.id, employer: "bayzat", bank: "dib" }, { propertyId: p.id, amount: l.price }, 1);
        onOpenChange(false);
        toast.success(t("Application sent to the landlord", "تم إرسال الطلب للمالك"));
        go("c.deal", c.id);
      }} />
    </>
  );
}

/** Opens the conversation with the listing agent. A first message also creates the lead in the agent's inbox. */
function messageAgent(personId: string, l: Listing, building: string, text?: string) {
  const st = useOS.getState();
  let lead = st.leads.find((x) => x.personId === personId && x.listingId === l.id);
  const at = new Date().toISOString();
  if (!lead) {
    lead = { id: `ld${Date.now() % 1000000}`, listingId: l.id, personId, agentId: l.agentId, stage: "new", source: "Amlak app", createdAt: at, financeReady: st.kyc.some((k) => k.personId === personId && k.status === "approved") };
    const nl = lead;
    useOS.setState((s) => ({ leads: [nl, ...s.leads] }));
  }
  const id = `ch_${lead.id}`;
  if (!useOS.getState().chats.some((c) => c.id === id)) useOS.setState((s) => ({ chats: [...s.chats, { id, kind: "agent", title: building, members: [personId, l.agentId], listingId: l.id, createdAt: at }] }));
  if (text) { const chat = useOS.getState().chats.find((c) => c.id === id)!; const m = useOS.getState().sendMessage(id, personId, text); scheduleReply(chat, personId, text, m); }
  go("c.chat", id);
}

/* The three home finance options that fit this home, from the partner banks' product catalogue (S2 product session,
   16 Dec 2026). Each bank sets its own rate in the Partner Hub; Amlak passes a qualified request and the bank makes
   the offer after its own checks. */
function TopFinance({ price, offplan, overseas, propertyId }: { price: number; offplan: boolean; overseas: boolean; propertyId: string }) {
  const t = useT();
  const money = useMoney();
  const products = useOS((s) => s.products);
  const orgs = useOS((s) => s.orgs);
  const rates = useOS((s) => s.bankRates);
  const [kind, setKind] = React.useState<"islamic" | "conventional">("islamic");
  const canChoose = !offplan && !overseas && products.some((x) => x.id === "fp8" && x.status === "live");
  const product = productFor(products, { offplan, overseas, conventional: canChoose && kind === "conventional" });
  if (!product) return null;
  const down = 1 - product.maxLtv / 100;
  const rows = rankBanks(product, price, orgs, rates).slice(0, 3);
  const cash = Math.round(price * down + price * 0.04 + price * 0.02 + 4_200);
  return (
    <div className="mt-3 rounded-[18px] bg-surface p-4 edge" data-testid="top-finance">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-brand-soft text-brand-ink"><Icon name="landmark" className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold">{rows.length >= 3 ? t("Top 3 finance options", "أفضل ٣ خيارات تمويل") : t("Finance options", "خيارات التمويل")}</span>
          <span className="block text-[13px] text-muted">{product.structure} · {product.maxLtv}% {t("finance", "تمويل")} · {product.tenorMax} {t("years", "سنة")}</span>
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#F7F3CF] px-2 py-0.5 text-[11.5px] font-semibold text-[#0c653a]"><Icon name="handshake" className="size-3" />{t("With partner banks", "مع البنوك الشريكة")}</span>
        </span>
      </div>
      {canChoose && <Segment className="mt-3" value={kind} onChange={setKind} options={[["islamic", t("Islamic", "إسلامي")], ["conventional", t("Conventional", "تقليدي")]]} />}
      <div className="mt-3 divide-y divide-[var(--border)]">
        {rows.map((r) => (
          <button key={r.bank.id} type="button" onClick={() => go("c.finance", undefined, { price: String(price), property: propertyId, bank: r.bank.id })} className="flex w-full items-center gap-3 py-2.5 text-start">
            <OrgLogo org={r.bank} size={34} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-semibold">{r.bank.short}</span><span className="block text-[12.5px] text-muted">{product.structure === "Conventional mortgage" ? t("Interest rate from", "معدل الفائدة من") : t("Profit rate from", "معدل الربح من")} {r.rate.toFixed(2)}%{r.rank === 1 ? ` · ${t("lowest", "الأقل")}` : ""}</span></span>
            <span className="text-end"><span className="block text-[15px] font-bold tabular">{money(r.pay)}</span><span className="block text-[11.5px] text-muted">{t("a month", "شهرياً")}</span></span>
            <Icon name="chevron-right" className="size-4 text-gray-8 rtl:rotate-180" />
          </button>
        ))}
      </div>
      <div className="mt-2 rounded-[12px] bg-surface-3 px-3 py-2.5 text-[12.5px] leading-snug text-muted">
        <span className="font-semibold text-foreground">{t("Cash you need at purchase", "النقد المطلوب عند الشراء")}: {money(cash, { compact: true })}</span>. {t(`Your ${Math.round(down * 100)}% share, the 4% DLD fee and the 2% agency fee, which banks cannot finance. Indicative only; each bank decides after its own checks.`, `حصتك ${Math.round(down * 100)}٪ ورسوم الدائرة ٤٪ والوساطة ٢٪ التي لا تمولها البنوك. تقديرية فقط.`)}
      </div>
      <button type="button" onClick={() => go("c.preapprove", undefined, { price: String(price), property: propertyId })} className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-[12px] bg-brand text-[14.5px] font-semibold text-white"><Icon name="badge-check" className="size-4" />{t("Get pre-approved with one request", "احصل على موافقة مبدئية بطلب واحد")}</button>
    </div>
  );
}

/* The property passport (S2 product session, 16 Dec 2026): what Amlak has confirmed about this listing and where each
   fact comes from, so a listing posted only to collect leads cannot pass. Sources: DLD title, the owner's agreement
   with the agent (RERA Form A, or the letting agreement), the Trakheesi advertising permit, the photos, availability
   and the price against DLD transactions. */
function PropertyPassport({ l, sale, priceGap }: { l: Listing; sale: boolean; priceGap?: number }) {
  const t = useT();
  const date = useDate();
  const [open, setOpen] = React.useState(false);
  const days = Math.max(1, Math.round((Date.now() - +new Date(l.createdAt)) / 86_400_000));
  const rows: { ok: boolean; icon: string; title: string; detail: string; src: string }[] = [
    { ok: l.checks.title, icon: "landmark", title: t("Title confirmed with DLD", "الملكية مؤكدة لدى الدائرة"), detail: sale ? t("The owner on the DLD register matches the seller.", "المالك المسجل هو البائع.") : t("The owner on the DLD register matches the landlord.", "المالك المسجل هو المؤجر."), src: "DLD" },
    { ok: l.checks.licence, icon: "file-signature", title: sale ? t("Owner agreed to sell", "موافقة المالك على البيع") : t("Owner agreed to let", "موافقة المالك على التأجير"), detail: sale ? t("Form A signed with a licensed agent.", "النموذج أ موقّع مع وسيط مرخّص.") : t("Letting agreement signed with a licensed agent.", "اتفاقية تأجير موقعة مع وسيط مرخّص."), src: "RERA" },
    { ok: l.checks.permit, icon: "stamp", title: t("Advertising permit", "تصريح الإعلان"), detail: l.permit ? `Trakheesi ${l.permit}. ${t("Scan the Madmoun code on the advert to check it.", "امسح رمز مضمون للتحقق.")}` : t("Waiting for the permit.", "بانتظار التصريح."), src: "Trakheesi" },
    { ok: l.checks.media, icon: "image", title: t("Photos match this home", "الصور تطابق المنزل"), detail: t("Compared with the unit plan and earlier listings.", "مقارنة بمخطط الوحدة والإعلانات السابقة."), src: "Amlak" },
    { ok: l.status === "live", icon: "calendar-check", title: l.status === "offer" ? t("Under offer", "عليه عرض") : t("Still available", "ما زال متاحاً"), detail: `${t("Confirmed by the agent", "أكده الوسيط")} ${days <= 1 ? t("today", "اليوم") : `${Math.min(days, 6)} ${t("days ago", "أيام مضت")}`}.`, src: t("Agent", "الوسيط") },
  ];
  if (priceGap !== undefined) rows.push({ ok: Math.abs(priceGap) <= 12, icon: "scale", title: t("Price against DLD sales", "السعر مقابل مبيعات الدائرة"), detail: Math.abs(priceGap) < 1 ? t("In line with recent sales nearby.", "مطابق للمبيعات الأخيرة.") : priceGap < 0 ? `${Math.abs(priceGap).toFixed(1)}% ${t("below recent sales nearby.", "أقل من المبيعات الأخيرة.")}` : `${priceGap.toFixed(1)}% ${t("above recent sales nearby.", "أعلى من المبيعات الأخيرة.")}`, src: "DLD" });
  const passed = rows.filter((r) => r.ok).length;
  return (
    <div className="mt-4 overflow-hidden rounded-[18px] bg-surface edge" data-testid="property-passport">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-4 text-start">
        <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-[linear-gradient(135deg,#0c653a,#03332c)] text-[#f2e188]"><Icon name="shield-check" className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold">{t("Property passport", "جواز العقار")}</span>
          <span className="block text-[13px] text-muted">{passed === rows.length ? t(`All ${rows.length} checks passed`, `اجتاز كل الفحوصات (${rows.length})`) : t(`${passed} of ${rows.length} checks passed`, `${passed} من ${rows.length} فحوصات`)} · {t("updated", "محدّث")} {date(l.createdAt)}</span>
        </span>
        <span className="flex -space-x-1.5 rtl:space-x-reverse">{rows.slice(0, 4).map((r) => <span key={r.title} className={cn("grid size-6 place-items-center rounded-full ring-2 ring-surface", r.ok ? "bg-brand text-white" : "bg-gold-soft text-gold-ink")}><Icon name={r.ok ? "check" : "hourglass"} className="size-3.5" /></span>)}</span>
        <Icon name="chevron-down" className={cn("size-5 text-gray-8 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }} className="overflow-hidden">
            <div className="divide-y divide-[var(--border)] border-t border-[var(--border)] px-4">
              {rows.map((r) => (
                <div key={r.title} className="flex items-start gap-3 py-3">
                  <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-[9px]", r.ok ? "bg-brand-soft text-brand-ink" : "bg-gold-soft text-gold-ink")}><Icon name={r.icon} className="size-4" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-semibold">{r.title}</span><span className="block text-[13px] leading-snug text-muted">{r.detail}</span></span>
                  <span className="shrink-0 rounded-full bg-surface-3 px-2 py-0.5 text-[11px] font-semibold text-muted">{r.src}</span>
                </div>
              ))}
              <div className="py-3 text-[12px] leading-snug text-subtle">{t("Amlak checks each listing before it goes live and again when anything changes. A listing that fails a check is hidden until it is fixed.", "تفحص أملاك كل إعلان قبل نشره وعند أي تغيير.")}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
