import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { cn } from "@/lib/utils";
import { finish, go } from "@/lib/router";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { kycFor, SIGNUP_COUNTRIES, FLAG, DIAL, type IdOption } from "@/lib/kyc-countries";
import type { KycFile } from "@/os/types";
import { AppSheet, Btn, Chip, Done, Ring, Steps, AppEmpty } from "./ui";

/* Opening an account: identity, liveness, address, tax, investor profile and declarations, then the checks. */

const STEPS = ["about", "identity", "liveness", "address", "tax", "profile", "declare", "review"] as const;
type StepKey = (typeof STEPS)[number];
const TITLE: Record<StepKey, string> = {
  about: "About you", identity: "Verify your identity", liveness: "Take a selfie", address: "Your address", tax: "Tax residency",
  profile: "Your investor profile", declare: "Declarations", review: "Review and submit",
};

const input = "h-[50px] w-full rounded-[14px] bg-surface px-4 text-[17px] outline-none edge placeholder:text-subtle focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand)_30%,transparent)]";

function F({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <label className="block"><span className="mb-1.5 block px-1 text-[13px] font-medium text-muted">{label}</span>{children}{hint && <span className="mt-1 block px-1 text-[12px] text-subtle">{hint}</span>}</label>;
}
function Select({ value, onChange, options }: { value?: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <span className="relative block">
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={cn(input, "appearance-none pe-10")}>
        <option value="" disabled>Select</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <Icon name="chevron-down" className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </span>
  );
}

export function Onboarding() {
  const me = usePersona();
  const file = useOS((s) => s.kyc.find((k) => k.personId === me.id));
  const save = useOS((s) => s.saveKyc);
  const submit = useOS((s) => s.submitKyc);
  const first = STEPS.findIndex((s) => !file?.steps.includes(s));
  const [at, setAt] = React.useState(Math.max(0, first));
  const [dir, setDir] = React.useState(1);
  const [d, setD] = React.useState<Partial<KycFile>>(() => ({ ...file }));
  const patch = (p: Partial<KycFile>) => setD((x) => ({ ...x, ...p }));
  const key = STEPS[at];
  const country = d.country ?? "AE";
  const kyc = kycFor(country);

  if (file && file.status !== "draft" && file.status !== "info") return <KycStatus />;

  const valid: Record<StepKey, boolean> = {
    about: !!(d.firstName && d.lastName && d.dob && d.nationality && d.phone),
    identity: !!(d.idType && (d.digitalId || d.docScore)),
    liveness: !!d.liveness,
    address: !!(d.address && d.city && d.addressDoc),
    tax: !!(d.taxCountry && (d.taxId || d.taxCountry === "AE")) && d.usPerson !== undefined,
    profile: !!(d.employment && d.income && d.sourceOfFunds?.length && d.plannedAmount && d.experience && d.objective),
    declare: d.pep !== undefined && !!d.note,
    review: true,
  };
  const next = () => {
    save(me.id, d, key);
    if (key === "review") { submit(me.id); return; }
    setDir(1); setAt(Math.min(STEPS.length - 1, at + 1));
  };
  const back = () => { if (at === 0) { finish("c.home"); return; } setDir(-1); setAt(at - 1); };
  // One tap for demos: every step filled with believable details for this person, then straight to the review.
  const sample = () => {
    const [first, ...rest] = me.name.split(" ");
    const ae = country === "AE";
    const full: Partial<KycFile> = {
      ...d, firstName: d.firstName || first, lastName: d.lastName || rest.join(" ") || "Haddad", dob: d.dob || "1990-06-21", nationality: d.nationality || (ae ? "JO" : country), country, residency: ae ? "resident" : "overseas",
      phone: d.phone || `${DIAL[country] ?? "+971"} 50 418 2290`,
      idType: kyc.ids[0]?.digital?.name ?? kyc.ids[0]?.label ?? "Passport", ...(kyc.ids[0]?.digital ? { digitalId: kyc.ids[0].digital.provider } : { docScore: 98 }), idNumber: ae ? "784-1990-5521873-2" : "P5521873", idExpiry: "2030-06-20",
      liveness: 99, address: ae ? "Marina Gate 1, Apartment 2405, Dubai Marina" : "14 Kensington Court", city: ae ? "Dubai" : "London", postcode: ae ? "" : "W8 5DL", addressDoc: kycFor(country).address[0],
      taxCountry: country, taxId: ae ? "" : "QQ123456C", usPerson: false,
      employment: "Employed", employer: "Emirates NBD", income: "AED 150K to 500K", sourceOfFunds: ["Salary", "Savings"], plannedAmount: "AED 25K to 100K", experience: "Some", objective: "Both",
      pep: false, note: me.name,
    };
    setD(full);
    STEPS.forEach((k) => save(me.id, full, k));
    setDir(1); setAt(STEPS.length - 1);
  };

  return (
    <div className="flex h-full flex-col bg-background" style={{ paddingTop: "var(--status-h)" }}>
      <div className="flex h-11 shrink-0 items-center gap-2 px-2">
        <button type="button" onClick={back} className="grid size-9 place-items-center rounded-full text-brand-ink" aria-label="Back"><Icon name="chevron-left" className="size-6 rtl:rotate-180" /></button>
        <div className="flex-1 text-center text-[13px] font-semibold text-muted">Step {at + 1} of {STEPS.length}</div>
        {key !== "review" && <button type="button" onClick={sample} className="inline-flex h-8 items-center gap-1 rounded-full bg-surface-3 px-2.5 text-[13px] font-semibold text-brand-ink" aria-label="Fill every step with sample details"><Icon name="wand-sparkles" className="size-3.5" />Sample</button>}
        <button type="button" onClick={() => { save(me.id, d); finish("c.home"); }} className="px-2 text-[15px] font-medium text-brand-ink">Later</button>
      </div>
      <div className="px-5"><Steps at={at} total={STEPS.length} /></div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div key={key} custom={dir} initial={{ x: `${dir * 30}%`, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: `${dir * -20}%`, opacity: 0 }} transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
            className="absolute inset-0 overflow-y-auto px-5 pb-40 pt-5 scrollbar-none">
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em]">{TITLE[key]}</h1>
            <div className="mt-5 space-y-4">
              {key === "about" && <About d={d} patch={patch} />}
              {key === "identity" && <Identity d={d} patch={patch} options={kyc.ids} />}
              {key === "liveness" && <Liveness d={d} patch={patch} />}
              {key === "address" && <Address d={d} patch={patch} docs={kyc.address} />}
              {key === "tax" && <Tax d={d} patch={patch} taxLabel={kycFor(d.taxCountry ?? country).taxId} />}
              {key === "profile" && <Profile d={d} patch={patch} />}
              {key === "declare" && <Declare d={d} patch={patch} />}
              {key === "review" && <Review d={d} onEdit={(s) => { setDir(-1); setAt(STEPS.indexOf(s)); }} />}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-background/95 px-5 pb-[30px] pt-3 backdrop-blur-xl">
        {file?.status === "info" && file.note && <div className="mb-2 rounded-[12px] bg-gold-soft px-3 py-2 text-[13px] text-gold-ink">{file.note}</div>}
        <Btn className="w-full" disabled={!valid[key]} onClick={next}>{key === "review" ? "Submit" : "Continue"}</Btn>
      </div>
    </div>
  );
}

