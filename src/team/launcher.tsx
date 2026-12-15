import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { REELS } from "@/os/social";
import { go, useRoute } from "@/lib/router";
import { cn } from "@/lib/utils";
import { sound } from "@/lib/sound";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { clipPoster } from "@/ui/video";
import { CLIPS } from "@/os/videos";
import type { ScreenProps } from "@/screens/shared";
import { DataTable, ModuleHeader, Panel, Pairs, Tabs, aedK, useTab } from "./ui";
import { JOURNEY, PACKS, PLANS, SPACES, readSpace, spaceById, writeSpace, type Facts, type Outcome, type Space, type StreamStatus } from "./spaces";

/* ---------------------------------------------------------------- Launcher ---------------------------------------------------------------- */

/** Live counts shown under each business tile. */
function useTileStats(): Record<string, string> {
  const approvals = useOS((s) => s.approvals.filter((a) => a.status === "pending").length);
  const kyc = useOS((s) => s.kyc.filter((k) => k.status === "submitted" || k.status === "review").length);
  const live = useOS((s) => s.listings.filter((l) => l.status === "live").length);
  const offers = useOS((s) => s.tokens.filter((t) => t.status === "Offer open").length);
  const tokens = useOS((s) => s.tokens.length);
  const funds = useOS((s) => s.funds.length);
  const finance = useOS((s) => s.cases.filter((c) => c.status === "active" && c.finance).length);
  const members = useOS((s) => s.accounts.length + 12_640);
  return {
    os: `${members.toLocaleString("en-US")} verified customers, ${kyc} checks waiting`, group: `${approvals} approvals waiting`, portal: `${live} live listings`, share: `${offers} open offers of ${tokens} properties`, funds: `${funds} vaults`,
    finance: `${finance} requests with partner banks`, capital: "Quoting both sides on every listed property", control: `${Object.keys(PACKS).length} rule packs`,
  };
}

