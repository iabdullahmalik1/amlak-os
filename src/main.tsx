import * as React from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import "./styles.css";
import { App } from "./App";
import { startSync, useOS } from "./os/store";
import { startFeel } from "./lib/feel";

startSync();
startFeel();
// A view opened beside another (?role=bank) starts in that role, straight into the platform.
const q = new URLSearchParams(location.search);
if (q.get("role")) {
  useOS.setState({ role: q.get("role")!, as: null });
  sessionStorage.setItem("amlak-os.intro", "1");
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    <Toaster position="top-center" richColors={false} closeButton toastOptions={{ classNames: { toast: "!rounded-2xl !font-sans !shadow-3 !border-0 !bg-[var(--surface)] !text-[var(--foreground)]", description: "!text-[var(--muted)]" } }} />
  </React.StrictMode>,
);
