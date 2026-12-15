import * as React from "react";
import { useUnread } from "./chats";
import { MemberHome } from "./member";
import { motion } from "motion/react";
import { useOS, usePersona, useRole } from "@/os/store";
import { useMoney, useT, useDate, useLang } from "@/lib/i18n";
import { go } from "@/lib/router";
import { cn, num, sum } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, Photo } from "@/ui/kit";
import { asset } from "@/os/media";
import { BarButton, CountUp, HScroll, Ring, Screen, SectionHead } from "./ui";
import { DealCard, HomeCard, LineChart, useHoldings, useListingRows, useMyCases } from "./common";
import { StoriesRow } from "./social";
import { Orb } from "./assistant";
import { useUnreadNotes } from "./notify";
import { AiBrief, LearnRow, MoneyCard, NeedsYou, ShareEntry, learnedShare } from "./blocks";

/** Home: what this person is doing right now, then what they might do next. */
export function AppHome() {
  const role = useRole();
  if (role.key === "tenant") return <TenantHome />;
  if (role.key === "landlord") return <OwnerHome />;
  if (role.key === "investor" || role.key === "overseas") return <InvestorHome />;
  if (role.key === "member") return <MemberHome />;
  return <BuyerHome />;
}

function Header() {
  const t = useT();
  const me = usePersona();
  const h = new Date().getHours();
  const hello = h < 12 ? t("Good morning", "صباح الخير") : h < 18 ? t("Good afternoon", "مساء الخير") : t("Good evening", "مساء الخير");
  const notes = useUnreadNotes();
  const msgs = useUnread(me.id);
  return (
    <>
    <div className="flex items-center gap-3 px-5 pb-1 pt-2">
      <button type="button" onClick={() => go("c.profile")}><Avatar person={me} size={40} /></button>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] text-muted">{hello}</div>
        <div className="truncate text-[20px] font-bold tracking-[-0.02em]">{me.name.split(" ")[0]}</div>
      </div>
      <button type="button" onClick={() => go("c.assistant")} aria-label="Amlak AI" className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-3 ring-1 ring-[var(--border)] transition-transform active:scale-[0.94]"><Orb size={24} /></button>
      <BarButton icon="message-circle" label={t("Messages", "الرسائل")} badge={msgs} onClick={() => go("c.chats")} />
      <BarButton icon="bell" label={t("Notifications", "الإشعارات")} badge={notes} onClick={() => go("c.notifications")} />
    </div>
    </>
  );
}

/** The community feed's latest post, under the person's own tasks. Stories sit at the top of Home, as in the social
    apps people already use, so they are seen first and cost one row of height. */
function Community() {
  const t = useT();
  return (
    <>
      <SectionHead title={t("Community", "المجتمع")} action={t("Open", "فتح")} onAction={() => go("c.community")} />
      <CommunityTeaser />
    </>
  );
}

/** The two latest community posts as cards: who wrote it, the topic, two lines of text, a photo when there is one,
    and the reactions. Tapping opens the post in the feed. */
function CommunityTeaser() {
  const t = useT();
  const posts = useOS((s) => s.posts.slice(0, 4));
  const people = useOS((s) => s.people);
  if (!posts.length) return null;
  return (
    <HScroll>
      {posts.map((post) => {
        const by = people.find((p) => p.id === post.by);
        const media = post.media ? (post.media.startsWith("data:") ? post.media : asset(post.media)) : undefined;
        return (
          <button key={post.id} type="button" onClick={() => go("c.community")} className="flex w-[264px] shrink-0 flex-col overflow-hidden rounded-[18px] bg-surface text-start edge active:scale-[0.985]">
            {media && <img src={media} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />}
            <span className="flex flex-1 flex-col p-3.5">
              <span className="flex items-center gap-2"><Avatar person={by} size={26} /><span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{by?.name}</span>{post.tag && <span className="shrink-0 rounded-full bg-surface-3 px-2 py-0.5 text-[11px] font-semibold text-muted">{post.tag}</span>}</span>
              <span className="mt-2 line-clamp-2 text-[14px] leading-snug">{post.text}</span>
              <span className="mt-auto flex items-center gap-3 pt-2.5 text-[12px] text-muted"><span className="inline-flex items-center gap-1"><Icon name="heart" className="size-3.5" />{post.likes.length}</span><span className="inline-flex items-center gap-1"><Icon name="message-circle" className="size-3.5" />{post.comments.length}</span>{post.poll && <span className="inline-flex items-center gap-1"><Icon name="poll" className="size-3.5" />{t("Poll", "استطلاع")}</span>}</span>
            </span>
          </button>
        );
      })}
    </HScroll>
  );
}

