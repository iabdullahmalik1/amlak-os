import * as React from "react";
import { createRoot } from "react-dom/client";
import "../styles.css";
import { Site } from "@/site/Site";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Site />
  </React.StrictMode>,
);
