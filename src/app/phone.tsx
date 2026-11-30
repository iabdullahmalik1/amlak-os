import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useOS, usePersona, useRole } from "@/os/store";
import { useT, useAgo } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { Avatar } from "@/ui/kit";
import { AmlakTile, PoweredByDao } from "@/brand/brand";
import { go } from "@/lib/router";

export const PHONE_W = 390;
export const PHONE_H = 844;
export const STATUS_H = { ios: 50, android: 34 } as const;

/**
 * A phone with a status bar, camera cut-out and home indicator. On shorter screens the whole phone is fitted
 * with CSS zoom, which lays the text out again at the smaller size instead of shrinking a picture of it.
 */
export function Phone({ device, height, children, dark }: { device: "ios" | "android"; height: number; children: React.ReactNode; dark: boolean }) {
  const ios = device === "ios";
  const bezel = ios ? 12 : 9;
  const fg = dark ? "#fff" : "#000";
  return (
    <div
      className="relative bg-[linear-gradient(145deg,#2f3432,#0b0d0c_40%,#1d211f)] shadow-[0_60px_140px_-40px_rgb(0_0_0/0.95),inset_0_0_0_1.5px_rgb(255_255_255/0.13)]"
      style={{ width: PHONE_W + bezel * 2, height: height + bezel * 2, padding: bezel, borderRadius: ios ? 62 : 46 }}
    >
      <span aria-hidden className="absolute -left-[3px] top-[150px] h-14 w-[3px] rounded-l bg-[#1b1f1d]" />
      <span aria-hidden className="absolute -left-[3px] top-[220px] h-14 w-[3px] rounded-l bg-[#1b1f1d]" />
      <span aria-hidden className="absolute -right-[3px] top-[190px] h-20 w-[3px] rounded-r bg-[#1b1f1d]" />
      <div className="relative size-full overflow-hidden bg-background" style={{ borderRadius: ios ? 50 : 37 }}>
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[70] flex items-center justify-between font-semibold" style={{ height: STATUS_H[device], color: fg, padding: ios ? "15px 32px 0 36px" : "6px 18px 0 22px", fontSize: ios ? 16 : 13, direction: "ltr" }}>
          <span className="tabular">9:41</span>
          <span className="flex items-center gap-1.5">
            <Icon name="signal" className={ios ? "size-[17px]" : "size-[14px]"} />
            <Icon name="wifi" className={ios ? "size-[17px]" : "size-[14px]"} />
            <svg viewBox="0 0 28 14" className={ios ? "h-[13px] w-[27px]" : "h-[11px] w-[22px]"} fill="none"><rect x="1" y="1" width="23" height="12" rx="3.5" stroke="currentColor" strokeOpacity="0.4" /><rect x="3" y="3" width="17" height="8" rx="2" fill="currentColor" /><path d="M26 5v4" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </span>
        </div>
        {ios ? (
          <span aria-hidden className="absolute left-1/2 top-[11px] z-[71] h-[35px] w-[124px] -translate-x-1/2 rounded-full bg-black" />
        ) : (
          <span aria-hidden className="absolute left-1/2 top-[10px] z-[71] size-[15px] -translate-x-1/2 rounded-full bg-black ring-2 ring-black/40" />
        )}
        <div className="absolute inset-0">{children}</div>
        <span aria-hidden className={cn("pointer-events-none absolute bottom-[8px] left-1/2 z-[72] -translate-x-1/2 rounded-full", ios ? "h-[5px] w-[134px]" : "h-[4px] w-[108px]")} style={{ background: fg, opacity: 0.55 }} />
      </div>
    </div>
  );
}

/** Room for the phone: a zoom that fits the full phone into the space available. */
function useRoom(ref: React.RefObject<HTMLElement | null>) {
  const [room, setRoom] = React.useState({ h: PHONE_H, scale: 1 });
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      const scale = Math.max(0.55, Math.min(1, (r.height - 40) / (PHONE_H + 24), (r.width - 40) / (PHONE_W + 24)));
      setRoom({ h: PHONE_H, scale: Math.round(scale * 100) / 100 });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return room;
}

