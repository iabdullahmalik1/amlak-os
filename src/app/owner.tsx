import * as React from "react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT, useDate, useLang } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn, num, sum } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, OrgLogo, Photo } from "@/ui/kit";
import { AppSheet, Btn, Chip, Pill, Screen, Segment, Slider, Steps, UaePassSheet, AppEmpty } from "./ui";
import { DealCard, Line, LineChart, estimateFor, useMyCases } from "./common";

export function Properties() {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const properties = useOS((s) => s.properties.filter((p) => p.ownerId === me.id));
  const tenancies = useOS((s) => s.tenancies.filter((x) => x.landlordId === me.id));
  const listings = useOS((s) => s.listings);
  return (
    <Screen title={t("Properties", "العقارات")}>
      {!properties.length ? <AppEmpty icon="building-2" title={t("Add a home you own", "أضف عقاراً تملكه")} text={t("Link a title deed with UAE Pass to rent it out, sell it or offer shares in it.", "اربط سند الملكية لتأجيره أو بيعه أو ترميزه")} action={t("Find my title deed", "ابحث عن سند الملكية")} onAction={() => go("c.explore")} /> : <>
      <div className="mx-4 mt-1 grid grid-cols-2 gap-2.5">
        <div className="rounded-[18px] bg-surface p-4 edge"><div className="text-[13px] text-muted">{t("Value", "القيمة")}</div><div className="text-[20px] font-bold tabular">{money(sum(properties, (p) => p.value), { compact: true })}</div></div>
        <div className="rounded-[18px] bg-surface p-4 edge"><div className="text-[13px] text-muted">{t("Rent a year", "الإيجار السنوي")}</div><div className="text-[20px] font-bold tabular">{money(sum(tenancies, (x) => x.rent), { compact: true })}</div></div>
      </div>
      <div className="mt-4 space-y-3 px-4">
        {properties.map((p) => {
          const ten = tenancies.find((x) => x.propertyId === p.id);
          const listed = listings.find((l) => l.propertyId === p.id && (l.status === "live" || l.status === "checks"));
          return (
            <button key={p.id} type="button" onClick={() => go("c.ownprop", p.id)} className="flex w-full items-center gap-3 rounded-[20px] bg-surface p-3 text-start edge active:scale-[0.99]">
              <Photo k={p.images[0]} className="size-[76px] shrink-0 rounded-[14px]" w={240} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] font-semibold">{p.building}</span>
                <span className="block truncate text-[13px] text-muted">{p.beds ? `${p.beds} ${t("bed", "غرف")}` : t("Studio", "استوديو")} · {p.community}</span>
                <span className="mt-1.5 flex gap-1.5">
                  {ten ? <Pill tone="brand">{t("Rented", "مؤجر")}</Pill> : <Pill tone="gold">{t("Vacant", "شاغر")}</Pill>}
                  {listed && <Pill tone="info">{listed.purpose === "sale" ? t("For sale", "للبيع") : t("For rent", "للإيجار")}</Pill>}
                </span>
              </span>
              <span className="text-end"><span className="block text-[15px] font-bold tabular">{money(p.value, { compact: true })}</span>{ten && <span className="block text-[12px] text-muted tabular">{money(ten.rent, { compact: true })}/{t("yr", "س")}</span>}</span>
            </button>
          );
        })}
      </div></>}
    </Screen>
  );
}

