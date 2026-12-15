import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT } from "@/lib/i18n";
import { back, finish, go, type Route } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { OrgLogo } from "@/ui/kit";
import { Btn, CountUp, Dock, Ring, Screen, Segment, Slider, Steps, UaePassSheet, AppEmpty } from "./ui";
import { DealCard, Line, monthly, useMyCases } from "./common";

/* --------------------------------- Hub ------------------------------------ */

export function MortgageHub({ query }: { query: Route["query"] }) {
  const t = useT();
  const money = useMoney();
  const cases = useMyCases().filter((c) => c.journey === "homefin" || c.journey === "rentfin");
  const active = cases.filter((c) => c.status === "active");
  const choose = active.find((c) => c.journey === "homefin" && c.steps.find((s) => s.status === "active")?.key === "choose");
  const [price, setPrice] = React.useState(Number(query.get("price")) || 1650000);
  const [down, setDown] = React.useState(20);
  const [years, setYears] = React.useState(25);
  const [rate, setRate] = React.useState<"fixed" | "variable">("fixed");
  const r = rate === "fixed" ? 4.29 : 4.32 + 0.6;
  const loan = price * (1 - down / 100);
  const pay = monthly(loan, r, years);
  const upfront = price * (down / 100) + price * 0.04 + 4200 + loan * 0.0025 + 290 + 3150;
  const parts = [{ k: t("Principal", "أصل المبلغ"), v: loan, c: "var(--brand)" }, { k: t("Profit", "الربح"), v: pay * years * 12 - loan, c: "#dfc42b" }];
  const total = parts.reduce((a, b) => a + b.v, 0);
  return (
    <Screen title={t("Home finance", "التمويل العقاري")}>
      <div className="mx-4 mt-1 flex items-start gap-3 rounded-[16px] bg-surface p-3.5 text-[13.5px] leading-snug edge">
        <Icon name="landmark" className="mt-0.5 size-5 shrink-0 text-brand-ink" />
        <span className="text-muted">{t("Finance comes from partner banks. Amlak shares your file only with the banks you choose, and you compare their offers here.", "يأتي التمويل من البنوك الشريكة. تشارك أملاك ملفك فقط مع البنوك التي تختارها.")}</span>
      </div>
      {choose && (
        <button type="button" onClick={() => go("c.offers", choose.id)} className="relative mx-4 mt-2 block w-[calc(100%-32px)] overflow-hidden rounded-[22px] p-5 text-start text-white" style={{ background: "linear-gradient(140deg,#0c653a,#03332c)" }}>
          <span aria-hidden className="absolute -end-8 -top-10 size-40 rounded-full bg-[#dfc42b]/25 blur-2xl" />
          <span className="relative block text-[13px] font-medium text-white/70">{t("Your offers are in", "وصلت عروضك")}</span>
          <span className="relative mt-1 block text-[24px] font-bold tracking-[-0.02em]">{(choose.finance?.offers ?? []).filter((o) => o.status === "offered").length} {t("banks, from", "بنوك، من")} {Math.min(...(choose.finance?.offers ?? []).filter((o) => o.status === "offered").map((o) => o.rate)).toFixed(2)}%</span>
          <span className="relative mt-3 flex items-center -space-x-2 rtl:space-x-reverse">
            {(choose.finance?.offers ?? []).filter((o) => o.status === "offered").map((o) => <OfferLogo key={o.bankId} id={o.bankId} />)}
            <span className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold text-[#03332c]">{t("Compare", "قارن")}<Icon name="arrow-right" className="size-4 rtl:rotate-180" /></span>
          </span>
        </button>
      )}
      {active.filter((c) => c !== choose).length > 0 && <div className="mt-3 space-y-2.5 px-4">{active.filter((c) => c !== choose).map((c) => <DealCard key={c.id} c={c} />)}</div>}

      <div className="mx-4 mt-5 rounded-[22px] bg-surface p-5 edge">
        <div className="text-center">
          <div className="text-[13px] text-muted">{t("Monthly payment", "القسط الشهري")}</div>
          <div className="text-[40px] font-bold tracking-[-0.03em] tabular">{money(Math.round(pay))}</div>
          <div className="text-[14px] text-muted">{r.toFixed(2)}% · {years} {t("years", "سنة")}</div>
        </div>
        <div className="mt-4 flex h-2.5 overflow-hidden rounded-full">{parts.map((p) => <motion.span key={p.k} animate={{ width: `${(p.v / total) * 100}%` }} className="h-full" style={{ background: p.c }} />)}</div>
        <div className="mt-2 flex justify-between text-[13px]">{parts.map((p) => <span key={p.k} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: p.c }} />{p.k} <b className="tabular">{money(p.v, { compact: true })}</b></span>)}</div>
        <Segment className="mt-5" value={rate} onChange={setRate} options={[["fixed", t("Fixed 3 years", "ثابت ٣ سنوات")], ["variable", t("Variable", "متغير")]]} />
        <Control label={t("Home price", "سعر المنزل")} value={money(price)}><Slider value={price} min={500000} max={8000000} step={25000} onChange={setPrice} /></Control>
        <Control label={t("Down payment", "الدفعة الأولى")} value={`${down}% · ${money(price * down / 100, { compact: true })}`}><Slider value={down} min={20} max={60} step={5} onChange={setDown} /></Control>
        <Control label={t("Term", "المدة")} value={`${years} ${t("years", "سنة")}`}><Slider value={years} min={5} max={25} step={1} onChange={setYears} /></Control>
      </div>

      <div className="mx-4 mt-4 rounded-[22px] bg-surface px-5 py-3 edge">
        <div className="pb-1 pt-1 text-[17px] font-semibold">{t("Cash you need", "النقد المطلوب")}</div>
        <Line k={t("Down payment", "الدفعة الأولى")} v={money(price * down / 100)} />
        <Line k={t("DLD fee, 4%", "رسوم الدائرة ٤٪")} v={money(price * 0.04)} />
        <Line k={t("Mortgage registration", "تسجيل الرهن")} v={money(loan * 0.0025 + 290)} />
        <Line k={t("Trustee and valuation", "أمين التسجيل والتقييم")} v={money(4200 + 3150)} />
        <Line strong k={t("Total", "المجموع")} v={money(Math.round(upfront))} />
      </div>
      <div className="h-28" />
      <Dock className="bottom-[83px] border-0 bg-transparent pb-3 backdrop-blur-none">
        <Btn className="w-full" icon="badge-check" onClick={() => go("c.preapprove", undefined, { price: String(price) })}>{t("Get pre-approved", "احصل على موافقة مبدئية")}</Btn>
      </Dock>
    </Screen>
  );
}

