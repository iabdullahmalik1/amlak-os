import * as React from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import "../styles.css";
import { BrandKit } from "@/brand/page";

document.documentElement.classList.remove("dark");
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrandKit />
    <Toaster position="bottom-center" toastOptions={{ classNames: { toast: "!rounded-2xl !font-sans !shadow-3 !border-0 !bg-[var(--surface)] !text-[var(--foreground)]", description: "!text-[var(--muted)]" } }} />
  </React.StrictMode>,
);
