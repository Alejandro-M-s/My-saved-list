import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ErrorBoundary } from "./ErrorBoundary";
import { paletteCss } from "./lib/palette";
import { takeIncomingShare } from "./lib/router";
import { start } from "./lib/store";
import { applyFondo } from "./lib/theme";
import "./styles.css";

const style = document.createElement("style");
style.textContent = paletteCss();
document.head.appendChild(style);
applyFondo();

takeIncomingShare();
void start();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