function Control({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between text-[14px]"><span className="text-muted">{label}</span><span className="font-semibold tabular">{value}</span></div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function OfferLogo({ id }: { id: string }) {
  const org = useOS((s) => s.orgs.find((o) => o.id === id));
  return <span className="rounded-[12px] ring-2 ring-[#03332c]"><OrgLogo org={org} size={36} /></span>;
}

/* ----------------------------- Pre-approval -------------------------------- */

const BANKS = ["ei", "dib", "adib", "mashreq", "ajman"];

export function PreApproval({ query }: { query: Route["query"] }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const orgs = useOS((s) => s.orgs);
  const createCase = useOS((s) => s.createCase);
  const price = Number(query.get("price")) || 1650000;
  const [step, setStep] = React.useState(0);
  const [employment, setEmployment] = React.useState<"salaried" | "self">("salaried");
  const [first, setFirst] = React.useState(true);
  const [bank, setBank] = React.useState<string | null>(null);
  const [read, setRead] = React.useState<0 | 1 | 2>(0);
  const [bureau, setBureau] = React.useState(false);
  const [sign, setSign] = React.useState(false);
  const income = 32400;
  const debts = 2150;
  const maxPay = income * 0.5 - debts;
  const byDbr = (maxPay / monthly(1, 4.29, 25));
  const max = Math.round(Math.min(byDbr / 0.8, 5000000) / 1000) * 1000;
  const borrow = Math.round(Math.min(byDbr, max * 0.8) / 1000) * 1000;
  React.useEffect(() => {
    if (step === 1 && bank && read === 1) { const id = setTimeout(() => setRead(2), 2200); return () => clearTimeout(id); }
    if (step === 2 && !bureau) { const id = setTimeout(() => setBureau(true), 1800); return () => clearTimeout(id); }
  }, [step, bank, read, bureau]);
  const titles = [t("About you", "عنك"), t("Your income", "دخلك"), t("Your commitments", "التزاماتك"), t("You're pre-approved", "حصلت على موافقة مبدئية")];
  const canNext = [true, read === 2, bureau, true][step];
  return (
    <div className="relative h-full">
      <Screen title={titles[step]} large={false} tabbar={false} right={<button type="button" onClick={() => back("c.finance")} className="px-2 text-[17px] text-brand-ink">{t("Cancel", "إلغاء")}</button>}>
        <div className="px-5 pt-2">
          <Steps at={step} total={4} />
          <h1 className="mt-5 text-[28px] font-bold leading-tight tracking-[-0.025em]">{titles[step]}</h1>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }} className="px-5 pb-40 pt-5">
            {step === 0 && (
              <div className="space-y-5">
                <Pick label={t("Residency", "الإقامة")} locked value={me.residency === "overseas" ? t("Non-resident", "غير مقيم") : t("UAE resident", "مقيم في الإمارات")} />
                <div>
                  <div className="mb-2 px-1 text-[13px] font-medium text-muted">{t("Employment", "العمل")}</div>
                  <Segment value={employment} onChange={setEmployment} options={[["salaried", t("Salaried", "موظف")], ["self", t("Self-employed", "أعمال حرة")]]} />
                </div>
                <div>
                  <div className="mb-2 px-1 text-[13px] font-medium text-muted">{t("Is this your first home in the UAE?", "هل هذا أول منزل لك في الإمارات؟")}</div>
                  <Segment value={first ? "y" : "n"} onChange={(v) => setFirst(v === "y")} options={[["y", t("Yes", "نعم")], ["n", t("No", "لا")]]} />
                </div>
                <div className="rounded-[16px] bg-surface p-4 edge">
                  <div className="flex items-center justify-between text-[15px]"><span className="text-muted">{t("Home price", "سعر المنزل")}</span><b className="tabular">{money(price)}</b></div>
                  <div className="mt-2 flex items-center justify-between text-[15px]"><span className="text-muted">{t("Most you can borrow", "أقصى تمويل")}</span><b className="tabular">{first ? "80%" : "65%"}</b></div>
                </div>
              </div>
            )}
            {step === 1 && (
              <div>
                {!bank ? (
                  <>
                    <p className="text-[16px] text-muted">{t("Pick the bank your salary goes to.", "اختر البنك الذي يصله راتبك.")}</p>
                    <div className="mt-4 grid grid-cols-3 gap-2.5">
                      {["ei", "dib", "adib", "mashreq", "ajman", "zand"].map((id) => {
                        const o = orgs.find((x) => x.id === id);
                        return (
                          <button key={id} type="button" onClick={() => { setBank(id); setRead(1); }} className="flex flex-col items-center gap-2 rounded-[16px] bg-surface p-3 edge active:scale-[0.98]">
                            <OrgLogo org={o} size={44} />
                            <span className="line-clamp-2 text-center text-[12px] font-medium leading-tight">{o?.short ?? o?.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center pt-4 text-center">
                    <div className="flex items-center gap-4">
                      <OrgLogo org={orgs.find((x) => x.id === bank)} size={60} />
                      <div className="flex gap-1">{[0, 1, 2].map((k) => <motion.span key={k} className="size-2 rounded-full bg-brand" animate={{ opacity: read === 2 ? 1 : [0.2, 1, 0.2] }} transition={{ repeat: read === 2 ? 0 : Infinity, duration: 1, delay: k * 0.2 }} />)}</div>
                      <span className="grid size-[60px] place-items-center rounded-[16px] bg-[linear-gradient(140deg,#0c653a,#03332c)]"><Icon name="house" className="size-7 text-amlak-gold" /></span>
                    </div>
                    <AnimatePresence mode="wait">
                      {read === 1 ? (
                        <motion.div key="r" exit={{ opacity: 0 }} className="mt-6"><div className="text-[18px] font-semibold">{t("Reading 6 months of salary", "قراءة ٦ أشهر من الراتب")}</div><div className="mt-1 text-[14px] text-muted">{t("Read-only access, ends in 90 days", "وصول للقراءة فقط، ينتهي خلال ٩٠ يوماً")}</div></motion.div>
                      ) : (
                        <motion.div key="d" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 w-full">
                          <div className="text-[14px] text-muted">{t("Monthly salary", "الراتب الشهري")}</div>
                          <div className="text-[36px] font-bold tracking-[-0.03em] tabular"><CountUp value={income} format={(n) => money(Math.round(n))} /></div>
                          <div className="mt-4 flex h-20 items-end gap-1.5">{[31.2, 32.4, 32.4, 32.4, 35.1, 32.4].map((v, i) => <motion.span key={i} initial={{ height: 0 }} animate={{ height: `${(v / 36) * 100}%` }} transition={{ delay: i * 0.08 }} className="flex-1 rounded-t-[6px] bg-brand/80" />)}</div>
                          <div className="mt-1 flex justify-between text-[12px] text-subtle">{["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"].map((m) => <span key={m}>{m}</span>)}</div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}
            {step === 2 && (
              <div className="flex flex-col items-center text-center">
                <Ring value={bureau ? 0.74 : 0.05} size={170} stroke={12} color="url(#score)">
                  <div><div className="text-[13px] text-muted">{t("Credit score", "التصنيف الائتماني")}</div><div className="text-[40px] font-bold tabular">{bureau ? <CountUp value={742} format={(n) => String(Math.round(n))} /> : "…"}</div></div>
                </Ring>
                <svg width="0" height="0"><defs><linearGradient id="score" x1="0" x2="1"><stop offset="0" stopColor="#e8734a" /><stop offset="0.5" stopColor="#dfc42b" /><stop offset="1" stopColor="#1fa463" /></linearGradient></defs></svg>
                <div className="mt-6 w-full overflow-hidden rounded-[16px] bg-surface text-start edge">
                  {[["credit-card", t("Credit card", "بطاقة ائتمان"), money(1250) + "/" + t("mo", "ش")], ["car", t("Car finance", "تمويل سيارة"), money(900) + "/" + t("mo", "ش")]].map(([i, k, v]) => (
                    <div key={k} className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0"><Icon name={i} className="size-5 text-muted" /><span className="flex-1 text-[16px]">{k}</span><span className="text-[15px] font-semibold tabular">{bureau ? v : "…"}</span></div>
                  ))}
                </div>
                <div className="mt-2 w-full px-1 text-start text-[13px] text-subtle">{t("From the Al Etihad Credit Bureau", "من الاتحاد للمعلومات الائتمانية")}</div>
              </div>
            )}
            {step === 3 && (
              <div>
                <div className="rounded-[22px] p-5 text-white" style={{ background: "linear-gradient(140deg,#0c653a,#03332c)" }}>
                  <div className="text-[13px] text-white/70">{t("You can borrow up to", "يمكنك اقتراض حتى")}</div>
                  <div className="text-[36px] font-bold tracking-[-0.03em] tabular"><CountUp value={borrow} format={(n) => money(Math.round(n / 1000) * 1000)} /></div>
                  <div className="text-[14px] text-white/70">{t("for a home up to", "لمنزل حتى")} {money(max)}</div>
                </div>
                <div className="mt-4 rounded-[16px] bg-surface px-4 py-2 edge">
                  <Line k={t("Monthly income", "الدخل الشهري")} v={money(income)} />
                  <Line k={t("Existing payments", "الالتزامات الحالية")} v={money(debts)} />
                  <Line k={t("Room for a mortgage", "المتاح للقسط")} v={`${money(Math.round(maxPay))}/${t("mo", "ش")}`} />
                </div>
                <div className="mt-4 text-[15px] font-semibold">{t("Your application goes to", "يُرسل طلبك إلى")}</div>
                <div className="mt-2 flex gap-2">{BANKS.map((id) => <OrgLogo key={id} org={orgs.find((o) => o.id === id)} size={40} />)}</div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </Screen>
      <Dock>
        <Btn className="w-full" disabled={!canNext} onClick={() => (step < 3 ? setStep(step + 1) : setSign(true))}>{step < 3 ? t("Continue", "متابعة") : t("Send to 5 banks", "أرسل إلى ٥ بنوك")}</Btn>
      </Dock>
      <UaePassSheet open={sign} onOpenChange={(o) => !o && setSign(false)} title={t("Consent to share", "الموافقة على المشاركة")} lines={[[t("Shared with", "المشاركة مع"), t("5 banks", "٥ بنوك")], [t("Data", "البيانات"), t("Income, bureau, ID", "الدخل، الائتمان، الهوية")], [t("Valid for", "صالحة لمدة"), t("90 days", "٩٠ يوماً")]]} onConfirmed={() => {
        const c = createCase("homefin", `Home finance up to ${money(borrow, { compact: true })}`, { customer: me.id, valuer: "valustrat", trustee: "conveyance", takaful: "salama" }, { amount: borrow, finance: { product: "Home finance Ijara", amount: borrow, price: max, tenorYears: 25, income, offers: [] } }, 2);
        toast.success(t("Sent. Banks usually reply within 2 days.", "تم الإرسال. ترد البنوك عادة خلال يومين."));
        finish("c.deal", c.id);
      }} />
    </div>
  );
}

function Pick({ label, value, locked }: { label: string; value: string; locked?: boolean }) {
  return (
    <div>
      <div className="mb-2 px-1 text-[13px] font-medium text-muted">{label}</div>
      <div className="flex h-[50px] items-center justify-between rounded-[14px] bg-surface px-4 text-[17px] edge">{value}{locked && <Icon name="lock" className="size-4 text-subtle" />}</div>
    </div>
  );
}

/* --------------------------------- Offers ---------------------------------- */

export function Offers({ param }: { param?: string }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const c = useOS((s) => s.cases.find((x) => x.id === param));
  const orgs = useOS((s) => s.orgs);
  const accept = useOS((s) => s.acceptOffer);
  const [pick, setPick] = React.useState<string | null>(null);
  const [sign, setSign] = React.useState(false);
  if (!c?.finance) return <Screen title={t("Bank offers", "عروض البنوك")} backTo="c.finance"><AppEmpty icon="landmark" title={t("No offers yet", "لا عروض بعد")} text={t("Get pre-approved and banks send their offers here, side by side.", "احصل على موافقة مبدئية وستصلك العروض هنا")} action={t("Get pre-approved", "احصل على موافقة مبدئية")} onAction={() => go("c.preapprove")} /></Screen>;
  const f = c.finance;
  const offered = f.offers.filter((o) => o.status === "offered" || o.status === "accepted");
  const cost = (o: (typeof offered)[number]) => o.monthly * f.tenorYears * 12 + o.fee;
  const best = [...offered].sort((a, b) => cost(a) - cost(b))[0];
  const chosen = f.offers.find((o) => o.status === "accepted");
  const sel = offered.find((o) => o.bankId === (pick ?? best?.bankId));
  return (
    <div className="relative h-full">
      <Screen title={t("Your offers", "عروضك")} backTo="c.finance" tabbar={false}>
        <div className="px-5 text-[15px] text-muted">{money(f.amount)} · {f.tenorYears} {t("years", "سنة")}</div>
        <div className="mt-4 space-y-3 px-4 pb-36">
          {offered.map((o) => {
            const org = orgs.find((x) => x.id === o.bankId);
            const on = sel?.bankId === o.bankId;
            return (
              <button key={o.bankId} type="button" disabled={!!chosen} onClick={() => setPick(o.bankId)} className={cn("block w-full rounded-[20px] bg-surface p-4 text-start transition-shadow", on ? "shadow-[inset_0_0_0_2px_var(--brand)]" : "edge")}>
                <div className="flex items-center gap-3">
                  <OrgLogo org={org} size={44} />
                  <div className="min-w-0 flex-1"><div className="truncate text-[16px] font-semibold">{org?.name}</div><div className="text-[13px] text-muted">{o.product}</div></div>
                  {o === best && <span className="rounded-full bg-brand-soft px-2 py-1 text-[12px] font-semibold text-brand-ink">{t("Lowest cost", "الأقل تكلفة")}</span>}
                  {o.status === "accepted" && <span className="rounded-full bg-brand px-2 py-1 text-[12px] font-semibold text-white">{t("Chosen", "مختار")}</span>}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-[12px] bg-surface-2 py-2.5"><div className="text-[20px] font-bold tabular">{o.rate.toFixed(2)}%</div><div className="text-[12px] text-muted">{t(`fixed ${o.fixedYears}y`, `ثابت ${o.fixedYears} س`)}</div></div>
                  <div className="rounded-[12px] bg-surface-2 py-2.5"><div className="text-[20px] font-bold tabular">{money(o.monthly, { compact: true }).replace("AED ", "")}</div><div className="text-[12px] text-muted">{t("a month", "شهرياً")}</div></div>
                  <div className="rounded-[12px] bg-surface-2 py-2.5"><div className="text-[20px] font-bold tabular">{o.fee ? money(o.fee, { compact: true }).replace("AED ", "") : "0"}</div><div className="text-[12px] text-muted">{t("fees", "رسوم")}</div></div>
                </div>
                <div className="mt-3 flex justify-between text-[13px] text-muted"><span>{t("Total over the term", "المجموع على المدة")}</span><b className="text-foreground tabular">{money(cost(o), { compact: true })}</b></div>
              </button>
            );
          })}
          {f.offers.filter((o) => o.status === "requested").map((o) => {
            const org = orgs.find((x) => x.id === o.bankId);
            return <div key={o.bankId} className="flex items-center gap-3 rounded-[20px] bg-surface p-4 opacity-70 edge"><OrgLogo org={org} size={44} /><span className="flex-1 text-[16px] font-semibold">{org?.name}</span><span className="inline-flex items-center gap-1.5 text-[13px] text-muted"><span className="size-3 animate-spin rounded-full border-2 border-muted border-r-transparent" />{t("Reviewing", "قيد المراجعة")}</span></div>;
          })}
        </div>
      </Screen>
      {!chosen && sel && <Dock><Btn className="w-full" onClick={() => setSign(true)}>{t("Choose", "اختر")} {orgs.find((o) => o.id === sel.bankId)?.short}</Btn></Dock>}
      {sel && <UaePassSheet open={sign} onOpenChange={(o) => !o && setSign(false)} title={t("Accept this offer", "اقبل هذا العرض")} lines={[[t("Bank", "البنك"), orgs.find((o) => o.id === sel.bankId)?.name ?? ""], [t("Rate", "النسبة"), `${sel.rate.toFixed(2)}%`], [t("Monthly", "شهرياً"), money(sel.monthly)]]} onConfirmed={() => { accept(c.id, sel.bankId, me.id); toast.success(t("Offer accepted. Valuation is next.", "تم قبول العرض. التقييم هو التالي.")); go("c.deal", c.id); }} />}
    </div>
  );
}
