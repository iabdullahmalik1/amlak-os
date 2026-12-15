import * as React from "react";
import { useUnreadNotes } from "./notify";
import { StoriesRow } from "./social";
import { Orb } from "./assistant";
import { motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { useT } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, Photo } from "@/ui/kit";
import { BarButton, HScroll, Ring, Screen, SectionHead } from "./ui";
import { useUnread } from "./chats";
import { fmtCcy, useBalances } from "./money";

/* Home for a new Amlak account: finish verification, add money, then invest. */

export function MemberHome() {
  const t = useT();
  const me = usePersona();
  const file = useOS((s) => s.kyc.find((k) => k.personId === me.id));
  const tokens = useOS((s) => s.tokens.filter((x) => x.status === "Offer open" || x.status === "Live"));
  const funds = useOS((s) => s.funds);
  const properties = useOS((s) => s.properties);
  const msgs = useUnread(me.id);
  const { total } = useBalances(me.id);
  const h = new Date().getHours();
  const status = file?.status ?? "draft";
  const notes = useUnreadNotes();
  const steps = file?.steps.length ?? 0;
  const overseas = me.residency === "overseas";
  return (
    <Screen large={false} bar={false}>
      <div style={{ paddingTop: "var(--status-h)" }} />
      <div className="flex items-center gap-3 px-5 pb-1 pt-2">
        <button type="button" onClick={() => go("c.profile")}><Avatar person={me} size={40} /></button>
        <div className="min-w-0 flex-1"><div className="text-[13px] text-muted">{h < 12 ? t("Good morning", "صباح الخير") : h < 18 ? t("Good afternoon", "مساء الخير") : t("Good evening", "مساء الخير")}</div><div className="truncate text-[20px] font-bold tracking-[-0.02em]">{me.name.split(" ")[0]}</div></div>
        <button type="button" onClick={() => go("c.assistant")} aria-label="Amlak AI" className="grid size-10 place-items-center"><Orb size={30} /></button>
        <BarButton icon="message-circle" label="Messages" badge={msgs} onClick={() => go("c.chats")} />
        <BarButton icon="bell" label="Notifications" badge={notes} onClick={() => go("c.notifications")} />
      </div>
      <StoriesRow />

      <div className="px-4 pt-3">
        {status === "approved" ? (
          <button type="button" onClick={() => go("c.wallet")} className="relative block w-full overflow-hidden rounded-[22px] p-5 text-start text-white" style={{ background: "linear-gradient(140deg,#0c653a 0%,#064a3d 55%,#02302b 100%)" }}>
            <span aria-hidden className="absolute -end-10 -top-12 size-44 rounded-full bg-[#dfc42b]/20 blur-2xl" />
            <span className="relative block text-[13px] text-white/70">{t("Wallet", "المحفظة")}</span>
            <span className="relative block text-[30px] font-bold tracking-[-0.02em] tabular">{fmtCcy("AED", total)}</span>
            <span className="relative mt-4 flex gap-2">
              <span onClick={(e) => { e.stopPropagation(); go("c.wallet", undefined, { add: "1" }); }} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold text-[#063d24]"><Icon name="plus" className="size-4" />{t("Add money", "إضافة")}</span>
              <span onClick={(e) => { e.stopPropagation(); go("c.invest"); }} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-4 text-[14px] font-semibold backdrop-blur"><Icon name="trending-up" className="size-4" />{t("Invest", "استثمر")}</span>
            </span>
          </button>
        ) : (
          <motion.button type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => go(status === "draft" || status === "info" ? "c.onboarding" : "c.kyc")} className="flex w-full items-center gap-4 rounded-[22px] bg-surface p-4 text-start edge">
            <Ring value={status === "draft" ? steps / 8 : status === "info" ? 0.9 : 0.96} size={64} stroke={6} color={status === "info" ? "var(--warning)" : "var(--brand)"}>
              <Icon name={status === "review" || status === "submitted" ? "clock" : status === "info" ? "circle-alert" : "shield-check"} className="size-6" />
            </Ring>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-semibold">{status === "draft" ? (steps ? t("Finish opening your account", "أكمل فتح حسابك") : t("Verify your identity", "تحقق من هويتك")) : status === "info" ? t("We need one more thing", "نحتاج شيئاً واحداً") : status === "rejected" ? t("Account not opened", "لم يتم فتح الحساب") : t("Checking your details", "نتحقق من بياناتك")}</span>
              <span className="block text-[14px] text-muted">{status === "draft" ? `${steps} ${t("of 8 steps done", "من ٨ خطوات")} · ${t("about 4 minutes", "حوالي ٤ دقائق")}` : status === "info" ? file?.note : t("Usually a few minutes", "عادة بضع دقائق")}</span>
            </span>
            <Icon name="chevron-right" className="size-5 text-gray-8 rtl:rotate-180" />
          </motion.button>
        )}
      </div>

      {status !== "approved" && (
        <div className="mx-4 mt-3 grid grid-cols-3 gap-2">
          {[["id-card", overseas ? t("Passport", "جواز") : "Emirates ID"], ["scan-face", t("Selfie", "صورة")], ["map-pin", t("Address", "العنوان")]].map(([i, l]) => (
            <div key={l} className="flex flex-col items-center gap-1.5 rounded-[16px] bg-surface py-3 text-[12px] font-medium text-muted edge"><Icon name={i} className="size-5 text-brand-ink" />{l}</div>
          ))}
        </div>
      )}

      <SectionHead title={t("New offers", "عروض جديدة")} action={t("All", "الكل")} onAction={() => go("c.invest")} className="mt-6" />
      <HScroll className="px-4">
        {tokens.filter((x) => !(overseas && x.residentsOnly)).slice(0, 6).map((a) => {
          const p = properties.find((x) => x.id === a.propertyId);
          return (
            <button key={a.id} type="button" onClick={() => go("c.asset", a.id)} className="w-[230px] shrink-0 overflow-hidden rounded-[18px] bg-surface text-start edge">
              <Photo k={p?.images[0] ?? "c1"} className="h-[120px]" w={500} overlay><span className="absolute start-2.5 top-2.5 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur">{a.symbol}</span></Photo>
              <div className="p-3"><div className="truncate text-[15px] font-semibold">{p?.building}</div><div className="mt-0.5 flex justify-between text-[13px] text-muted tabular"><span className="font-semibold text-brand-ink">{a.netYield.toFixed(1)}% {t("net", "صافي")}</span><span>{t("from", "من")} AED {a.minInvest.toLocaleString("en-US")}</span></div></div>
            </button>
          );
        })}
      </HScroll>

      <SectionHead title={t("Funds", "الصناديق")} className="mt-6" />
      <div className="space-y-2.5 px-4">
        {funds.filter((f) => !overseas || f.openToOverseas).map((f) => (
          <button key={f.id} type="button" onClick={() => go("c.fund", f.id)} className="flex w-full items-center gap-3 rounded-[18px] bg-surface p-3 text-start edge">
            <Photo k={f.image} className="size-14 shrink-0 rounded-[12px]" w={200} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{f.short}</span><span className="block truncate text-[13px] text-muted">{f.dealing}</span></span>
            <span className="text-end"><span className="block text-[15px] font-bold text-brand-ink tabular">{f.distYield.toFixed(1)}%</span><span className="block text-[12px] text-muted">{t("income", "دخل")}</span></span>
          </button>
        ))}
      </div>

      <div className="mx-4 mt-6 grid grid-cols-2 gap-2.5 pb-4">
        {[["search", t("Find a home", "ابحث عن منزل"), "c.explore"], ["message-circle", t("Talk to us", "تحدث إلينا"), "c.chats"]].map(([i, l, s]) => (
          <button key={s} type="button" onClick={() => go(s)} className={cn("flex items-center gap-3 rounded-[18px] bg-surface p-4 text-start edge")}><span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name={i} className="size-5" /></span><span className="text-[15px] font-semibold">{l}</span></button>
        ))}
      </div>
    </Screen>
  );
}
