import { StrictMode, type ComponentType } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { isApplicationPath } from "./shared/public-site.js";
import { SessionShell } from "./shared/SessionShell.js";
import { startSessionRequest } from "./shared/session-request.js";
import "./styles/atelier-foundation.css";
import "./styles/theme.css";
import "./styles/session-shell.css";

const root = document.getElementById("root")!;
const path = window.location.pathname;
const isAdminRoute = path === "/admin" || path.startsWith("/admin/");
const privatePage = root.dataset.sessionBootstrap === "private";

// Also support deployments with a CSP that forbids the optional inline module preload.
if (privatePage && !document.documentElement.dataset.sessionView && isApplicationPath(path)) {
  document.documentElement.dataset.sessionView = isAdminRoute ? "admin" : path.startsWith("/jobs/") ? "result" : "workspace";
}

function renderRoute(RouteApp: ComponentType) {
  const app = (
    <StrictMode>
      <RouteApp />
    </StrictMode>
  );
  // A missing page also uses app.html, but renders its own 404 on the first commit.
  if (root.dataset.prerendered === "true" || (privatePage && document.documentElement.dataset.sessionView)) {
    hydrateRoot(root, app);
  } else createRoot(root).render(app);
}

function renderFailure() {
  // Keep prerendered product information and sign-in links available offline.
  if (root.dataset.prerendered === "true") return;
  const language = path.startsWith("/zh/") || (path !== "/" && navigator.language.startsWith("zh")) ? "zh" : "en";
  createRoot(root).render(<SessionShell failure="page" language={language} onRetry={() => location.reload()} />);
}

// Keep two separate import sites. Combining these promises in a conditional
// expression can make Vite attach the analyzer's CSS dependencies to both routes.
if (isAdminRoute) {
  if (privatePage) startSessionRequest("/api/admin/session");
  void import("./features/admin/AdminApp.tsx").then(({ default: AdminApp }) => renderRoute(AdminApp), renderFailure);
} else {
  if (privatePage) startSessionRequest("/api/auth/session");
  void import("./features/analyzer/App.tsx").then(({ default: App }) => renderRoute(App), renderFailure);
}