export function Launcher() {
  const me = usePersona();
  const stats = useTileStats();
  const [q, setQ] = React.useState("");
  const open = (s: Space) => { writeSpace(s.id); sound("tap"); go(s.nav[1]?.id ?? "o.home"); };
  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const list = SPACES.filter((s) => !q || `${s.name} ${s.blurb}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="mx-auto max-w-[1180px] pb-10">
      <div className="flex flex-wrap items-end gap-4">
        <div className="me-auto">
          <div className="text-[13px] font-semibold uppercase tracking-[0.14em] text-brand-ink">Amlak OS</div>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-tight tracking-[-0.035em] md:text-[38px]">{hello}, {me.name.split(" ")[0]}</h1>
          <p className="mt-1.5 text-[15px] text-muted">Six ventures on one operating system. Choose one to open its console.</p>
        </div>
        <label className="relative w-full sm:w-[300px]">
          <Icon name="search" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a venture" aria-label="Find a venture" className="h-11 w-full rounded-full border border-[var(--border)] bg-surface ps-10 pe-4 text-[14.5px] outline-none transition-shadow focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand)_25%,transparent)]" />
        </label>
      </div>
      {(["Ventures", "Group"] as const).map((g) => {
        const items = list.filter((s) => s.group === g);
        if (!items.length) return null;
        return (
          <section key={g} className="mt-9">
            <h2 className="mb-4 text-[13px] font-semibold text-muted">{g}</h2>
            <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3", g === "Ventures" ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
              {items.map((s, i) => (
                <motion.button key={s.id} type="button" onClick={() => open(s)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i, duration: 0.35, ease: [0.2, 0, 0, 1] }}
                  whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }}
                  className="group relative flex min-h-[168px] flex-col items-start overflow-hidden rounded-[22px] border border-[var(--border)] bg-surface p-4 text-start shadow-1 transition-shadow hover:shadow-2 focus-visible:outline-2 focus-visible:outline-[var(--ring)]">
                  <span aria-hidden className="pointer-events-none absolute -end-10 -top-10 size-36 rounded-full opacity-[0.16] blur-2xl transition-opacity duration-300 group-hover:opacity-30" style={{ background: s.tint[0] }} />
                  <span className="grid size-[58px] place-items-center rounded-[17px] text-white shadow-[0_10px_24px_-10px_rgb(0_0_0/0.5),inset_0_1px_0_rgb(255_255_255/0.25)]" style={{ background: `linear-gradient(145deg, ${s.tint[0]}, ${s.tint[1]})` }}>
                    <Icon name={s.icon} className="size-[28px]" />
                  </span>
                  <span className="mt-4 text-[16px] font-semibold tracking-[-0.015em]">{s.name}</span>
                  <span className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-muted">{s.blurb}</span>
                  <span className="mt-auto flex items-center gap-1.5 pt-3 text-[12px] font-medium text-brand-ink"><span className="size-1.5 rounded-full bg-[#30d158]" />{stats[s.id]}</span>
                </motion.button>
              ))}
            </div>
          </section>
        );
      })}
      {!list.length && <div className="mt-16 text-center text-muted">No venture matches “{q}”.</div>}
    </div>
  );
}

/* ------------------------------------------------------------- Business overview ------------------------------------------------------------- */

const STATUS: Record<StreamStatus, [string, string]> = {
  live: ["Earning", "bg-success-soft text-success"],
  waived: ["Given up for growth", "bg-[color-mix(in_oklab,var(--amlak-gold)_18%,transparent)] text-[#8a7414] dark:text-amlak-gold"],
  later: ["Later", "bg-surface-3 text-muted"],
};

function Streams({ space }: { space: Space }) {
  if (!space.streams.length) return null;
  const total = space.streams.reduce((a, s) => a + s.year, 0);
  return (
    <Panel title="Revenue streams" action={<span className="text-[12px] text-muted">Sample figures for the demo · Base scenario</span>} pad={false}>
      <div className="divide-y divide-[var(--border)]">
        {space.streams.map((s) => (
          <div key={s.name} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 md:grid-cols-[1.3fr_1.2fr_auto_auto_auto]">
            <div className="min-w-0"><div className="truncate text-[14px] font-semibold">{s.name}</div>{s.note && <div className="truncate text-[12px] text-muted">{s.note}</div>}</div>
            <div className="hidden text-[13px] text-muted md:block">{s.basis}</div>
            <span className={cn("justify-self-end rounded-full px-2.5 py-1 text-[11.5px] font-semibold", STATUS[s.status][1])}>{STATUS[s.status][0]}</span>
            <div className="hidden w-[110px] text-end text-[13px] tabular md:block">{s.mtd ? aedK(s.mtd) : "None"}<div className="text-[11px] text-subtle">this month</div></div>
            <div className="hidden w-[110px] text-end text-[13px] font-semibold tabular md:block">{s.year ? aedK(s.year) : "None"}<div className="text-[11px] font-normal text-subtle">year, Base</div></div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-[var(--border)] px-5 py-3 text-[13px]"><span className="text-muted">Year one, Base</span><span className="font-semibold tabular">{aedK(total)}</span></div>
    </Panel>
  );
}

export function SpaceHome(_: ScreenProps) {
  const route = useRoute();
  const space = spaceById(route.screen.slice(2)) ?? SPACES[0];
  React.useEffect(() => writeSpace(space.id), [space.id]);
  if (space.id === "group") return <GroupRevenue />;
  const plan = PLANS[space.id];
  const live = space.streams.filter((s) => s.status === "live");
  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[24px] p-6 text-white shadow-2 md:p-8" style={{ background: `linear-gradient(135deg, ${space.tint[0]}, ${space.tint[1]})` }}>
        <span aria-hidden className="pointer-events-none absolute -end-16 -top-24 size-72 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-wrap items-start gap-4">
          <span className="grid size-14 place-items-center rounded-[16px] bg-white/15 shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] backdrop-blur"><Icon name={space.icon} className="size-7" /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold"><span className="rounded-full bg-white/15 px-2.5 py-1">{plan?.gate}</span><span className="rounded-full bg-white/15 px-2.5 py-1">Board pack v1.7</span></div>
            <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-[-0.025em] md:text-[34px]">{space.name}</h1>
            <p className="mt-1 max-w-[640px] text-[15px] leading-relaxed text-white/80">{space.blurb}</p>
            {plan && <p className="mt-2 text-[13px] text-white/65">Serves {plan.serves.toLowerCase()}</p>}
          </div>
          <button type="button" onClick={() => go("o.launch")} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-[13px] font-semibold backdrop-blur hover:bg-white/25"><Icon name="layout-grid" className="size-4" />All ventures</button>
        </div>
        {plan && (
          <ol className="relative mt-6 grid grid-cols-5 gap-1.5" aria-label="Customer journey">
            {JOURNEY.map((j, i) => (
              <li key={j} className={cn("rounded-[12px] px-3 py-2.5 text-[12.5px] font-semibold", plan.journey.includes(i) ? "bg-white text-[#062818]" : "bg-white/10 text-white/60")}>
                <span className="block text-[11px] font-medium opacity-70">Step {i + 1}</span>{j}
              </li>
            ))}
          </ol>
        )}
      </section>

      {plan && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {([["Activities", plan.activities, "list-checks"], ["Depends on", plan.depends, "link"], ["Outcomes", plan.outcomes, "target"], [`${plan.gate} test`, plan.gateTest, "flag"]] as const).map(([t, list, ic]) => (
            <Panel key={t} title={<span className="flex items-center gap-2"><Icon name={ic} className="size-4 text-brand-ink" />{t}</span>}>
              <ul className="space-y-2">{list.map((x) => <li key={x} className="flex items-start gap-2 text-[13.5px]"><span className="mt-[7px] size-1.5 shrink-0 rounded-full" style={{ background: space.tint[0] }} />{x}</li>)}</ul>
            </Panel>
          ))}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        {space.streams.length ? <Streams space={space} /> : <Panel title="Revenue">This venture earns through the others.</Panel>}
        <div className="space-y-5">
          {plan && (
            <Panel title="Licences and partners" pad={false}>
              <div className="divide-y divide-[var(--border)] text-[13.5px]">
                <div className="px-5 py-3.5"><div className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Own licences</div>{plan.own.map((x) => <div key={x} className="flex gap-2 py-0.5"><Icon name="badge-check" className="mt-0.5 size-4 text-brand-ink" />{x}</div>)}</div>
                <div className="px-5 py-3.5"><div className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Through licensed partners</div>{plan.partners.map((x) => <div key={x} className="flex gap-2 py-0.5"><Icon name="handshake" className="mt-0.5 size-4 text-muted" />{x}</div>)}</div>
                <div className="px-5 py-3.5"><div className="mb-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Connects to</div>{plan.connects}</div>
              </div>
            </Panel>
          )}
          <Panel title="Open" pad={false}>
            <div className="divide-y divide-[var(--border)]">
              {space.nav.slice(2).map((n) => (
                <button key={n.id} type="button" onClick={() => go(n.id)} className="flex w-full items-center gap-3 px-5 py-3 text-start transition-colors hover:bg-surface-2">
                  <Icon name={n.icon} className="size-5 text-brand-ink" /><span className="flex-1 text-[14px] font-medium">{n.label}</span><Icon name="chevron-right" className="size-4 text-subtle rtl:rotate-180" />
                </button>
              ))}
            </div>
          </Panel>
        </div>
      </div>
      {!!live.length && <p className="text-[12px] text-subtle">Revenue figures are sample figures for the demo, Base scenario. Venture structure, gates and licence routes follow Amlak's Board pack (v1.7, 27 Nov 2026).</p>}
    </div>
  );
}

function GroupRevenue() {
  const rows = SPACES.filter((s) => s.streams.length);
  const max = Math.max(...rows.map((s) => s.streams.reduce((a, x) => a + x.year, 0)), 1);
  const total = rows.reduce((a, s) => a + s.streams.reduce((b, x) => b + x.year, 0), 0);
  const mtd = rows.reduce((a, s) => a + s.streams.reduce((b, x) => b + x.mtd, 0), 0);
  const waived = rows.flatMap((s) => s.streams.filter((x) => x.status === "waived"));
  return (
    <>
      <ModuleHeader icon="chart-column" title="Revenue by venture" sub="Sample figures for the demo, Base scenario. Each venture shows what it earns now, what it gives up for growth and what comes later."
        kpis={[["This month", aedK(mtd), "All ventures"], ["Year one, Base", aedK(total)], ["Earning streams", String(rows.flatMap((s) => s.streams).filter((x) => x.status === "live").length)], ["Given up for growth", String(waived.length), "Free for launch partners"]]} />
      <Panel title="By venture" pad={false}>
        <div className="divide-y divide-[var(--border)]">
          {rows.map((s) => {
            const y = s.streams.reduce((a, x) => a + x.year, 0);
            return (
              <button key={s.id} type="button" onClick={() => { writeSpace(s.id); go(`s.${s.id}`); }} className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-4 text-start transition-colors hover:bg-surface-2">
                <span className="grid size-10 place-items-center rounded-[12px] text-white" style={{ background: `linear-gradient(145deg, ${s.tint[0]}, ${s.tint[1]})` }}><Icon name={s.icon} className="size-5" /></span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-[14px] font-semibold">{s.name}<span className="text-[12px] font-normal text-muted">{s.streams.filter((x) => x.status === "live").length} earning · {s.streams.filter((x) => x.status !== "live").length} later or waived</span></span>
                  <span className="mt-2 block h-2 overflow-hidden rounded-full bg-surface-3"><motion.span initial={{ width: 0 }} animate={{ width: `${(y / max) * 100}%` }} transition={{ duration: 0.8, ease: [0.2, 0, 0, 1] }} className="block h-full rounded-full" style={{ background: `linear-gradient(90deg, ${s.tint[0]}, ${s.tint[1]})` }} /></span>
                </span>
                <span className="text-end text-[14px] font-semibold tabular">{aedK(y)}</span>
              </button>
            );
          })}
        </div>
      </Panel>
    </>
  );
}

/* ------------------------------------------------------------- Rules and limits -------------------------------------------------------------- */

const OUT: Record<Outcome, { label: string; icon: string; cls: string }> = {
  pass: { label: "Pass", icon: "circle-check", cls: "text-success" },
  fail: { label: "Fail", icon: "circle-x", cls: "text-danger" },
  review: { label: "Review", icon: "circle-alert", cls: "text-[#b7791f] dark:text-amlak-gold" },
  skip: { label: "Off", icon: "circle-dashed", cls: "text-muted" },
};

const RULES_KEY = "amlak-team.rules";
type RuleState = { off: string[]; limits: Record<string, number> };
const readRules = (): RuleState => { try { return { off: [], limits: {}, ...JSON.parse(localStorage.getItem(RULES_KEY) ?? "{}") }; } catch { return { off: [], limits: {} }; } };

/** Rules in the Fasset Infinity pattern: a decision test with scenarios, policy packs that can be switched, and limits. */
export function RulesScreen(_: ScreenProps) {
  const space = spaceById(readSpace()) ?? SPACES[0];
  const keys = space.packs.length ? space.packs : Object.keys(PACKS);
  const [packKey, setPackKey] = React.useState(keys[0]);
  const [tab, setTab] = useTab<"test" | "packs" | "limits">("test");
  const [st, setSt] = React.useState<RuleState>(readRules);
  const [facts, setFacts] = React.useState<Facts | null>(null);
  const [preset, setPreset] = React.useState<string>("");
  const [running, setRunning] = React.useState(false);
  const me = usePersona();
  const log = useOS((s) => s.log);
  const pack = PACKS[packKey] ?? PACKS[keys[0]];
  const save = (n: RuleState) => { setSt(n); try { localStorage.setItem(RULES_KEY, JSON.stringify(n)); } catch { /* storage full */ } };
  const limits = Object.fromEntries(pack.limits.map((l) => [l.key, st.limits[`${pack.key}.${l.key}`] ?? l.value]));
  const results = facts ? pack.rules.map((r) => (st.off.includes(`${pack.key}.${r.id}`) ? { r, o: "skip" as Outcome, d: "Switched off in the policy pack" } : (() => { const [o, d] = r.test(facts, limits); return { r, o: o as Outcome, d }; })())) : [];
  const worst: Outcome = !results.length ? "skip" : results.some((x) => x.o === "fail") ? "fail" : results.some((x) => x.o === "review") ? "review" : "pass";
  const run = (k: string) => {
    const p = pack.presets.find((x) => x.key === k);
    if (!p) return;
    setPreset(k); setRunning(true); setFacts(null);
    window.setTimeout(() => { setFacts(p.facts); setRunning(false); sound("success"); }, 420);
  };
  React.useEffect(() => { setFacts(null); setPreset(""); }, [packKey]);
  return (
    <>
      <ModuleHeader icon="shield-check" title={space.id === "control" ? "All rules and limits" : `${space.short} rules and limits`} sub="Test a decision, switch rules in a policy pack and set the limits. Changes are logged with who and when."
        actions={keys.length > 1 ? <select value={packKey} onChange={(e) => setPackKey(e.target.value)} aria-label="Policy pack" className="h-9 rounded-full border border-[var(--border)] bg-surface px-3 text-[13px] font-semibold">{keys.map((k) => <option key={k} value={k}>{PACKS[k].name}</option>)}</select> : undefined} />
      <Tabs value={tab} onChange={setTab} tabs={[["test", "Decision test"], ["packs", "Policy pack", pack.rules.length], ["limits", "Limits", pack.limits.length]]} />

      {tab === "test" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
          <div className="space-y-5">
            <Panel title="Scenarios">
              <div className="grid gap-2">
                {pack.presets.map((p) => (
                  <button key={p.key} type="button" onClick={() => run(p.key)} className={cn("flex items-center gap-3 rounded-[14px] border px-3.5 py-3 text-start transition-colors", preset === p.key ? "border-brand bg-[color-mix(in_oklab,var(--brand)_8%,transparent)]" : "border-[var(--border)] hover:bg-surface-2")}>
                    <Icon name="play" className="size-4 text-brand-ink" />
                    <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{p.label}</span><span className="block truncate text-[12.5px] text-muted">{p.sub}</span></span>
                  </button>
                ))}
              </div>
            </Panel>
            <Panel title="Decision pipeline">
              <div className="flex flex-wrap items-center gap-1.5">
                {pack.rules.map((r, i) => {
                  const x = results[i];
                  const o = x?.o;
                  return (
                    <React.Fragment key={r.id}>
                      <motion.span initial={false} animate={{ scale: o ? [0.9, 1] : 1 }} className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium", o ? "border-transparent bg-surface-2" : "border-[var(--border)] text-muted")}>
                        {o ? <Icon name={OUT[o].icon} className={cn("size-3.5", OUT[o].cls)} /> : <span className="size-1.5 rounded-full bg-gray-7" />}{r.name}
                      </motion.span>
                      {i < pack.rules.length - 1 && <Icon name="chevron-right" className="size-3 text-subtle rtl:rotate-180" />}
                    </React.Fragment>
                  );
                })}
              </div>
            </Panel>
          </div>
          <Panel title="Decision" action={facts ? <span className="text-[12px] text-muted">Against {pack.rules.length} rules</span> : undefined}>
            {running ? (
              <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-11 animate-pulse rounded-[12px] bg-surface-3" />)}</div>
            ) : facts ? (
              <AnimatePresence mode="wait">
                <motion.div key={preset} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                  <div className={cn("mb-4 flex items-center gap-3 rounded-[16px] p-4", worst === "pass" ? "bg-success-soft" : worst === "fail" ? "bg-[color-mix(in_oklab,var(--danger)_12%,transparent)]" : "bg-[color-mix(in_oklab,var(--amlak-gold)_16%,transparent)]")}>
                    <Icon name={OUT[worst].icon} className={cn("size-7", OUT[worst].cls)} />
                    <div><div className="text-[17px] font-semibold">{worst === "pass" ? "Allowed" : worst === "fail" ? "Blocked" : "Sent for review"}</div><div className="text-[12.5px] text-muted">{worst === "pass" ? "Every rule passed." : worst === "fail" ? "At least one rule failed. The customer sees why and what to do." : "A person on the team decides. It appears in Approvals."}</div></div>
                  </div>
                  <ul className="space-y-1.5">
                    {results.map(({ r, o, d }, i) => (
                      <motion.li key={r.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-start gap-3 rounded-[12px] bg-surface-2 px-3.5 py-2.5">
                        <Icon name={OUT[o].icon} className={cn("mt-0.5 size-[18px] shrink-0", OUT[o].cls)} />
                        <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-semibold">{r.name}</span><span className="block text-[12.5px] text-muted">{d}</span></span>
                        <span className={cn("text-[12px] font-semibold", OUT[o].cls)}>{OUT[o].label}</span>
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="grid place-items-center py-14 text-center"><Icon name="shield-check" className="size-9 text-subtle" /><div className="mt-3 text-[15px] font-semibold">No decision yet</div><div className="mt-1 text-[13px] text-muted">Pick a scenario to run it through every rule.</div></div>
            )}
          </Panel>
        </div>
      )}

      {tab === "packs" && (
        <Panel title={pack.name} action={<span className="text-[12px] text-muted">{pack.sub}</span>} pad={false}>
          <div className="divide-y divide-[var(--border)]">
            {pack.rules.map((r) => {
              const id = `${pack.key}.${r.id}`;
              const on = !st.off.includes(id);
              return (
                <div key={r.id} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{r.name}</span><span className="block text-[12.5px] text-muted">{r.why}</span></span>
                  <button type="button" role="switch" aria-checked={on} aria-label={r.name} onClick={() => { save({ ...st, off: on ? [...st.off, id] : st.off.filter((x) => x !== id) }); log({ title: `${r.name} switched ${on ? "off" : "on"}`, detail: `${pack.name}, by ${me.name}`, tone: "warning", actors: ["compliance"], business: "os" }); toast(on ? `${r.name} is off` : `${r.name} is on`, { description: "Logged in the activity log." }); }}
                    className={cn("relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-200", on ? "bg-[#30d158]" : "bg-gray-6")}>
                    <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 36 }} className={cn("absolute top-[2px] size-[26px] rounded-full bg-white shadow", on ? "end-[2px]" : "start-[2px]")} />
                  </button>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      {tab === "limits" && (
        <Panel title="Limits" action={<span className="text-[12px] text-muted">Used by the decision test straight away</span>} pad={false}>
          <div className="divide-y divide-[var(--border)]">
            {pack.limits.map((l) => {
              const id = `${pack.key}.${l.key}`;
              const v = st.limits[id] ?? l.value;
              return (
                <div key={l.key} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <span className="min-w-0 flex-1 text-[14px] font-semibold">{l.label}</span>
                  <span className="flex items-center gap-2">
                    {l.unit === "AED" && <span className="text-[13px] text-muted">AED</span>}
                    <input type="number" inputMode="numeric" value={v} min={0} aria-label={l.label}
                      onChange={(e) => save({ ...st, limits: { ...st.limits, [id]: Number(e.target.value) } })}
                      onBlur={() => log({ title: `${l.label} set to ${v.toLocaleString("en-US")}${l.unit === "AED" ? " AED" : ` ${l.unit === "%" ? "%" : l.unit}`}`, detail: `${pack.name}, by ${me.name}`, tone: "info", actors: ["compliance"], business: "os" })}
                      className="h-10 w-[140px] rounded-[10px] border border-[var(--border-strong)] bg-surface px-3 text-end text-[14px] tabular outline-none focus:border-brand" />
                    {l.unit !== "AED" && <span className="w-12 text-[13px] text-muted">{l.unit === "%" ? "%" : l.unit}</span>}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="border-t border-[var(--border)] px-5 py-3"><button type="button" onClick={() => { save({ ...st, limits: Object.fromEntries(Object.entries(st.limits).filter(([k]) => !k.startsWith(`${pack.key}.`))) }); toast.success("Limits reset to the approved values"); }} className="text-[13px] font-semibold text-brand-ink">Reset to approved values</button></div>
        </Panel>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Membership --------------------------------------------------------------- */

const TIERS = [
  { name: "Member", from: 0, perks: "Saved searches, reels, community", count: 9_820, color: "#5f6b66" },
  { name: "Silver", from: 1_000, perks: "Priority viewings, 10% off moving with partners", count: 2_140, color: "#a8b0ad" },
  { name: "Gold", from: 5_000, perks: "Early access to Property Share offers, lounge at launches", count: 610, color: "#dfc42b" },
  { name: "Black", from: 20_000, perks: "Personal adviser, private launches, partner hotel nights", count: 74, color: "#111" },
];

const SEALS = [
  ["UAE resident", "UAE Pass and ICP", 11_420, "Banks, landlords, telcos"],
  ["Over 21", "UAE Pass", 12_380, "Every partner"],
  ["Bank account verified", "Open Finance consent", 6_910, "Property Share, landlords"],
  ["Salary above AED 25,000", "Payroll partner", 2_480, "Partner banks, landlords"],
  ["Owns a home in Dubai", "Dubai Land Department", 1_930, "Developers, Property Share"],
  ["Professional investor", "Amlak assessment", 412, "Funds, private offers"],
] as const;

const SHARES = [
  ["Grace Mensah", "UAE resident", "Kaizen AMS", "Accepted", 2],
  ["Omar Saleh", "Bank account verified", "Property Share", "Accepted", 9],
  ["James Whitfield", "Professional investor", "Amlak Income Fund", "Accepted", 34],
  ["Aisha Rahman", "Salary above AED 25,000", "Dubai Islamic Bank", "Accepted", 51],
  ["New member", "UAE resident", "QuickRent LLC", "Blocked: partner not approved", 70],
] as const;

export function MembershipAdmin(_: ScreenProps) {
  const [tab, setTab] = useTab<"cards" | "proofs" | "perks">("cards");
  const people = useOS((s) => s.people);
  return (
    <>
      <ModuleHeader icon="badge-check" title="Cards, proofs and perks" sub="Members verify once and reuse the proof with partners. Partners get an answer, never the document."
        kpis={[["Members", "12,644"], ["Proofs issued", "35,532"], ["Shared with partners this month", "4,812"], ["Perk partners", "18"]]} />
      <Tabs value={tab} onChange={setTab} tabs={[["cards", "Tiers and points"], ["proofs", "Proofs and sharing"], ["perks", "Perks"]]} />
      {tab === "cards" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <Panel title="Tiers">
            <div className="space-y-2.5">
              {TIERS.map((t) => (
                <div key={t.name} className="flex items-center gap-3 rounded-[14px] bg-surface-2 p-3">
                  <span className="grid h-10 w-16 place-items-center rounded-[8px] text-[11px] font-bold text-white shadow-1" style={{ background: `linear-gradient(135deg, ${t.color}, #0c653a)` }}>{t.name}</span>
                  <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-semibold">From {t.from.toLocaleString("en-US")} points</span><span className="block truncate text-[12px] text-muted">{t.perks}</span></span>
                  <span className="text-[13px] font-semibold tabular">{t.count.toLocaleString("en-US")}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="How members earn points">
            <Pairs rows={[["Finish verification", "250 points"], ["View ten listings", "50 points"], ["Book and attend a viewing", "100 points"], ["First Property Share purchase", "500 points"], ["Each AED 1,000 held for a year", "50 points"], ["A reel or guide others save", "10 points each, up to 200 a month"], ["Refer a friend who verifies", "300 points"]]} />
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted">Points unlock tiers and partner perks. They have no cash value and cannot be sold.</p>
          </Panel>
          <Panel title="Privileges by role" className="lg:col-span-2" pad={false}>
            <div className="grid divide-y divide-[var(--border)] md:grid-cols-4 md:divide-x md:divide-y-0">
              {[["handshake", "Brokers", "Verified badge on every listing, priority listing review, lead credits for reels people save"], ["hard-hat", "Developers", "Featured launch slots, a launch lounge for Gold members, buyer demand by community"], ["chart-pie", "Investors", "Early access to Property Share offers, lower resale fees at higher tiers"], ["landmark", "Funds and family offices", "Private offers, a named desk contact and quarterly reporting"]].map(([i, r, d]) => (
                <div key={r} className="p-5"><span className="grid size-9 place-items-center rounded-[11px] bg-[color-mix(in_oklab,var(--brand)_14%,transparent)] text-brand-ink"><Icon name={i} className="size-[18px]" /></span><div className="mt-3 text-[14px] font-semibold">{r}</div><div className="mt-1 text-[12.5px] leading-relaxed text-muted">{d}</div></div>
              ))}
            </div>
          </Panel>
        </div>
      )}
      {tab === "proofs" && (
        <div className="space-y-5">
          <DataTable head={["Proof", "Checked with", "Members holding it", "Accepted by"]} rows={SEALS.map(([n, src, c, by]) => [<span key={n} className="flex items-center gap-2 font-semibold"><SealMark />{n}</span>, src, c.toLocaleString("en-US"), by])} align={["l", "l", "r", "l"]} />
          <Panel title="Recent shares" pad={false}>
            <div className="divide-y divide-[var(--border)]">
              {SHARES.map(([who, seal, to, st, min]) => {
                const p = people.find((x) => x.name === who);
                return (
                  <div key={`${who}${to}`} className="flex items-center gap-3 px-5 py-3">
                    <Avatar person={p ?? { name: who }} size={32} />
                    <span className="min-w-0 flex-1 text-[13.5px]"><span className="font-semibold">{who}</span> shared <span className="font-semibold">{seal}</span> with {to}</span>
                    <span className={cn("rounded-full px-2.5 py-1 text-[11.5px] font-semibold", st === "Accepted" ? "bg-success-soft text-success" : "bg-[color-mix(in_oklab,var(--danger)_12%,transparent)] text-danger")}>{st}</span>
                    <span className="w-16 text-end text-[12px] text-muted">{min} min ago</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      )}
      {tab === "perks" && (
        <DataTable head={["Partner", "Perk", "Tier", "Claimed this month"]} align={["l", "l", "l", "r"]} rows={[
          ["e&", "Home internet installed on moving day, first month free", "Silver", "312"],
          ["Salama", "10% off home contents takaful", "Member", "188"],
          ["Emirates NBD", "Fee waiver on the first transfer abroad", "Silver", "96"],
          ["Jumeirah Group", "Two nights at partner hotels", "Black", "11"],
          ["Ellington", "Priority unit choice at launches", "Gold", "42"],
          ["Careem", "Ride credit to viewings", "Member", "640"],
        ]} />
      )}
    </>
  );
}

export function SealMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5 shrink-0", className)} aria-hidden>
      <path d="M12 1.8l2.2 1.6 2.7-.2 1 2.5 2.4 1.3-.4 2.7 1.4 2.3-1.4 2.3.4 2.7-2.4 1.3-1 2.5-2.7-.2L12 22.2l-2.2-1.6-2.7.2-1-2.5-2.4-1.3.4-2.7L2.7 12l1.4-2.3-.4-2.7 2.4-1.3 1-2.5 2.7.2z" fill="#dfc42b" />
      <path d="M8 12.2l2.6 2.6L16.2 9" fill="none" stroke="#062818" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* --------------------------------------------------------------- App directory ------------------------------------------------------------- */

const APPS: { name: string; by: string; kind: "Listed app" | "Built on Amlak OS"; cat: string; icon: string; color: string; status: "Live" | "In review" | "Foundation partner"; users: number }[] = [
  { name: "Kaizen Home Care", by: "Kaizen AMS", kind: "Built on Amlak OS", cat: "Maintenance", icon: "wrench", color: "#0c653a", status: "Live", users: 4_210 },
  { name: "e& Home Move", by: "e&", kind: "Listed app", cat: "Utilities", icon: "wifi", color: "#e00800", status: "Live", users: 3_880 },
  { name: "Ellington Launches", by: "Ellington", kind: "Built on Amlak OS", cat: "Developers", icon: "hard-hat", color: "#5c4a2e", status: "Foundation partner", users: 2_640 },
  { name: "haus & haus Pro", by: "haus & haus", kind: "Built on Amlak OS", cat: "Brokerage", icon: "handshake", color: "#111", status: "Foundation partner", users: 380 },
  { name: "Salama Cover", by: "Salama", kind: "Listed app", cat: "Takaful", icon: "shield", color: "#00529b", status: "Live", users: 1_960 },
  { name: "ValuStrat Value", by: "ValuStrat", kind: "Built on Amlak OS", cat: "Valuation", icon: "scale", color: "#2c3e50", status: "Live", users: 610 },
  { name: "Bayzat Salary Proof", by: "Bayzat", kind: "Listed app", cat: "Payroll", icon: "badge-check", color: "#5b3cc4", status: "Live", users: 2_230 },
  { name: "Holiday Homes Manager", by: "Frank Porter", kind: "Built on Amlak OS", cat: "Short stays", icon: "key", color: "#c2410c", status: "In review", users: 0 },
];

export function AppDirectory(_: ScreenProps) {
  const [apps, setApps] = React.useState(APPS);
  const [tab, setTab] = useTab<"all" | "review" | "foundation">("all");
  const list = apps.filter((a) => tab === "all" || (tab === "review" ? a.status === "In review" : a.status === "Foundation partner"));
  return (
    <>
      <ModuleHeader icon="layout-grid" title="App directory" sub="Partners either list their own app or build on Amlak OS. Every app is reviewed before members see it."
        kpis={[["Apps", String(apps.length)], ["Built on Amlak OS", String(apps.filter((a) => a.kind === "Built on Amlak OS").length)], ["Foundation partners", String(apps.filter((a) => a.status === "Foundation partner").length), "Ten places in year one"], ["In review", String(apps.filter((a) => a.status === "In review").length)]]} />
      <Tabs value={tab} onChange={setTab} tabs={[["all", "All apps", apps.length], ["review", "In review", apps.filter((a) => a.status === "In review").length], ["foundation", "Foundation partners"]]} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {list.map((a) => (
          <div key={a.name} className="flex flex-col rounded-[20px] border border-[var(--border)] bg-surface p-4 shadow-1">
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-[14px] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]" style={{ background: a.color }}><Icon name={a.icon} className="size-6" /></span>
              <span className="min-w-0"><span className="block truncate text-[14.5px] font-semibold">{a.name}</span><span className="block truncate text-[12px] text-muted">{a.by} · {a.cat}</span></span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 text-[11.5px] font-semibold">
              <span className="rounded-full bg-surface-2 px-2 py-0.5">{a.kind}</span>
              <span className={cn("rounded-full px-2 py-0.5", a.status === "Live" ? "bg-success-soft text-success" : a.status === "In review" ? "bg-[color-mix(in_oklab,var(--amlak-gold)_18%,transparent)] text-[#8a7414] dark:text-amlak-gold" : "bg-[color-mix(in_oklab,var(--brand)_14%,transparent)] text-brand-ink")}>{a.status}</span>
            </div>
            <div className="mt-3 text-[12.5px] text-muted">{a.users ? `${a.users.toLocaleString("en-US")} members use it` : "Not yet visible to members"}</div>
            {a.status === "In review" && (
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => { setApps(apps.map((x) => (x.name === a.name ? { ...x, status: "Live" } : x))); sound("success"); toast.success(`${a.name} approved`, { description: "Members can now find it in the app directory." }); }} className="h-9 flex-1 rounded-full bg-brand text-[13px] font-semibold text-brand-fg">Approve</button>
                <button type="button" onClick={() => toast(`${a.name} returned to ${a.by}`, { description: "With a note on what to change." })} className="h-9 flex-1 rounded-full bg-surface-3 text-[13px] font-semibold">Return</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- Reels and community ---------------------------------------------------------- */

export function SocialDesk(_: ScreenProps) {
  const posts = useOS((s) => s.posts);
  const people = useOS((s) => s.people);
  const [hidden, setHidden] = React.useState<string[]>([]);
  const [tab, setTab] = useTab<"reels" | "posts" | "creators">("reels");
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? id;
  const creators = Array.from(new Set([...REELS.map((r) => r.by), ...posts.map((p) => p.by)])).map((id) => ({ id, reels: REELS.filter((r) => r.by === id).length, posts: posts.filter((p) => p.by === id).length, likes: posts.filter((p) => p.by === id).reduce((a, p) => a + p.likes.length, 0) }));
  return (
    <>
      <ModuleHeader icon="clapperboard" title="Reels and community" sub="Listings tagged in reels and posts, the way shops tag products. Agents and developers earn points when people save and share."
        kpis={[["Reels live", String(REELS.length - hidden.filter((h) => h.startsWith("rl")).length)], ["Posts", String(posts.length)], ["Creators", String(creators.length)], ["Leads from reels this week", "86"]]} />
      <Tabs value={tab} onChange={setTab} tabs={[["reels", "Reels", REELS.length], ["posts", "Posts", posts.length], ["creators", "Creators"]]} />
      {tab === "reels" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {REELS.map((r) => {
            const off = hidden.includes(r.id);
            return (
              <div key={r.id} className={cn("overflow-hidden rounded-[18px] border border-[var(--border)] bg-surface shadow-1 transition-opacity", off && "opacity-50")}>
                <div className="relative aspect-[9/14] bg-black">
                  <img src={clipPoster(r.clip)} alt="" loading="lazy" className="size-full object-cover" />
                  <span className="absolute start-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur">{r.kind === "token" ? "Property Share" : r.kind === "rent" ? "Rent" : "Sale"}</span>
                  <span className="absolute inset-x-2 bottom-2 truncate text-[12.5px] font-semibold text-white drop-shadow">{r.title}</span>
                </div>
                <div className="p-3">
                  <div className="truncate text-[12.5px] text-muted">{name(r.by)} · footage by {CLIPS[r.clip].by}</div>
                  <button type="button" onClick={() => { setHidden(off ? hidden.filter((x) => x !== r.id) : [...hidden, r.id]); toast(off ? "Reel shown again" : "Reel hidden from feeds"); }} className="mt-2 h-8 w-full rounded-full bg-surface-3 text-[12.5px] font-semibold">{off ? "Show" : "Hide"}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {tab === "posts" && (
        <DataTable head={["Author", "Post", "Tag", "Likes", "Comments", ""]} align={["l", "l", "l", "r", "r", "r"]} rows={posts.map((p) => {
          const off = hidden.includes(p.id);
          return [<span key="a" className="flex items-center gap-2 font-semibold"><Avatar person={people.find((x) => x.id === p.by)} size={26} />{name(p.by)}</span>, <span key="t" className={cn("line-clamp-1 max-w-[420px]", off && "line-through opacity-60")}>{p.text}</span>, p.tag ?? "", p.likes.length, p.comments.length,
            <button key="h" type="button" onClick={() => setHidden(off ? hidden.filter((x) => x !== p.id) : [...hidden, p.id])} className="text-[12.5px] font-semibold text-brand-ink">{off ? "Show" : "Hide"}</button>];
        })} />
      )}
      {tab === "creators" && (
        <DataTable head={["Creator", "Reels", "Posts", "Likes", "Points this month"]} align={["l", "r", "r", "r", "r"]} rows={creators.map((c) => [<span key="n" className="flex items-center gap-2 font-semibold"><Avatar person={people.find((x) => x.id === c.id)} size={26} />{name(c.id)}</span>, c.reels, c.posts, c.likes, (c.reels * 120 + c.posts * 40 + c.likes * 10).toLocaleString("en-US")])} />
      )}
    </>
  );
}