type P = { d: Partial<KycFile>; patch: (p: Partial<KycFile>) => void };

function About({ d, patch }: P) {
  const country = d.country ?? "AE";
  return (
    <>
      <QuickFill d={d} patch={patch} />
      <div className="grid grid-cols-2 gap-3">
        <F label="First name"><input className={input} value={d.firstName ?? ""} onChange={(e) => patch({ firstName: e.target.value })} autoComplete="given-name" /></F>
        <F label="Last name"><input className={input} value={d.lastName ?? ""} onChange={(e) => patch({ lastName: e.target.value })} autoComplete="family-name" /></F>
      </div>
      <F label="Date of birth" hint="You must be 18 or over."><input type="date" autoComplete="bday" className={input} value={d.dob ?? ""} max={new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10)} onChange={(e) => patch({ dob: e.target.value })} /></F>
      <F label="Nationality"><Select value={d.nationality} onChange={(v) => patch({ nationality: v })} options={SIGNUP_COUNTRIES.map(([c, n]) => [c, `${FLAG(c)}  ${n}`])} /></F>
      <F label="Country of residence"><Select value={country} onChange={(v) => patch({ country: v, residency: v === "AE" ? "resident" : "overseas", taxCountry: v })} options={SIGNUP_COUNTRIES.map(([c, n]) => [c, `${FLAG(c)}  ${n}`])} /></F>
      <F label="Mobile number">
        <span className="flex gap-2">
          <span className={cn(input, "flex w-[92px] shrink-0 items-center gap-1.5 text-[16px]")}>{FLAG(country)} {DIAL[country] ?? "+"}</span>
          <input className={input} inputMode="tel" autoComplete="tel-national" value={d.phone?.replace(/^\+\d+\s*/, "") ?? ""} onChange={(e) => patch({ phone: `${DIAL[country] ?? "+"} ${e.target.value.replace(/[^\d ]/g, "")}` })} placeholder="50 123 4567" />
        </span>
      </F>
    </>
  );
}