/** One owned home: value over time, the tenancy, money in and out, and what can be done with it. */
export function OwnedProperty({ param }: { param?: string }) {
  const t = useT();
  const money = useMoney();
  const date = useDate();
  const lang = useLang();
  const p = useOS((s) => s.properties.find((x) => x.id === param));
  const ten = useOS((s) => s.tenancies.find((x) => x.propertyId === param));
  const tenant = useOS((s) => s.people.find((x) => x.id === ten?.tenantId));
  const cases = useMyCases().filter((c) => c.propertyId === param && c.status === "active");
  const [sheet, setSheet] = React.useState<null | "list" | "tokenize">(null);
  if (!p) return <Screen title="" backTo="c.owner"><div /></Screen>;
  const est = estimateFor(p);
  const series = [0.84, 0.86, 0.87, 0.88, 0.9, 0.91, 0.93, 0.95, 0.96, 0.97, 0.99, 1].map((k) => Math.round(p.value * k));
  const months = lang === "ar" ? ["ديس", "ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف"] : ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const sc = p.serviceCharge * p.area;
  return (
    <Screen bleed large={false} backTo="c.owner" title={p.building} tabbar={false}>
      <Photo k={p.images[0]} className="h-[240px]" w={900} overlay>
        <div className="absolute inset-x-0 bottom-0 p-5 text-white"><div className="text-[13px] text-white/70">{t("Title deed", "سند الملكية")} {p.titleDeed}</div><div className="text-[26px] font-bold tracking-[-0.025em]">{p.building}</div></div>
      </Photo>
      <div className="px-4 pb-16">
        <div className="mt-4 rounded-[20px] bg-surface p-4 edge">
          <div className="text-[13px] text-muted">{t("Estimated value", "القيمة التقديرية")}</div>
          <div className="text-[28px] font-bold tracking-[-0.02em] tabular">{money(est.mid)}</div>
          <div className="text-[13px] text-muted tabular">{money(est.low, { compact: true })} to {money(est.high, { compact: true })} · {money(est.psf)}/{t("sq ft", "قدم²")}</div>
          <LineChart className="mt-3" data={series} labels={months} height={110} format={(n) => money(n, { compact: true })} />
        </div>
        {cases.length > 0 && <div className="mt-3 space-y-2.5">{cases.map((c) => <DealCard key={c.id} c={c} />)}</div>}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[["tag", t("Sell", "بيع"), "list"], ["key-round", t("Rent out", "تأجير"), "list"], ["coins", t("Offer shares", "ترميز"), "tokenize"]].map(([i, l, s]) => (
            <button key={l} type="button" onClick={() => setSheet(s as "list" | "tokenize")} className="flex flex-col items-center gap-1.5 rounded-[18px] bg-surface py-3.5 edge active:scale-[0.98]">
              <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name={i} className="size-5" /></span><span className="text-[13px] font-semibold">{l}</span>
            </button>
          ))}
        </div>
        {ten && (
          <div className="mt-6 rounded-[20px] bg-surface p-4 edge">
            <div className="flex items-center gap-3">
              <Avatar person={tenant} size={42} />
              <div className="min-w-0 flex-1"><div className="truncate text-[16px] font-semibold">{tenant?.name}</div><div className="text-[13px] text-muted">{t("Until", "حتى")} {date(ten.end)} · {ten.plan}</div></div>
              {ten.status === "renewal" && <Pill tone="gold">{t("Renewal due", "التجديد مستحق")}</Pill>}
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-brand" style={{ width: `${(ten.paid / ten.rent) * 100}%` }} /></div>
            <div className="mt-1.5 flex justify-between text-[13px] text-muted tabular"><span>{money(ten.paid)} {t("received", "مستلم")}</span><span>{money(ten.rent)}</span></div>
          </div>
        )}
        <div className="mt-3 rounded-[20px] bg-surface px-4 py-2 edge">
          <Line k={t("Rent a year", "الإيجار السنوي")} v={ten ? money(ten.rent) : t("Not let", "غير مؤجر")} />
          <Line k={t("Service charge", "رسوم الخدمات")} v={`-${money(sc)}`} sub={`${money(p.serviceCharge)}/${t("sq ft", "قدم²")}`} />
          <Line strong k={t("Net yield", "صافي العائد")} v={ten ? `${(((ten.rent - sc) / p.value) * 100).toFixed(2)}%` : t("Not let", "غير مؤجر")} />
        </div>
      </div>
      <ListSheet open={sheet === "list"} onOpenChange={(o) => !o && setSheet(null)} propertyId={p.id} />
      <TokenizeSheet open={sheet === "tokenize"} onOpenChange={(o) => !o && setSheet(null)} propertyId={p.id} />
    </Screen>
  );
}

const AGENCIES = ["hnh", "bh", "aa", "driven"];

