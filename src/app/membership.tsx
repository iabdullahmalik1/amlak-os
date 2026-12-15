import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOS, usePersona } from "@/os/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { sound } from "@/lib/sound";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { AmlakTile } from "@/brand/brand";
import { AppSheet, Btn, haptic } from "./ui";

/*
  The Amlak membership card. A member verifies once and keeps a set of proofs: small facts checked with the source
  (resident, over 21, bank account verified, owns a home). A partner asks for a fact, the member approves in the app and
  the partner receives the answer, never the document. Every share is kept in a log the member can see and revoke.
  Points from everyday use move the member through tiers that unlock partner perks.
*/

export interface Proof { id: string; label: string; source: string; icon: string; answer: string }

const ALL_PROOFS: Proof[] = [
  { id: "resident", label: "UAE resident", source: "UAE Pass", icon: "home", answer: "Yes, a UAE resident" },
  { id: "adult", label: "Over 21", source: "UAE Pass", icon: "user-check", answer: "Yes, over 21" },
  { id: "bank", label: "Bank verified", source: "Open Finance", icon: "landmark", answer: "Yes, holds a verified UAE bank account" },
  { id: "salary", label: "Salary checked", source: "Payroll partner", icon: "banknote", answer: "Yes, salary above AED 25,000 a month" },
  { id: "owner", label: "Home owner", source: "Dubai Land Department", icon: "key-round", answer: "Yes, owns a home in Dubai" },
  { id: "investor", label: "Shareholder", source: "Amlak register", icon: "chart-pie", answer: "Yes, holds Property Share" },
];

const PARTNERS = [
  { id: "dib", name: "Dubai Islamic Bank", why: "Pre-approval for finance", wants: ["resident", "bank", "salary"] },
  { id: "kaizen", name: "Kaizen AMS", why: "Tenancy application", wants: ["resident", "bank"] },
  { id: "eand", name: "e&", why: "Home internet on moving day", wants: ["resident", "adult"] },
  { id: "ellington", name: "Ellington", why: "Priority at a launch", wants: ["resident", "owner"] },
];

export const TIERS = [
  { name: "Member", from: 0, color: ["#2c3a34", "#101815"], perk: "Reels, saved searches and the community" },
  { name: "Silver", from: 1_000, color: ["#8e9a95", "#3b4642"], perk: "Priority viewings and 10% off moving with partners" },
  { name: "Gold", from: 5_000, color: ["#e5cb2e", "#7a6512"], perk: "Early access to Property Share offers and launch lounges" },
  { name: "Black", from: 20_000, color: ["#2a2a2a", "#050505"], perk: "A personal adviser, private launches and partner hotel nights" },
] as const;

/** Points from what the member has done: verification, holdings, saves and deals. */
export function usePoints() {
  const me = usePersona();
  const kyc = useOS((s) => s.kyc.find((k) => k.personId === me.id)?.status);
  const holdings = useOS((s) => s.holdings.filter((h) => h.personId === me.id).length);
  const saved = useOS((s) => (s.saved[me.id] ?? []).length);
  const deals = useOS((s) => s.cases.filter((c) => Object.values(c.parties).includes(me.id)).length);
  const verified = me.kyc === "verified" || kyc === "approved";
  const points = (verified ? 250 : 0) + holdings * 1_150 + saved * 40 + deals * 600 + (me.id.length % 7) * 90;
  const tier = [...TIERS].reverse().find((t) => points >= t.from) ?? TIERS[0];
  const next = TIERS[TIERS.indexOf(tier) + 1];
  return { points, tier, next, verified, holdings };
}

function useProofs(): Proof[] {
  const me = usePersona();
  const { verified, holdings } = usePoints();
  const owns = useOS((s) => s.properties.some((p) => p.ownerId === me.id));
  if (!verified) return [];
  const ids = new Set(["adult", "bank"]);
  if (me.residency !== "overseas") ids.add("resident");
  if (me.residency !== "overseas") ids.add("salary");
  if (owns) ids.add("owner");
  if (holdings) ids.add("investor");
  return ALL_PROOFS.filter((p) => ids.has(p.id));
}

const LOG_KEY = "amlak-proof-log";
type Share = { at: string; partner: string; proofs: string[]; by: string };
const readLog = (): Share[] => { try { return JSON.parse(localStorage.getItem(LOG_KEY) ?? "[]"); } catch { return []; } };

