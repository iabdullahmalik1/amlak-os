import * as React from "react";
import { api } from "@/services/api";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT, useDate, useAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Photo } from "@/ui/kit";
import { AppSheet, Btn, Pill, Screen, Segment } from "./ui";
import { DealCard, useMyCases } from "./common";
import { PaySheet } from "./deal";

const CATS: [string, string, string][] = [["snowflake", "AC", "تكييف"], ["droplets", "Plumbing", "سباكة"], ["zap", "Electrical", "كهرباء"], ["washing-machine", "Appliances", "أجهزة"], ["bug", "Pest control", "مكافحة حشرات"], ["wrench", "Other", "أخرى"]];

/** The tenant's home: rent, requests, papers. */
export function MyHome() {
  const t = useT();
  const money = useMoney();
  const date = useDate();
  const ago = useAgo();
  const me = usePersona();
  const tenancy = useOS((s) => s.tenancies.find((x) => x.tenantId === me.id));
  const cases = useMyCases();
  const rentCase = cases.find((c) => c.journey === "rent");
  const p = useOS((s) => s.properties.find((x) => x.id === (tenancy?.propertyId ?? rentCase?.propertyId)));
  const tickets = useOS((s) => s.tickets.filter((x) => x.personId === me.id));
  const [tab, setTab] = React.useState<"rent" | "requests" | "papers">("rent");
  const [pay, setPay] = React.useState(false);
  const [req, setReq] = React.useState(false);
  const annual = tenancy?.rent ?? rentCase?.amount ?? 82000;
  const per = Math.round((annual * 1.035) / 12);
  const start = tenancy ? new Date(tenancy.start) : new Date(2026, 11, 1);
  const paidCount = tenancy ? Math.round(tenancy.paid / (tenancy.rent / 12)) : 0;
  const [all, setAll] = React.useState(false);
  const schedule = Array.from({ length: 12 }, (_, i) => ({ i, d: new Date(start.getFullYear(), start.getMonth() + i, 1), status: i < paidCount ? "paid" : i === paidCount ? "due" : "later" }));
  return (
    <Screen title={t("My home", "منزلي")}>
      {p && (
        <div className="mx-4 mt-1 overflow-hidden rounded-[22px] bg-surface edge">
          <Photo k={p.images[0]} className="h-[150px]" w={800} overlay>
            <div className="absolute inset-x-0 bottom-0 p-4 text-white"><div className="text-[20px] font-bold">{p.building}</div><div className="text-[14px] text-white/75">{p.community}</div></div>
          </Photo>
          <div className="grid grid-cols-3 divide-x divide-[var(--border)] py-3 text-center rtl:divide-x-reverse">
            <div><div className="text-[12px] text-muted">{t("Rent", "الإيجار")}</div><div className="text-[15px] font-bold tabular">{money(annual, { compact: true })}</div></div>
            <div><div className="text-[12px] text-muted">{t("Ejari", "إيجاري")}</div><div className="text-[15px] font-bold tabular">{tenancy ? tenancy.ejari.slice(-6) : t("Pending", "قيد الإصدار")}</div></div>
            <div><div className="text-[12px] text-muted">{t("Ends", "ينتهي")}</div><div className="text-[15px] font-bold tabular">{tenancy ? date(tenancy.end) : date(new Date(2027, 10, 30))}</div></div>
          </div>
        </div>
      )}
      {!tenancy && rentCase && rentCase.status === "active" && <div className="mx-4 mt-3"><DealCard c={rentCase} /></div>}
      <Segment className="mx-4 mt-5" value={tab} onChange={setTab} options={[["rent", t("Payments", "الدفعات")], ["requests", t("Requests", "الطلبات")], ["papers", t("Documents", "المستندات")]]} />
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {tab === "rent" && (
            <div className="px-4 pt-4">
              <div className="rounded-[20px] bg-surface p-4 edge">
                <div className="flex items-center justify-between">
                  <div><div className="text-[13px] text-muted">{t("Next payment", "الدفعة القادمة")}</div><div className="text-[28px] font-bold tracking-[-0.02em] tabular">{money(per)}</div><div className="text-[13px] text-muted">{date(schedule[paidCount]?.d ?? start)} · {t("direct debit", "خصم مباشر")}</div></div>
                  <Btn size="md" onClick={() => setPay(true)}>{t("Pay now", "ادفع الآن")}</Btn>
                </div>
              </div>
              <div className="mt-3 rounded-[20px] bg-surface p-4 edge">
                <div className="flex items-center justify-between text-[14px]"><span className="font-semibold">{t("This tenancy", "هذا العقد")}</span><span className="text-muted tabular">{paidCount} {t("of", "من")} 12 {t("paid", "مدفوعة")}</span></div>
                <div className="mt-3 flex gap-1">{schedule.map((s) => <span key={s.i} title={date(s.d)} className={cn("h-2 flex-1 rounded-full", s.status === "paid" ? "bg-brand" : s.status === "due" ? "bg-amlak-gold" : "bg-surface-3")} />)}</div>
                <div className="mt-2 flex justify-between text-[12px] text-subtle"><span>{date(schedule[0].d)}</span><span>{date(schedule[11].d)}</span></div>
              </div>
              <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 flex w-full items-center justify-between rounded-[16px] bg-surface px-4 py-3 text-[15px] font-semibold edge">{all ? t("Hide the schedule", "إخفاء الجدول") : t("See every payment", "عرض كل الدفعات")}<Icon name={all ? "chevron-up" : "chevron-down"} className="size-5 text-subtle" /></button>
              {all && <div className="mt-2 overflow-hidden rounded-[20px] bg-surface edge">
                {schedule.map((s) => (
                  <div key={s.i} className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
                    <span className={cn("grid size-8 place-items-center rounded-full", s.status === "paid" ? "bg-brand-soft text-brand-ink" : s.status === "due" ? "bg-gold-soft text-gold-ink" : "bg-surface-3 text-subtle")}><Icon name={s.status === "paid" ? "check" : "calendar"} className="size-4" /></span>
                    <span className="flex-1 text-[15px]">{date(s.d)}</span>
                    <span className="text-[15px] font-semibold tabular">{money(per)}</span>
                    <Pill tone={s.status === "paid" ? "brand" : s.status === "due" ? "gold" : "neutral"}>{s.status === "paid" ? t("Paid", "مدفوع") : s.status === "due" ? t("Due", "مستحق") : t("Scheduled", "مجدول")}</Pill>
                  </div>
                ))}
              </div>}
            </div>
          )}
          {tab === "requests" && (
            <div className="px-4 pt-4">
              <Btn className="w-full" icon="plus" onClick={() => setReq(true)}>{t("New request", "طلب جديد")}</Btn>
              <div className="mt-3 space-y-2.5">
                {tickets.map((k) => (
                  <div key={k.id} className="flex items-center gap-3 rounded-[18px] bg-surface p-4 edge">
                    <span className="grid size-10 place-items-center rounded-[12px] bg-surface-3"><Icon name={CATS.find((c) => c[1] === k.category)?.[0] ?? "wrench"} className="size-5" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-semibold">{k.title}</span><span className="block text-[13px] text-muted">{k.vendor ?? t("Assigning a technician", "جارٍ تعيين فني")} · {ago(k.at)}</span></span>
                    <Pill tone={k.status === "done" ? "brand" : k.status === "scheduled" ? "info" : "warning"}>{k.status === "done" ? t("Done", "تم") : k.status === "scheduled" ? t("Booked", "محجوز") : t("Open", "مفتوح")}</Pill>
                  </div>
                ))}
                {!tickets.length && <div className="py-12 text-center text-[15px] text-muted">{t("No requests yet.", "لا توجد طلبات.")}</div>}
              </div>
            </div>
          )}
          {tab === "papers" && (
            <div className="mx-4 mt-4 overflow-hidden rounded-[20px] bg-surface edge">
              {[[t("Tenancy contract", "عقد الإيجار"), !!tenancy], [t("Ejari certificate", "شهادة إيجاري"), !!tenancy], [t("DEWA account", "حساب ديوا"), !!tenancy], [t("Move-in checklist", "قائمة الاستلام"), false]].map(([k, ok]) => (
                <button key={String(k)} type="button" onClick={() => toast(String(k))} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-4 py-3 text-start last:border-0">
                  <span className="grid size-10 place-items-center rounded-[10px] bg-danger-soft text-danger"><Icon name="file-text" className="size-5" /></span>
                  <span className="flex-1 text-[16px]">{k}</span>
                  {ok ? <Icon name="download" className="size-5 text-muted" /> : <Pill>{t("After signing", "بعد التوقيع")}</Pill>}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      <PaySheet open={pay} onOpenChange={setPay} amount={per} label={p?.building ?? ""} onPaid={async () => { if (!tenancy) return; const r = await api.homes.payRent({ tenancyId: tenancy.id, amount: Math.round(tenancy.rent / 12) }); if (r.ok) toast.success(t("Rent paid", "تم دفع الإيجار")); else toast.error(r.message); }} />
      <RequestSheet open={req} onOpenChange={setReq} propertyId={p?.id ?? "pr12"} />
    </Screen>
  );
}

function RequestSheet({ open, onOpenChange, propertyId }: { open: boolean; onOpenChange: (o: boolean) => void; propertyId: string }) {
  const t = useT();
  const me = usePersona();
  const addTicket = useOS((s) => s.addTicket);
  const [cat, setCat] = React.useState<string | null>(null);
  const [text, setText] = React.useState("");
  const [slot, setSlot] = React.useState("Tomorrow 09:00");
  const [photo, setPhoto] = React.useState(false);
  React.useEffect(() => { if (open) { setCat(null); setText(""); setPhoto(false); } }, [open]);
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={t("New request", "طلب جديد")} full footer={<Btn className="w-full" disabled={!cat || !text} onClick={() => { addTicket({ propertyId, personId: me.id, title: text, category: cat! }); onOpenChange(false); toast.success(t("Sent to your property manager", "أُرسل إلى مدير العقار")); }}>{t("Send", "إرسال")}</Btn>}>
      <div className="grid grid-cols-3 gap-2">
        {CATS.map(([i, en, ar]) => (
          <button key={en} type="button" onClick={() => setCat(en)} className={cn("flex flex-col items-center gap-1.5 rounded-[16px] bg-surface py-3.5", cat === en ? "shadow-[inset_0_0_0_2px_var(--brand)]" : "edge")}>
            <Icon name={i} className="size-6" /><span className="text-[13px] font-medium">{t(en, ar)}</span>
          </button>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder={t("What's wrong?", "ما المشكلة؟")} className="mt-4 w-full resize-none rounded-[14px] bg-surface p-4 text-[16px] outline-none edge placeholder:text-subtle" />
      <button type="button" onClick={() => setPhoto(true)} className="mt-3 flex h-24 w-full items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-[var(--border-strong)] text-[15px] text-muted">
        {photo ? <><Photo k="i3" className="h-20 w-28 rounded-[10px]" w={240} /><Icon name="check" className="size-5 text-brand-ink" /></> : <><Icon name="camera" className="size-5" />{t("Add a photo", "أضف صورة")}</>}
      </button>
      <div className="mt-4 text-[15px] font-semibold">{t("When can we come?", "متى يمكننا الحضور؟")}</div>
      <div className="mt-2 flex flex-wrap gap-2">{["Tomorrow 09:00", "Tomorrow 14:00", "Thu 10:00", "Sat 11:00"].map((s) => <button key={s} type="button" onClick={() => setSlot(s)} className={cn("h-10 rounded-full px-4 text-[14px] font-medium", slot === s ? "bg-foreground text-background" : "bg-surface edge")}>{s}</button>)}</div>
    </AppSheet>
  );
}
