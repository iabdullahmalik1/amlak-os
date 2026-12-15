import * as React from "react";
import { callPerson, messagePerson } from "@/chat/contact";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT, useDate, useLang } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, OrgLogo, Photo } from "@/ui/kit";
import { AppSheet, Btn, Screen, UaePassSheet } from "./ui";
import { JOURNEY_NAME, Line, useMilestones } from "./common";
import type { Case } from "@/os/types";
import { dealSummary } from "@/ai/insights";
import { AiCard } from "./blocks";

/** A deal as the customer sees it: where it stands, what they do next, who is involved, the papers. */
export function DealRoom({ param }: { param?: string }) {
  const t = useT();
  const lang = useLang();
  const money = useMoney();
  const date = useDate();
  const me = usePersona();
  const c = useOS((s) => s.cases.find((x) => x.id === param));
  const p = useOS((s) => s.properties.find((x) => x.id === c?.propertyId));
  const people = useOS((s) => s.people);
  const orgs = useOS((s) => s.orgs);
  const ms = useMilestones(c);
  if (!c) return <Screen title="" backTo="c.home"><div /></Screen>;
  const active = c.steps.find((s) => s.status === "active");
  const mine = !!active && isMine(c, active.key, me.id);
  const name = JOURNEY_NAME[c.journey] ?? [c.journey, c.journey];
  const chosen = c.finance?.offers.find((o) => o.status === "accepted");
  const team = ([
    c.parties.agent && people.find((x) => x.id === c.parties.agent) ? { kind: "person", id: c.parties.agent, role: t("Agent", "الوكيل") } : null,
    chosen ? { kind: "org", id: chosen.bankId, role: t("Bank", "البنك") } : null,
    c.parties.trustee ? { kind: "org", id: c.parties.trustee, role: t("Trustee", "أمين التسجيل") } : null,
    c.parties.valuer && c.journey === "homefin" ? { kind: "org", id: c.parties.valuer, role: t("Valuer", "المقيّم") } : null,
  ].filter(Boolean) as { kind: "person" | "org"; id: string; role: string }[]);
  const docs = DOCS[c.journey]?.filter((d) => c.steps.find((s) => s.key === d.after)?.status === "done") ?? [];
  const headline = c.status === "done" ? t("Complete", "مكتمل") : mine ? ms.find((m) => m.key === active!.key)?.label : `${t("Next", "التالي")}: ${ms.find((m) => m.status === "active")?.label ?? ""}`;
  return (
    <Screen bleed large={false} backTo="c.home" title={p?.building ?? c.title} tabbar={false}>
      <div className="relative h-[250px]">
        {p ? <Photo k={p.images[0]} className="absolute inset-0" w={900} overlay /> : <div className="absolute inset-0 bg-[linear-gradient(140deg,#0c653a,#03332c)]" />}
        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <div className="text-[13px] font-semibold uppercase tracking-[0.06em] text-white/70">{lang === "ar" ? name[1] : name[0]} · {c.ref}</div>
          <div className="mt-1 text-[26px] font-bold leading-tight tracking-[-0.025em]">{p?.building ?? c.title}</div>
          {c.amount ? <div className="mt-1 text-[16px] font-semibold text-white/85 tabular">{money(c.amount)}</div> : null}
        </div>
      </div>
      <div className="px-4 pb-16">
        <div className={cn("-mt-0 mt-4 rounded-[20px] p-4", mine ? "bg-brand text-white shadow-[0_18px_40px_-20px_var(--brand)]" : "bg-surface edge")}>
          <div className={cn("text-[13px] font-semibold", mine ? "text-white/75" : "text-muted")}>{c.status === "done" ? t("All done", "اكتمل كل شيء") : mine ? t("Your turn", "دورك") : t("In progress", "قيد التنفيذ")}</div>
          <div className="mt-0.5 text-[20px] font-bold tracking-[-0.02em]">{headline}</div>
          {mine && active && <ActionFor c={c} step={active.key} />}
          {!mine && c.status !== "done" && <div className="mt-1 text-[14px] text-muted">{t("We'll notify you as soon as it moves.", "سنبلغك فور حدوث أي تقدم.")}</div>}
        </div>

        {c.status !== "done" && (() => { const ai = dealSummary(c, me.id); return (
          <AiCard className="mt-3" title={t("Where this deal stands", "أين وصلت الصفقة")} basis={t("Amlak AI, from the steps recorded on this deal", "أملاك AI، من الخطوات المسجلة")} lines={[{ icon: "list-checks", text: ai.summary }, { icon: ai.mine ? "arrow-right" : "hourglass", text: ai.next }]} questions={[t("What fees do I pay?", "ما الرسوم التي أدفعها؟")]} onAsk={(q) => go("c.assistant", undefined, { q })} />
        ); })()}

        <h2 className="mt-7 px-1 text-[20px] font-bold tracking-[-0.02em]">{t("Progress", "التقدم")}</h2>
        <div className="mt-3 rounded-[20px] bg-surface px-4 py-2 edge">
          {ms.map((m, i) => (
            <div key={m.key} className="relative flex gap-3 py-2.5">
              {i < ms.length - 1 && <span className={cn("absolute start-[11px] top-[34px] h-[calc(100%-22px)] w-[2px]", m.status === "done" ? "bg-brand" : "bg-surface-3")} />}
              <span className={cn("relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full", m.status === "done" ? "bg-brand text-white" : m.status === "active" ? "bg-amlak-gold text-[#1d1700]" : "bg-surface-3 text-subtle")}>
                {m.status === "done" ? <Icon name="check" className="size-3.5" strokeWidth={3} /> : m.status === "active" ? <motion.span className="size-2 rounded-full bg-[#1d1700]" animate={{ scale: [1, 1.4, 1] }} transition={{ repeat: Infinity, duration: 1.6 }} /> : <span className="size-1.5 rounded-full bg-current" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-[16px]", m.status === "waiting" ? "text-muted" : "font-semibold")}>{m.label}</span>
                {m.status === "done" && m.at && <span className="block text-[13px] text-subtle">{date(m.at, true)}</span>}
                {m.status === "active" && <span className="block text-[13px] text-gold-ink">{mine ? t("Waiting for you", "بانتظارك") : t("In progress", "جارٍ")}</span>}
              </span>
            </div>
          ))}
        </div>

        {team.length > 0 && (
          <>
            <h2 className="mt-7 px-1 text-[20px] font-bold tracking-[-0.02em]">{t("Your team", "فريقك")}</h2>
            <div className="mt-3 overflow-hidden rounded-[20px] bg-surface edge">
              {team.map((m) => {
                const person = m.kind === "person" ? people.find((x) => x.id === m.id) : undefined;
                const org = m.kind === "org" ? orgs.find((x) => x.id === m.id) : orgs.find((x) => x.id === person?.orgId);
                return (
                  <div key={m.id} className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
                    {person ? <Avatar person={person} size={40} /> : <OrgLogo org={org} size={40} />}
                    <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-semibold">{person?.name ?? org?.name}</span><span className="block truncate text-[13px] text-muted">{m.role}{person && org ? ` · ${org.short ?? org.name}` : ""}</span></span>
                    <button type="button" aria-label={t("Message", "رسالة")} onClick={() => messagePerson(me.id, person?.id, `Hi${person ? ` ${person.name.split(" ")[0]}` : ""}, a question about ${c.title}.`, { title: person ? undefined : org?.name })} className="grid size-9 place-items-center rounded-full bg-surface-3 text-brand-ink"><Icon name="message-circle" className="size-[18px]" /></button>
                    <button type="button" aria-label={t("Call", "اتصال")} onClick={() => callPerson(me.id, person?.id)} className="grid size-9 place-items-center rounded-full bg-surface-3 text-brand-ink"><Icon name="phone" className="size-[18px]" /></button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {docs.length > 0 && (
          <>
            <h2 className="mt-7 px-1 text-[20px] font-bold tracking-[-0.02em]">{t("Documents", "المستندات")}</h2>
            <div className="mt-3 overflow-hidden rounded-[20px] bg-surface edge">
              {docs.map((d) => (
                <button key={d.en} type="button" onClick={() => toast(lang === "ar" ? d.ar : d.en, { description: t("Opened in the viewer", "فُتح في العارض") })} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-4 py-3 text-start last:border-0 active:bg-surface-3">
                  <span className="grid size-10 place-items-center rounded-[10px] bg-danger-soft text-danger"><Icon name="file-text" className="size-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-medium">{lang === "ar" ? d.ar : d.en}</span><span className="block text-[13px] text-muted">PDF · {t("signed", "موقّع")}</span></span>
                  <Icon name="download" className="size-5 text-muted" />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Screen>
  );
}

const DOCS: Record<string, { after: string; en: string; ar: string }[]> = {
  buy: [{ after: "offer", en: "Offer letter", ar: "خطاب العرض" }, { after: "accept", en: "Form F (MOU)", ar: "النموذج F (مذكرة التفاهم)" }, { after: "noc", en: "Developer NOC", ar: "شهادة عدم الممانعة" }, { after: "title", en: "Title deed", ar: "سند الملكية" }],
  rent: [{ after: "sign", en: "Tenancy contract", ar: "عقد الإيجار" }, { after: "ejari", en: "Ejari certificate", ar: "شهادة إيجاري" }],
  homefin: [{ after: "offers", en: "Pre-approval letter", ar: "خطاب الموافقة المبدئية" }, { after: "valuation", en: "Valuation report", ar: "تقرير التقييم" }, { after: "approval", en: "Final offer letter", ar: "خطاب العرض النهائي" }, { after: "takaful", en: "Takaful certificate", ar: "شهادة التكافل" }],
  offplan: [{ after: "oqood", en: "Sale and purchase agreement", ar: "اتفاقية البيع والشراء" }, { after: "confirm", en: "Oqood certificate", ar: "شهادة عقود" }],
  rentfin: [{ after: "approve", en: "Monthly plan agreement", ar: "اتفاقية الدفع الشهري" }],
};

function isMine(c: Case, step: string, me: string) {
  const def: Record<string, string> = { buy: "customer", rent: "customer", homefin: "customer", rentfin: "customer", offplan: "customer", movein: "customer", tokenize: "landlord", invest: "customer", fund: "customer", resale: "customer" };
  const own: Record<string, string[]> = {
    buy: ["shortlist", "budget", "offer", "funds"], rent: ["find", "income", "sign"], homefin: ["request", "consent", "choose"], rentfin: ["choose"], offplan: ["reserve"], movein: ["request"], tokenize: ["submit"], invest: ["order"], fund: ["subscribe"], resale: ["list"],
  };
  const party = def[c.journey];
  return !!party && c.parties[party as keyof Case["parties"]] === me && (own[c.journey] ?? []).includes(step);
}

/** What the customer does at this step, inside the app. */
function ActionFor({ c, step }: { c: Case; step: string }) {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const advance = useOS((s) => s.advance);
  const p = useOS((s) => s.properties.find((x) => x.id === c.propertyId));
  const [sign, setSign] = React.useState(false);
  const [pay, setPay] = React.useState(false);
  const [svc, setSvc] = React.useState(false);
  const done = (note?: string) => advance(c.id, step, me.id, note);
  const key = `${c.journey}.${step}`;
  const btn = (label: string, onClick: () => void, icon?: string) => <Btn className="mt-4 w-full" variant="light" icon={icon} onClick={onClick}>{label}</Btn>;
  if (key === "homefin.choose") return btn(t("Compare offers", "قارن العروض"), () => go("c.offers", c.id), "scale");
  if (key === "buy.budget") return btn(t("Get pre-approved", "احصل على موافقة مبدئية"), () => go("c.preapprove", undefined, { price: String(c.amount ?? 0) }), "badge-check");
  if (key === "buy.funds") {
    const deposit = Math.round((c.amount ?? 0) * 0.1);
    return (
      <>
        {btn(t(`Pay ${money(deposit)} deposit`, `ادفع العربون ${money(deposit)}`), () => setPay(true), "zap")}
        <PaySheet open={pay} onOpenChange={setPay} amount={deposit} label={t("Deposit held in escrow", "العربون في حساب الضمان")} onPaid={() => { done("Deposit paid by Aani into escrow"); toast.success(t("Deposit paid", "تم دفع العربون")); }} />
      </>
    );
  }
  if (key === "movein.request") {
    return (
      <>
        {btn(t("Choose services", "اختر الخدمات"), () => setSvc(true), "plug-zap")}
        <ServicesSheet open={svc} onOpenChange={setSvc} onDone={() => { done("DEWA, internet and takaful chosen"); toast.success(t("Booked for move-in day", "تم الحجز ليوم الانتقال")); }} />
      </>
    );
  }
  const labels: Record<string, [string, string]> = {
    "rent.sign": [t("Sign the tenancy contract", "وقّع عقد الإيجار"), "pen-line"], "rent.income": [t("Share income proof", "شارك إثبات الدخل"), "shield-check"],
    "homefin.consent": [t("Give consent", "امنح الموافقة"), "shield-check"], "homefin.request": [t("Submit application", "قدّم الطلب"), "send"], "rentfin.choose": [t("Confirm the monthly plan", "أكّد الدفع الشهري"), "calendar"],
    "offplan.reserve": [t("Reserve the unit", "احجز الوحدة"), "bookmark"], "tokenize.submit": [t("Submit the title", "قدّم السند"), "send"],
  };
  const [label, icon] = labels[key] ?? [t("Continue", "متابعة"), "arrow-right"];
  return (
    <>
      {btn(label, () => setSign(true), icon)}
      <UaePassSheet open={sign} onOpenChange={setSign} title={label} lines={[[t("Reference", "المرجع"), c.ref], ...(p ? [[t("Property", "العقار"), p.building] as [string, string]] : []), ...(c.amount ? [[t("Amount", "المبلغ"), money(c.amount)] as [string, string]] : [])]} onConfirmed={() => { done("Signed with UAE Pass"); toast.success(t("Signed", "تم التوقيع")); }} />
    </>
  );
}

export function PaySheet({ open, onOpenChange, amount, label, onPaid }: { open: boolean; onOpenChange: (o: boolean) => void; amount: number; label: string; onPaid: () => void }) {
  const t = useT();
  const money = useMoney();
  const [method, setMethod] = React.useState<"aani" | "card" | "wallet">("aani");
  const [state, setState] = React.useState<"pick" | "paying" | "done">("pick");
  React.useEffect(() => { if (open) setState("pick"); }, [open]);
  const methods: { id: "aani" | "card" | "wallet"; icon: string; title: string; sub: string }[] = [
    { id: "aani", icon: "zap", title: t("Instant bank transfer", "تحويل بنكي فوري"), sub: "Aani · Emirates NBD •• 4417" },
    { id: "card", icon: "credit-card", title: t("Debit card", "بطاقة خصم"), sub: "Visa •• 2290" },
    { id: "wallet", icon: "wallet", title: t("Amlak wallet", "محفظة أملاك"), sub: t("Balance", "الرصيد") },
  ];
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={state === "done" ? undefined : t("Pay", "الدفع")} footer={state === "pick" ? <Btn className="w-full" onClick={() => { setState("paying"); setTimeout(() => setState("done"), 1700); }}>{t("Pay", "ادفع")} {money(amount)}</Btn> : state === "done" ? <Btn className="w-full" onClick={() => { onPaid(); onOpenChange(false); }}>{t("Done", "تم")}</Btn> : undefined}>
      {state === "pick" && (
        <>
          <div className="py-2 text-center"><div className="text-[14px] text-muted">{label}</div><div className="text-[36px] font-bold tracking-[-0.03em] tabular">{money(amount)}</div></div>
          <div className="mt-3 space-y-2">
            {methods.map((m) => (
              <button key={m.id} type="button" onClick={() => setMethod(m.id)} className={cn("flex w-full items-center gap-3 rounded-[16px] bg-surface p-4 text-start", method === m.id ? "shadow-[inset_0_0_0_2px_var(--brand)]" : "edge")}>
                <span className="grid size-10 place-items-center rounded-[12px] bg-surface-3"><Icon name={m.icon} className="size-5" /></span>
                <span className="flex-1"><span className="block text-[16px] font-semibold">{m.title}</span><span className="block text-[13px] text-muted">{m.sub}</span></span>
                <span className={cn("grid size-6 place-items-center rounded-full border-2", method === m.id ? "border-brand bg-brand" : "border-gray-7")}>{method === m.id && <Icon name="check" className="size-3.5 text-white" />}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {state !== "pick" && (
        <div className="flex flex-col items-center py-10 text-center">
          <div className="relative grid size-24 place-items-center">
            {state === "paying" ? <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-surface-3 border-t-brand" /> : <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="absolute inset-0 rounded-full bg-brand" />}
            <Icon name={state === "paying" ? "zap" : "check"} className={cn("relative size-10", state === "done" ? "text-white" : "text-brand-ink")} />
          </div>
          <div className="mt-5 text-[22px] font-bold">{state === "paying" ? t("Paying", "جارٍ الدفع") : t("Paid", "تم الدفع")}</div>
          <div className="mt-1 text-[15px] text-muted tabular">{money(amount)}{state === "done" ? ` · ${t("receipt in Documents", "الإيصال في المستندات")}` : ""}</div>
        </div>
      )}
    </AppSheet>
  );
}

function ServicesSheet({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const t = useT();
  const money = useMoney();
  const orgs = useOS((s) => s.orgs);
  const [on, setOn] = React.useState<Record<string, boolean>>({ dewa: true, eand: true, salama: false });
  const items = [
    { id: "dewa", title: t("Electricity and water", "الكهرباء والماء"), sub: t("Moved to your name with your Ejari", "تنقل باسمك مع إيجاري"), price: t("Deposit AED 2,000", "تأمين ٢٬٠٠٠ درهم") },
    { id: "eand", title: t("Home internet, 500 Mbps", "إنترنت منزلي ٥٠٠ ميجابت"), sub: t("Installed on 1 Dec, 09:00 to 12:00", "التركيب ١ ديسمبر ٩ إلى ١٢"), price: `${money(389)}/${t("mo", "ش")}` },
    { id: "salama", title: t("Contents takaful", "تكافل المحتويات"), sub: t("Up to AED 150,000 cover", "تغطية حتى ١٥٠٬٠٠٠ درهم"), price: `${money(42)}/${t("mo", "ش")}` },
  ];
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={t("Move-in services", "خدمات الانتقال")} footer={<Btn className="w-full" onClick={() => { onDone(); onOpenChange(false); }}>{t("Book", "احجز")}</Btn>}>
      <div className="space-y-2.5">
        {items.map((i) => (
          <button key={i.id} type="button" onClick={() => setOn({ ...on, [i.id]: !on[i.id] })} className={cn("flex w-full items-center gap-3 rounded-[16px] bg-surface p-4 text-start", on[i.id] ? "shadow-[inset_0_0_0_2px_var(--brand)]" : "edge")}>
            <OrgLogo org={orgs.find((o) => o.id === i.id)} size={40} />
            <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{i.title}</span><span className="block truncate text-[13px] text-muted">{i.sub}</span><span className="block text-[13px] font-semibold tabular">{i.price}</span></span>
            <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2", on[i.id] ? "border-brand bg-brand" : "border-gray-7")}>{on[i.id] && <Icon name="check" className="size-3.5 text-white" />}</span>
          </button>
        ))}
      </div>
      <div className="mt-3"><Line strong k={t("Due now", "المستحق الآن")} v={money(on.dewa ? 2000 : 0)} /></div>
    </AppSheet>
  );
}
