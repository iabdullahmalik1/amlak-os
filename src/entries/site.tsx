import * as React from "react";
import { createRoot } from "react-dom/client";
import "../styles.css";
import { prepareFrame } from "@/lab/core";
import { LabRoot } from "@/lab/LabRoot";
import { Site } from "@/site/Site";

prepareFrame();
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Site />
    <LabRoot entry="site" lift={20} />
  </React.StrictMode>,
);