/** Fill the form from a government digital ID (UAE Pass, Nafath, Singpass) or the Amlak profile, with the customer's consent. */
function QuickFill({ d, patch }: P) {
  const me = usePersona();
  const country = d.country ?? "AE";
  const digital = kycFor(country).ids.find((x) => x.digital)?.digital;
  const [open, setOpen] = React.useState(false);
  const [st, setSt] = React.useState<"ask" | "wait" | "ok">("ask");
  const [from, setFrom] = React.useState<string | null>(null);
  const complete = !!(d.firstName && d.lastName && d.dob && d.nationality && d.phone);
  const source = digital?.name ?? "your Amlak profile";
  const fill = () => {
    const [first, ...rest] = me.name.split(" ");
    const nat = SIGNUP_COUNTRIES.find(([, n]) => n.toLowerCase() === (me.nationality ?? "").toLowerCase())?.[0] ?? country;
    const local = me.phone?.replace(/^\+\d+\s*/, "") ?? "50 412 7781";
    patch({
      firstName: d.firstName || first, lastName: d.lastName || rest.join(" "), dob: d.dob || "1989-03-14", nationality: d.nationality || nat, phone: d.phone || `${DIAL[country] ?? "+"} ${local}`,
      city: d.city || me.city || (country === "AE" ? "Dubai" : undefined),
      ...(digital ? { idType: digital.name, digitalId: digital.provider, idNumber: country === "AE" ? `784-1989-${String(4000000 + (me.id.length * 7919) % 5000000)}-1` : undefined, idExpiry: "2029-03-13" } : {}),
    });
    setFrom(source);
  };
  if (from) return <div className="flex items-center gap-2.5 rounded-[14px] bg-success-soft px-4 py-3 text-[14px] text-success"><Icon name="circle-check" className="size-5 shrink-0" /><span className="flex-1">Filled from {from}{digital ? ", identity included" : ""}. Change anything that is not right.</span></div>;
  if (complete) return null;
  return (
    <>
      <button type="button" onClick={() => { if (digital) { setSt("ask"); setOpen(true); } else fill(); }} className="flex w-full items-center gap-3 rounded-[18px] bg-[#111] p-4 text-start text-white dark:bg-white dark:text-black">
        <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-white/10 dark:bg-black/10"><Icon name={digital ? "fingerprint" : "wand-sparkles"} className="size-6" /></span>
        <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">Fill with {source}</span><span className="block text-[13px] opacity-70">{digital ? "Name, date of birth, nationality, mobile and ID in one step" : "Use the details already on your account"}</span></span>
        <Icon name="chevron-right" className="size-5 opacity-60 rtl:rotate-180" />
      </button>
      <div className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-subtle"><span className="h-px flex-1 bg-[var(--border)]" />or type them<span className="h-px flex-1 bg-[var(--border)]" /></div>
      {digital && (
        <AppSheet open={open} onOpenChange={setOpen} title={digital.name}>
          {st === "ask" ? (
            <div className="space-y-4 pb-2">
              <p className="text-[15px] text-muted">{digital.name} will share these details with Amlak to open your account. You can change them before you submit.</p>
              <div className="rounded-[16px] bg-surface p-4 edge">{["Full name", "Date of birth", "Nationality", "Mobile number", "ID number and expiry"].map((x) => <div key={x} className="flex items-center gap-2 py-1 text-[14px]"><Icon name="check" className="size-4 text-brand-ink" />{x}</div>)}</div>
              <Btn className="w-full !bg-[#111] text-white dark:!bg-white dark:text-black" icon="fingerprint" onClick={() => { setSt("wait"); setTimeout(() => setSt("ok"), 1800); setTimeout(() => { fill(); setOpen(false); }, 2500); }}>Continue with {digital.name}</Btn>
            </div>
          ) : (
            <div className="flex flex-col items-center py-8 text-center">
              {st === "wait" ? <span className="size-12 animate-spin rounded-full border-[3px] border-brand border-r-transparent" /> : <span className="grid size-14 place-items-center rounded-full bg-brand text-white"><Icon name="check" className="size-8" /></span>}
              <div className="mt-4 text-[17px] font-semibold">{st === "wait" ? `Approve the request in ${digital.name}` : "Details received"}</div>
              <div className="mt-1 text-[14px] text-muted">{st === "wait" ? "We've sent a notification to your phone." : "Filling the form"}</div>
            </div>
          )}
        </AppSheet>
      )}
    </>
  );
}