export function MemberCard() {
  const t = useT();
  const me = usePersona();
  const { points, tier, next } = usePoints();
  const [flip, setFlip] = React.useState(false);
  const number = React.useMemo(() => { let h = 11; for (const c of me.id) h = (h * 131 + c.charCodeAt(0)) % 99999999; return `AM ${String(h).padStart(8, "0").replace(/(\d{4})(\d{4})/, "$1 $2")}`; }, [me.id]);
  const progress = next ? Math.min(1, (points - tier.from) / (next.from - tier.from)) : 1;
  return (
    <div>
      <button type="button" onClick={() => { setFlip(!flip); haptic(8); }} className="block w-full [perspective:1200px]" aria-label={t("Membership card. Tap to show the code.", "بطاقة العضوية")}>
        <motion.div animate={{ rotateY: flip ? 180 : 0 }} transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }} className="relative aspect-[1.586] w-full [transform-style:preserve-3d]">
          <div className="absolute inset-0 overflow-hidden rounded-[22px] p-4 text-start text-white shadow-[0_28px_60px_-30px_rgb(0_0_0/0.8)] [backface-visibility:hidden]" style={{ background: `radial-gradient(120% 90% at 100% 0%, ${tier.color[0]}55, transparent 55%), linear-gradient(160deg, #0b4a33, #052a20 62%, #03170f)` }}>
            <span aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:10px_10px]" />
            <span aria-hidden className="pointer-events-none absolute -inset-x-10 -top-1/2 h-full rotate-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.08),transparent)]" />
            <div className="relative flex items-center gap-2.5">
              <AmlakTile size={30} className="rounded-[8px]" />
              <span className="text-[15px] font-semibold tracking-[-0.01em]">Amlak</span>
              <span className="ms-auto rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]" style={{ background: `linear-gradient(135deg, ${tier.color[0]}, ${tier.color[1]})`, color: tier.name === "Gold" ? "#1d1703" : "#fff" }}>{tier.name}</span>
            </div>
            <div className="relative mt-[9%] flex items-center gap-3">
              <span className="relative"><Avatar person={me} size={54} className="!rounded-full ring-2 ring-white/20" /><Seal className="absolute -bottom-1 -end-1 size-5" /></span>
              <span className="min-w-0">
                <span className="block truncate text-[19px] font-semibold tracking-[-0.015em]">{me.name}</span>
                <span className="block text-[12.5px] text-white/60">{t("Verified member", "عضو موثّق")}</span>
              </span>
            </div>
            <div className="absolute inset-x-4 bottom-4 flex items-end justify-between">
              <span className="font-mono text-[13px] tracking-[0.14em] text-white/75">{number}</span>
              <span className="text-end"><span className="block text-[20px] font-semibold leading-none tabular">{points.toLocaleString("en-US")}</span><span className="text-[11px] text-white/55">{t("points", "نقطة")}</span></span>
            </div>
          </div>
          <div className="absolute inset-0 flex items-center gap-4 rounded-[22px] bg-[#f6f5ef] p-4 text-[#0d1a15] [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <FakeQr seed={me.id} className="size-[44%] shrink-0" />
            <div className="min-w-0 text-start">
              <div className="text-[15px] font-semibold">{t("Show at partners", "اعرضها لدى الشركاء")}</div>
              <p className="mt-1 text-[12.5px] leading-snug text-[#0d1a15]/65">{t("Partners see your tier and only the proofs you approve. The code changes every minute.", "يرى الشركاء فئتك والإثباتات التي توافق عليها فقط.")}</p>
              <div className="mt-2 font-mono text-[12px] tracking-[0.1em] text-[#0d1a15]/70">{number}</div>
            </div>
          </div>
        </motion.div>
      </button>
      <div className="mt-3 rounded-[16px] bg-surface p-3.5 edge">
        <div className="flex items-center justify-between text-[13px]"><span className="font-semibold">{next ? t(`${(next.from - points).toLocaleString("en-US")} points to ${next.name}`, `${(next.from - points).toLocaleString("en-US")} نقطة إلى ${next.name}`) : t("Top tier", "أعلى فئة")}</span><span className="text-muted">{tier.perk.split(" and ")[0]}</span></div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3"><motion.div initial={{ width: 0 }} animate={{ width: `${progress * 100}%` }} transition={{ duration: 0.9, ease: [0.2, 0, 0, 1] }} className="h-full rounded-full" style={{ background: `linear-gradient(90deg, #0c653a, ${next?.color[0] ?? tier.color[0]})` }} /></div>
      </div>
    </div>
  );
}

