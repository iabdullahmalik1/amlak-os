/* Testing lab (admin panel): who tested what, how each task went, where people tapped, what they said, and the links
   that invite new testers. Reads every tester's events from the collection endpoint with the team key; without it,
   shows only the sessions recorded in this browser. */

import * as React from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { GROUPS, ROLES, roleByKey } from "@/os/roles";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Badge, Segmented } from "@/ui/kit";
import type { ScreenProps } from "@/screens/shared";
import { destinationFor, encodeInvite, fetchEvents, labUrl, type LabEvent } from "@/lab/core";
import { ALL_SCENARIOS } from "@/lab/tasks";
import { SPACES } from "./spaces";
import { DataTable, Drawer, ModuleHeader, Panel, Tabs, useTab } from "./ui";

const KEY = "amlak-lab.key";
const INVITES = "amlak-lab.invites";
const TASK_TITLE = new Map(ALL_SCENARIOS.flatMap((s) => s.tasks.map((t) => [t.id, t.title] as const)));
const SCREEN_LABEL = new Map<string, string>([
  ...ROLES.flatMap((r) => r.nav.map((n) => [n.id, n.label] as const)),
  ...SPACES.flatMap((s) => s.nav.map((n) => [n.id, n.label] as const)),
  ["c.home", "Home"], ["c.explore", "Discover"], ["c.property", "Home details"], ["c.preapprove", "Pre-approval"], ["c.offers", "Finance offers"], ["c.deal", "Deal"],
  ["b.file", "Application file"], ["b.applications", "Applications"], ["c.asset", "Property Share"], ["c.fund", "Property Vault"], ["c.wallet", "Wallet"], ["c.onboarding", "Verify"], ["c.chat", "Chat"], ["c.tour", "3D tour"], ["o.launch", "All ventures"],
]);
const ENTRY_LABEL: Record<string, string> = { app: "Amlak app", admin: "Admin panel", demo: "Platform views", site: "Website", test: "Test start" };
export const screenName = (k: string) => { const [en, id] = k.split(":"); return `${ENTRY_LABEL[en] ?? en} · ${SCREEN_LABEL.get(id) ?? id}`; };
const dev = (vw: number) => (vw < 640 ? "phone" : vw < 1024 ? "tablet" : "desktop");
const FRAME = { phone: [390, 844], tablet: [834, 1112], desktop: [1440, 900] } as const;
type Dev = keyof typeof FRAME;
const fmtMs = (ms: number) => (ms < 60000 ? `${Math.round(ms / 1000)} s` : `${(ms / 60000).toFixed(1)} min`);
const median = (a: number[]) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const when = (t: number) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function useEvents() {
  const [key, setKey] = React.useState(() => localStorage.getItem(KEY) ?? "");
  const [state, setState] = React.useState<{ events: LabEvent[]; source: "remote" | "local"; error?: string; loading: boolean }>({ events: [], source: "local", loading: true });
  const load = React.useCallback(async (k = key) => {
    setState((s) => ({ ...s, loading: true }));
    const r = await fetchEvents(k);
    const seen = new Set<string>();
    const events = r.events.filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true))).sort((a, b) => a.t - b.t);
    setState({ events, source: r.source, error: r.error, loading: false });
  }, [key]);
  React.useEffect(() => { void load(); }, [load]);
  // This browser's own events appear as they happen.
  React.useEffect(() => { const h = () => { if (state.source === "local") void load(); }; window.addEventListener("amlak-lab", h); return () => window.removeEventListener("amlak-lab", h); }, [state.source, load]);
  return { ...state, key, setKey: (k: string) => { localStorage.setItem(KEY, k); setKey(k); }, reload: () => load() };
}

interface TesterRow { u: string; name: string; org: string; role: string; round?: string; first: number; last: number; sessions: Set<string>; views: number; taps: number; done: number; skipped: number; sus?: number; comments: number }

