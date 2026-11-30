import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import type { Project } from "@/os/types";
import { aed, cn, num } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar, Badge, Button, Segmented } from "@/ui/kit";

/* The developer's stack plan: every unit by level, its status, and holding or booking it for a buyer. */

type Status = "available" | "held" | "reserved" | "sold";
type Unit = { no: string; level: number; type: string; beds: number; area: number; view: string; price: number; status: Status; buyer?: string; holdUntil?: number };

const TYPES = [["Studio", 0, 452], ["1 bed", 1, 768], ["1 bed", 1, 812], ["2 bed", 2, 1184], ["2 bed", 2, 1246], ["3 bed", 3, 1690], ["1 bed", 1, 790], ["Studio", 0, 470]] as const;
const VIEWS = ["Creek", "Creek", "Skyline", "Skyline", "Community", "Creek", "Community", "Skyline"];

function stack(p: Project): Unit[] {
  const levels = Math.max(8, Math.ceil(p.units / 8));
  const out: (Unit & { k: number })[] = [];
  for (let lv = levels; lv >= 1; lv--) {
    TYPES.forEach(([type, beds, area], u) => {
      const k = ((lv * 8 + u) * 2654435761) % 4294967296;
      const psf = (p.priceFrom / 452) * (1 + lv * 0.004) * (VIEWS[u] === "Creek" ? 1.08 : VIEWS[u] === "Skyline" ? 1.04 : 1) * Math.pow(452 / area, 0.25);
      out.push({ no: `${lv}${String(u + 1).padStart(2, "0")}`, level: lv, type, beds, area, view: VIEWS[u], price: Math.round((area * psf) / 1000) * 1000, status: "available", k });
    });
  }
  // Exactly as many sold and reserved units as the project record, spread through the building.
  [...out].sort((a, b) => a.k - b.k).forEach((x, i) => { x.status = i < p.sold ? "sold" : i < p.sold + p.reserved ? "reserved" : "available"; });
  return out.map(({ k, ...u }) => u);
}

/** Booking, construction and handover shares from the project's plan, such as "60/40". */
function planSplit(plan: string): [string, number][] {
  const m = plan.match(/(\d+)\/(\d+)/);
  const during = m ? Number(m[1]) : 60;
  const hand = m ? Number(m[2]) : 40;
  return [["On booking, 10%", 0.1], [`During construction, ${during - 10}%`, (during - 10) / 100], [`On handover, ${hand}%`, hand / 100]];
}

const COLOR: Record<Status, string> = { available: "bg-surface-3 hover:bg-gray-6", held: "bg-[#3b82f6]", reserved: "bg-amlak-gold", sold: "bg-brand" };

