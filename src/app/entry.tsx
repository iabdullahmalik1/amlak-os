import * as React from "react";
import { LiveLayer } from "@/chat/call";
import { Video } from "@/ui/video";
import { AnimatePresence, motion } from "motion/react";
import { useOS, usePersona } from "@/os/store";
import { useRoute, go, resetTo } from "@/lib/router";
import { useT, useAgo } from "@/lib/i18n";
import { useAuth, writeSession, clearSession } from "@/lib/otp";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { BrandReveal } from "@/brand/reveal";
import { AppIcon } from "@/brand/metal";
import { useIsMobile } from "@/shell/presenter";
import { EmailCodeFlow } from "@/auth/auth";
import { PhoneStage } from "./phone";
import { MobileApp } from "./shell";
import { APP_SCREENS } from "./index";
import { FirstRun, introSeen } from "./intro";

/* The Amlak app on its own: anyone can open an account with an email code, verify, add money and invest. */

const PERSONA_ROLE: Record<string, string> = { p_aisha: "buyer", p_grace: "tenant", p_ahmed: "landlord", p_omars: "investor", p_james: "overseas" };

function useTheme() {
  const theme = useOS((s) => s.theme);
  React.useEffect(() => { document.documentElement.classList.toggle("dark", theme !== "light"); }, [theme]);
}

export function CustomerApp() {
  useTheme();
  const auth = useAuth("app");
  const mobile = useIsMobile();
  const route = useRoute();
  const [opening, setOpening] = React.useState(() => !sessionStorage.getItem("amlak-app.opened"));
  const person = useOS((s) => (auth?.personId ? s.people.find((p) => p.id === auth.personId) : undefined));

  // Signed in: this tab shows that account; its role follows who the person is. Set before paint, so the first screen does not slide twice.
  React.useLayoutEffect(() => {
    if (!auth?.personId) { useOS.setState({ as: null }); return; }
    useOS.setState({ role: PERSONA_ROLE[auth.personId] ?? "member", as: auth.personId });
    useOS.getState().touchAccount(auth.personId);
  }, [auth?.personId]);

  const signedIn = !!(auth?.personId && person);
  const Screen = APP_SCREENS[route.screen] ?? APP_SCREENS["c.home"];
  React.useEffect(() => { if (signedIn && !APP_SCREENS[route.screen]) go("c.home", undefined, undefined, { replace: true }); }, [signedIn, route.screen]);
  const fullScreen = route.screen === "c.onboarding" || route.screen === "c.kyc" || route.screen === "c.learn";
  const content = !signedIn ? <Welcome /> : <MobileApp mobile={mobile} chrome={!fullScreen} screen={<Screen param={route.param} query={route.query} />} />;

  return (
    <div className="fixed inset-0">
      <PhoneStage mobile={mobile} left={<AppPanel />} right={<ActivityPanel />}>{content}</PhoneStage>
      {signedIn && <LiveLayer portal="app-portal" />}
      <AnimatePresence>{opening && <BrandReveal key="o" variant="short" title="Amlak" tagline="Homes, shares and rent, in one account." onDone={() => { sessionStorage.setItem("amlak-app.opened", "1"); setOpening(false); }} />}</AnimatePresence>
    </div>
  );
}

const SAMPLE_NAMES = ["layla.haddad", "omar.qasim", "sara.malik", "daniel.reyes", "mariam.saeed", "arjun.mehta", "nora.lindqvist", "yusuf.karim"];