function summarise(ev: LabEvent[]) {
  const testers = new Map<string, TesterRow>();
  const tasks = new Map<string, { started: number; done: number; skipped: number; ms: number[]; seq: number[]; reasons: Record<string, number> }>();
  const screens = new Map<string, { views: number; taps: number; rage: number; dead: number; h: string; els: Map<string, number>; ms: number[] }>();
  const comments: LabEvent[] = []; const errors: LabEvent[] = []; const sus: number[] = [];
  for (const e of ev) {
    let t = testers.get(e.u);
    if (!t) { t = { u: e.u, name: e.n, org: e.o, role: e.r, round: e.g, first: e.t, last: e.t, sessions: new Set(), views: 0, taps: 0, done: 0, skipped: 0, comments: 0 }; testers.set(e.u, t); }
    t.last = e.t; t.sessions.add(e.s);
    let sc = screens.get(e.k);
    if (!sc) { sc = { views: 0, taps: 0, rage: 0, dead: 0, h: e.h, els: new Map(), ms: [] }; screens.set(e.k, sc); }
    if (e.e === "view") { t.views++; sc.views++; sc.h = e.h; const from = e.m?.from as string | undefined; if (from && typeof e.m?.ms === "number") screens.get(from)?.ms.push(e.m.ms as number); }
    if (e.e === "click") { t.taps++; sc.taps++; if (!e.i) sc.dead++; if (e.el) sc.els.set(e.el, (sc.els.get(e.el) ?? 0) + 1); }
    if (e.e === "rage") sc.rage++;
    if (e.e === "comment") { comments.push(e); t.comments++; }
    if (e.e === "error") errors.push(e);
    if (e.e === "sus" && typeof e.m?.score === "number") { t.sus = e.m.score as number; sus.push(e.m.score as number); }
    if (e.e === "task" || e.e === "rate") {
      const id = String(e.m?.id ?? ""); if (!id) continue;
      let k = tasks.get(id); if (!k) { k = { started: 0, done: 0, skipped: 0, ms: [], seq: [], reasons: {} }; tasks.set(id, k); }
      if (e.e === "rate" && typeof e.m?.seq === "number") k.seq.push(e.m.seq as number);
      if (e.m?.status === "start") k.started++;
      if (e.m?.status === "done") { k.done++; t.done++; if (typeof e.m.ms === "number") k.ms.push(e.m.ms as number); }
      if (e.m?.status === "skipped") { k.skipped++; t.skipped++; const r = String(e.m.reason ?? "No reason"); k.reasons[r] = (k.reasons[r] ?? 0) + 1; }
    }
  }
  return { testers: [...testers.values()].sort((a, b) => b.last - a.last), tasks, screens, comments: comments.reverse(), errors: errors.reverse(), sus };
}

