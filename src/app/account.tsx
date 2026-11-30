import * as React from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { useMoney, useT, useDate } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, OrgLogo } from "@/ui/kit";
import { AmlakTile } from "@/brand/brand";
import { AppSheet, Btn, Pill, Screen, Segment, AppEmpty } from "./ui";
import { DealCard, JOURNEY_NAME, useMyCases } from "./common";
import { useUnread } from "./chats";
import { statementPdf, useStatement } from "./money";

/** A stable, masked identity number per person. */
function idNumber(personId: string) {
  let h = 7;
  for (const c of personId) h = (h * 131 + c.charCodeAt(0)) % 9999999;
  return `784-19${String(80 + (h % 15))}-${String(h).padStart(7, "0")}-${h % 9}`;
}

export function Account() {
  const t = useT();
  const date = useDate();
  const me = usePersona();
  const unread = useUnread(me.id);
  const statement = useStatement(me.id);
  const kyc = useOS((s) => s.kyc.find((k) => k.personId === me.id));
  const kycLabel = !kyc || kyc.status === "approved" ? t("Verified", "موثّق") : kyc.status === "draft" ? t("Continue", "أكمل") : kyc.status === "info" ? t("Action needed", "مطلوب إجراء") : kyc.status === "rejected" ? t("Declined", "مرفوض") : t("In review", "قيد المراجعة");
  const lang = useOS((s) => s.lang);
  const theme = useOS((s) => s.theme);
  const setLang = useOS((s) => s.setLang);
  const setTheme = useOS((s) => s.setTheme);
  const signOut = useOS((s) => s.signOut);
  const consents = useOS((s) => s.consents.filter((c) => c.personId === me.id));
  const cases = useMyCases();
  const [faceId, setFaceId] = React.useState(true);
  const [sheet, setSheet] = React.useState<null | "docs" | "sharing">(null);
  const overseas = me.residency === "overseas";
  const activeShares = consents.filter((c) => c.status === "active").length;
  const id = idNumber(me.id);
  return (
    <Screen title={t("Account", "الحساب")}>
      <div className="px-4">
        <IdCard />
        <div className="mt-3 flex items-center gap-2 px-1 text-[13px] text-muted">
          <Icon name="badge-check" className="size-4 text-brand-ink" />
          <span>{overseas ? t("Verified with passport and face match", "تم التحقق بجواز السفر ومطابقة الوجه") : t("Verified with UAE Pass", "تم التحقق عبر الهوية الرقمية")}</span>
        </div>
      </div>

      <Group>
        <Item icon="briefcase" tint="bg-brand" title={t("Your deals", "صفقاتك")} value={cases.filter((c) => c.status === "active").length || undefined} onClick={() => go("c.activity")} />
        <Item icon="message-circle" tint="bg-[#10b981]" title={t("Messages", "الرسائل")} value={unread || undefined} border onClick={() => go("c.chats")} />
        <Item icon="file-down" tint="bg-[#0ea5e9]" title={t("Statements", "الكشوفات")} border onClick={async () => { await statementPdf(me.id, statement); toast.success(t("Statement downloaded", "تم تنزيل الكشف")); }} />
        <Item icon="shield-check" tint="bg-[#16a34a]" title={t("Verification", "التحقق")} value={kycLabel} border onClick={() => go(kyc && kyc.status !== "approved" ? (kyc.status === "draft" ? "c.onboarding" : "c.kyc") : "c.profile")} />
        <Item icon="folder-lock" tint="bg-[#3b82f6]" title={t("Documents", "المستندات")} onClick={() => setSheet("docs")} />
        <Item icon="share-2" tint="bg-[#a855f7]" title={t("Data you share", "البيانات المشتركة")} value={activeShares || undefined} onClick={() => setSheet("sharing")} />
      </Group>

      <Group title={t("Preferences", "التفضيلات")}>
        <div className="flex items-center gap-3 px-4 py-2.5"><Tint icon="languages" tint="bg-[#f97316]" /><span className="flex-1 text-[16px]">{t("Language", "اللغة")}</span><Segment className="w-[148px]" value={lang} onChange={setLang} options={[["en", "English"], ["ar", "العربية"]]} /></div>
        <div className="flex items-center gap-3 border-t border-[var(--border)] px-4 py-2.5"><Tint icon="moon" tint="bg-[#475569]" /><span className="flex-1 text-[16px]">{t("Appearance", "المظهر")}</span><Segment className="w-[148px]" value={theme} onChange={setTheme} options={[["light", t("Light", "فاتح")], ["dark", t("Dark", "داكن")]]} /></div>
        <div className="flex items-center gap-3 border-t border-[var(--border)] px-4 py-3"><Tint icon="scan-face" tint="bg-brand" /><span className="flex-1 text-[16px]">Face ID</span><Switch on={faceId} onChange={setFaceId} /></div>
        <Item icon="bell" tint="bg-danger" title={t("Notifications", "الإشعارات")} border onClick={() => toast(t("Notifications", "الإشعارات"))} />
      </Group>

      <Group title={t("Personal details", "البيانات الشخصية")}>
        {[[t("Mobile", "الجوال"), me.phone ?? ""], [t("Email", "البريد الإلكتروني"), me.email], [t("Nationality", "الجنسية"), me.nationality ?? ""], [overseas ? t("Passport", "جواز السفر") : t("Emirates ID", "الهوية الإماراتية"), overseas ? "5•••••412" : `${id.slice(0, 8)}•••••••${id.slice(-1)}`], [t("Member since", "عضو منذ"), date(me.joined)]].map(([k, v], i) => (
          <div key={k} className={cn("flex items-center gap-3 px-4 py-3", i > 0 && "border-t border-[var(--border)]")}><span className="w-[118px] shrink-0 text-[15px] text-muted">{k}</span><span className="min-w-0 flex-1 truncate text-end text-[15px]">{v}</span></div>
        ))}
      </Group>

      <Group>
        <Item icon="message-circle" tint="bg-brand" title={t("Help and chat", "المساعدة والدردشة")} onClick={() => toast(t("Connecting you to the Amlak team", "جارٍ توصيلك بفريق أملاك"))} />
        <Item icon="file-text" tint="bg-[#64748b]" title={t("Terms and privacy", "الشروط والخصوصية")} border onClick={() => toast(t("Terms and privacy", "الشروط والخصوصية"))} />
      </Group>
      <div className="px-4 pt-2"><Btn variant="danger" className="w-full" onClick={() => { signOut(me.id); go("c.home"); }}>{t("Sign out", "تسجيل الخروج")}</Btn></div>
      <div className="flex flex-col items-center gap-1 pb-4 pt-6 text-[12px] text-subtle"><AmlakTile size={22} /><span>Amlak 4.2.0</span></div>

      <DocsSheet open={sheet === "docs"} onOpenChange={(o) => !o && setSheet(null)} />
      <SharingSheet open={sheet === "sharing"} onOpenChange={(o) => !o && setSheet(null)} />
    </Screen>
  );
}