/** For demos: open a fresh account with sample details, or step into one of the sample customers, without an email code. */
function SamplePicker({ onBack }: { onBack: () => void }) {
  const people = useOS((s) => s.people);
  const createAccount = useOS((s) => s.createAccount);
  const enter = (personId: string, email: string, name: string, fresh: boolean) => {
    writeSession("app", { email, personId, name });
    resetTo(fresh ? "c.onboarding" : "c.home");
  };
  const fresh = (country: string) => {
    const base = SAMPLE_NAMES[Math.floor(Math.random() * SAMPLE_NAMES.length)];
    const email = `${base}${Math.floor(1000 + Math.random() * 9000)}@demo.amlak.ae`;
    const p = createAccount(email, country);
    enter(p.id, email, p.name, true);
  };
  const sample = Object.entries(PERSONA_ROLE).map(([id, role]) => ({ p: people.find((x) => x.id === id), role }));
  const label: Record<string, string> = { buyer: "Buying a first home", tenant: "Renting with monthly rent", landlord: "Owns and lets homes", investor: "Holds Property Share and funds", overseas: "Invests from London" };
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {([["AE", "New resident", "UAE Pass"], ["GB", "New overseas", "Passport"]] as const).map(([c, l, s2]) => (
          <button key={c} type="button" onClick={() => fresh(c)} className="flex flex-col items-start gap-2 rounded-[16px] bg-white/[0.08] p-3.5 text-start text-white transition-colors hover:bg-white/[0.12] active:scale-[0.98]">
            <span className="grid size-9 place-items-center rounded-[11px] bg-[#e5cb2e] text-[#062818]"><Icon name="user-plus" className="size-[18px]" /></span>
            <span><span className="block text-[15px] font-semibold">{l}</span><span className="block text-[12px] text-white/55">New account · {s2}</span></span>
          </button>
        ))}
      </div>
      <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white/45">Sample customers</div>
      <div className="divide-y divide-white/[0.07] overflow-hidden rounded-[16px] bg-white/[0.06]">
        {sample.map(({ p, role }) => p && (
          <button key={p.id} type="button" onClick={() => enter(p.id, p.email ?? `${p.id}@demo.amlak.ae`, p.name, false)} className="flex w-full items-center gap-3 px-3.5 py-3 text-start text-white transition-colors hover:bg-white/[0.05]">
            <Avatar person={p} size={38} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{p.name}</span><span className="block truncate text-[12.5px] text-white/55">{label[role]}</span></span>
            <Icon name="chevron-right" className="size-4 text-white/40 rtl:rotate-180" />
          </button>
        ))}
      </div>
      <button type="button" onClick={onBack} className="w-full text-center text-[15px] font-medium text-[#7be3ad]">Back</button>
    </div>
  );
}

function Welcome() {
  const [intro, setIntro] = React.useState(() => !introSeen());
  if (intro) return <FirstRun onDone={() => setIntro(false)} />;
  return <WelcomeActions />;
}

/** Three app moments floating in depth over the footage: an open share offer, rent arriving and a checked title. */
function WelcomeStack() {
  const float = (d: number) => ({ y: [0, -6, 0], transition: { duration: 5 + d, repeat: Infinity, ease: "easeInOut" as const, delay: d } });
  return (
    <div className="relative mx-auto h-[200px] w-full max-w-[330px] [perspective:900px]">
      <motion.div initial={{ opacity: 0, y: 24, rotateX: 18 }} animate={{ opacity: 1, y: 0, rotateX: 10 }} transition={{ duration: 0.8, ease: [0.05, 0.7, 0.1, 1] }} style={{ transformStyle: "preserve-3d" }} className="absolute inset-x-4 top-0">
        <motion.div animate={float(0)} className="rounded-[20px] bg-white/90 p-3.5 text-[#062d1b] shadow-[0_30px_60px_-24px_rgb(0_0_0/0.8)] ring-1 ring-white/70 backdrop-blur-xl">
          <div className="flex items-center gap-2.5">
            <span className="metal-gold grid size-9 place-items-center rounded-[11px] text-[#2b2200]"><Icon name="chart-pie" className="size-[18px]" /></span>
            <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">Sobha Creek Vistas</span><span className="block text-[12px] text-[#062d1b]/60">Property Share · net yield 5.1%</span></span>
            <span className="text-end"><span className="block text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#062d1b]/50">From</span><span className="block text-[14px] font-bold tabular">AED 500</span></span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#062d1b]/10"><motion.span initial={{ width: "0%" }} animate={{ width: "74%" }} transition={{ delay: 0.5, duration: 1.2, ease: [0.2, 0, 0, 1] }} className="block h-full rounded-full bg-[linear-gradient(90deg,#c7a90f,#f2e188)]" /></div>
          <div className="mt-1 flex justify-between text-[11px] text-[#062d1b]/55"><span>74% funded</span><span>Closes 23 Dec</span></div>
        </motion.div>
      </motion.div>
      <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35, duration: 0.7, ease: [0.05, 0.7, 0.1, 1] }} className="absolute -end-1 bottom-9 w-[190px]" style={{ transform: "translateZ(60px)" }}>
        <motion.div animate={float(0.8)} className="flex items-start gap-2 rounded-[18px] bg-[#0b1512]/80 p-2.5 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.8)] ring-1 ring-white/15 backdrop-blur-xl">
          <AppIcon size={28} /><span className="min-w-0"><span className="block text-[11px] font-semibold text-white/60">AMLAK · now</span><span className="block text-[12.5px] font-semibold leading-snug">Rent received</span><span className="block text-[12px] tabular text-white/70">AED 21.33 · your 120 shares</span></span>
        </motion.div>
      </motion.div>
      <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.55, duration: 0.7, ease: [0.05, 0.7, 0.1, 1] }} className="absolute -start-1 bottom-0">
        <motion.div animate={float(1.6)} className="flex items-center gap-2 rounded-full bg-white/90 py-1.5 pe-3 ps-1.5 text-[#062d1b] shadow-[0_20px_40px_-18px_rgb(0_0_0/0.8)]">
          <img src={`${import.meta.env.BASE_URL}site/partners/dld.webp`} alt="" className="size-6 rounded-full bg-white object-cover" /><span className="text-[12px] font-semibold">Title checked with DLD</span><Icon name="badge-check" className="size-4 text-[#0c653a]" />
        </motion.div>
      </motion.div>
    </div>
  );
}

