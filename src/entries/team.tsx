import * as React from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import "../styles.css";
import { prepareFrame } from "@/lab/core";
import { LabRoot } from "@/lab/LabRoot";
import { startSync } from "@/os/store";
import { startFeel } from "@/lib/feel";
import { TeamConsole } from "@/team/entry";

prepareFrame();
startSync();
startFeel();
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <TeamConsole />
    <LabRoot entry="admin" lift={20} />
    <Toaster position="bottom-right" closeButton toastOptions={{ classNames: { toast: "!rounded-2xl !font-sans !shadow-3 !border-0 !bg-[var(--surface)] !text-[var(--foreground)]", description: "!text-[var(--muted)]" } }} />
  </React.StrictMode>,
);