export function Inventory({ p }: { p: Project }) {
  const me = usePersona();
  const people = useOS((s) => s.people);
  const createCase = useOS((s) => s.createCase);
  const base = React.useMemo(() => stack(p), [p]);
  const [overrides, setOverrides] = React.useState<Record<string, Partial<Unit>>>({});
  const units = base.map((u) => ({ ...u, ...overrides[u.no] }));
  const [sel, setSel] = React.useState<string | null>(null);
  const [beds, setBeds] = React.useState<"all" | "0" | "1" | "2" | "3">("all");
  const [buyer, setBuyer] = React.useState("p_james");
  const levels = [...new Set(units.map((u) => u.level))].sort((a, b) => b - a);
  const u = units.find((x) => x.no === sel);
  const brokers = people.filter((x) => x.segment === "Professional" && x.orgId && ["hnh", "driven", "aa", "bh"].includes(x.orgId)).slice(0, 4);
  const buyers = ["p_james", "c008", "c014", "c021"].map((id) => people.find((x) => x.id === id)).filter(Boolean);
  const counts = (["available", "held", "reserved", "sold"] as Status[]).map((s) => [s, units.filter((x) => x.status === s).length] as const);
  const set = (no: string, v: Partial<Unit>) => setOverrides((o) => ({ ...o, [no]: { ...o[no], ...v } }));
  return (
    <div className="rounded-[18px] bg-surface hairline">
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] px-5 py-4">
        <div className="me-auto text-[15px] font-semibold">Stack plan</div>
        <div className="flex gap-3 text-[12px]">{counts.map(([s, n]) => <span key={s} className="inline-flex items-center gap-1.5 capitalize text-muted"><span className={cn("size-2.5 rounded-[3px]", COLOR[s].split(" ")[0])} />{s} <b className="tabular text-foreground">{n}</b></span>)}</div>
        <Segmented size="sm" value={beds} onChange={setBeds} options={[{ value: "all", label: "All" }, { value: "0", label: "Studio" }, { value: "1", label: "1 bed" }, { value: "2", label: "2 bed" }, { value: "3", label: "3 bed" }]} />
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="max-h-[560px] overflow-auto p-4 scrollbar-thin">
          <div className="min-w-[520px] space-y-1">
            <div className="sticky top-0 z-10 -mt-1 flex gap-1 bg-surface pb-1 pt-1 ps-10 text-[10px] font-semibold uppercase tracking-[0.06em] text-subtle">{TYPES.map(([t], i) => <span key={i} className="flex-1 text-center">{t}</span>)}</div>
            {levels.map((lv) => (
              <div key={lv} className="flex items-center gap-1">
                <span className="w-9 shrink-0 text-[11px] font-semibold tabular text-subtle">L{lv}</span>
                {units.filter((x) => x.level === lv).map((x) => {
                  const dim = beds !== "all" && String(x.beds) !== beds;
                  return (
                    <button key={x.no} type="button" onClick={() => setSel(x.no)} title={`${x.no} · ${x.type} · ${aed(x.price)}`}
                      className={cn("relative h-8 flex-1 rounded-[6px] text-[10px] font-semibold tabular transition-all", COLOR[x.status], x.status === "available" ? "text-muted" : "text-white", x.status === "reserved" && "text-deep", dim && "opacity-20", sel === x.no && "ring-2 ring-foreground ring-offset-2 ring-offset-surface")}>
                      {x.no}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-[var(--border)] p-5 lg:border-s lg:border-t-0">
          <AnimatePresence mode="wait">
            {u ? (
              <motion.div key={u.no} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                <div className="flex items-start justify-between"><div><div className="text-[12px] text-muted">Unit</div><div className="text-[26px] font-bold tabular">{u.no}</div></div><Badge tone={u.status === "available" ? "neutral" : u.status === "held" ? "info" : u.status === "reserved" ? "gold" : "success"}>{u.status}</Badge></div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-[13px]">
                  {[["Type", u.type], ["Area", `${num(u.area)} sq ft`], ["View", u.view], ["Level", String(u.level)], ["Price", aed(u.price)], ["Per sq ft", aed(Math.round(u.price / u.area))]].map(([a, b]) => <div key={a}><div className="text-muted">{a}</div><div className="font-semibold tabular">{b}</div></div>)}
                </div>
                <div className="mt-4 rounded-[12px] bg-surface-2 p-3 text-[12px] hairline">
                  <div className="mb-1.5 font-semibold">{p.plan}</div>
                  {planSplit(p.plan).map(([a, k]) => <div key={a as string} className="flex justify-between py-0.5"><span className="text-muted">{a}</span><span className="font-semibold tabular">{aed(u.price * (k as number))}</span></div>)}
                </div>
                {u.status === "available" && (
                  <div className="mt-4 space-y-3">
                    <div className="text-[12px] font-semibold text-muted">Buyer</div>
                    <div className="flex flex-wrap gap-1.5">{buyers.map((b) => <button key={b!.id} type="button" onClick={() => setBuyer(b!.id)} className={cn("inline-flex h-8 items-center gap-1.5 rounded-full pe-3 ps-1 text-[12px] font-medium", buyer === b!.id ? "bg-foreground text-background" : "bg-surface-3")}><Avatar person={b} size={24} />{b!.name.split(" ")[0]}</button>)}</div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" icon="timer" onClick={() => { set(u.no, { status: "held", buyer, holdUntil: Date.now() + 72 * 36e5 }); toast.success(`${u.no} held for 72 hours`); }}>Hold 72h</Button>
                      <Button icon="file-signature" onClick={() => { set(u.no, { status: "reserved", buyer }); const c = createCase("offplan", `${p.name}, ${u.type}, unit ${u.no}`, { customer: buyer, developer: p.developerId, agent: brokers[0]?.id, escrow: p.escrowBankId }, { amount: u.price }, 0); toast.success("Reservation sent", { description: `${c.ref}. The buyer signs the SPA with UAE Pass and pays into escrow.` }); }}>Reserve</Button>
                    </div>
                  </div>
                )}
                {u.status === "held" && (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 text-[13px]"><Icon name="timer" className="size-4 text-[#3b82f6]" />Held for {people.find((x) => x.id === u.buyer)?.name} until {new Date(u.holdUntil ?? Date.now()).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })}</div>
                    <div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => set(u.no, { status: "available", buyer: undefined })}>Release</Button><Button onClick={() => { set(u.no, { status: "reserved" }); createCase("offplan", `${p.name}, ${u.type}, unit ${u.no}`, { customer: u.buyer, developer: p.developerId, escrow: p.escrowBankId }, { amount: u.price }, 0); toast.success("Reservation sent"); }}>Reserve</Button></div>
                  </div>
                )}
                {(u.status === "sold" || u.status === "reserved") && <div className="mt-4 text-[13px] text-muted">{u.status === "sold" ? "Registered in Oqood. Instalments follow the payment plan." : "SPA signed, deposit in escrow, Oqood pending."}</div>}
              </motion.div>
            ) : (
              <motion.div key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid h-full min-h-[200px] place-items-center text-center text-[13px] text-muted"><div><Icon name="layout-grid" className="mx-auto mb-2 size-6 text-subtle" />Select a unit</div></motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