function SearchPill() {
  const t = useT();
  return (
    <button type="button" onClick={() => go("c.explore")} className="mx-5 mt-3 flex h-12 w-[calc(100%-40px)] items-center gap-2.5 rounded-[14px] bg-surface px-4 text-start text-[16px] text-subtle edge">
      <Icon name="search" className="size-5" />
      <span className="flex-1 truncate">{t("Area, building or project", "منطقة أو مبنى أو مشروع")}</span>
      <span className="grid size-8 place-items-center rounded-[10px] bg-surface-3 text-muted"><Icon name="sliders-horizontal" className="size-4" /></span>
    </button>
  );
}

/* ---------------------------------- Buyer ---------------------------------- */

function BuyerHome() {
  const t = useT();
  const me = usePersona();
  const cases = useMyCases().filter((c) => c.status === "active");
  const saved = useOS((s) => s.saved[me.id] ?? []);
  const rows = useListingRows();
  const savedRows = rows.filter((r) => saved.includes(r.l.id));
  const budget = 1880000;
  const near = rows.filter((r) => r.l.purpose === "sale" && r.l.price <= budget * 1.25 && r.l.price >= 900000 && !saved.includes(r.l.id)).slice(0, 6);
  return (
    <Screen large={false} bar={false}>
      <div style={{ paddingTop: "var(--status-h)" }} />
      <Header />
      <StoriesRow />
      <SearchPill />
      <NeedsYou />
      <AiBrief />
      <MoneyCard />
      {cases.length > 0 && (
        <>
          <SectionHead title={t("In progress", "قيد التنفيذ")} />
          <div className="space-y-2.5 px-5">{cases.slice(0, 3).map((c) => <DealCard key={c.id} c={c} />)}</div>
        </>
      )}

      {savedRows.length > 0 && (
        <>
          <SectionHead title={t("Saved", "المحفوظة")} action={t("See all", "عرض الكل")} onAction={() => go("c.saved")} />
          <HScroll>{savedRows.map(({ l, p }) => <HomeCard key={l.id} l={l} p={p} wide />)}</HScroll>
        </>
      )}

      <SectionHead title={t("Homes for you", "منازل لك")} action={t("See all", "عرض الكل")} onAction={() => go("c.explore", undefined, { max: String(budget) })} />
      <HScroll>{near.map(({ l, p }) => <HomeCard key={l.id} l={l} p={p} wide />)}</HScroll>
      <ShareEntry />
      <Community />
      <MarketPulse />
      <div className="h-6" />
    </Screen>
  );
}

/** Prices in one community, read from the transaction record. */
function MarketPulse() {
  const t = useT();
  const money = useMoney();
  const lang = useLang();
  const data = [1520, 1545, 1560, 1590, 1612, 1605, 1640, 1668, 1690, 1702, 1731, 1748];
  const months = lang === "ar" ? ["ديس", "ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف"] : ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  return (
    <>
      <SectionHead title={t("Dubai Hills Estate", "دبي هيلز استيت")} />
      <div className="mx-5 rounded-[18px] bg-surface p-4 edge">
        <div className="flex items-center gap-2 text-[13px] text-muted"><Icon name="trending-up" className="size-4 text-brand-ink" />{t("Apartments, price per sq ft", "الشقق، السعر للقدم المربع")}<span className="ms-auto font-semibold text-brand-ink tabular">+15.0%</span></div>
        <LineChart className="mt-2" data={data} labels={months} height={120} format={(n) => `${money(n)}/${t("sq ft", "قدم²")}`} />
      </div>
    </>
  );
}

/* ---------------------------------- Tenant --------------------------------- */