export function TestingLab(_: ScreenProps) {
  const data = useEvents();
  const [tab, setTab] = useTab<"overview" | "testers" | "tasks" | "heat" | "comments" | "invite">("overview");
  const sum = React.useMemo(() => summarise(data.events), [data.events]);
  const [focus, setFocus] = React.useState<string | null>(null);
  const [heatKey, setHeatKey] = React.useState<string | null>(null);
  const allTaskStarts = [...sum.tasks.values()].reduce((n, t) => n + t.started, 0);
  const allDone = [...sum.tasks.values()].reduce((n, t) => n + t.done, 0);
  const allSeq = [...sum.tasks.values()].flatMap((t) => t.seq);

  return (
    <div className="space-y-5">
      <ModuleHeader icon="flask" title="Testing lab" sub="Who tested what, how each task went, where people tapped and what they told us."
        kpis={[
          ["Testers", sum.testers.length],
          ["Tasks completed", allTaskStarts ? `${Math.round((allDone / allTaskStarts) * 100)}%` : "No tasks yet", `${allDone} of ${allTaskStarts} started`],
          ["Ease (1 to 7)", Number.isFinite(avg(allSeq)) ? avg(allSeq).toFixed(1) : "None yet", "Average after each task"],
          ["Usability score", Number.isFinite(avg(sum.sus)) ? Math.round(avg(sum.sus)) : "None yet", "System Usability Scale, 68 is average"],
        ]}
        actions={<SourceBar data={data} />} />
      <Tabs value={tab} onChange={setTab} tabs={[["overview", "Overview"], ["testers", "Testers", sum.testers.length], ["tasks", "Tasks"], ["heat", "Heatmaps"], ["comments", "Comments", sum.comments.length], ["invite", "Invite testers"]]} />

      {tab === "overview" && <Overview sum={sum} onTester={setFocus} onScreen={(k) => { setHeatKey(k); setTab("heat"); }} />}
      {tab === "testers" && (
        <Panel pad={false}>
          <DataTable head={["Tester", "Role", "Last active", "Sessions", "Screens", "Tasks done", "Usability", "Comments"]} align={["l", "l", "l", "r", "r", "r", "r", "r"]}
            empty="No one has tested yet. Send an invite from Invite testers."
            rows={sum.testers.map((t) => [<div key="n"><div className="font-semibold">{t.name}</div><div className="text-[12px] text-subtle">{t.org || "No organisation given"}{t.round ? ` · ${t.round}` : ""}</div></div>, roleByKey(t.role).label, when(t.last), t.sessions.size, t.views, `${t.done}${t.skipped ? ` (+${t.skipped} skipped)` : ""}`, t.sus ?? "", t.comments])}
            onRow={(i) => setFocus(sum.testers[i].u)} />
        </Panel>
      )}
      {tab === "tasks" && <TaskTable sum={sum} />}
      {tab === "heat" && <Heatmaps events={data.events} sum={sum} initial={heatKey} />}
      {tab === "comments" && (
        <Panel pad={false}>
          <DataTable head={["Comment", "Tester", "Screen", "When"]} empty="No comments yet."
            rows={sum.comments.map((c) => [<span key="c" className="whitespace-pre-wrap">{String(c.m?.text ?? "")}</span>, `${c.n} · ${roleByKey(c.r).label}`, screenName(c.k), when(c.t)])}
            onRow={(i) => { setHeatKey(sum.comments[i].k); setTab("heat"); }} />
        </Panel>
      )}
      {tab === "invite" && <Invites />}
      <TesterDrawer u={focus} events={data.events} onClose={() => setFocus(null)} />
    </div>
  );
}

function SourceBar({ data }: { data: ReturnType<typeof useEvents> }) {
  const [k, setK] = React.useState(data.key);
  const remote = data.source === "remote";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone={remote ? "success" : "warning"} dot>{remote ? "Every tester" : "This browser only"}</Badge>
      {labUrl() ? (
        <form onSubmit={(e) => { e.preventDefault(); data.setKey(k.trim()); }} className="flex items-center gap-1.5">
          <input type="password" value={k} onChange={(e) => setK(e.target.value)} placeholder="Team key" aria-label="Team key" autoComplete="off" className="h-9 w-36 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] outline-none focus:border-[var(--ring)]" />
          <button type="submit" className="h-9 rounded-full bg-[var(--brand)] px-3.5 text-[13px] font-semibold text-white">Read</button>
        </form>
      ) : <span className="text-[12px] text-subtle">Set the collection endpoint in config.js to read every tester.</span>}
      <button type="button" onClick={data.reload} aria-label="Refresh" className="grid size-9 place-items-center rounded-full border border-[var(--border)] hover:bg-[var(--muted-bg,rgba(0,0,0,0.04))]"><Icon name="refresh-cw" className={cn("size-4", data.loading && "animate-spin")} /></button>
      <button type="button" onClick={() => exportCsv(data.events)} className="h-9 rounded-full border border-[var(--border)] px-3.5 text-[13px] font-semibold">Export CSV</button>
      {data.error && <span className="w-full text-[12px] text-[var(--danger,#b42318)]">{data.error}</span>}
    </div>
  );
}