/** The member's proofs, shown like stories under the card. Tap one to share it with a partner. */
export function ProofsRow() {
  const t = useT();
  const proofs = useProofs();
  const [open, setOpen] = React.useState<Proof | null>(null);
  const [log, setLog] = React.useState(false);
  if (!proofs.length) return null;
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between px-1"><span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">{t("Your proofs", "إثباتاتك")}</span><button type="button" onClick={() => setLog(true)} className="text-[13px] font-semibold text-brand-ink">{t("Shared with", "تمت المشاركة مع")}</button></div>
      <div className="-mx-4 mt-2 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-none">
        {proofs.map((p, i) => (
          <motion.button key={p.id} type="button" onClick={() => setOpen(p)} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }} className="flex w-[74px] shrink-0 flex-col items-center gap-1.5">
            <span className="relative grid size-[62px] place-items-center rounded-full bg-[conic-gradient(#dfc42b,#0c653a,#dfc42b)] p-[2.5px]"><span className="grid size-full place-items-center rounded-full bg-background"><Icon name={p.icon} className="size-6 text-brand-ink" /></span><Seal className="absolute -bottom-0.5 -end-0.5 size-[22px]" /></span>
            <span className="line-clamp-2 text-center text-[11.5px] font-medium leading-tight">{p.label}</span>
          </motion.button>
        ))}
      </div>
      <ShareSheet proof={open} onClose={() => setOpen(null)} />
      <LogSheet open={log} onOpenChange={setLog} />
    </div>
  );
}