function TenantHome() {
  const t = useT();
  const money = useMoney();
  const date = useDate();
  const me = usePersona();
  const cases = useMyCases();
  const tenancies = useOS((s) => s.tenancies.filter((x) => x.tenantId === me.id));
  const properties = useOS((s) => s.properties);
  const active = cases.filter((c) => c.status === "active");
  const rentCase = cases.find((c) => c.journey === "rent");
  const p = properties.find((x) => x.id === (tenancies[0]?.propertyId ?? rentCase?.propertyId));
  const ten = tenancies[0];
  const monthlyRent = Math.round((ten?.rent ?? rentCase?.amount ?? 82000) / 12);
  return (
    <Screen large={false} bar={false}>
      <div style={{ paddingTop: "var(--status-h)" }} />
      <Header />
      <StoriesRow />
      {p && (
        <button type="button" onClick={() => go("c.rent")} className="relative mx-5 mt-4 block w-[calc(100%-40px)] overflow-hidden rounded-[22px] text-start text-white">
          <Photo k={p.images[0]} className="h-[220px]" w={800} overlay />
          <span className="absolute inset-x-0 bottom-0 p-5">
            <span className="block text-[13px] font-medium text-white/75">{ten ? t("Your home", "منزلك") : t("Your new home", "منزلك الجديد")}</span>
            <span className="mt-0.5 block text-[22px] font-bold tracking-[-0.02em]">{p.building}</span>
            <span className="mt-2 flex items-center gap-3 text-[14px]">
              <span className="rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-md tabular">{money(monthlyRent)}/{t("month", "شهر")}</span>
              <span className="text-white/75">{ten ? `${t("Ejari", "إيجاري")} ${ten.ejari}` : t("Moving in Dec", "الانتقال في ديسمبر")}</span>
            </span>
          </span>
        </button>
      )}
      <div className="mt-4 grid grid-cols-4 gap-2 px-5">
        {[["credit-card", t("Pay rent", "ادفع"), "c.rent"], ["wrench", t("Repairs", "صيانة"), "c.rent"], ["file-text", t("Ejari", "إيجاري"), "c.rent"], ["truck", t("Move in", "الانتقال"), "c.rent"]].map(([i, l, to]) => (
          <button key={l} type="button" onClick={() => go(to)} className="flex flex-col items-center gap-1.5 rounded-[16px] bg-surface py-3 edge active:scale-[0.98]">
            <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name={i} className="size-5" /></span>
            <span className="text-[12px] font-medium">{l}</span>
          </button>
        ))}
      </div>
      <NeedsYou />
      {active.length > 0 && (
        <>
          <SectionHead title={t("In progress", "قيد التنفيذ")} />
          <div className="space-y-2.5 px-5">{active.map((c) => <DealCard key={c.id} c={c} />)}</div>
        </>
      )}
      <SectionHead title={t("Your rent", "إيجارك")} />
      <div className="mx-5 rounded-[18px] bg-surface p-4 edge">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13px] text-muted">{t("First payment", "الدفعة الأولى")}</div>
            <div className="text-[24px] font-bold tracking-[-0.02em] tabular">{money(monthlyRent)}</div>
            <div className="text-[13px] text-muted">{date(new Date(2026, 11, 1))} · {t("12 monthly payments", "١٢ دفعة شهرية")}</div>
          </div>
          <Ring value={1 / 12} size={64}><span className="text-[13px] font-bold tabular">1/12</span></Ring>
        </div>
        <div className="mt-4 flex gap-1">{Array.from({ length: 12 }, (_, i) => <span key={i} className={cn("h-7 flex-1 rounded-[6px]", i === 0 ? "bg-amlak-gold" : "bg-surface-3")} />)}</div>
      </div>
      <ShareEntry />
      <Community />
      <div className="h-6" />
    </Screen>
  );
}

/* ---------------------------------- Owner ---------------------------------- */

