/* /test/: where an invited tester starts. They choose the view they will test (or arrive with it in an invite link),
   give their name and organisation, agree to take part, and go straight to that view with their first task. */

import * as React from "react";
import { motion } from "motion/react";
import { GROUPS, ROLES, roleByKey } from "@/os/roles";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { admit, destinationFor, getTester, pendingInvite } from "./core";
import { scenarioFor } from "./tasks";

const FEATURED: { role: string; title: string; sub: string; icon: string }[] = [
  { role: "investor", title: "Amlak app", sub: "Find, rent, buy, finance and invest as a customer", icon: "smartphone" },
  { role: "agent", title: "Property consultant", sub: "Leads, viewings, listings and deals", icon: "user-round" },
  { role: "agency", title: "Brokerage manager", sub: "Your team, its listings and performance", icon: "building-2" },
  { role: "bank", title: "Bank", sub: "Applications, offers and your lending book", icon: "landmark" },
  { role: "developer", title: "Developer", sub: "Projects, sales, brokers and funding", icon: "hard-hat" },
  { role: "osadmin", title: "Amlak operations", sub: "The admin panel: approvals, ventures, rules", icon: "shield-check" },
  { role: "dld", title: "Regulator", sub: "The supervisory view of the platform", icon: "scale" },
];

