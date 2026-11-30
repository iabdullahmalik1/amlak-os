import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useOS, useRole, resumeAuto } from "@/os/store";
import { useRoute, go } from "@/lib/router";
import { canOpen } from "@/os/roles";
import { Presenter } from "@/shell/presenter";
import { ConsumerShell, RoleTransition, WorkspaceShell } from "@/shell/shells";
import { Splash } from "@/brand/brand";
import { SCREENS } from "@/screens";

function useThemeClass() {
  const theme = useOS((s) => s.theme);
  React.useEffect(() => {
    const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  }, [theme]);
}

function ScreenSkeleton() {
  return (
    <div aria-busy className="space-y-4">
      <div className="h-4 w-40 animate-pulse rounded-full bg-surface-3" />
      <div className="h-9 w-72 animate-pulse rounded-[12px] bg-surface-3" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[104px] animate-pulse rounded-[18px] bg-surface-3" />)}</div>
      <div className="h-64 animate-pulse rounded-[18px] bg-surface-3" />
    </div>
  );
}

export function App() {
  useThemeClass();
  const role = useRole();
  const route = useRoute();
  const [boot, setBoot] = React.useState(() => (sessionStorage.getItem("amlak-os.intro") ? "ready" : "intro"));

  React.useEffect(() => { resumeAuto(); }, []);
  // Every role has a home. An empty route, or a screen outside the role's access, opens the role's first screen.
  const allowed = !!SCREENS[route.screen] && canOpen(role, route.screen);
  React.useEffect(() => {
    if (!allowed) go(role.nav[0].id);
  }, [allowed, role.key]);

  const Screen = allowed ? SCREENS[route.screen] : SCREENS[role.nav[0].id];
  const Shell = role.app === "consumer" ? ConsumerShell : WorkspaceShell;

  return (
    <Presenter>
      <Shell>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${role.key}:${route.screen}:${route.param ?? ""}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}>
            <React.Suspense fallback={<ScreenSkeleton />}>
              {Screen ? <Screen param={route.param} query={route.query} /> : null}
            </React.Suspense>
          </motion.div>
        </AnimatePresence>
      </Shell>
      <RoleTransition />
      {boot === "intro" && <Splash onDone={() => { sessionStorage.setItem("amlak-os.intro", "1"); setBoot("ready"); }} />}
    </Presenter>
  );
}