function OwnerHome() {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const properties = useOS((s) => s.properties.filter((p) => p.ownerId === me.id));
  const tenancies = useOS((s) => s.tenancies.filter((x) => x.landlordId === me.id));
  const cases = useMyCases().filter((c) => c.status === "active");
  const value = sum(properties, (p) => p.value);
  const rent = sum(tenancies, (x) => x.rent);
  const series = [0.86, 0.87, 0.89, 0.9, 0.9, 0.92, 0.94, 0.95, 0.96, 0.97, 0.99, 1].map((k) => Math.round(value * k));
  const lang = useLang();
  const months = lang === "ar" ? ["ديس", "ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف"] : ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  return (
    <Screen large={false} bar={false}>
      <div style={{ paddingTop: "var(--status-h)" }} />
      <Header />
      <StoriesRow />
      <div className="mx-5 mt-4 rounded-[22px] bg-surface p-5 edge">
        <div className="text-[13px] text-muted">{t("Your properties are worth", "قيمة عقاراتك")}</div>
        <div className="mt-0.5 text-[32px] font-bold tracking-[-0.03em] tabular"><CountUp value={value} format={(n) => money(Math.round(n / 1000) * 1000)} /></div>
        <div className="text-[14px] font-semibold text-brand-ink tabular">+{money(value - series[0], { compact: true })} · 12 {t("months", "شهراً")}</div>
        <LineChart className="mt-3" data={series} labels={months} height={110} format={(n) => money(n, { compact: true })} />
        <div className="mt-3 grid grid-cols-3 divide-x divide-[var(--border)] rounded-[14px] bg-surface-2 py-3 text-center rtl:divide-x-reverse">
          <div><div className="text-[17px] font-bold tabular">{properties.length}</div><div className="text-[12px] text-muted">{t("Homes", "منازل")}</div></div>
          <div><div className="text-[17px] font-bold tabular">{money(rent, { compact: true })}</div><div className="text-[12px] text-muted">{t("Rent a year", "إيجار سنوي")}</div></div>
          <div><div className="text-[17px] font-bold tabular">{value ? ((rent / value) * 100).toFixed(1) : "0"}%</div><div className="text-[12px] text-muted">{t("Yield", "العائد")}</div></div>
        </div>
      </div>
      <NeedsYou />
      <AiBrief />
      {cases.length > 0 && (
        <>
          <SectionHead title={t("In progress", "قيد التنفيذ")} />
          <div className="space-y-2.5 px-5">{cases.map((c) => <DealCard key={c.id} c={c} />)}</div>
        </>
      )}
      <SectionHead title={t("Properties", "العقارات")} action={t("See all", "عرض الكل")} onAction={() => go("c.owner")} />
      <HScroll>
        {properties.map((p) => {
          const ten = tenancies.find((x) => x.propertyId === p.id);
          return (
            <button key={p.id} type="button" onClick={() => go("c.ownprop", p.id)} className="w-[230px] shrink-0 overflow-hidden rounded-[18px] bg-surface text-start edge">
              <Photo k={p.images[0]} className="aspect-[4/3]" w={500}>
                <span className={cn("absolute start-2.5 top-2.5 rounded-full px-2 py-0.5 text-[12px] font-semibold backdrop-blur-md", ten ? "bg-black/55 text-white" : "bg-amlak-gold text-[#1d1700]")}>{ten ? t("Rented", "مؤجر") : t("Vacant", "شاغر")}</span>
              </Photo>
              <div className="p-3">
                <div className="truncate text-[15px] font-semibold">{p.building}</div>
                <div className="truncate text-[13px] text-muted">{p.community}</div>
                <div className="mt-1 text-[15px] font-bold tabular">{money(p.value, { compact: true })}</div>
              </div>
            </button>
          );
        })}
      </HScroll>
      <ShareEntry variant="owner" />
      <Community />
      <div className="h-6" />
    </Screen>
  );
}

/* --------------------------------- Investor -------------------------------- */