function exportCsv(ev: LabEvent[]) {
  const cols: (keyof LabEvent)[] = ["t", "u", "n", "o", "r", "g", "s", "en", "e", "k", "h", "x", "y", "sy", "vw", "vh", "el", "i", "m"];
  const esc = (v: unknown) => { const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = [cols.join(","), ...ev.map((e) => cols.map((c) => esc(c === "t" ? new Date(e.t).toISOString() : e[c])).join(","))].join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `amlak-os-testing-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
}

function Overview({ sum, onTester, onScreen }: { sum: ReturnType<typeof summarise>; onTester: (u: string) => void; onScreen: (k: string) => void }) {
  const byRole = new Map<string, number>(); sum.testers.forEach((t) => { const g = GROUPS.find((x) => x.key === roleByKey(t.role).group)?.title ?? "Other"; byRole.set(g, (byRole.get(g) ?? 0) + 1); });
  const friction = [...sum.screens.entries()].map(([k, s]) => ({ k, s, score: s.rage * 3 + s.dead })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
  const hardest = [...sum.tasks.entries()].map(([id, t]) => ({ id, t, rate: t.started ? t.done / t.started : 1, seq: avg(t.seq) })).sort((a, b) => a.rate - b.rate || a.seq - b.seq).slice(0, 6);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Testers by group">
        {byRole.size ? <div className="space-y-2">{[...byRole.entries()].map(([g, n]) => <div key={g} className="flex items-center gap-3 text-[14px]"><span className="w-56 truncate">{g}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--border)]"><span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${(n / sum.testers.length) * 100}%` }} /></span><span className="w-8 text-right tabular-nums">{n}</span></div>)}</div> : <Empty text="No testers yet." />}
      </Panel>
      <Panel title="Hardest tasks">
        {hardest.length ? <DataTable head={["Task", "Completed", "Ease"]} align={["l", "r", "r"]} rows={hardest.map((h) => [TASK_TITLE.get(h.id) ?? h.id, `${Math.round(h.rate * 100)}%`, Number.isFinite(h.seq) ? h.seq.toFixed(1) : ""])} /> : <Empty text="No tasks started yet." />}
      </Panel>
      <Panel title="Screens where people struggled" action={<span className="text-[12px] text-subtle">Repeated taps count three times a tap on nothing</span>}>
        {friction.length ? <DataTable head={["Screen", "Repeated taps", "Taps on nothing", "Views"]} align={["l", "r", "r", "r"]} rows={friction.map((f) => [screenName(f.k), f.s.rage, f.s.dead, f.s.views])} onRow={(i) => onScreen(friction[i].k)} /> : <Empty text="No friction recorded yet." />}
      </Panel>
      <Panel title="Latest activity">
        {sum.testers.length ? <div className="divide-y divide-[var(--border)]">{sum.testers.slice(0, 6).map((t) => <button key={t.u} type="button" onClick={() => onTester(t.u)} className="flex w-full items-center gap-3 py-2.5 text-left"><span className="grid size-9 place-items-center rounded-full bg-[var(--brand)]/10 text-[13px] font-bold text-[var(--brand)]">{t.name.slice(0, 1).toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{t.name}</span><span className="block truncate text-[12px] text-subtle">{roleByKey(t.role).label} · {t.done} tasks · {t.views} screens</span></span><span className="text-[12px] text-subtle">{when(t.last)}</span></button>)}</div> : <Empty text="No activity yet." />}
      </Panel>
      {sum.errors.length > 0 && (
        <Panel title="Errors seen by testers" className="lg:col-span-2">
          <DataTable head={["Error", "Screen", "Tester", "When"]} rows={sum.errors.slice(0, 12).map((e) => [String(e.m?.msg ?? ""), screenName(e.k), e.n, when(e.t)])} />
        </Panel>
      )}
    </div>
  );
}

