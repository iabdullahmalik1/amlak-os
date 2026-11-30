import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { sendCode, verifyCode, type Mode } from "@/lib/otp";
import { SIGNUP_COUNTRIES, FLAG } from "@/lib/kyc-countries";

/* Email and code sign-in, shared by the Amlak app and the Amlak team console. */

export function OtpBoxes({ onComplete, disabled, error, fill }: { onComplete: (code: string) => void; disabled?: boolean; error?: boolean; fill?: string }) {
  const [v, setV] = React.useState<string[]>(Array(6).fill(""));
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  React.useEffect(() => { refs.current[0]?.focus(); }, []);
  React.useEffect(() => { if (error) { setV(Array(6).fill("")); refs.current[0]?.focus(); } }, [error]);
  React.useEffect(() => {
    if (fill && fill.length === 6) { setV(fill.split("")); onComplete(fill); }
  }, [fill]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (i: number, d: string) => {
    const next = [...v];
    next[i] = d;
    setV(next);
    if (d && i < 5) refs.current[i + 1]?.focus();
    if (next.every(Boolean)) onComplete(next.join(""));
  };
  return (
    <motion.div animate={error ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.4 }} className="flex justify-center gap-2" dir="ltr">
      {v.map((d, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} value={d} disabled={disabled} inputMode="numeric" autoComplete="one-time-code" aria-label={`Digit ${i + 1}`} maxLength={1}
          onChange={(e) => set(i, e.target.value.replace(/\D/g, "").slice(-1))}
          onKeyDown={(e) => { if (e.key === "Backspace" && !d && i) refs.current[i - 1]?.focus(); }}
          onPaste={(e) => { const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6); if (t.length === 6) { e.preventDefault(); setV(t.split("")); onComplete(t); } }}
          className={cn("h-14 w-11 rounded-[14px] bg-surface text-center text-[24px] font-semibold tabular outline-none transition-shadow edge focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand)_40%,transparent)]", error && "shadow-[0_0_0_2px_var(--danger)]")} />
      ))}
    </motion.div>
  );
}