function InvestorHome() {
  const t = useT();
  const money = useMoney();
  const me = usePersona();
  const role = useRole();
  const holdings = useHoldings(me.id);
  const wallet = useOS((s) => s.wallets[me.id] ?? 0);
  const tokens = useOS((s) => s.tokens.filter((x) => x.status === "Offer open"));
  const properties = useOS((s) => s.properties);
  const cases = useMyCases().filter((c) => c.status === "active");
  const value = sum(holdings, (h) => h.value);
  const gain = sum(holdings, (h) => h.gain);
  const series = [0.9, 0.91, 0.915, 0.93, 0.94, 0.945, 0.955, 0.962, 0.97, 0.978, 0.99, 1].map((k) => Math.round(value * k));
  const lang = useLang();
  const months = lang === "ar" ? ["ديس", "ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف"] : ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const income = Math.round(value * 0.058 / 12);
  return (
    <Screen large={false} bar={false}>
      <div style={{ paddingTop: "var(--status-h)" }} />
      <Header />
      <StoriesRow />
      <div className="relative mx-5 mt-4 overflow-hidden rounded-[22px] p-5 text-white" style={{ background: "radial-gradient(120% 90% at 100% 0%, rgb(223 196 43 / 0.22), transparent 50%), linear-gradient(160deg,#08332c,#03201c 60%,#021512)" }}>
        <div className="text-[13px] text-white/65">{t("Portfolio", "المحفظة")}</div>
        <div className="mt-0.5 text-[34px] font-bold tracking-[-0.03em] tabular"><CountUp value={value} format={(n) => money(n, { decimals: true })} /></div>
        <div className="flex items-center gap-2 text-[14px]">
          <span className={cn("inline-flex items-center gap-0.5 font-semibold tabular", gain >= 0 ? "text-[#7be3ad]" : "text-[#ff8a8e]")}><Icon name={gain >= 0 ? "arrow-up-right" : "arrow-down-right"} className="size-4" />{money(gain, { sign: true, decimals: true })}</span>
          <span className="text-white/55">{t("all time", "منذ البداية")}</span>
        </div>
        <div className="-mx-1 mt-3"><LineChart data={series} labels={months} height={100} color="#dfc42b" format={(n) => money(n)} className="[&_.text-subtle]:text-white/50" /></div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => go("c.wallet", undefined, { add: "1" })} className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] bg-white/10 text-[15px] font-semibold backdrop-blur-md"><Icon name="plus" className="size-5" />{t("Add money", "إضافة أموال")}</button>
          <button type="button" onClick={() => go("c.invest")} className="inline-flex h-11 items-center justify-center gap-2 rounded-[12px] bg-amlak-gold text-[15px] font-semibold text-[#1d1700]"><Icon name="trending-up" className="size-5" />{t("Invest", "استثمر")}</button>
        </div>
      </div>
      <div className="mx-5 mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-[18px] bg-surface p-4 edge"><div className="text-[13px] text-muted">{t("Cash", "النقد")}</div><div className="mt-1 text-[19px] font-bold tabular">{money(wallet)}</div></div>
        <div className="rounded-[18px] bg-surface p-4 edge"><div className="text-[13px] text-muted">{t("Rent this month", "إيجار هذا الشهر")}</div><div className="mt-1 text-[19px] font-bold text-brand-ink tabular">{money(income, { sign: true })}</div></div>
      </div>
      <NeedsYou />
      <AiBrief />
      {cases.length > 0 && role.key === "overseas" && (
        <>
          <SectionHead title={t("In progress", "قيد التنفيذ")} />
          <div className="space-y-2.5 px-5">{cases.slice(0, 2).map((c) => <DealCard key={c.id} c={c} />)}</div>
        </>
      )}
      <SectionHead title={t("Holdings", "الاستثمارات")} action={t("See all", "عرض الكل")} onAction={() => go(role.nav.some((n) => n.id === "c.portfolio") ? "c.portfolio" : "c.invest")} />
      <div className="mx-5 overflow-hidden rounded-[18px] bg-surface edge">
        {holdings.slice(0, 4).map((h) => (
          <button key={h.assetId} type="button" onClick={() => go(h.token ? "c.asset" : "c.fund", h.assetId)} className="flex w-full items-center gap-3 border-b border-[var(--border)] px-4 py-3 text-start last:border-0 active:bg-surface-3">
            {h.property ? <Photo k={h.property.images[0]} className="size-11 shrink-0 rounded-[10px]" w={160} /> : <span className="grid size-11 place-items-center rounded-[10px] bg-gold-soft text-gold-ink"><Icon name="chart-pie" className="size-5" /></span>}
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{h.name}</span><span className="block text-[13px] text-muted tabular">{num(h.units)} {h.token ? t("shares", "رمز") : t("units", "وحدة")}</span></span>
            <span className="text-end"><span className="block text-[15px] font-semibold tabular">{money(h.value)}</span><span className={cn("block text-[13px] tabular", h.gain >= 0 ? "text-brand-ink" : "text-danger")}>{h.cost ? `${h.gain >= 0 ? "+" : ""}${((h.gain / h.cost) * 100).toFixed(1)}%` : ""}</span></span>
          </button>
        ))}
      </div>
      <SectionHead title={t("Open now", "متاح الآن")} action={t("Marketplace", "السوق")} onAction={() => go("c.invest")} />
      <HScroll>
        {tokens.map((tk) => {
          const p = properties.find((x) => x.id === tk.propertyId)!;
          const funded = tk.sold / tk.supply;
          return (
            <button key={tk.id} type="button" onClick={() => go("c.asset", tk.id)} className="w-[250px] shrink-0 overflow-hidden rounded-[18px] bg-surface text-start edge">
              <Photo k={p.images[0]} className="aspect-[16/10]" w={500}><span className="absolute start-2.5 top-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[12px] font-semibold text-white backdrop-blur-md">{(tk.netYield).toFixed(1)}% {t("net yield", "صافي العائد")}</span></Photo>
              <div className="p-3">
                <div className="truncate text-[15px] font-semibold">{p.building}</div>
                <div className="truncate text-[13px] text-muted">{p.community}</div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-3"><motion.div initial={{ width: 0 }} animate={{ width: `${funded * 100}%` }} transition={{ duration: 0.9 }} className="h-full rounded-full bg-amlak-gold" /></div>
                <div className="mt-1.5 flex justify-between text-[12px] text-muted tabular"><span>{Math.round(funded * 100)}% {t("funded", "ممول")}</span><span>{num(tk.investors)} {t("investors", "مستثمر")}</span></div>
              </div>
            </button>
          );
        })}
      </HScroll>
      {!learnedShare() && <div className="mt-5 px-5"><LearnRow /></div>}
      <Community />
      <div className="h-6" />
    </Screen>
  );
}
