import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import fastifyStatic from "@fastify/static";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { hasAccountSessionCookie } from "../auth/session-cookie.js";

export const PRIVATE_ROBOTS = "noindex, nofollow, noarchive";
const JOB_PAGE = /^\/jobs\/[a-f0-9-]{20,64}\/?$/i;
const PUBLIC_PAGES = new Map([
  ["/", "index.html"],
  ["/zh/", "zh/index.html"],
  ["/guide/", "guide/index.html"],
  ["/zh/guide/", "zh/guide/index.html"]
]);
const ALIASES = new Map([
  ["/zh", "/zh/"], ["/en", "/"], ["/en/", "/"],
  ["/index.html", "/"], ["/zh/index.html", "/zh/"],
  ["/guide", "/guide/"], ["/guide/index.html", "/guide/"],
  ["/zh/guide", "/zh/guide/"], ["/zh/guide/index.html", "/zh/guide/"]
]);
const TEXT_FILES = new Map([
  ["/llms.txt", "text/plain; charset=utf-8"],
  ["/llms-full.txt", "text/plain; charset=utf-8"]
]);

/** Runs before API handlers, including authentication failures and redirects. */
export async function frontendResponseHeaders(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const path = decodedPath(request);
  if (privateNamespace(path)) privateHeaders(reply);
  if (/[\\\u0000-\u001f\u007f]/.test(path) || /\/{2,}|(?:^|\/)\./.test(path)) {
    privateHeaders(reply).code(404).send({ error: "没有找到这个地址。" });
  }
}

/** Expose public documents and a separate, non-indexable application shell. */
export async function registerFrontend(app: FastifyInstance, root = resolve("dist")): Promise<void> {
  let appShellAvailable = false;

  for (const [path, destination] of ALIASES) {
    app.get(path, async (request, reply) => {
      const queryAt = request.url.indexOf("?");
      const query = queryAt === -1 ? "" : request.url.slice(queryAt);
      return reply.redirect(destination + query, 308);
    });
  }

  const available = await stat(root).then(info => info.isDirectory()).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return false;
    throw error;
  });
  if (!available) {
    for (const path of PUBLIC_PAGES.keys()) {
      app.get(path, async (_request, reply) => privateHeaders(reply).type("text/plain").send("Run npm run dev for the frontend, or npm run build first."));
    }
    app.setNotFoundHandler((request, reply) => notFound(request, reply, false));
    return;
  }
  appShellAvailable = true;
  app.setNotFoundHandler((request, reply) => notFound(request, reply, appShellAvailable));

  await app.register(fastifyStatic, {
    root,
    index: false,
    redirect: false,
    dotfiles: "deny",
    allowedPath: (path, _root, request) => {
      const document = pageDocument(requestPath(request));
      const relativePath = path.replace(/^\/+/, "");
      if (document) return relativePath === (privateHome(request) ? "app.html" : document);
      // Missing pages reuse the private application shell without exposing /app.html.
      if (relativePath === "app.html") return wantsAppShell(request);
      // Static files must never create another HTML entry or shadow a private route.
      return !privateNamespace(decodedPath(request))
        && !privateNamespace(`/${relativePath}`)
        && !relativePath.endsWith("/")
        && !/\.html?(?:[./]|$)/i.test(relativePath);
    }
  });

  for (const [path, document] of PUBLIC_PAGES) {
    app.get(path, async (request, reply) => {
      if (path === "/" || path === "/zh/") reply.header("vary", "Cookie");
      if (privateHome(request)) return privateHeaders(reply).sendFile("app.html", { cacheControl: false });
      return reply.sendFile(document);
    });
  }
  for (const [path, type] of TEXT_FILES) {
    app.get(path, async (_request, reply) => reply.type(type).sendFile(path.slice(1)));
  }
  for (const path of ["/admin", "/admin/", "/jobs/:id", "/jobs/:id/"]) {
    app.get(path, async (request, reply) => {
      if (pageDocument(requestPath(request)) !== "app.html") return notFound(request, reply, true);
      return privateHeaders(reply).sendFile("app.html", { cacheControl: false });
    });
  }
}

function privateHome(request: FastifyRequest): boolean {
  const path = requestPath(request);
  return (path === "/" || path === "/zh/") && hasAccountSessionCookie(request.headers.cookie);
}

function pageDocument(path: string): string | undefined {
  return PUBLIC_PAGES.get(path) ?? ((path === "/admin" || path === "/admin/" || JOB_PAGE.test(path)) ? "app.html" : undefined);
}

function privateNamespace(path: string): boolean {
  return /^\/(?:api|jobs|admin)(?:\/|$)/i.test(path);
}

function requestPath(request: FastifyRequest): string {
  return request.url.split("?", 1)[0];
}

function decodedPath(request: FastifyRequest): string {
  try { return decodeURIComponent(requestPath(request)); } catch { return requestPath(request); }
}

function privateHeaders(reply: FastifyReply): FastifyReply {
  return reply.header("x-robots-tag", PRIVATE_ROBOTS).header("cache-control", "no-store");
}

function notFound(request: FastifyRequest, reply: FastifyReply, appShellAvailable: boolean): FastifyReply {
  if (appShellAvailable && wantsAppShell(request)) {
    return privateHeaders(reply).code(404).sendFile("app.html", { cacheControl: false });
  }
  return privateHeaders(reply).code(404).send({ error: "没有找到这个地址。" });
}

function wantsAppShell(request: FastifyRequest): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  const path = decodedPath(request);
  if (/^\/api(?:\/|$)/i.test(path) || /^\/assets(?:\/|$)/i.test(path)) return false;
  if (/\.[a-z0-9]{1,8}$/i.test(path)) return false;
  return true;
}