function TaskTable({ sum }: { sum: ReturnType<typeof summarise> }) {
  return (
    <div className="space-y-4">
      {ALL_SCENARIOS.map((sc) => (
        <Panel key={sc.key} title={sc.title} pad={false}>
          <DataTable head={["Task", "Started", "Completed", "Median time", "Ease (1 to 7)", "Why people stopped"]} align={["l", "r", "r", "r", "r", "l"]}
            rows={sc.tasks.map((t) => { const s = sum.tasks.get(t.id); return [t.title, s?.started ?? 0, s ? `${s.done}${s.started ? ` (${Math.round((s.done / s.started) * 100)}%)` : ""}` : 0, s && s.ms.length ? fmtMs(median(s.ms)) : "", s && s.seq.length ? avg(s.seq).toFixed(1) : "", s ? Object.entries(s.reasons).map(([r, n]) => `${r} (${n})`).join(", ") : ""]; })} />
        </Panel>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- Heatmaps ------------------------------------------------------------- */

function Heatmaps({ events, sum, initial }: { events: LabEvent[]; sum: ReturnType<typeof summarise>; initial: string | null }) {
  const keys = [...sum.screens.entries()].filter(([, s]) => s.taps > 0 || s.views > 0).sort((a, b) => b[1].taps - a[1].taps).map(([k]) => k);
  const [k, setK] = React.useState<string>(initial && sum.screens.has(initial) ? initial : keys[0] ?? "");
  const taps = events.filter((e) => e.k === k && (e.e === "click" || e.e === "comment") && e.x != null);
  const counts = { phone: 0, tablet: 0, desktop: 0 } as Record<Dev, number>; taps.forEach((e) => { counts[dev(e.vw)]++; });
  const best = (Object.keys(counts) as Dev[]).sort((a, b) => counts[b] - counts[a])[0] ?? "phone";
  const [d, setD] = React.useState<Dev>(best);
  React.useEffect(() => setD(best), [k, best]);
  const sc = sum.screens.get(k);
  if (!keys.length) return <Panel><Empty text="No taps recorded yet. Heatmaps appear once testers start." /></Panel>;
  const pts = taps.filter((e) => dev(e.vw) === d);
  return (
    <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
      <Panel title="Screens" pad={false}>
        <div className="max-h-[680px] overflow-y-auto">
          {keys.map((x) => { const s = sum.screens.get(x)!; return <button key={x} type="button" onClick={() => setK(x)} className={cn("flex w-full items-center gap-2 border-b border-[var(--border)] px-4 py-2.5 text-left text-[13.5px]", x === k ? "bg-[var(--brand)]/8 font-semibold" : "hover:bg-black/[0.03]")}><span className="min-w-0 flex-1 truncate">{screenName(x)}</span><span className="tabular-nums text-subtle">{s.taps}</span></button>; })}
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title={screenName(k)} action={<Segmented size="sm" value={d} onChange={(v) => setD(v as Dev)} options={(["phone", "tablet", "desktop"] as Dev[]).map((x) => ({ value: x, label: x[0].toUpperCase() + x.slice(1), count: counts[x] }))} />}>
          <HeatFrame h={sc?.h ?? ""} d={d} points={pts} />
          <div className="mt-3 flex flex-wrap gap-4 text-[12.5px] text-subtle">
            <span>{pts.filter((p) => p.e === "click").length} taps on {d}</span><span>{sc?.rage ?? 0} repeated taps</span><span>{sc?.dead ?? 0} taps on nothing</span>
            {sc && sc.ms.length > 0 && <span>Median time on screen {fmtMs(median(sc.ms))}</span>}
            <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-white bg-[#DFC42B] shadow" />Comment</span>
          </div>
        </Panel>
        <Panel title="Most tapped" pad={false}>
          <DataTable head={["Element", "Taps"]} align={["l", "r"]} rows={[...(sc?.els ?? new Map()).entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([el, n]) => { const [tag, name] = el.split("|"); return [<span key="e"><span className="me-2 rounded bg-black/[0.05] px-1.5 py-0.5 font-mono text-[11px]">{tag}</span>{name}</span>, n]; })} empty="No taps yet." />
        </Panel>
      </div>
    </div>
  );
}

/** The live screen as testers saw it, with the taps laid over it. The frame records nothing and skips the opening. */
function HeatFrame({ h, d, points }: { h: string; d: Dev; points: LabEvent[] }) {
  const [fw, fh] = FRAME[d];
  const box = React.useRef<HTMLDivElement>(null);
  const cv = React.useRef<HTMLCanvasElement>(null);
  const [w, setW] = React.useState(800);
  React.useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect(); }, []);
  const scale = Math.min(1, w / fw, 640 / fh);
  const src = React.useMemo(() => { if (!h) return ""; const i = h.indexOf("#"); const path = i >= 0 ? h.slice(0, i) : h; const hash = i >= 0 ? h.slice(i) : ""; return `${path}${path.includes("?") ? "&" : "?"}lab=1${hash}`; }, [h]);
  React.useEffect(() => { if (cv.current) drawHeat(cv.current, points.filter((p) => p.e === "click").map((p) => [((p.x ?? 0) * fw) / p.vw, ((p.y ?? 0) * fh) / p.vh]), fw, fh); }, [points, fw, fh]);
  const pins = points.filter((p) => p.e === "comment");
  return (
    <div ref={box} className="w-full">
      <div className="relative mx-auto overflow-hidden rounded-[18px] border border-[var(--border)] bg-black/5 shadow-sm" style={{ width: fw * scale, height: fh * scale }}>
        {src ? <iframe title="Screen as testers saw it" name="amlak-lab-frame" src={src} className="absolute left-0 top-0 origin-top-left border-0" style={{ width: fw, height: fh, transform: `scale(${scale})` }} /> : null}
        <canvas ref={cv} aria-hidden className="pointer-events-none absolute left-0 top-0 origin-top-left" style={{ width: fw, height: fh, transform: `scale(${scale})` }} />
        {pins.map((p) => <span key={p.id} title={String(p.m?.text ?? "")} className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#DFC42B] shadow-[0_0_0_4px_rgb(223_196_43/0.35)]" style={{ left: (((p.x ?? 0) * fw) / p.vw) * scale, top: (((p.y ?? 0) * fh) / p.vh) * scale }} />)}
      </div>
      <p className="mt-2 text-center text-[12px] text-subtle">Taps are placed where they landed on the tester's screen, scaled to a {fw} by {fh} {d}. Screens that scroll show where on the visible screen people tapped.</p>
    </div>
  );
}

let PALETTE: Uint8ClampedArray | null = null;
function palette() {
  if (PALETTE) return PALETTE;
  const c = document.createElement("canvas"); c.width = 256; c.height = 1; const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0.0, "rgba(12,101,58,0)"); g.addColorStop(0.25, "#2bb673"); g.addColorStop(0.55, "#DFC42B"); g.addColorStop(0.8, "#f08a24"); g.addColorStop(1, "#e5372b");
  x.fillStyle = g; x.fillRect(0, 0, 256, 1);
  PALETTE = x.getImageData(0, 0, 256, 1).data; return PALETTE;
}

function drawHeat(canvas: HTMLCanvasElement, pts: [number, number][], w: number, h: number) {
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d")!; ctx.clearRect(0, 0, w, h);
  if (!pts.length) return;
  const r = Math.max(22, Math.round(w / 18));
  const shadow = document.createElement("canvas"); shadow.width = w; shadow.height = h;
  const s = shadow.getContext("2d")!;
  for (const [x, y] of pts) { const g = s.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); s.fillStyle = g; s.fillRect(x - r, y - r, r * 2, r * 2); }
  const img = s.getImageData(0, 0, w, h); const d = img.data; const pal = palette();
  let max = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > max) max = d[i];
  const k = max ? 255 / max : 1;
  for (let i = 0; i < d.length; i += 4) {
    const a = Math.min(255, Math.round(d[i + 3] * k)); if (!a) continue;
    d[i] = pal[a * 4]; d[i + 1] = pal[a * 4 + 1]; d[i + 2] = pal[a * 4 + 2]; d[i + 3] = Math.min(210, a + 40);
  }
  ctx.putImageData(img, 0, 0);
}

/* ------------------------------------------------------------- Tester timeline ------------------------------------------------------------- */

function TesterDrawer({ u, events, onClose }: { u: string | null; events: LabEvent[]; onClose: () => void }) {
  const mine = u ? events.filter((e) => e.u === u) : [];
  const t = mine[0];
  return (
    <Drawer open={!!u} onOpenChange={(o) => !o && onClose()} title={t ? t.n : "Tester"} sub={t ? `${t.o || "No organisation"} · ${roleByKey(t.r).label}` : undefined} width={560}>
      <ol className="relative space-y-3 border-s border-[var(--border)] ps-5">
        {mine.filter((e) => e.e !== "click").map((e) => (
          <li key={e.id} className="relative">
            <span className={cn("absolute -start-[27px] top-1 size-3 rounded-full border-2 border-[var(--surface)]", e.e === "task" ? "bg-[var(--brand)]" : e.e === "comment" ? "bg-[#DFC42B]" : e.e === "error" || e.e === "rage" ? "bg-[#e5372b]" : "bg-[var(--border)]")} />
            <div className="text-[12px] text-subtle">{when(e.t)}</div>
            <div className="text-[14px]">{line(e)}</div>
            {e.e === "view" && e.h && <a href={`${e.h.split("#")[0]}${e.h.includes("?") ? "&" : "?"}lab=1${e.h.includes("#") ? `#${e.h.split("#")[1]}` : ""}`} target="_blank" rel="noreferrer" className="text-[12px] font-semibold text-[var(--brand)]">Open this screen</a>}
          </li>
        ))}
      </ol>
    </Drawer>
  );
}

function line(e: LabEvent) {
  switch (e.e) {
    case "start": return `Started a session on ${ENTRY_LABEL[e.en] ?? e.en}${e.m?.touch ? " (touch screen)" : ""}`;
    case "view": return `Opened ${screenName(e.k)}${typeof e.m?.ms === "number" ? ` after ${fmtMs(e.m.ms as number)} on the last screen` : ""}`;
    case "task": return e.m?.status === "start" ? `Began: ${TASK_TITLE.get(String(e.m.id)) ?? e.m.id}` : e.m?.status === "done" ? `Completed in ${fmtMs(Number(e.m.ms))}: ${TASK_TITLE.get(String(e.m.id)) ?? e.m.id}` : `Stopped (${e.m?.reason ?? "no reason"}): ${TASK_TITLE.get(String(e.m?.id)) ?? e.m?.id}`;
    case "rate": return `Rated the task ${e.m?.seq} of 7 for ease`;
    case "comment": return `Commented on ${screenName(e.k)}: "${String(e.m?.text ?? "")}"`;
    case "rage": return `Tapped repeatedly on ${e.el?.split("|")[1] ?? "the screen"}`;
    case "error": return `Saw an error: ${e.m?.msg}`;
    case "sus": return `Finished the questionnaire: usability score ${e.m?.score}${e.m?.text ? `. "${e.m.text}"` : ""}`;
    case "end": return "Stopped testing";
    default: return e.e;
  }
}

/* ------------------------------------------------------------- Invites ------------------------------------------------------------- */

interface SavedInvite { at: string; name: string; org: string; role: string; round: string; url: string }

function Invites() {
  const [name, setName] = React.useState(""); const [org, setOrg] = React.useState(""); const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState("investor"); const [round, setRound] = React.useState(() => `Round 1 · ${new Date().toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`);
  const [list, setList] = React.useState<SavedInvite[]>(() => { try { return JSON.parse(localStorage.getItem(INVITES) ?? "[]"); } catch { return []; } });
  const [qr, setQr] = React.useState<string>("");
  const r = roleByKey(role);
  const general = `${location.origin}${import.meta.env.BASE_URL}test/`;
  const make = () => {
    const inv = encodeInvite({ n: name.trim(), o: org.trim(), r: role, e: email.trim() || undefined, c: round.trim() || undefined });
    const url = `${location.origin}${destinationFor(role, r.group, inv)}`;
    const item = { at: new Date().toISOString(), name: name.trim(), org: org.trim(), role, round: round.trim(), url };
    const next = [item, ...list].slice(0, 200); setList(next); localStorage.setItem(INVITES, JSON.stringify(next));
    void navigator.clipboard?.writeText(url).then(() => toast.success("Invite link copied", { description: `For ${item.name || "a tester"}, ${r.label}` })).catch(() => { /* */ });
    void QRCode.toDataURL(url, { margin: 1, width: 220, color: { dark: "#062d1b", light: "#ffffff" } }).then(setQr);
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
      <Panel title="Invite a tester">
        <div className="space-y-3">
          <Field label="Name"><input value={name} onChange={(e) => setName(e.target.value)} className={inp} /></Field>
          <Field label="Organisation"><input value={org} onChange={(e) => setOrg(e.target.value)} className={inp} /></Field>
          <Field label="Email (kept with the invite only)"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inp} /></Field>
          <Field label="View to test">
            <select value={role} onChange={(e) => setRole(e.target.value)} className={inp}>
              {GROUPS.map((g) => <optgroup key={g.key} label={g.title}>{ROLES.filter((x) => x.group === g.key && !x.hidden).map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</optgroup>)}
            </select>
          </Field>
          <Field label="Round"><input value={round} onChange={(e) => setRound(e.target.value)} className={inp} /></Field>
          <button type="button" disabled={name.trim().length < 2} onClick={make} className="h-11 w-full rounded-full bg-[var(--brand)] text-[14px] font-semibold text-white disabled:opacity-40">Create and copy the link</button>
          {qr && <div className="flex items-center gap-3 rounded-2xl border border-[var(--border)] p-3"><img src={qr} alt="QR code of the invite link" className="size-24 rounded-lg" /><span className="text-[13px] text-subtle">The link is copied. Testers on a phone can scan this instead.</span></div>}
          <div className="rounded-2xl bg-black/[0.03] p-3 text-[12.5px] leading-relaxed text-subtle">Anyone can also start from <button type="button" onClick={() => { void navigator.clipboard?.writeText(general); toast.success("Link copied"); }} className="font-semibold text-[var(--brand)] underline-offset-2 hover:underline">{general}</button> and choose their own view.</div>
        </div>
      </Panel>
      <Panel title="Invites created on this device" pad={false}>
        <DataTable head={["Tester", "View", "Round", "Created", ""]} empty="No invites yet."
          rows={list.map((x) => [<div key="n"><div className="font-semibold">{x.name}</div><div className="text-[12px] text-subtle">{x.org}</div></div>, roleByKey(x.role).label, x.round, when(Date.parse(x.at)), <button key="c" type="button" onClick={() => { void navigator.clipboard?.writeText(x.url); toast.success("Link copied"); }} className="text-[13px] font-semibold text-[var(--brand)]">Copy link</button>])} />
      </Panel>
    </div>
  );
}

const inp = "mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[14px] outline-none focus:border-[var(--ring)]";
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="block text-[13px] font-semibold">{label}{children}</label>;
const Empty = ({ text }: { text: string }) => <div className="py-8 text-center text-[13.5px] text-subtle">{text}</div>;
