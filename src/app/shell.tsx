import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useOS, usePersona, useRole } from "@/os/store";
import { go, useRoute } from "@/lib/router";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Icon } from "@/ui/icon";
import { STATUS_H } from "./phone";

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
  const statusH = mobile ? "env(safe-area-inset-top, 0px)" : `${STATUS_H[device]}px`;
  const key = chrome ? `${role.key}:${route.screen}:${route.param ?? ""}` : `signin:${role.key}`;
  const dir = lang === "ar" ? -1 : 1;
  return (
    <div className={cn("relative h-full overflow-hidden bg-background text-foreground", lang === "ar" && "font-ar")} dir={lang === "ar" ? "rtl" : "ltr"} style={{ ["--status-h" as string]: statusH }}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={key}
          className="absolute inset-0"
          initial={reduce ? { opacity: 0 } : isTab ? { opacity: 0 } : { x: `${dir * 100}%`, opacity: 1 }}
          animate={{ x: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : isTab ? { opacity: 0 } : { x: `${dir * -24}%`, opacity: 0.6 }}
          transition={{ duration: isTab ? 0.18 : 0.38, ease: [0.2, 0, 0, 1] }}
        >
          {screen}
        </motion.div>
      </AnimatePresence>
      {isTab && <TabBar />}
      <div id="app-portal" className="pointer-events-none absolute inset-0 z-[80] [&>*]:pointer-events-auto" />
    </div>
  );
}

function TabBar() {
  const role = useRole();
  const route = useRoute();
  const lang = useLang();
  const me = usePersona();
  const unread = useOS((s) => s.cases.filter((c) => c.status === "active" && Object.values(c.parties).includes(me.id)).length);
  return (
    <nav className="glass glass-strong absolute inset-x-0 bottom-0 z-40 flex border-t border-[var(--border)] px-2 pb-[26px] pt-1.5">
      {role.nav.map((t) => {
        const on = route.screen === t.id;
        return (
          <button key={t.id} type="button" onClick={() => go(t.id)} className={cn("relative flex min-w-0 flex-1 flex-col items-center gap-0.5 py-1 transition-colors", on ? "text-brand-ink" : "text-gray-9")}>
            <span className="relative">
              <Icon name={t.icon} className="size-[25px]" strokeWidth={on ? 2.2 : 1.8} />
              {t.id === "c.home" && unread > 0 && <span className="absolute -end-1.5 -top-1 grid min-w-[17px] place-items-center rounded-full bg-danger px-1 text-[11px] font-bold leading-[17px] text-white">{unread}</span>}
            </span>
            <span className="truncate text-[11px] font-medium">{lang === "ar" ? TAB_AR[t.id] ?? t.label : t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