/** The code arriving as an email notification on this device. Tapping it fills the code. */
export function MailNotice({ code, email, onTap, onClose }: { code: string; email: string; onTap: () => void; onClose: () => void }) {
  React.useEffect(() => { const t = setTimeout(onClose, 14000); return () => clearTimeout(t); }, [onClose]);
  return (
    <motion.button type="button" onClick={onTap} initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -90, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}
      className="absolute inset-x-2.5 top-[calc(var(--status-h,0px)+6px)] z-[90] flex gap-3 rounded-[22px] bg-[rgb(245_245_247/0.94)] p-3 text-start text-black shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] backdrop-blur-2xl dark:bg-[rgb(40_44_42/0.94)] dark:text-white">
      <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-[linear-gradient(180deg,#3aa0ff,#0a6cff)] text-white"><Icon name="mail" className="size-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2"><span className="text-[14px] font-semibold">Amlak</span><span className="text-[12px] opacity-50">now</span></span>
        <span className="block text-[14px] font-medium">Your Amlak code</span>
        <span className="block text-[13px] leading-snug opacity-70"><b className="tabular tracking-[0.12em]">{code}</b> is your code for {email}. It expires in 10 minutes.</span>
      </span>
    </motion.button>
  );
}

type Stage = "email" | "code";

/**
 * Two steps: an email (and country, when opening an account), then the six-digit code.
 * `onVerified` receives the email and the country chosen.
 */
export function EmailCodeFlow({ mode, signup, onVerified, onBack, className, tone = "app" }: {
  mode: Mode; signup?: boolean; onVerified: (email: string, country: string) => void; onBack?: () => void; className?: string; tone?: "app" | "team";
}) {
  const [stage, setStage] = React.useState<Stage>("email");
  const [email, setEmail] = React.useState("");
  const [country, setCountry] = React.useState("AE");
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string>();
  const [err, setErr] = React.useState<string>();
  const [notice, setNotice] = React.useState<string | null>(null);
  const [fill, setFill] = React.useState<string>();
  const [wrong, setWrong] = React.useState(0);
  const [cool, setCool] = React.useState(0);
  React.useEffect(() => { if (!cool) return; const t = setTimeout(() => setCool(cool - 1), 1000); return () => clearTimeout(t); }, [cool]);

  const send = async () => {
    setBusy(true); setErr(undefined);
    const r = await sendCode(email, mode);
    setBusy(false);
    if (!r.ok) { setErr(r.msg); return; }
    setMsg(r.msg); setStage("code"); setCool(30);
    if (r.delivery === "device" && r.code) setTimeout(() => setNotice(r.code!), 900);
  };
  const verify = async (code: string) => {
    setBusy(true); setErr(undefined);
    const r = await verifyCode(email, mode, code);
    setBusy(false);
    if (!r.ok) { setErr(r.msg); setWrong((n) => n + 1); return; }
    setNotice(null);
    onVerified(email.trim().toLowerCase(), country);
  };
  const team = tone === "team";
  return (
    <div className={cn("relative", className)}>
      <AnimatePresence>{notice && <MailNotice key="n" code={notice} email={email} onTap={() => { setFill(notice); setNotice(null); }} onClose={() => setNotice(null)} />}</AnimatePresence>
      <AnimatePresence mode="wait" initial={false}>
        {stage === "email" ? (
          <motion.form key="e" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }} onSubmit={(e) => { e.preventDefault(); void send(); }} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-muted">{team ? "Work email" : "Email"}</span>
              <input type="email" required autoFocus autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={team ? "name@amlakfinance.com" : "you@example.com"}
                className="h-[52px] w-full rounded-[14px] bg-surface px-4 text-[17px] outline-none edge placeholder:text-subtle focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--brand)_30%,transparent)]" />
            </label>
            {signup && (
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-muted">Country of residence</span>
                <span className="relative block">
                  <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[20px]">{FLAG(country)}</span>
                  <select value={country} onChange={(e) => setCountry(e.target.value)} className="h-[52px] w-full appearance-none rounded-[14px] bg-surface pe-10 ps-12 text-[17px] outline-none edge">
                    {SIGNUP_COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
                  </select>
                  <Icon name="chevron-down" className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
                </span>
              </label>
            )}
            {err && <p className="flex items-start gap-2 text-[14px] text-danger"><Icon name="circle-alert" className="mt-0.5 size-4 shrink-0" />{err}</p>}
            <button type="submit" disabled={busy || !email} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-brand text-[17px] font-semibold text-white transition-opacity disabled:opacity-40">
              {busy ? <span className="size-5 animate-spin rounded-full border-2 border-white border-r-transparent" /> : <Icon name="mail" className="size-5" />}{signup ? "Create account" : "Send code"}
            </button>
            {onBack && <button type="button" onClick={onBack} className="w-full text-center text-[15px] font-medium text-brand-ink">Back</button>}
          </motion.form>
        ) : (
          <motion.div key="c" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }} className="space-y-5 text-center">
            <p className="text-[15px] text-muted">{msg}</p>
            <OtpBoxes key={wrong} onComplete={(c) => void verify(c)} disabled={busy} error={!!err} fill={fill} />
            <div className="h-5 text-[14px]">{busy ? <span className="text-muted">Checking…</span> : err ? <span className="text-danger">{err}</span> : null}</div>
            <div className="flex items-center justify-center gap-4 text-[14px] font-medium">
              <button type="button" disabled={cool > 0} onClick={() => void send()} className="text-brand-ink disabled:text-subtle">{cool ? `Send again in ${cool}s` : "Send a new code"}</button>
              <span className="h-4 w-px bg-[var(--border)]" />
              <button type="button" onClick={() => { setStage("email"); setErr(undefined); setNotice(null); }} className="text-brand-ink">Change email</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