function IdCard() {
  const t = useT();
  const me = usePersona();
  const date = useDate();
  const [flip, setFlip] = React.useState(false);
  const overseas = me.residency === "overseas";
  const id = idNumber(me.id);
  return (
    <button type="button" onClick={() => setFlip(!flip)} className="block w-full [perspective:1200px]" aria-label={t("Identity card", "بطاقة الهوية")}>
      <motion.div animate={{ rotateY: flip ? 180 : 0 }} transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }} className="relative aspect-[1.586] w-full [transform-style:preserve-3d]">
        <div className={cn("absolute inset-0 overflow-hidden rounded-[20px] p-4 text-start shadow-[0_24px_50px_-28px_rgb(0_0_0/0.7)] [backface-visibility:hidden]", overseas ? "bg-[linear-gradient(135deg,#1c2541,#0b132b)] text-white" : "bg-[linear-gradient(135deg,#e8efe9,#cfe2d6_55%,#b9d6c4)] text-[#0d2a1c]")}>
          <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]" viewBox="0 0 200 126" preserveAspectRatio="none">{Array.from({ length: 14 }, (_, i) => <path key={i} d={`M0 ${10 + i * 8} Q 50 ${i * 8} 100 ${12 + i * 8} T 200 ${8 + i * 8}`} fill="none" stroke="currentColor" strokeWidth="0.5" />)}</svg>
          <div className="relative flex items-start justify-between">
            <div><div className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-70">{overseas ? "United Kingdom of Great Britain" : "United Arab Emirates"}</div><div className="text-[13px] font-semibold">{overseas ? t("Passport", "جواز سفر") : t("Resident Identity Card", "بطاقة هوية مقيم")}</div></div>
            <div className="text-[13px] font-bold" dir="rtl">{overseas ? "" : "الإمارات العربية المتحدة"}</div>
          </div>
          <div className="relative mt-3 flex gap-3">
            <Avatar person={me} size={72} className="!rounded-[10px]" />
            <div className="min-w-0 flex-1 space-y-1 text-[12px]">
              <div><div className="opacity-60">{t("Name", "الاسم")}</div><div className="truncate text-[15px] font-semibold">{me.name}</div></div>
              <div className="flex gap-4"><div><div className="opacity-60">{t("Nationality", "الجنسية")}</div><div className="font-semibold">{me.nationality}</div></div><div><div className="opacity-60">{t("Expiry", "الانتهاء")}</div><div className="font-semibold">{date(new Date(2029, 4, 14))}</div></div></div>
            </div>
          </div>
          <div className="relative mt-3 font-mono text-[15px] font-semibold tracking-[0.06em]">{overseas ? "5 3 9 8 7 7 4 1 2" : id}</div>
        </div>
        <div className={cn("absolute inset-0 rounded-[20px] p-4 [backface-visibility:hidden] [transform:rotateY(180deg)]", overseas ? "bg-[#0b132b] text-white" : "bg-[#cfe2d6] text-[#0d2a1c]")}>
          <div className="mt-2 h-9 rounded-[6px] bg-black/80" />
          <div className="mt-auto pt-10 font-mono text-[11px] leading-[1.5] tracking-[0.12em] opacity-80">{overseas ? "P<GBRWHITFIELD<<JAMES<<<<<<<<<<<<<<<<<<<<<<<\n5398774127GBR8406129M3105143<<<<<<<<<<<<<<02" : `ILARE${id.replace(/-/g, "")}<<<<<<<<<<\n8406129M2905143${(me.nationality ?? "").slice(0, 3).toUpperCase()}<<<<<<<<<<<4\n${me.name.toUpperCase().replace(" ", "<<").replace(/ /g, "<")}<<<<<<<<<`}</div>
        </div>
      </motion.div>
    </button>
  );
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      {title && <div className="px-5 pb-1.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">{title}</div>}
      <div className="mx-4 overflow-hidden rounded-[18px] bg-surface edge">{children}</div>
    </div>
  );
}