function WelcomeActions() {
  const [mode, setMode] = React.useState<null | "signup" | "signin" | "sample">(null);
  const createAccount = useOS((s) => s.createAccount);
  const onVerified = (email: string, country: string) => {
    const st = useOS.getState();
    const acct = st.accounts.find((a) => a.email === email);
    const known = acct ? st.people.find((p) => p.id === acct.personId) : st.people.find((p) => p.email?.toLowerCase() === email && PERSONA_ROLE[p.id]);
    const person = known ?? createAccount(email, country);
    writeSession("app", { email, personId: person.id, name: person.name });
    const kyc = useOS.getState().kyc.find((k) => k.personId === person.id);
    resetTo(kyc && kyc.status === "draft" && !known ? "c.onboarding" : "c.home");
  };
  return (
    <div className="relative h-full overflow-hidden bg-[#03110d] text-white" style={{ paddingTop: "var(--status-h)" }}>
      <Video clip="p-marina" lazy={false} className="absolute inset-0 size-full scale-[1.06]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(3_17_13/0.25)_0%,rgb(3_17_13/0.55)_38%,#03110d_70%)]" />
      <div className="absolute inset-x-0 top-0 h-[55%] bg-[radial-gradient(80%_60%_at_50%_30%,rgb(223_196_43/0.16),transparent_70%)]" />
      <div className="relative flex h-full flex-col px-6 pb-[30px]">
        <div className="mt-5 flex items-center gap-2.5"><AppIcon size={36} /><span className="text-[20px] font-semibold tracking-[-0.02em]">Amlak</span><span className="ms-auto rounded-full bg-white/12 px-2.5 py-1 text-[12px] font-semibold text-white/85 backdrop-blur">عربي</span></div>
        <AnimatePresence mode="wait">
          {!mode ? (
            <motion.div key="w" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }} className="mt-auto">
              <WelcomeStack />
              <h1 className="mt-6 text-[32px] font-bold leading-[1.06] tracking-[-0.03em]">Own a share of Dubai, from AED 500.</h1>
              <p className="mt-2.5 text-[15.5px] leading-relaxed text-white/70">Buy, rent and own shares of ready, rented homes, with home finance from partner banks. One account, from anywhere.</p>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {([["dld", "DLD", "checked titles"], ["sharia", "Sharia", "compliant"], ["uaepass", "UAE PASS", "sign-in"]] as const).map(([k, a, b2]) => (
                  <div key={k} className="flex items-center gap-2 rounded-[14px] bg-white/[0.08] p-2 ring-1 ring-white/10 backdrop-blur-md">
                    {k === "sharia" ? <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-[#0c653a] text-[#f2e188]"><Icon name="scale" className="size-4" /></span> : <img src={`${import.meta.env.BASE_URL}site/partners/${k}.webp`} alt="" className="size-8 shrink-0 rounded-[9px] bg-white object-cover" />}
                    <span className="min-w-0 text-[11.5px] font-semibold leading-tight text-white/90">{a}<span className="block font-medium text-white/60">{b2}</span></span>
                  </div>
                ))}
              </div>
              <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => setMode("signup")} className="mt-6 flex h-[54px] w-full items-center justify-center rounded-[16px] bg-[linear-gradient(180deg,#f2dc58,#d6ba20)] text-[17px] font-semibold text-[#1d1700] shadow-[0_1px_0_rgb(255_255_255/0.5)_inset,0_16px_36px_-16px_rgb(223_196_43/0.9)]">Open an account</motion.button>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => setMode("signin")} className="flex h-[52px] items-center justify-center rounded-[16px] bg-white/12 text-[16px] font-semibold ring-1 ring-white/15 backdrop-blur">Sign in</motion.button>
                <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => setMode("signin")} className="flex h-[52px] items-center justify-center gap-2 rounded-[16px] bg-black text-[14px] font-semibold ring-1 ring-white/20" aria-label="Sign in with UAE PASS"><img src={`${import.meta.env.BASE_URL}site/partners/uaepass.webp`} alt="" className="size-6 rounded-[6px]" />UAE PASS</motion.button>
              </div>
              <div className="mt-3 text-center text-[12.5px] font-semibold uppercase tracking-[0.08em] text-white/50">Or look around first</div>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {([["Buy", "home", "c.explore", { purpose: "sale" }], ["Rent", "key", "c.explore", { purpose: "rent" }], ["Invest", "chart-pie", "c.invest", undefined], ["Finance", "landmark", "c.finance", undefined]] as const).map(([label, icon, screen, q]) => (
                  <button key={label} type="button" onClick={() => { const p = createAccount(`guest-${Date.now().toString(36)}@guest.amlak.ae`, "AE"); writeSession("app", { email: p.email ?? "guest", personId: p.id, name: "Guest" }); resetTo(screen, undefined, q); }} className="flex h-[60px] flex-col items-center justify-center gap-1 rounded-[14px] bg-white/[0.07] text-[12.5px] font-semibold text-white ring-1 ring-white/10 active:bg-white/15">
                    <Icon name={icon} className="size-[18px] text-[#f2e188]" />{label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setMode("sample")} className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 text-[14px] font-semibold text-white/75"><Icon name="wand-sparkles" className="size-4" />Try it with sample data</button>
            </motion.div>
          ) : (
            <motion.div key="f" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }} className="dark mt-auto rounded-[26px] bg-[#0b1512]/90 p-5 text-foreground backdrop-blur-2xl">
              <div className="mb-1 text-[24px] font-bold tracking-[-0.02em] text-white">{mode === "signup" ? "Open your account" : mode === "sample" ? "Try it with sample data" : "Welcome back"}</div>
              <div className="mb-5 text-[14px] text-white/60">{mode === "signup" ? "We'll email you a code. No password to remember." : mode === "sample" ? "Open a new account and fill each step in one tap, or step into a sample customer." : "Enter your email and we'll send you a code."}</div>
              {mode === "sample" ? <SamplePicker onBack={() => setMode(null)} /> : <EmailCodeFlow mode="app" signup={mode === "signup"} onVerified={onVerified} onBack={() => setMode(null)} />}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="mt-3 text-center text-[11px] text-white/45">Amlak Finance PJSC, Dubai. A working prototype; figures are illustrative.</div>
      </div>
    </div>
  );
}

