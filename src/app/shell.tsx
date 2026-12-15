import * as React from "react";
import { useActions } from "./notify";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useOS, usePersona, useRole } from "@/os/store";
import { back, go, navDirection, useRoute, type NavDir } from "@/lib/router";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { STATUS_H } from "./phone";
import { NoteBanners } from "./notify";

export const TAB_AR: Record<string, string> = {
  "c.home": "الرئيسية", "c.explore": "بحث", "c.finance": "التمويل", "c.saved": "المحفوظة", "c.profile": "الحساب",
  "c.rent": "منزلي", "c.owner": "عقاراتي", "c.invest": "استثمر", "c.portfolio": "استثماراتي", "c.wallet": "المحفظة",
};

/** The Amlak app: one screen at a time, pushed or swapped, with the tab bar of the signed-in customer. */
export function MobileApp({ screen, mobile, chrome = true }: { screen: React.ReactNode; mobile: boolean; chrome?: boolean }) {
  const role = useRole();
  const route = useRoute();
  const device = useOS((s) => s.device);
  const reduce = useReducedMotion();
  const lang = useLang();
  const tabs = role.nav;
  const isTab = chrome && tabs.some((t) => t.id === route.screen) && !route.param;
  const statusH = mobile ? "env(safe-area-inset-top, 0px)" : `${STATUS_H.ios}px`;
  const key = chrome ? `${route.screen}:${route.param ?? ""}` : "signin";
  const dir = lang === "ar" ? -1 : 1;
  // A pushed screen slides in over the current one; Back slides the current one away and reveals the one beneath,
  // which moves in from a short parallax offset. Tabs and replacements cross-fade quickly.
  const nav: NavDir = isTab || !chrome ? "replace" : navDirection();
  const variants = React.useMemo(() => {
    const ease = [0.32, 0.72, 0, 1] as const;
    const slide = { duration: 0.36, ease };
    const fade = { duration: 0.16, ease: [0.2, 0, 0, 1] as const };
    return {
      enter: (d: NavDir) => (reduce || d === "replace" ? { opacity: 0, x: 0, zIndex: 1 } : d === "push" ? { x: `${dir * 100}%`, opacity: 1, zIndex: 2, transition: slide } : { x: `${dir * -28}%`, opacity: 1, zIndex: 1, transition: slide }),
      center: (d: NavDir) => ({ x: 0, opacity: 1, transition: reduce || d === "replace" ? fade : slide, transitionEnd: { zIndex: 0 } }),
      exit: (d: NavDir) => (reduce || d === "replace" ? { opacity: 0, zIndex: 0, transition: fade } : d === "push" ? { x: `${dir * -28}%`, zIndex: 0, transition: slide } : { x: `${dir * 100}%`, zIndex: 3, boxShadow: "-12px 0 32px rgb(0 0 0 / 0.12)", transition: slide }),
    };
  }, [dir, reduce]);
  return (
    <div className={cn("app-canvas relative h-full overflow-hidden text-foreground", lang === "ar" && "font-ar")} dir={lang === "ar" ? "rtl" : "ltr"} style={{ ["--status-h" as string]: statusH }}>
      <AnimatePresence initial={false} mode="popLayout" custom={nav}>
        <motion.div
          key={key}
          custom={nav}
          className="app-canvas absolute inset-0"
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          {screen}
        </motion.div>
      </AnimatePresence>
      {isTab && <TabBar dark={route.screen === "c.reels"} />}
      {chrome && !isTab && <EdgeBack rtl={lang === "ar"} />}
      <div id="app-portal" className="pointer-events-none absolute inset-0 z-[80] [&>*]:pointer-events-auto" />
      {chrome && <NoteBanners />}
    </div>
  );
}

/** iOS-style back: drag from the leading edge of any pushed screen. */
function EdgeBack({ rtl }: { rtl: boolean }) {
  const start = React.useRef<number | null>(null);
  const [dx, setDx] = React.useState(0);
  return (
    <>
      <div
        aria-hidden
        className={cn("absolute inset-y-0 z-[45] w-4 touch-none", rtl ? "right-0" : "left-0")}
        onPointerDown={(e) => { start.current = e.clientX; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (start.current !== null) setDx(Math.max(0, (rtl ? -1 : 1) * (e.clientX - start.current))); }}
        onPointerUp={() => { if (dx > 70) back("c.home"); start.current = null; setDx(0); }}
        onPointerCancel={() => { start.current = null; setDx(0); }}
      />
      {dx > 0 && <div className={cn("pointer-events-none absolute top-1/2 z-[46] grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition-opacity", rtl ? "right-2" : "left-2", dx > 70 ? "opacity-100" : "opacity-50")} style={{ transform: `translate(${(rtl ? -1 : 1) * Math.min(dx, 90) * 0.4}px, -50%)` }}><Icon name="chevron-left" className="size-5 rtl:rotate-180" /></div>}
    </>
  );
}

function TabBar({ dark }: { dark?: boolean }) {
  const role = useRole();
  const route = useRoute();
  const lang = useLang();
  // A dot on Home when a step waits for this person and they are elsewhere; the count lives on the bell.
  const unread = useActions().length;
  return (
    <nav className={cn("absolute inset-x-0 bottom-0 z-40 flex px-2 pb-[26px] pt-1.5 transition-colors duration-300", dark ? "border-t border-white/10 bg-black/92 text-white" : "glass glass-strong border-t border-[var(--border)]")}>
      {role.nav.map((t) => {
        const on = route.screen === t.id;
        return (
          <button key={t.id} type="button" onClick={() => go(t.id)} className={cn("relative flex min-w-0 flex-1 flex-col items-center gap-0.5 py-1 transition-colors", dark ? (on ? "text-white" : "text-white/55") : on ? "text-brand-ink" : "text-gray-9")}>
            <span className="relative">
              <Icon name={t.icon} className="size-[25px]" weight={on ? "fill" : "regular"} />
              {t.id === "c.home" && unread > 0 && route.screen !== "c.home" && <span aria-hidden className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full bg-danger ring-2 ring-background" />}
            </span>
            <span className="truncate text-[11px] font-medium">{lang === "ar" ? TAB_AR[t.id] ?? t.label : t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