/** The Amlak app on a phone, with the person, device and language beside it. Full screen on a phone. */
export function PhoneStage({ children, mobile, left, right }: { children: React.ReactNode; mobile: boolean; left?: React.ReactNode; right?: React.ReactNode }) {
  const device = useOS((s) => s.device);
  const theme = useOS((s) => s.theme);
  const present = useOS((s) => s.present);
  const dark = theme !== "light";
  const ref = React.useRef<HTMLDivElement>(null);
  const room = useRoom(ref);
  const reduce = useReducedMotion();

  if (mobile) return <div className="relative h-full">{children}</div>;

  return (
    <div className="relative isolate flex h-full overflow-hidden bg-[#030b0a] text-white">
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: "radial-gradient(48% 60% at 52% 42%, rgb(12 101 58 / 0.30), transparent 70%), radial-gradient(30% 40% at 90% 100%, rgb(223 196 43 / 0.08), transparent 70%), radial-gradient(30% 40% at 0% 0%, rgb(0 90 80 / 0.25), transparent 70%)" }} />
      <div aria-hidden className="night-grid absolute inset-0 -z-10 opacity-70 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_45%,#000,transparent_80%)]" />
      <Arches />
      {!present && (left ?? <StagePanel />)}
      <div ref={ref} className="relative grid min-w-0 flex-1 place-items-center">
        <div style={{ zoom: room.scale }}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : 0.45, ease: [0.2, 0, 0, 1] }}>
            <Phone device="ios" height={room.h} dark={dark}>{children}</Phone>
          </motion.div>
        </div>
      </div>
      {!present && (right ?? <LivePanel />)}
    </div>
  );
}

