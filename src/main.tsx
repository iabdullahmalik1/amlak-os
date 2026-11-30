import * as React from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import "./styles.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    <Toaster position="top-center" richColors={false} closeButton toastOptions={{ classNames: { toast: "!rounded-2xl !font-sans !shadow-3 !border-0 !bg-[var(--surface)] !text-[var(--foreground)]", description: "!text-[var(--muted)]" } }} />
  </React.StrictMode>,
);