function ShareSheet({ proof, onClose }: { proof: Proof | null; onClose: () => void }) {
  const t = useT();
  const me = usePersona();
  const [partner, setPartner] = React.useState(PARTNERS[0].id);
  const [done, setDone] = React.useState(false);
  React.useEffect(() => { if (proof) { setDone(false); setPartner((PARTNERS.find((x) => x.wants.includes(proof.id)) ?? PARTNERS[0]).id); } }, [proof]);
  const p = PARTNERS.find((x) => x.id === partner)!;
  const share = () => {
    const n: Share = { at: new Date().toISOString(), partner: p.name, proofs: [proof!.label], by: me.id };
    try { localStorage.setItem(LOG_KEY, JSON.stringify([n, ...readLog()].slice(0, 50))); } catch { /* storage full */ }
    sound("success"); haptic(14); setDone(true);
    useOS.getState().log({ title: `${me.name} shared a proof`, detail: `${proof!.label} with ${p.name}, answer only`, tone: "info", actors: ["customer"], business: "os" });
  };
  return (
    <AppSheet open={!!proof} onOpenChange={(o) => !o && onClose()} title={proof?.label} footer={done ? <Btn className="w-full" onClick={onClose}>{t("Done", "تم")}</Btn> : <Btn className="w-full" icon="scan-face" onClick={share}>{t(`Share with ${p.name}`, `مشاركة مع ${p.name}`)}</Btn>}>
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-6 text-center">
            <Seal className="size-16" />
            <div className="mt-4 text-[19px] font-semibold">{t("Shared", "تمت المشاركة")}</div>
            <p className="mt-1 max-w-[280px] text-[14px] text-muted">{t(`${p.name} received the answer. Your documents stay with you.`, `استلم ${p.name} الإجابة. تبقى مستنداتك معك.`)}</p>
          </motion.div>
        ) : proof && (
          <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 pb-1">
            <div className="flex items-center gap-3 rounded-[16px] bg-surface p-3.5 edge"><Seal className="size-9" /><div className="min-w-0"><div className="text-[15px] font-semibold">{proof.label}</div><div className="text-[12.5px] text-muted">{t(`Checked with ${proof.source}`, `تم التحقق مع ${proof.source}`)}</div></div></div>
            <div>
              <div className="mb-2 px-1 text-[13px] font-medium text-muted">{t("Who is asking", "من يطلب")}</div>
              <div className="space-y-1.5">
                {PARTNERS.map((x) => (
                  <button key={x.id} type="button" onClick={() => setPartner(x.id)} className={cn("flex w-full items-center gap-3 rounded-[14px] bg-surface px-3.5 py-3 text-start edge", partner === x.id && "shadow-[inset_0_0_0_2px_var(--brand)]")}>
                    <Icon name={partner === x.id ? "circle-check" : "circle"} className={cn("size-5", partner === x.id ? "text-brand-ink" : "text-gray-8")} />
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{x.name}</span><span className="block text-[12.5px] text-muted">{x.why}</span></span>
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-[14px] bg-surface-2 p-3.5 text-[13.5px]">
              <div className="font-semibold">{t(`${p.name} will receive`, `سيستلم ${p.name}`)}</div>
              <div className="mt-1 flex items-center gap-2 text-muted"><Icon name="check" className="size-4 text-brand-ink" />{proof.answer}</div>
              <div className="mt-1 flex items-center gap-2 text-muted"><Icon name="x" className="size-4" />{t("No copy of your ID, statements or documents", "لا نسخة من هويتك أو كشوفاتك")}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppSheet>
  );
}

function LogSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const me = usePersona();
  const [log, setLog] = React.useState<Share[]>([]);
  React.useEffect(() => { if (open) setLog(readLog().filter((x) => x.by === me.id)); }, [open, me.id]);
  const revoke = (i: number) => {
    const all = readLog(); const mine = all.filter((x) => x.by === me.id); const gone = mine[i];
    const next = all.filter((x) => x !== all.find((y) => y.at === gone.at && y.by === gone.by));
    try { localStorage.setItem(LOG_KEY, JSON.stringify(next)); } catch { /* storage full */ }
    setLog(next.filter((x) => x.by === me.id)); toast(t(`${gone.partner} can no longer use this proof`, `لم يعد بإمكان ${gone.partner} استخدام هذا الإثبات`)); sound("tick");
  };
  return (
    <AppSheet open={open} onOpenChange={onOpenChange} title={t("Shared with", "تمت المشاركة مع")}>
      {log.length ? (
        <div className="space-y-2 pb-2">
          {log.map((x, i) => (
            <div key={x.at} className="flex items-center gap-3 rounded-[14px] bg-surface p-3.5 edge">
              <Seal className="size-8" />
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{x.partner}</span><span className="block text-[12.5px] text-muted">{x.proofs.join(", ")} · {new Date(x.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></span>
              <button type="button" onClick={() => revoke(i)} className="text-[14px] font-semibold text-danger">{t("Revoke", "إلغاء")}</button>
            </div>
          ))}
        </div>
      ) : <p className="py-8 text-center text-[14px] text-muted">{t("You haven't shared a proof yet. Tap one under your card to share it with a partner.", "لم تشارك أي إثبات بعد.")}</p>}
    </AppSheet>
  );
}

/** The seal: a scalloped mark with a tick, used for every verified proof. */
export function Seal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("shrink-0", className)} aria-hidden>
      <path d="M12 1.8l2.2 1.6 2.7-.2 1 2.5 2.4 1.3-.4 2.7 1.4 2.3-1.4 2.3.4 2.7-2.4 1.3-1 2.5-2.7-.2L12 22.2l-2.2-1.6-2.7.2-1-2.5-2.4-1.3.4-2.7L2.7 12l1.4-2.3-.4-2.7 2.4-1.3 1-2.5 2.7.2z" fill="#dfc42b" stroke="#fff" strokeWidth="0.8" />
      <path d="M8 12.2l2.6 2.6L16.2 9" fill="none" stroke="#062818" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A code pattern for the back of the card: three finder squares and a seeded grid. */
function FakeQr({ seed, className }: { seed: string; className?: string }) {
  const n = 25;
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const bit = (x: number, y: number) => { const v = Math.imul(h ^ (x * 73856093) ^ (y * 19349663), 2654435761) >>> 0; return (v >> 7) & 1; };
  const finder = (x: number, y: number) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!finder(x, y) && bit(x, y)) cells.push(<rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" />);
  const F = ({ x, y }: { x: number; y: number }) => <g><rect x={x} y={y} width="7" height="7" fill="#0d1a15" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#f6f5ef" /><rect x={x + 2} y={y + 2} width="3" height="3" fill="#0d1a15" /></g>;
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className={className} shapeRendering="crispEdges" aria-hidden>
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#f6f5ef" />
      <g fill="#0d1a15">{cells}</g>
      <F x={0} y={0} /><F x={n - 7} y={0} /><F x={0} y={n - 7} />
    </svg>
  );
}
