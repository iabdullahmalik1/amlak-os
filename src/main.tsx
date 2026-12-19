import * as React from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import "./styles.css";
import { prepareFrame } from "@/lab/core";
import { LabRoot } from "@/lab/LabRoot";
import { App } from "./App";
import { startSync, useOS } from "./os/store";
import { startFeel } from "./lib/feel";

prepareFrame();
startSync();
startFeel();
// A view opened beside another (?role=bank) starts in that role, straight into the platform.
const q = new URLSearchParams(location.search);
// A readable address such as /bank/ carries its role in the page itself.
const fixedRole = q.get("role") ?? (window as unknown as { __AMLAK_ROLE__?: string }).__AMLAK_ROLE__ ?? null;
if (fixedRole) {
  useOS.setState({ role: fixedRole, as: null });
  sessionStorage.setItem("amlak-os.intro", "1");
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    <LabRoot entry="demo" lift={20} />
    <Toaster position="top-center" richColors={false} closeButton toastOptions={{ classNames: { toast: "!rounded-2xl !font-sans !shadow-3 !border-0 !bg-[var(--surface)] !text-[var(--foreground)]", description: "!text-[var(--muted)]" } }} />
  </React.StrictMode>,
);
