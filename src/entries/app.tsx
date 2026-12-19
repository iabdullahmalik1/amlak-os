import * as React from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import "../styles.css";
import { prepareFrame } from "@/lab/core";
import { LabRoot } from "@/lab/LabRoot";
import { startSync } from "@/os/store";
import { startFeel } from "@/lib/feel";
import { CustomerApp } from "@/app/entry";

prepareFrame();
startSync();
startFeel();
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <CustomerApp />
    <LabRoot entry="app" lift={96} />
    <Toaster position="top-center" closeButton toastOptions={{ classNames: { toast: "!rounded-2xl !font-sans !shadow-3 !border-0 !bg-[var(--surface)] !text-[var(--foreground)]", description: "!text-[var(--muted)]" } }} />
  </React.StrictMode>,
);