function ListSheet({ open, onOpenChange, propertyId }: { open: boolean; onOpenChange: (o: boolean) => void; propertyId: string }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const p = useOS((s) => s.properties.find((x) => x.id === propertyId))!;
  const orgs = useOS((s) => s.orgs);
  const people = useOS((s) => s.people);
  const createCase = useOS((s) => s.createCase);
  const [step, setStep] = React.useState(0);
  const [purpose, setPurpose] = React.useState<"sale" | "rent">("sale");
  const [price, setPrice] = React.useState(p.value);
  const [agency, setAgency] = React.useState("hnh");
  const [sign, setSign] = React.useState(false);
  const est = estimateFor(p);
  React.useEffect(() => { if (open) { setStep(0); setPrice(purpose === "sale" ? est.mid : p.rent); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const range: [number, number] = purpose === "sale" ? [Math.round(est.low * 0.9), Math.round(est.high * 1.1)] : [Math.round(p.rent * 0.8), Math.round(p.rent * 1.2)];
  return (
    <>
      <AppSheet open={open && !sign} onOpenChange={onOpenChange} full title={[t("Sell or rent", "بيع أو تأجير"), t("Price", "السعر"), t("Choose an agency", "اختر الوكالة")][step]} footer={
        <div className="flex gap-2">{step > 0 && <Btn variant="secondary" className="flex-1" onClick={() => setStep(step - 1)}>{t("Back", "رجوع")}</Btn>}<Btn className="flex-[2]" onClick={() => (step < 2 ? setStep(step + 1) : setSign(true))}>{step < 2 ? t("Continue", "متابعة") : t("Sign listing agreement", "وقّع اتفاقية الإدراج")}</Btn></div>}>
        <Steps at={step} total={3} className="mb-5" />
        {step === 0 && <Segment value={purpose} onChange={(v) => { setPurpose(v); setPrice(v === "sale" ? est.mid : p.rent); }} options={[["sale", t("Sell", "بيع")], ["rent", t("Rent out", "تأجير")]]} />}
        {step === 1 && (
          <div className="text-center">
            <div className="text-[13px] text-muted">{purpose === "sale" ? t("Asking price", "السعر المطلوب") : t("Annual rent", "الإيجار السنوي")}</div>
            <div className="text-[38px] font-bold tracking-[-0.03em] tabular">{money(price)}</div>
            <div className="mt-5"><Slider value={price} min={range[0]} max={range[1]} step={purpose === "sale" ? 10000 : 1000} onChange={setPrice} /></div>
            <div className="mt-3 rounded-[14px] bg-surface-2 p-3 text-[14px] text-muted edge">{purpose === "sale" ? t(`Similar homes sold for ${money(est.low, { compact: true })} to ${money(est.high, { compact: true })} in the last 6 months`, `بيعت منازل مماثلة بين ${money(est.low, { compact: true })} و${money(est.high, { compact: true })}`) : t(`Rent index range ${money(p.rent * 0.92, { compact: true })} to ${money(p.rent * 1.08, { compact: true })}`, `مؤشر الإيجار ${money(p.rent * 0.92, { compact: true })} إلى ${money(p.rent * 1.08, { compact: true })}`)}</div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-2.5">
            {AGENCIES.map((id, i) => {
              const o = orgs.find((x) => x.id === id);
              const top = people.find((x) => x.orgId === id && x.title.toLowerCase().includes("agent")) ?? people.find((x) => x.orgId === id);
              return (
                <button key={id} type="button" onClick={() => setAgency(id)} className={cn("flex w-full items-center gap-3 rounded-[16px] bg-surface p-4 text-start", agency === id ? "shadow-[inset_0_0_0_2px_var(--brand)]" : "edge")}>
                  <OrgLogo org={o} size={44} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-semibold">{o?.name}</span><span className="block text-[13px] text-muted">{[23, 18, 31, 14][i]} {t(`sold in ${p.community} this year`, `بيعت في ${p.community} هذا العام`)}</span></span>
                  <span className="text-end text-[13px]"><span className="flex items-center gap-1 font-semibold"><Icon name="star" className="size-3.5 fill-amlak-gold text-amlak-gold" />{[4.9, 4.8, 4.7, 4.9][i]}</span><span className="text-muted">{[9, 14, 12, 8][i]} {t("min reply", "د للرد")}</span></span>
                  {top && <span className="sr-only">{top.name}</span>}
                </button>
              );
            })}
          </div>
        )}
      </AppSheet>
      <UaePassSheet open={sign} onOpenChange={(o) => !o && setSign(false)} title={t("Form A, listing agreement", "النموذج A، اتفاقية الإدراج")} lines={[[t("Property", "العقار"), p.building], [purpose === "sale" ? t("Price", "السعر") : t("Rent", "الإيجار"), money(price)], [t("Agency", "الوكالة"), orgs.find((o) => o.id === agency)?.short ?? ""], [t("Term", "المدة"), t("90 days, exclusive", "٩٠ يوماً، حصري")]]} onConfirmed={() => {
        const agent = people.find((x) => x.orgId === agency && x.id.startsWith("a")) ?? people.find((x) => x.orgId === agency);
        createCase("list", p.title, { landlord: me.id, agent: agent?.id, agency }, { propertyId: p.id, amount: price, data: { purpose } }, 0);
        onOpenChange(false);
        toast.success(t("Your agent will take photos and publish it", "سيقوم وكيلك بالتصوير والنشر"));
      }} />
    </>
  );
}

function TokenizeSheet({ open, onOpenChange, propertyId }: { open: boolean; onOpenChange: (o: boolean) => void; propertyId: string }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const p = useOS((s) => s.properties.find((x) => x.id === propertyId))!;
  const createCase = useOS((s) => s.createCase);
  const [share, setShare] = React.useState(40);
  const [sign, setSign] = React.useState(false);
  const raise = Math.round((p.value * share) / 100);
  const fee = Math.round(raise * 0.02);
  return (
    <>
      <AppSheet open={open && !sign} onOpenChange={onOpenChange} full title={t("Offer shares to investors", "بيع حصة كرموز")} footer={<Btn className="w-full" onClick={() => setSign(true)}>{t("Submit for review", "قدّم للمراجعة")}</Btn>}>
        <div className="text-center">
          <div className="text-[13px] text-muted">{t("Share you sell", "الحصة المباعة")}</div>
          <div className="text-[44px] font-bold tracking-[-0.03em] tabular">{share}%</div>
          <div className="text-[15px] text-muted tabular">{t("You receive about", "تحصل على حوالي")} {money(raise - fee)}</div>
        </div>
        <div className="mt-5"><Slider value={share} min={10} max={100} step={5} onChange={setShare} /></div>
        <div className="mt-4 flex gap-2">{[25, 40, 60, 100].map((v) => <Chip key={v} on={share === v} onClick={() => setShare(v)}>{v}%</Chip>)}</div>
        <div className="mt-5 rounded-[16px] bg-surface px-4 py-2 edge">
          <Line k={t("Shares issued", "الرموز المصدرة")} v={num(Math.round(raise / 100))} sub={t("AED 100 each", "١٠٠ درهم لكل رمز")} />
          <Line k={t("Investors receive", "يحصل المستثمرون على")} v={`${share}% ${t("of the rent", "من الإيجار")}`} />
          <Line k={t("Arrangement fee, 2%", "رسوم الترتيب ٢٪")} v={`-${money(fee)}`} />
          <Line strong k={t("You keep", "تحتفظ بـ")} v={`${100 - share}%`} />
        </div>
        <div className="mt-3 text-[13px] text-subtle">{t("Review, valuation and DLD registration usually take 3 weeks.", "تستغرق المراجعة والتقييم والتسجيل عادة ٣ أسابيع.")}</div>
      </AppSheet>
      <UaePassSheet open={sign} onOpenChange={(o) => !o && setSign(false)} title={t("Submit your property", "قدّم عقارك")} lines={[[t("Property", "العقار"), p.building], [t("Share", "الحصة"), `${share}%`], [t("Raise", "المبلغ"), money(raise)]]} onConfirmed={() => {
        const c = createCase("tokenize", p.title, { landlord: me.id, valuer: "valustrat", issuer: "ctrlalt", pm: "kaizen" }, { propertyId: p.id, amount: raise }, 1);
        onOpenChange(false);
        toast.success(t("Submitted", "تم التقديم"));
        go("c.deal", c.id);
      }} />
    </>
  );
}