function AppPanel() {
  const t = useT();
  const auth = useAuth("app");
  const me = usePersona();
  const lang = useOS((s) => s.lang);
  const setLang = useOS((s) => s.setLang);
  const theme = useOS((s) => s.theme);
  const setTheme = useOS((s) => s.setTheme);
  const file = useOS((s) => s.kyc.find((k) => k.personId === auth?.personId));
  const base = import.meta.env.BASE_URL;
  const kycLabel = !file ? (auth ? "Verified" : "") : file.status === "approved" ? "Verified" : file.status === "draft" ? `${file.steps.length} of 8 steps` : file.status === "info" ? "More information needed" : file.status === "rejected" ? "Declined" : "In review";
  return (
    <aside className="hidden w-[320px] shrink-0 flex-col border-e border-white/[0.07] p-6 lg:flex xl:w-[360px] xl:p-8">
      <a href={base} className="flex items-center gap-3"><AmlakTile size={52} className="rounded-[14px]" /><span><span className="block text-[20px] font-semibold tracking-[-0.02em]">Amlak app</span><span className="block text-[13px] text-white/55">{t("Accounts for anyone, anywhere", "حسابات للجميع")}</span></span></a>
      {auth?.personId ? (
        <>
          <div className="mt-7 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
            <Avatar person={me} size={44} />
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{me.name}</span><span className="block truncate text-[13px] text-white/55">{auth.email}</span></span>
          </div>
          <dl className="mt-3 divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] text-[13px]">
            {[[t("Verification", "التحقق"), kycLabel], [t("Signed in", "الدخول"), t("Email code", "رمز البريد")], [t("Session", "الجلسة"), t("30 days on this browser", "٣٠ يوماً")]].map(([k, v]) => <div key={k} className="flex items-center justify-between px-4 py-3"><dt className="text-white/55">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
        </>
      ) : (
        <div className="mt-7 space-y-3 text-[14px] text-white/70">
          {[["user-plus", "Open an account with your email"], ["shield-check", "Verify with a digital ID or your documents"], ["wallet", "Add money in five currencies"], ["trending-up", "Own shares in rented homes from AED 500"]].map(([i, l]) => <div key={l} className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-white/[0.06]"><Icon name={i} className="size-[18px] text-[#4fd18e]" /></span>{l}</div>)}
        </div>
      )}
      <div className="mt-6 text-[12px] font-medium text-white/55">{t("Language", "اللغة")}</div>
      <Toggle value={lang} onChange={setLang} options={[["en", "English"], ["ar", "العربية"]]} />
      <div className="mt-4 text-[12px] font-medium text-white/55">{t("Appearance", "المظهر")}</div>
      <Toggle value={theme === "light" ? "light" : "dark"} onChange={setTheme} options={[["dark", t("Dark", "داكن")], ["light", t("Light", "فاتح")]]} />
      {auth && <button type="button" onClick={() => { clearSession("app"); resetTo("c.home"); }} className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.08] text-[13px] font-medium text-white/80 hover:bg-white/[0.05]"><Icon name="log-out" className="size-4" />{t("Sign out", "تسجيل الخروج")}</button>}
      <div className="mt-auto space-y-2 pt-6 text-[13px]">
        <a href={`${base}admin/`} className="flex items-center gap-2 text-white/60 hover:text-white"><Icon name="shield-check" className="size-4" />Admin panel</a>
        <a href={`${base}demo/`} className="flex items-center gap-2 text-white/60 hover:text-white"><Icon name="layout-grid" className="size-4" />Platform views</a>
        <div className="pt-4"><PoweredByDao height={22} /></div>
      </div>
    </aside>
  );
}

function Toggle<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-1 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1" role="radiogroup">
      {options.map(([v, label]) => <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={cn("h-10 rounded-xl text-[13px] font-medium transition-colors", value === v ? "bg-[#0c653a]/45 text-white shadow-[inset_0_0_0_1px_rgb(31_164_99/0.55)]" : "text-white/55 hover:text-white")}>{label}</button>)}
    </div>
  );
}

/** What happened on this account, as it happens, wherever it was done. */
function ActivityPanel() {
  const t = useT();
  const ago = useAgo();
  const auth = useAuth("app");
  const me = usePersona();
  const events = useOS((s) => s.events);
  const msgs = useOS((s) => s.messages);
  const chats = useOS((s) => s.chats);
  if (!auth?.personId) return <aside className="hidden w-[320px] shrink-0 2xl:block 2xl:w-[360px]" />;
  const mine = chats.filter((c) => c.members.includes(me.id)).map((c) => c.id);
  const feed = [
    ...msgs.filter((m) => mine.includes(m.chatId) && m.from !== me.id).slice(-4).map((m) => ({ id: m.id, at: m.at, icon: "message-circle", title: "New message", detail: m.text, go: () => go("c.chat", m.chatId) })),
    ...events.filter((e) => e.detail.includes(me.name) || e.detail.includes(auth.email)).slice(0, 4).map((e) => ({ id: e.id, at: e.at, icon: "bell", title: e.title, detail: e.detail, go: () => go("c.home") })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  return (
    <aside className="hidden w-[300px] shrink-0 flex-col p-6 xl:flex 2xl:w-[360px] 2xl:p-8">
      <div className="flex items-center gap-2 text-[12px] font-medium text-white/55"><span className="size-1.5 rounded-full bg-[#30d158] shadow-[0_0_8px_#30d158]" />{t("Live on this account", "مباشر على هذا الحساب")}</div>
      <div className="mt-3 space-y-2">
        <AnimatePresence initial={false}>
          {feed.map((e) => (
            <motion.button key={e.id} type="button" onClick={e.go} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex w-full gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3 text-start backdrop-blur-xl hover:bg-white/[0.07]">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#0c653a]/50"><Icon name={e.icon} className="size-4 text-[#4fd18e]" /></span>
              <span className="min-w-0 flex-1"><span className="flex justify-between gap-2"><span className="truncate text-[13px] font-semibold">{e.title}</span><span className="shrink-0 text-[11px] text-white/45">{ago(e.at)}</span></span><span className="line-clamp-2 text-[12px] text-white/60">{e.detail}</span></span>
            </motion.button>
          ))}
        </AnimatePresence>
        {!feed.length && <div className="rounded-2xl border border-dashed border-white/10 p-4 text-[13px] text-white/45">{t("Messages and updates from Amlak appear here as they happen.", "تظهر الرسائل والتحديثات هنا")}</div>}
      </div>
    </aside>
  );
}
