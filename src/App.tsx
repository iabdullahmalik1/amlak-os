import * as React from "react";
import { createPortal } from "react-dom";
import { LiveLayer } from "@/chat/call";
import { AnimatePresence, motion } from "motion/react";
import { useOS, useRole, usePersona, resumeAuto } from "@/os/store";
import { useRoute, go } from "@/lib/router";
import { canOpen } from "@/os/roles";
import { Presenter } from "@/shell/presenter";
import { RoleTransition, WorkspaceShell } from "@/shell/shells";
import { StartScreen } from "@/brand/start";
import { OsStory } from "@/brand/story";
import { SCREENS } from "@/screens";
import { APP_SCREENS } from "@/app";
import { PhoneStage } from "@/app/phone";
import { MobileApp } from "@/app/shell";
import { SignIn } from "@/app/signin";
import { useIsMobile } from "@/shell/presenter";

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
  const me = usePersona();
  const route = useRoute();
  const mobile = useIsMobile();
  const signedIn = useOS((s) => s.signedIn.includes(me.id));
  const consumer = role.app === "consumer";
  const table = consumer ? APP_SCREENS : SCREENS;
  const [boot, setBoot] = React.useState<"story" | "intro" | "ready">(() => (sessionStorage.getItem("amlak-os.intro") ? "ready" : "story"));
  // The intro sits above the presenter frame, which contains fixed children, so it renders into the body.
  const intro = createPortal(
    <AnimatePresence mode="wait">
      {boot === "story" && <OsStory key="story" onDone={() => setBoot("intro")} />}
      {boot === "intro" && <StartScreen key="doors" instant onPlatform={() => { sessionStorage.setItem("amlak-os.intro", "1"); setBoot("ready"); }} />}
    </AnimatePresence>,
    document.body,
  );

  React.useEffect(() => { resumeAuto(); }, []);
  // Every role has a home. An empty route, or a screen outside the role's access, opens the role's first screen.
  const allowed = !!table[route.screen] && canOpen(role, route.screen);
  React.useEffect(() => {
    if (!allowed) go(role.nav[0].id);
  }, [allowed, role.key]);

  const Screen = allowed ? table[route.screen] : table[role.nav[0].id];

  if (consumer) {
    return (
      <Presenter>
        <PhoneStage mobile={mobile}>
          <MobileApp mobile={mobile} chrome={signedIn} screen={signedIn ? (Screen ? <Screen param={route.param} query={route.query} /> : null) : <SignIn key={me.id} />} />
        </PhoneStage>
        <RoleTransition />
        {signedIn && <LiveLayer portal="app-portal" />}
        {intro}
      </Presenter>
    );
  }

  return (
    <Presenter>
      <WorkspaceShell>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${role.key}:${route.screen}:${route.param ?? ""}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}>
            <React.Suspense fallback={<ScreenSkeleton />}>
              {Screen ? <Screen param={route.param} query={route.query} /> : null}
            </React.Suspense>
          </motion.div>
        </AnimatePresence>
      </WorkspaceShell>
      <RoleTransition />
      <LiveLayer portal="frame-portal" />
      {intro}
    </Presenter>
  );
}