function Tint({ icon, tint }: { icon: string; tint: string }) {
  return <span className={cn("grid size-[30px] shrink-0 place-items-center rounded-[8px] text-white", tint)}><Icon name={icon} className="size-[17px]" /></span>;
}

function Item({ icon, tint, title, value, onClick, border }: { icon: string; tint: string; title: string; value?: number | string; onClick?: () => void; border?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex w-full items-center gap-3 px-4 py-3 text-start active:bg-surface-2 [&+&]:border-t [&+&]:border-[var(--border)]", border && "border-t border-[var(--border)]")}>
      <Tint icon={icon} tint={tint} />
      <span className="flex-1 text-[16px]">{title}</span>
      {value !== undefined && (typeof value === "string" ? <span className="text-[15px] text-muted">{value}</span> : <span className="grid min-w-[22px] place-items-center rounded-full bg-surface-3 px-1.5 text-[13px] font-semibold tabular">{value}</span>)}
      <Icon name="chevron-right" className="size-[18px] text-gray-8 rtl:rotate-180" />
    </button>
  );
}

function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cn("relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-surface-3")}>
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 36 }} className={cn("absolute top-[2px] size-[27px] rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/0.25)]", on ? "end-[2px]" : "start-[2px]")} />
    </button>
  );
}

function DocsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const date = useDate();
  const me = usePersona();
  const tenancy = useOS((s) => s.tenancies.find((x) => x.tenantId === me.id));
  const owned = useOS((s) => s.properties.filter((p) => p.ownerId === me.id));
  const overseas = me.residency === "overseas";
  const docs: [string, string, string, string][] = [
    ...(overseas ? [[t("Passport", "جواز السفر"), t("Verified", "موثق"), "book-user", "bg-[#1c2541]"] as [string, string, string, string]] : [[t("Emirates ID", "الهوية الإماراتية"), t("From UAE Pass", "من الهوية الرقمية"), "id-card", "bg-brand"] as [string, string, string, string], [t("Residence visa", "تأشيرة الإقامة"), t("From UAE Pass", "من الهوية الرقمية"), "stamp", "bg-brand"] as [string, string, string, string]]),
    ...(me.income ? [[t("Salary certificate", "شهادة الراتب"), date(new Date(Date.now() - 9 * 864e5)), "file-text", "bg-[#3b82f6]"] as [string, string, string, string]] : []),
    ...(tenancy ? [[t("Tenancy contract", "عقد الإيجار"), `Ejari ${tenancy.ejari}`, "key-round", "bg-[#f97316]"] as [string, string, string, string]] : []),
    ...owned.map((p) => [`${t("Title deed", "سند الملكية")}, ${p.building}`, p.titleDeed, "landmark", "bg-gold"] as [string, string, string, string]),
  ];
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={t("Documents", "المستندات")}>
      <div className="overflow-hidden rounded-[18px] bg-surface edge">
        {docs.map(([n, s, i, c], k) => (
          <button key={n} type="button" onClick={() => toast(n)} className={cn("flex w-full items-center gap-3 px-4 py-3 text-start active:bg-surface-2", k > 0 && "border-t border-[var(--border)]")}>
            <Tint icon={i} tint={c} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{n}</span><span className="block truncate text-[12px] text-muted">{s}</span></span>
            <Icon name="chevron-right" className="size-[18px] text-gray-8 rtl:rotate-180" />
          </button>
        ))}
      </div>
      <Btn variant="secondary" className="mt-3 w-full" icon="upload">{t("Upload a document", "رفع مستند")}</Btn>
    </AppSheet>
  );
}

function SharingSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const date = useDate();
  const me = usePersona();
  const consents = useOS((s) => s.consents.filter((c) => c.personId === me.id));
  const orgs = useOS((s) => s.orgs);
  const setConsent = useOS((s) => s.setConsent);
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} full title={t("Data you share", "البيانات المشتركة")}>
      <div className="space-y-2.5">
        {consents.map((c) => {
          const o = orgs.find((x) => x.id === c.orgId);
          const active = c.status === "active";
          return (
            <div key={c.id} className={cn("rounded-[18px] bg-surface p-4 edge transition-opacity", !active && "opacity-60")}>
              <div className="flex items-center gap-3">
                <OrgLogo org={o} size={40} />
                <div className="min-w-0 flex-1"><div className="truncate text-[16px] font-semibold">{o?.short ?? o?.name}</div><div className="truncate text-[13px] text-muted">{c.purpose}</div></div>
                {c.status === "used" ? <Pill>{t("Used", "مستخدم")}</Pill> : <Switch on={active} onChange={(v) => { setConsent(c.id, v ? "active" : "revoked"); toast(v ? t("Access restored", "تمت إعادة الوصول") : t(`${o?.short} can no longer see this`, `لم يعد بإمكان ${o?.short} رؤية هذه البيانات`)); }} />}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3 text-[13px]"><span className="text-muted">{c.data}</span><span className="shrink-0 tabular text-muted">{active ? `${t("Until", "حتى")} ${date(c.expiresAt)}` : c.status === "revoked" ? t("Stopped", "متوقف") : date(c.grantedAt)}</span></div>
            </div>
          );
        })}
        {!consents.length && <div className="py-10 text-center text-[15px] text-muted">{t("You are not sharing data with anyone", "لا تشارك بياناتك مع أي جهة")}</div>}
      </div>
    </AppSheet>
  );
}

/** Every deal the customer is part of, newest first. */
export function Deals() {
  const t = useT();
  const money = useMoney();
  const lang = useOS((s) => s.lang);
  const cases = useMyCases();
  const [tab, setTab] = React.useState<"active" | "done">("active");
  const list = cases.filter((c) => (tab === "active" ? c.status === "active" : c.status !== "active")).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Screen title={t("Your deals", "صفقاتك")} backTo="c.profile" tabbar={false}>
      <div className="px-4 pb-3"><Segment value={tab} onChange={setTab} options={[["active", t("In progress", "قيد التنفيذ")], ["done", t("Completed", "مكتملة")]]} /></div>
      <div className="space-y-2.5 px-4">
        {list.map((c) => tab === "active" ? <DealCard key={c.id} c={c} /> : (
          <button key={c.id} type="button" onClick={() => go("c.deal", c.id)} className="flex w-full items-center gap-3 rounded-[18px] bg-surface p-4 text-start edge">
            <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name="check" className="size-5" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{c.title}</span><span className="block text-[13px] text-muted">{JOURNEY_NAME[c.journey]?.[lang === "ar" ? 1 : 0] ?? c.journey}</span></span>
            {c.amount ? <span className="text-[14px] font-semibold tabular">{money(c.amount, { compact: true })}</span> : null}
          </button>
        ))}
        {!list.length && <AppEmpty icon="briefcase" title={t("No deals yet", "لا صفقات بعد")} text={t("Buy, rent or finance a home and every step shows here with dates.", "اشترِ أو استأجر أو موّل منزلاً وستظهر كل خطوة هنا")} action={t("Find a home", "ابحث عن منزل")} onAction={() => go("c.explore")} />}
      </div>
    </Screen>
  );
}