/** The sweeping arch from the Amlak tile, drawn as faint lines behind the phone. */
function Arches() {
  return (
    <svg aria-hidden viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 -z-10 size-full opacity-[0.22]">
      <defs>
        <linearGradient id="arch-g" x1="0" x2="1"><stop offset="0" stopColor="#DFC42B" stopOpacity="0" /><stop offset="0.5" stopColor="#DFC42B" /><stop offset="1" stopColor="#DFC42B" stopOpacity="0" /></linearGradient>
      </defs>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M ${-100 + i * 40} ${700 - i * 18} C ${300 + i * 30} ${180 + i * 50}, ${760 - i * 20} ${120 + i * 40}, ${1320} ${520 - i * 30}`} fill="none" stroke="url(#arch-g)" strokeWidth={1.2} />
      ))}
    </svg>
  );
}

function StagePanel() {
  const t = useT();
  const role = useRole();
  const me = usePersona();
  const theme = useOS((s) => s.theme);
  const setTheme = useOS((s) => s.setTheme);
  const lang = useOS((s) => s.lang);
  const setLang = useOS((s) => s.setLang);
  const signOut = useOS((s) => s.signOut);
  const signedIn = useOS((s) => s.signedIn.includes(me.id));
  const facts: [string, string][] = [
    [t("Profile", "الملف"), role.label],
    [t("Lives in", "يقيم في"), me.residency === "overseas" ? `${me.city}` : "Dubai"],
    [t("Signed in", "تسجيل الدخول"), signedIn ? "UAE Pass" : t("Not yet", "ليس بعد")],
    [t("Language", "اللغة"), lang === "ar" ? "العربية" : "English"],
  ];
  return (
    <motion.aside initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }} className="hidden w-[320px] shrink-0 flex-col border-e border-white/[0.07] p-6 lg:flex xl:w-[360px] xl:p-8">
      <div className="flex items-center gap-3">
        <span className="relative">
          <AmlakTile size={56} className="rounded-[14px] shadow-[0_12px_30px_-10px_rgb(223_196_43/0.6)]" />
        </span>
        <span className="min-w-0">
          <span className="block text-[20px] font-semibold tracking-[-0.02em]">Amlak</span>
          <span className="block text-[13px] text-white/55">{t("Home, finance and investing", "المنزل والتمويل والاستثمار")}</span>
        </span>
      </div>
      <div className="mt-7 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3">
        <Avatar person={me} size={44} />
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold">{me.name}</span>
          <span className="block truncate text-[13px] text-white/55">{me.title}</span>
        </span>
      </div>
      <dl className="mt-3 divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03]">
        {facts.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]">
            <dt className="text-white/55">{k}</dt>
            <dd className="truncate text-end font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 text-[12px] font-medium text-white/55">{t("Language", "اللغة")}</div>
      <Toggle2 value={lang} onChange={setLang} options={[["en", "English"], ["ar", "العربية"]]} />
      <div className="mt-4 text-[12px] font-medium text-white/55">{t("Appearance", "المظهر")}</div>
      <Toggle2 value={theme === "light" ? "light" : "dark"} onChange={setTheme} options={[["dark", t("Dark", "داكن")], ["light", t("Light", "فاتح")]]} />
      <Counterparts />
      <button type="button" onClick={() => { signOut(me.id); go("c.home"); }} className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.08] text-[13px] font-medium text-white/80 transition-colors hover:bg-white/[0.05] hover:text-white">
        <Icon name="rotate-ccw" className="size-4" /> {t("Start from sign-in", "ابدأ من تسجيل الدخول")}
      </button>
      <div className="mt-auto pt-6"><PoweredByDao height={22} /></div>
    </motion.aside>
  );
}

/** Who is on the other side of this customer's deals: open their view in a second window and watch both update. */
const COUNTERPARTS: Record<string, [string, string, string, string][]> = {
  buyer: [["agent", "p.leads", "Agent", "users"], ["bank", "b.applications", "Bank", "landmark"]],
  tenant: [["pm", "m.collections", "Property manager", "building"], ["agent", "p.leads", "Agent", "users"]],
  landlord: [["pm", "m.portfolio", "Property manager", "building"], ["tokenization", "o.tokenization", "Amlak tokenization", "coins"]],
  investor: [["lp", "l.home", "Market maker", "repeat"], ["tokenization", "o.tokenization", "Amlak tokenization", "coins"]],
  overseas: [["compliance", "o.customers", "Amlak compliance", "shield-check"], ["fundadmin", "x.tasks", "Fund administrator", "chart-line"]],
};
function Counterparts() {
  const t = useT();
  const role = useRole();
  const list = COUNTERPARTS[role.key] ?? [];
  if (!list.length) return null;
  const open = (r: string, screen: string) => window.open(`${import.meta.env.BASE_URL}?role=${r}#/${screen}`, `amlak-${r}`, "popup=yes,width=1280,height=820");
  return (
    <div className="mt-6">
      <div className="text-[12px] font-medium text-white/55">{t("Open the other side, live", "افتح الطرف الآخر")}</div>
      <div className="mt-2 space-y-1.5">
        {list.map(([r, screen, label, icon]) => (
          <button key={r} type="button" onClick={() => open(r, screen)} className="flex h-10 w-full items-center gap-2.5 rounded-xl border border-white/[0.08] px-3 text-start text-[13px] font-medium text-white/80 transition-colors hover:bg-white/[0.05] hover:text-white">
            <Icon name={icon} className="size-4 text-[#4fd18e]" /><span className="flex-1">{label}</span><Icon name="external-link" className="size-3.5 text-white/40" />
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle2<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-1 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1" role="radiogroup">
      {options.map(([v, label]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={cn("h-10 rounded-xl text-[13px] font-medium transition-[background-color,color,box-shadow] duration-200", value === v ? "bg-[#0c653a]/45 text-white shadow-[inset_0_0_0_1px_rgb(31_164_99/0.55)]" : "text-white/55 hover:text-white")}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** Notifications as they would arrive on the lock screen, newest first. Tapping one opens it in the app. */
function LivePanel() {
  const t = useT();
  const ago = useAgo();
  const role = useRole();
  const me = usePersona();
  const cases = useOS((s) => s.cases);
  const events = useOS((s) => s.events);
  const mine = new Set(cases.filter((c) => Object.values(c.parties).includes(me.id)).map((c) => c.id));
  const feed = events.filter((e) => (e.link && [...mine].some((id) => e.link!.includes(id))) || e.actors.includes("customer") || (role.key === "investor" && (e.business === "tokenization" || e.business === "investment")) || (role.key === "landlord" && e.title.toLowerCase().includes("rent"))).slice(0, 6);
  return (
    <aside className="hidden w-[320px] shrink-0 flex-col p-6 2xl:flex 2xl:w-[360px] 2xl:p-8">
      <div className="text-[12px] font-medium text-white/55">{t("Notifications", "الإشعارات")}</div>
      <div className="mt-3 space-y-2">
        <AnimatePresence initial={false}>
          {feed.map((e, i) => (
            <motion.button
              key={e.id}
              type="button"
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
              onClick={() => e.link && (window.location.hash = e.link.startsWith("#") ? e.link : e.link)}
              className="block w-full rounded-[18px] border border-white/[0.07] bg-white/[0.06] p-3 text-start backdrop-blur-xl transition-colors hover:bg-white/[0.09]"
            >
              <span className="flex items-center gap-2 text-[12px] text-white/55">
                <AmlakTile size={18} className="rounded-[5px]" /> AMLAK <span className="ms-auto">{ago(e.at)}</span>
              </span>
              <span className="mt-1.5 block text-[14px] font-semibold leading-snug text-white">{e.title}</span>
              <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-white/65">{e.detail}</span>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </aside>
  );
}
