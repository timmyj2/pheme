import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { applyAppearance } from "./appearance.ts";
import { loadAndPaintBackground } from "./appearance-image.ts";
import { readInterface, readShell } from "./shell-mode.ts";
import { initToken } from "./api.ts";
import { ToastProvider } from "./toast.tsx";
import "./tailwind.css";
import "./tokens.css";
import "./styles.css";
import "./app.css";

initToken();
document.documentElement.dataset.shell = readShell();
document.documentElement.dataset.interface = readInterface();
applyAppearance();
void loadAndPaintBackground();
// Looping animations pause while the window is hidden (tokens.css reads this attribute).
const syncAnimationPause = () => document.documentElement.toggleAttribute("data-renderer-animations-paused", document.hidden);
document.addEventListener("visibilitychange", syncAnimationPause);
syncAnimationPause();
createRoot(document.getElementById("root")!).render(
  <ToastProvider>
    <App />
  </ToastProvider>,
);
