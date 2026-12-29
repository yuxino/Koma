import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { build, createServer } from "vite";
import { browserTargets } from "../vite.config.js";
import { llmsFullTxt, llmsTxt, pageMetadata, PUBLIC_ORIGIN, sitemapXml, type PublicLanguage, type PublicPage } from "../src/client/shared/public-site.js";

const template = await readFile("dist/index.html", "utf8");
const manifest = JSON.parse(await readFile("dist/.vite/manifest.json", "utf8"));
const styles = new Set<string>();
function collectStyles(key: string) {
  const entry = manifest[key];
  if (!entry) return;
  for (const css of entry.css ?? []) styles.add(css);
  for (const imported of entry.imports ?? []) collectStyles(imported);
}
collectStyles("src/client/features/analyzer/App.tsx");
if (!styles.size) throw new Error("Public prerender requires the analyzer styles for no-JavaScript rendering.");
const base = template.replace(/\s*<(?:title|meta)\b[^>]*data-koma-seo[^>]*>(?:[^<]*<\/title>)?/g, "");
// Pick a silhouette before the body paints, without inspecting a cookie or identifying a user.
// Start loading the matching route while the entry script is still in flight.
const privateHead = `<script>
(() => {
  const path = location.pathname;
  const admin = path === "/admin" || path === "/admin/";
  if (admin) document.documentElement.dataset.sessionView = "admin";
  else if (path === "/" || path === "/zh/") document.documentElement.dataset.sessionView = "workspace";
  else if (/^\\/jobs\\/[a-f0-9-]{20,64}\\/?$/i.test(path)) document.documentElement.dataset.sessionView = "result";
  const preload = document.createElement("link");
  preload.rel = "modulepreload";
  preload.href = admin ? "/${manifest["src/client/features/admin/AdminApp.tsx"].file}" : "/${manifest["src/client/features/analyzer/App.tsx"].file}";
  document.head.append(preload);
})();
</script>`;

// Keep early native language taps on public pages without delaying the first paint
// for another script request. The app also binds this handler if inline JS is disabled.
const localeBuild = await build({
  configFile: false, publicDir: false, logLevel: "error",
  build: { target: browserTargets, write: false, rolldownOptions: {
    input: "src/client/features/analyzer/early-locale.ts", output: { format: "iife" }
  } }
});
const localeScript = "output" in localeBuild && localeBuild.output.find(asset => asset.type === "chunk" && asset.isEntry);
if (!localeScript) throw new Error("Public pages need the early language handler.");

// Isolate the tiny guide entry from the application, its session and its React runtime.
const guideBuild = await build({
  configFile: false, publicDir: false, logLevel: "error",
  build: { target: browserTargets, emptyOutDir: false, rolldownOptions: { input: "src/client/features/analyzer/guide-header.ts" } }
});
const guideScript = "output" in guideBuild && guideBuild.output.find(asset => asset.type === "chunk" && asset.isEntry);
if (!guideScript) throw new Error("The static guide needs its navigation script.");

const pages: Array<{ language: PublicLanguage; page: PublicPage; file: string; marker: string }> = [
  { language: "en", page: "home", file: "dist/index.html", marker: 'id="welcome-title"' },
  { language: "zh", page: "home", file: "dist/zh/index.html", marker: 'id="welcome-title"' },
  { language: "en", page: "guide", file: "dist/guide/index.html", marker: "How to use Koma" },
  { language: "zh", page: "guide", file: "dist/zh/guide/index.html", marker: "如何使用 Koma" }
];

// Render the same component and initial public state used by browser hydration.
// No session, account, job, transcript, or runtime provider data enters this build.
const server = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error" });
try {
  const { SessionShell } = await server.ssrLoadModule("/src/client/shared/SessionShell.tsx");
  const shell = renderToString(createElement(SessionShell));
  const privateHtml = base.replace('<script type="module"', `${privateHead}\n    <script type="module"`)
    .replace("</head>", `${pageMetadata("en", false)}\n</head>`)
    .replace('<div id="root"></div>', `<div id="root" data-session-bootstrap="private">${shell}</div>`);
  await writeFile("dist/app.html", privateHtml);
  const { default: App } = await server.ssrLoadModule("/src/client/features/analyzer/App.tsx");
  const { default: GuidePage } = await server.ssrLoadModule("/src/client/features/analyzer/GuidePage.tsx");
  for (const entry of pages) {
    const markup = entry.page === "home"
      ? renderToString(createElement(App, { initialLanguage: entry.language }))
      : renderToString(createElement(GuidePage, { language: entry.language }));
    if (!markup.includes(entry.marker)) throw new Error(`Public product content was not rendered for ${entry.file}.`);
    const stylesheetLinks = [...styles].filter(css => !base.includes(`/${css}`)).map(css => `<link rel="stylesheet" href="/${css}" />`).join("\n");
    let html = base.replace('<html lang="en">', `<html lang="${entry.language === "zh" ? "zh-CN" : "en"}">`)
      .replace("</head>", `${pageMetadata(entry.language, true, entry.page)}\n${stylesheetLinks}\n<script>${localeScript.code}</script>\n</head>`)
      .replace('<div id="root"></div>', `<div id="root"${entry.page === "home" ? ' data-prerendered="true"' : ""}>${markup}</div>`);
    if (entry.page === "guide") {
      html = html.replace(/<script type="module"[^>]*><\/script>/, `<script type="module" src="/${guideScript.fileName}"></script>`);
    }
    const directory = entry.file.slice(0, entry.file.lastIndexOf("/"));
    await mkdir(directory, { recursive: true });
    await writeFile(entry.file, html);
  }
} finally { await server.close(); }

// Let crawlers read noindex responses on non-public routes. Access control,
// rather than robots.txt, protects account data and generated media.
await writeFile("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${PUBLIC_ORIGIN}/sitemap.xml\n`);
await writeFile("dist/sitemap.xml", sitemapXml());
await writeFile("dist/llms.txt", llmsTxt());
await writeFile("dist/llms-full.txt", llmsFullTxt());
console.log("Prerendered the English and Chinese public pages; private routes use an unindexed application shell.");
