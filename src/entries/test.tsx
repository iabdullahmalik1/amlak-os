import * as React from "react";
import { createRoot } from "react-dom/client";
import "../styles.css";
import { TestStart } from "@/lab/TestStart";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <TestStart />
  </React.StrictMode>,
);