function Identity({ d, patch, options }: P & { options: IdOption[] }) {
  const [digital, setDigital] = React.useState<IdOption | null>(null);
  const [scan, setScan] = React.useState<IdOption | null>(null);
  const done = d.digitalId || d.docScore;
  return (
    <>
      {done ? (
        <div className="flex items-center gap-3 rounded-[18px] bg-brand-soft/70 p-4">
          <span className="grid size-11 place-items-center rounded-full bg-brand text-white"><Icon name="badge-check" className="size-6" /></span>
          <div className="min-w-0 flex-1"><div className="text-[16px] font-semibold">{d.idType} verified</div><div className="text-[13px] text-muted">{d.digitalId ? `Data received from ${d.digitalId}` : `Document check ${d.docScore}% · ${d.idNumber}`}</div></div>
          <button type="button" onClick={() => patch({ digitalId: undefined, docScore: undefined, idType: undefined })} className="text-[14px] font-medium text-brand-ink">Redo</button>
        </div>
      ) : (
        <p className="text-[15px] text-muted">Choose one. A digital ID is the fastest.</p>
      )}
      <div className="space-y-2.5">
        {options.map((o) => (
          <button key={o.key} type="button" onClick={() => (o.digital ? setDigital(o) : setScan(o))} className={cn("flex w-full items-center gap-3 rounded-[18px] bg-surface p-4 text-start edge active:scale-[0.99]", d.idType === o.label && "shadow-[inset_0_0_0_2px_var(--brand)]")}>
            <span className={cn("grid size-11 place-items-center rounded-[12px]", o.digital ? "bg-[#111] text-white dark:bg-white dark:text-black" : "bg-surface-3")}>
              {o.key === "uae-pass" ? <img src={`${import.meta.env.BASE_URL}logos/x-uaepass.png`} alt="" className="size-7 rounded-[6px] bg-white object-contain p-0.5" /> : <Icon name={o.digital ? "fingerprint" : o.key.includes("passport") ? "book-user" : "id-card"} className="size-6" />}
            </span>
            <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{o.label}</span><span className="block text-[13px] text-muted">{o.digital ? "Approve in the app, no scan" : o.sides === "photo page" ? "Photo page" : "Front and back"}</span></span>
            {o.digital && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-ink">Fastest</span>}
            <Icon name="chevron-right" className="size-5 text-gray-8 rtl:rotate-180" />
          </button>
        ))}
      </div>
      <DigitalIdSheet option={digital} onClose={() => setDigital(null)} onDone={(name) => { const [f, ...l] = name.split(" "); patch({ idType: digital!.label, digitalId: digital!.digital!.provider, idNumber: d.country === "AE" ? "784-1990-" + String(Math.floor(1e6 + Math.random() * 8e6)) + "-2" : undefined, firstName: d.firstName || f, lastName: d.lastName || l.join(" ") }); setDigital(null); }} person={`${d.firstName ?? ""} ${d.lastName ?? ""}`.trim()} />
      <DocScanSheet option={scan} onClose={() => setScan(null)} onDone={(num) => { patch({ idType: scan!.label, docScore: 97 + Math.floor(Math.random() * 3), idNumber: num, idExpiry: new Date(Date.now() + 4 * 365 * 864e5).toISOString().slice(0, 10) }); setScan(null); }} name={`${d.firstName ?? ""} ${d.lastName ?? ""}`.trim()} />
    </>
  );
}

function DigitalIdSheet({ option, onClose, onDone, person }: { option: IdOption | null; onClose: () => void; onDone: (name: string) => void; person: string }) {
  const [st, setSt] = React.useState<"ask" | "wait" | "ok">("ask");
  React.useEffect(() => { if (option) setSt("ask"); }, [option]);
  if (!option) return null;
  const name = option.digital!.name;
  return (
    <AppSheet open={!!option} onOpenChange={(o) => !o && onClose()} title={name}>
      {st === "ask" && (
        <div className="space-y-4 pb-2">
          <p className="text-[15px] text-muted">{name} will share your name, date of birth, nationality and ID number with Amlak. Nothing else.</p>
          <div className="rounded-[16px] bg-surface p-4 edge">{["Full name", "Date of birth", "Nationality", "ID number and expiry", "Photo"].map((x) => <div key={x} className="flex items-center gap-2 py-1 text-[14px]"><Icon name="check" className="size-4 text-brand-ink" />{x}</div>)}</div>
          <Btn className="w-full !bg-[#111] text-white dark:!bg-white dark:text-black" icon="fingerprint" onClick={() => { setSt("wait"); setTimeout(() => setSt("ok"), 2200); setTimeout(() => onDone(person || "Member"), 3000); }}>Continue with {name}</Btn>
        </div>
      )}
      {st !== "ask" && (
        <div className="flex flex-col items-center py-8 text-center">
          {st === "wait" ? <span className="size-12 animate-spin rounded-full border-[3px] border-brand border-r-transparent" /> : <span className="grid size-14 place-items-center rounded-full bg-brand text-white"><Icon name="check" className="size-8" /></span>}
          <div className="mt-4 text-[17px] font-semibold">{st === "wait" ? `Approve the request in ${name}` : "Details received"}</div>
          <div className="mt-1 text-[14px] text-muted">{st === "wait" ? "We've sent a notification to your phone." : "Returning to Amlak"}</div>
        </div>
      )}
    </AppSheet>
  );
}

function DocScanSheet({ option, onClose, onDone, name }: { option: IdOption | null; onClose: () => void; onDone: (num: string) => void; name: string }) {
  const [side, setSide] = React.useState(0);
  const [p, setP] = React.useState(0);
  const sides = option?.sides === "front and back" ? ["Front", "Back"] : [option?.sides === "photo page" ? "Photo page" : "Front"];
  React.useEffect(() => { if (option) { setSide(0); setP(0); } }, [option]);
  React.useEffect(() => {
    if (!option || p >= 1) return;
    const t = setTimeout(() => setP((x) => Math.min(1, x + 0.05)), 70);
    return () => clearTimeout(t);
  }, [option, p]);
  React.useEffect(() => {
    if (!option || p < 1) return;
    const t = setTimeout(() => { if (side < sides.length - 1) { setSide(side + 1); setP(0); } else onDone(option.key.includes("passport") ? `${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${Math.floor(1e7 + Math.random() * 9e7)}` : String(Math.floor(1e9 + Math.random() * 9e9))); }, 700);
    return () => clearTimeout(t);
  }, [p]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!option) return null;
  return (
    <AppSheet open={!!option} onOpenChange={(o) => !o && onClose()} full title={`${option.label}, ${sides[side].toLowerCase()}`}>
      <div className="relative mx-auto mt-2 aspect-[1.586] w-full overflow-hidden rounded-[18px] bg-[#0b1411]">
        <div className="absolute inset-3 rounded-[12px] border-2 border-dashed border-white/25" />
        <div className="absolute inset-6 rounded-[10px] bg-[linear-gradient(135deg,#e9efe9,#cfdcd2)] p-3 text-[#13261c] opacity-90">
          <div className="flex gap-3"><span className="size-16 rounded-[6px] bg-[#b7c9bc]" /><div className="flex-1 space-y-1.5 pt-1">{[70, 55, 80, 40].map((w, i) => <span key={i} className="block h-2 rounded bg-[#9fb3a5]" style={{ width: `${w}%` }} />)}</div></div>
          <div className="mt-3 font-mono text-[9px] tracking-[0.18em] opacity-60">{name ? name.toUpperCase().replace(/ /g, "<<") : "<<<<<<<<"}&lt;&lt;&lt;&lt;&lt;</div>
        </div>
        {p < 1 && <span className="absolute inset-x-6 h-0.5 bg-[#1fa463] shadow-[0_0_16px_4px_rgb(31_164_99/0.6)] [animation:scan_2s_ease-in-out_infinite]" />}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10"><span className="block h-full bg-brand transition-[width]" style={{ width: `${p * 100}%` }} /></div>
      </div>
      <div className="mt-5 text-center text-[16px] font-medium">{p < 1 ? "Hold steady, reading the document" : side < sides.length - 1 ? "Turn it over" : "Document read"}</div>
      <div className="mt-1 text-center text-[13px] text-muted">Good light, no glare, all four corners in the frame.</div>
      <label className="mx-auto mt-6 flex h-11 w-fit cursor-pointer items-center gap-2 rounded-full bg-surface-3 px-4 text-[14px] font-medium">
        <Icon name="upload" className="size-4" />Upload a photo instead
        <input type="file" accept="image/*,application/pdf" className="hidden" onChange={() => setP(1)} />
      </label>
    </AppSheet>
  );
}

function Liveness({ d, patch }: P) {
  const [p, setP] = React.useState(d.liveness ? 1 : 0);
  const [on, setOn] = React.useState(false);
  const prompts = ["Look straight ahead", "Turn your head slowly to the left", "Now to the right", "Blink once"];
  React.useEffect(() => {
    if (!on || p >= 1) return;
    const t = setTimeout(() => setP((x) => Math.min(1, x + 0.025)), 60);
    return () => clearTimeout(t);
  }, [on, p]);
  React.useEffect(() => { if (p >= 1 && !d.liveness) patch({ liveness: 99 }); }, [p]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex flex-col items-center pt-4 text-center">
      <Ring value={p} size={220} stroke={7}>
        <span className="grid size-[196px] place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_40%,#28382f,#0d1512)]">
          {p >= 1 ? <Icon name="check" className="size-20 text-[#4fd18e]" /> : <Icon name="scan-face" className="size-24 text-white/70" strokeWidth={1.2} />}
        </span>
      </Ring>
      <div className="mt-6 text-[17px] font-semibold">{p >= 1 ? "You're verified as a real person" : on ? prompts[Math.min(3, Math.floor(p * 4))] : "Make sure your face is well lit"}</div>
      <div className="mt-1 text-[14px] text-muted">{p >= 1 ? "Face matched to your ID document." : "Takes about 10 seconds."}</div>
      {!on && p < 1 && <Btn className="mt-6 w-full" variant="secondary" icon="camera" onClick={() => setOn(true)}>Start</Btn>}
    </div>
  );
}

function Address({ d, patch, docs }: P & { docs: string[] }) {
  return (
    <>
      <F label="Address"><input className={input} value={d.address ?? ""} onChange={(e) => patch({ address: e.target.value })} autoComplete="street-address" placeholder="Building, street, area" /></F>
      <div className="grid grid-cols-[1.4fr_1fr] gap-3">
        <F label="City"><input className={input} value={d.city ?? ""} onChange={(e) => patch({ city: e.target.value })} autoComplete="address-level2" /></F>
        <F label="Postcode"><input className={input} value={d.postcode ?? ""} onChange={(e) => patch({ postcode: e.target.value })} autoComplete="postal-code" placeholder={d.country === "AE" ? "Optional" : ""} /></F>
      </div>
      <F label="Proof of address">
        <div className="space-y-2">
          {docs.map((x) => (
            <button key={x} type="button" onClick={() => patch({ addressDoc: x })} className={cn("flex w-full items-center gap-3 rounded-[14px] bg-surface px-4 py-3 text-start text-[15px] edge", d.addressDoc === x && "shadow-[inset_0_0_0_2px_var(--brand)]")}>
              <Icon name={d.addressDoc === x ? "circle-check" : "circle"} className={cn("size-5", d.addressDoc === x ? "text-brand-ink" : "text-gray-8")} />{x}
            </button>
          ))}
        </div>
      </F>
      {d.addressDoc && (
        <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-dashed border-[var(--border-strong)] text-[14px] font-medium text-brand-ink">
          <Icon name="upload" className="size-4" />Upload {d.addressDoc.toLowerCase()}
          <input type="file" accept="image/*,application/pdf" className="hidden" />
        </label>
      )}
    </>
  );
}

function Tax({ d, patch, taxLabel }: P & { taxLabel: string }) {
  return (
    <>
      <F label="Country where you pay tax"><Select value={d.taxCountry ?? d.country} onChange={(v) => patch({ taxCountry: v })} options={SIGNUP_COUNTRIES.map(([c, n]) => [c, `${FLAG(c)}  ${n}`])} /></F>
      {(d.taxCountry ?? d.country) !== "AE" && <F label={taxLabel}><input className={input} value={d.taxId ?? ""} onChange={(e) => patch({ taxId: e.target.value })} /></F>}
      <F label="Are you a US citizen or US tax resident?">
        <div className="grid grid-cols-2 gap-2">{[["No", false], ["Yes", true]].map(([l, v]) => <Chip key={String(l)} on={d.usPerson === v} onClick={() => patch({ usPerson: v as boolean })}>{l as string}</Chip>)}</div>
      </F>
      <p className="text-[13px] text-muted">Required under the Common Reporting Standard and FATCA. We share it only with the tax authorities that ask for it.</p>
    </>
  );
}

const CHIPS = (opts: string[], v: string | undefined, set: (x: string) => void) => <div className="flex flex-wrap gap-2">{opts.map((o) => <Chip key={o} on={v === o} onClick={() => set(o)}>{o}</Chip>)}</div>;

function Profile({ d, patch }: P) {
  const funds = ["Salary", "Business income", "Savings", "Sale of property", "Investments", "Inheritance"];
  const pro = d.income === "Over AED 1M" && d.experience === "Experienced";
  React.useEffect(() => { patch({ classification: pro ? "professional" : "retail" }); }, [pro]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <F label="Employment">{CHIPS(["Employed", "Self-employed", "Business owner", "Retired", "Student"], d.employment, (v) => patch({ employment: v }))}</F>
      {["Employed", "Self-employed", "Business owner"].includes(d.employment ?? "") && <F label="Employer or business"><input className={input} value={d.employer ?? ""} onChange={(e) => patch({ employer: e.target.value })} /></F>}
      <F label="Yearly income">{CHIPS(["Under AED 150K", "AED 150K to 500K", "AED 500K to 1M", "Over AED 1M"], d.income, (v) => patch({ income: v }))}</F>
      <F label="Where your money comes from">
        <div className="flex flex-wrap gap-2">{funds.map((o) => { const on = d.sourceOfFunds?.includes(o); return <Chip key={o} on={on} onClick={() => patch({ sourceOfFunds: on ? d.sourceOfFunds!.filter((x) => x !== o) : [...(d.sourceOfFunds ?? []), o] })}>{o}</Chip>; })}</div>
      </F>
      <F label="How much you plan to invest in the first year">{CHIPS(["Under AED 25K", "AED 25K to 100K", "AED 100K to 500K", "Over AED 500K"], d.plannedAmount, (v) => patch({ plannedAmount: v }))}</F>
      <F label="Investing experience">{CHIPS(["None", "Some", "Experienced"], d.experience, (v) => patch({ experience: v }))}</F>
      <F label="What you want">{CHIPS(["Rental income", "Growth", "Both"], d.objective, (v) => patch({ objective: v }))}</F>
      {d.classification && <div className="flex items-center gap-2 rounded-[14px] bg-surface px-4 py-3 text-[14px] edge"><Icon name="badge-check" className="size-5 text-brand-ink" />You'll be classed as a <b className="font-semibold">{d.classification} investor</b>.</div>}
    </>
  );
}

function Declare({ d, patch }: P) {
  const [acc, setAcc] = React.useState<Record<string, boolean>>({});
  const items = ["I'm opening this account for myself, not for anyone else.", "I've read the terms, the privacy notice and the risk disclosure.", "I understand property values and rental income can go down as well as up.", "Products are Sharia-compliant and approved by Amlak's Sharia supervisory committee."];
  const all = items.every((_, i) => acc[i]);
  return (
    <>
      <F label="Are you, or a close family member, a politically exposed person?">
        <div className="grid grid-cols-2 gap-2">{[["No", false], ["Yes", true]].map(([l, v]) => <Chip key={String(l)} on={d.pep === v} onClick={() => patch({ pep: v as boolean })}>{l as string}</Chip>)}</div>
      </F>
      <div className="space-y-2">
        {items.map((x, i) => (
          <button key={i} type="button" onClick={() => setAcc({ ...acc, [i]: !acc[i] })} className="flex w-full items-start gap-3 rounded-[14px] bg-surface px-4 py-3 text-start text-[14px] edge">
            <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-[6px]", acc[i] ? "bg-brand text-white" : "border-2 border-gray-7")}>{acc[i] && <Icon name="check" className="size-3.5" strokeWidth={3} />}</span>{x}
          </button>
        ))}
      </div>
      <F label="Sign by typing your full name" hint="This is your electronic signature."><input className={cn(input, "font-medium italic")} disabled={!all} value={d.note ?? ""} onChange={(e) => patch({ note: e.target.value })} placeholder={all ? "Full name" : "Accept the statements first"} /></F>
    </>
  );
}

function Review({ d, onEdit }: { d: Partial<KycFile>; onEdit: (s: StepKey) => void }) {
  const rows: [StepKey, string, string][] = [
    ["about", "Name", `${d.firstName ?? ""} ${d.lastName ?? ""}`], ["about", "Date of birth", d.dob ?? ""], ["about", "Nationality", d.nationality ?? ""], ["about", "Mobile", d.phone ?? ""],
    ["identity", "Identity", `${d.idType ?? ""}${d.idNumber ? `, ${d.idNumber}` : ""}`], ["liveness", "Selfie", d.liveness ? "Matched" : ""],
    ["address", "Address", [d.address, d.city, d.postcode].filter(Boolean).join(", ")], ["address", "Proof", d.addressDoc ?? ""],
    ["tax", "Tax residency", `${d.taxCountry ?? ""}${d.taxId ? `, ${d.taxId}` : ""}${d.usPerson ? ", US person" : ""}`],
    ["profile", "Employment", [d.employment, d.employer].filter(Boolean).join(", ")], ["profile", "Income", d.income ?? ""], ["profile", "Source of funds", d.sourceOfFunds?.join(", ") ?? ""],
    ["profile", "Plans", `${d.plannedAmount ?? ""}, ${d.objective ?? ""}`], ["profile", "Classification", d.classification ?? ""], ["declare", "Politically exposed", d.pep ? "Yes" : "No"],
  ];
  return (
    <div className="overflow-hidden rounded-[18px] bg-surface edge">
      {rows.map(([s, k, v], i) => (
        <button key={k} type="button" onClick={() => onEdit(s)} className={cn("flex w-full items-start gap-3 px-4 py-3 text-start", i > 0 && "border-t border-[var(--border)]")}>
          <span className="w-[112px] shrink-0 text-[14px] text-muted">{k}</span><span className="min-w-0 flex-1 text-[14px] font-medium">{v}</span><Icon name="pen-line" className="size-4 text-gray-8" />
        </button>
      ))}
    </div>
  );
}

/** After submitting: the automated checks run, then the compliance team or the rules decide. */
export function KycStatus() {
  const me = usePersona();
  const file = useOS((s) => s.kyc.find((k) => k.personId === me.id));
  const decide = useOS((s) => s.decideKyc);
  const [n, setN] = React.useState(0);
  const checks = [
    ["Identity document", file?.digitalId ? file.digitalId : "Sumsub document check", "id-card"],
    ["Face match", "Liveness and face match", "scan-face"],
    ["Sanctions and PEP screening", "LSEG World-Check", "shield-check"],
    ["Address and tax", "Document review", "map-pin"],
  ];
  React.useEffect(() => {
    if (file?.status !== "review" || n >= checks.length) return;
    const t = setTimeout(() => setN(n + 1), 1100);
    return () => clearTimeout(t);
  }, [n, file?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  // Low-risk files clear automatically once every check has passed; others wait for the compliance team.
  React.useEffect(() => {
    if (file?.status !== "review" || n < checks.length || file.risk !== "low") return;
    const t = setTimeout(() => { if (useOS.getState().kyc.find((k) => k.personId === me.id)?.status === "review") decide(me.id, "approved", "rules"); }, 6000);
    return () => clearTimeout(t);
  }, [n, file?.status, file?.risk]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!file) return <div className="h-full bg-background">{me.kyc === "verified" ? <Done title="You're verified" sub="Your identity, address and screening are complete." onDone={() => finish("c.home")} doneLabel="Done" /> : <AppEmpty icon="shield-check" title="Verify your account" text="Verification takes about five minutes with a digital ID or your passport." action="Start" onAction={() => go("c.onboarding")} className="pt-40" />}</div>;
  if (file.status === "approved") return <div className="h-full bg-background"><Done title="You're verified" sub="Your account is open. Add money to start investing." onDone={() => finish("c.wallet", undefined, { add: "1" })} doneLabel="Add money" /></div>;
  return (
    <div className="flex h-full flex-col bg-background px-6" style={{ paddingTop: "calc(var(--status-h) + 40px)" }}>
      <div className="flex flex-col items-center text-center">
        <Avatar person={me} size={72} />
        <h1 className="mt-5 text-[26px] font-bold tracking-[-0.02em]">{file.status === "rejected" ? "We couldn't open your account" : "We're checking your details"}</h1>
        <p className="mt-2 text-[15px] text-muted">{file.status === "rejected" ? "A letter with the reasons is in your documents." : file.risk === "low" ? "This usually takes a minute." : "Our compliance team reviews files like yours within a few hours."}</p>
      </div>
      <div className="mt-8 space-y-2.5">
        {checks.map(([k, v, i], idx) => {
          const st = idx < n ? "done" : idx === n && file.status === "review" ? "run" : "wait";
          return (
            <motion.div key={k} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.06 }} className="flex items-center gap-3 rounded-[16px] bg-surface p-3.5 edge">
              <span className="grid size-10 place-items-center rounded-[12px] bg-surface-3"><Icon name={i} className="size-5" /></span>
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{k}</span><span className="block text-[12px] text-muted">{v}</span></span>
              {st === "done" ? <Icon name="circle-check" className="size-6 text-brand-ink" /> : st === "run" ? <span className="size-5 animate-spin rounded-full border-2 border-brand border-r-transparent" /> : <Icon name="clock" className="size-5 text-gray-8" />}
            </motion.div>
          );
        })}
      </div>
      {n >= checks.length && file.status === "review" && file.risk !== "low" && <div className="mt-4 flex items-center gap-2 rounded-[14px] bg-gold-soft px-4 py-3 text-[14px] text-gold-ink"><Icon name="users" className="size-5" />With the compliance team for a final review.</div>}
      <Btn className="mt-auto mb-[34px] w-full" variant="secondary" icon="message-circle" onClick={() => finish("c.chat", `ch_care_${me.id}`)}>Message Amlak Care</Btn>
    </div>
  );
}