export function TestStart() {
  const inv = React.useMemo(() => pendingInvite(), []);
  const prev = React.useMemo(() => getTester(), []);
  const [role, setRole] = React.useState<string>(inv?.r ?? "");
  const [more, setMore] = React.useState(false);
  const [name, setName] = React.useState(inv?.n ?? prev?.name ?? "");
  const [org, setOrg] = React.useState(inv?.o ?? prev?.org ?? "");
  const [agree, setAgree] = React.useState(false);
  const r = role ? roleByKey(role) : null;
  const ready = !!r && name.trim().length > 1 && agree;
  const go = () => {
    if (!r) return;
    admit({ name: name.trim(), org: org.trim(), role: r.key, email: inv?.e, via: inv ? "invite" : "self", round: inv?.c });
    location.href = destinationFor(r.key, r.group);
  };

  return (
    <div className="dark relative min-h-dvh overflow-hidden bg-[#03110d] text-white">
      <Backdrop />
      <div className="relative mx-auto w-full max-w-[980px] px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
        <header className="flex items-center gap-3">
          <AmlakTile size={40} className="rounded-[10px]" />
          <div className="leading-tight"><div className="text-[18px] font-bold tracking-[-0.02em]">Amlak OS</div><div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#ead567]/85">Product test</div></div>
          <span className="ms-auto hidden sm:inline-flex"><PoweredByDao height={24} /></span>
        </header>

        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mt-10 max-w-[640px] text-balance text-[clamp(30px,5vw,48px)] font-bold leading-[1.05] tracking-[-0.03em]">Help us shape Amlak OS</motion.h1>
        <p className="mt-3 max-w-[600px] text-pretty text-[16px] leading-relaxed text-white/70">Choose the view closest to your work, try a few short tasks, and tell us what is unclear. It takes about fifteen minutes. Every figure you will see is sample data.</p>

        <section aria-labelledby="t-s1" className="mt-9">
          <h2 id="t-s1" className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em] text-white/55"><span className="grid size-6 place-items-center rounded-full bg-white/10 text-[12px] text-white">1</span>The view you will test</h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED.map((f) => (
              <button key={f.role} type="button" onClick={() => setRole(f.role)} aria-pressed={role === f.role}
                className={cn("group flex items-start gap-3 rounded-2xl border p-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#DFC42B]", role === f.role ? "border-[#DFC42B] bg-[#DFC42B]/10" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]")}>
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", role === f.role ? "bg-[#DFC42B] text-[#0a2617]" : "bg-white/10 text-white")}><Icon name={f.icon} className="size-5" /></span>
                <span><span className="block text-[15px] font-semibold">{f.title}</span><span className="mt-0.5 block text-[13px] leading-snug text-white/60">{f.sub}</span></span>
              </button>
            ))}
            <button type="button" onClick={() => setMore((m) => !m)} className="flex items-center gap-3 rounded-2xl border border-dashed border-white/15 p-4 text-left text-white/70 hover:bg-white/[0.05]">
              <span className="grid size-10 place-items-center rounded-xl bg-white/[0.06]"><Icon name={more ? "chevron-up" : "plus"} className="size-5" /></span>
              <span className="text-[14px] font-semibold">{more ? "Fewer views" : "Every other view"}<span className="block text-[12.5px] font-normal text-white/50">Valuers, trustees, property managers, takaful, escrow, issuers, telcos and more</span></span>
            </button>
          </div>
          {more && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {GROUPS.filter((g) => g.key !== "customers").map((g) => (
                <div key={g.key} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="px-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-white/50">{g.title}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ROLES.filter((x) => x.group === g.key && !(x as { hidden?: boolean }).hidden).map((x) => (
                      <button key={x.key} type="button" onClick={() => setRole(x.key)} aria-pressed={role === x.key} className={cn("rounded-full px-3 py-1.5 text-[13px] font-medium", role === x.key ? "bg-[#DFC42B] text-[#0a2617]" : "bg-white/[0.07] text-white/85 hover:bg-white/[0.14]")}>{x.label}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="t-s2" className="mt-9 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div>
            <h2 id="t-s2" className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em] text-white/55"><span className="grid size-6 place-items-center rounded-full bg-white/10 text-[12px] text-white">2</span>About you</h2>
            <div className="mt-3 space-y-3">
              <label className="block text-[13px] font-semibold text-white/75">Your name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="mt-1.5 h-12 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-[16px] text-white outline-none focus:border-[#DFC42B]" /></label>
              <label className="block text-[13px] font-semibold text-white/75">Organisation<input value={org} onChange={(e) => setOrg(e.target.value)} autoComplete="organization" className="mt-1.5 h-12 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-[16px] text-white outline-none focus:border-[#DFC42B]" /></label>
            </div>
          </div>
          <div>
            <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em] text-white/55"><span className="grid size-6 place-items-center rounded-full bg-white/10 text-[12px] text-white">3</span>What happens next</h2>
            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-[14px] leading-relaxed text-white/75">
              {r ? <>You will open the <b className="text-white">{r.label}</b> view with <b className="text-white">{scenarioFor(r.key).tasks.length} short tasks</b>. A card in the corner shows each task; after each one you rate how easy it was, and you can comment on any screen.</> : "Choose a view to see your tasks."}
              <div className="mt-3 border-t border-white/10 pt-3 text-[13px] text-white/60">We record the screens you open, where you tap, task times, your ratings and comments. We never record what you type into fields. Only the Amlak OS product team sees your name and organisation.</div>
              <details className="mt-2 text-[12.5px] text-white/60"><summary className="cursor-pointer font-semibold text-white/75">اقرأ بالعربية</summary><p dir="rtl" lang="ar" className="mt-1.5 leading-relaxed">نسجل أثناء الاختبار الشاشات التي تفتحها، وأماكن النقر، والوقت الذي تستغرقه كل مهمة، وتقييماتك وتعليقاتك. لا نسجل أبداً ما تكتبه في الحقول، وكل الأرقام في المنتج بيانات تجريبية. يطّلع فريق منتج أملاك أو إس وحده على اسمك وجهتك، ويمكنك التوقف في أي وقت من بطاقة الاختبار. بالضغط على الموافقة فإنك توافق على المشاركة وفق هذه الشروط.</p></details>
              <label className="mt-3 flex items-start gap-2.5 text-[14px] text-white"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-5 accent-[#DFC42B]" />I agree to take part on these terms.</label>
            </div>
          </div>
        </section>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" disabled={!ready} onClick={go} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#DFC42B] px-6 text-[16px] font-semibold text-[#0a2617] shadow-[0_12px_30px_-12px_rgb(223_196_43/0.8)] transition-colors hover:bg-[#ead567] disabled:opacity-40">Start the test<Icon name="arrow-right" className="size-5" /></button>
          {!ready && <span className="text-[13px] text-white/50">{!r ? "Choose a view." : name.trim().length < 2 ? "Add your name." : "Tick the box to agree."}</span>}
        </div>
      </div>
    </div>
  );
}

/** A slow, low-contrast field of light behind the page; still for anyone who prefers less motion. */
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[radial-gradient(1200px_600px_at_80%_-10%,rgb(12_101_58/0.55),transparent_60%),radial-gradient(900px_500px_at_-10%_110%,rgb(223_196_43/0.12),transparent_60%)]" />
      <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_50%_20%,#000_20%,transparent_70%)]" />
      <motion.div className="absolute -right-40 top-20 size-[520px] rounded-full bg-[#0C653A]/30 blur-3xl motion-reduce:hidden" animate={{ x: [0, -40, 0], y: [0, 30, 0] }} transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }} />
    </div>
  );
}
