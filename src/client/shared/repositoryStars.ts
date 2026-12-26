/** The site selector is the only input used to build third-party URLs. */
export const starRepositories = {
  "mimi-web": "yuxino/Mimi",
  "kiri-web": "yuxino/Kiri",
  "fuwa-web": "yuxino/Fuwa",
  "koe-web": "yuxino/Koe",
  "meow-web": "yuxino/Hachime",
  koma: "yuxino/Koma",
  "force-web": "yuxino/Force",
  "viva-web": "yuxino/Viva",
  "tick-web": "yuxino/Tick",
  "pyfl-web": "yuxino/Pyfl",
  "vido-web": "yuxino/Vido",
} as const;

export type StarObservation = {
  count: number | string;
  checkedAt: string;
};

type LiveObservation = StarObservation & {
  source: "dynamic" | "badge" | "build";
  stale: boolean;
};

type Options = {
  /** Allow an ordinary Shields badge only when exact data is unavailable. */
  shields?: boolean;
  snapshot?: { repository: string; count: number; checkedAt: string };
};

const minute = 60_000;
const freshness = 3 * minute;
const maxAge = 24 * 60 * minute;
const budget = 5_000;

function validCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function countFrom(data: unknown, repo: string, badge: boolean) {
  if (!data || typeof data !== "object") return null;
  const { label, message, name, value, link, isError } = data as Record<string, unknown>;
  if (isError || label !== "stars" || typeof message !== "string" ||
      (name !== undefined && name !== "stars") || (value !== undefined && value !== message)) return null;
  if (link !== undefined && (!Array.isArray(link) ||
      (link.length && String(link[0]).toLowerCase() !== "https://github.com/" + repo.toLowerCase()))) return null;
  if (/^(?:0|[1-9]\d*)$/.test(message) && validCount(Number(message))) return Number(message);
  return badge && /^[1-9]\d*(?:\.\d{1,2})?[kmbgt]$/i.test(message) ? message : null;
}

function endpoint(repo: string, badge: boolean) {
  const origin = "https://img.shields.io/";
  if (badge) return origin + "github/stars/" + repo.toLowerCase() + ".json";
  const resource = encodeURIComponent("https://api.github.com/repos/" + repo);
  return origin + "badge/dynamic/json.json?url=" + resource + "&query=%24.stargazers_count&label=stars";
}

// Safe integers extend beyond Date's range. Treat invalid headers and deadlines
// saved by older pages alike, without capping a legitimate service cooldown.
function validDeadline(value: number) {
  return Number.isSafeInteger(value) && value > 0 && Number.isFinite(new Date(value).getTime()) ? value : 0;
}

function retryDeadline({ status, headers }: Response) {
  const limited = status === 403 || status === 429 || headers.get("x-ratelimit-remaining") === "0";
  const retry = headers.get("retry-after")?.trim();
  const reset = limited ? headers.get("x-ratelimit-reset")?.trim() : null;
  const now = Date.now();
  const retryAt = retry && /^\d+$/.test(retry) ? now + Number(retry) * 1000 : Date.parse(retry ?? "");
  const resetAt = reset && /^\d+$/.test(reset) ? Number(reset) * 1000 : 0;
  const deadline = Math.max(validDeadline(retryAt), validDeadline(resetAt));
  // CORS may prevent a reader from seeing either header.
  return limited && deadline <= now ? now + minute : deadline;
}

// One origin for both endpoints. Respect the service's cooldown across routes.
function tabValue(key: string) {
  try { return globalThis.sessionStorage?.getItem(key); } catch { return null; }
}

function saveTab(key: string, value: string) {
  try { globalThis.sessionStorage?.setItem(key, value); } catch { /* Memory only. */ }
}

function readObservation(raw: unknown, repository: string, source: "build" | "dynamic") {
  if (!raw || typeof raw !== "object") return null;
  const entry = raw as Record<string, unknown>;
  if (entry.repository !== repository || !validCount(entry.count) || typeof entry.checkedAt !== "string") return null;
  const at = Date.parse(entry.checkedAt);
  const age = Date.now() - at;
  if (!Number.isFinite(at) || age < 0 || age >= maxAge) return null;
  return { count: entry.count, checkedAt: new Date(at).toISOString(), source, stale: age >= freshness };
}

/** A deadline covers both headers and body, even for a fetch that ignores abort. */
async function readCount(repo: string, badge: boolean, parent: AbortSignal, timeout: number,
  onHeaders: (deadline: number) => void) {
  const controller = new AbortController();
  const { signal } = controller;
  const cancel = () => controller.abort();
  const interrupted = new Promise<null>((resolve) => {
    signal.addEventListener("abort", () => resolve(null), { once: true });
  });
  const timer = setTimeout(cancel, timeout);
  parent.addEventListener("abort", cancel, { once: true });
  try {
    const url = endpoint(repo, badge);
    const request = async () => {
      const response = await fetch(url, {
        method: "GET", redirect: "error", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer",
        headers: { Accept: "application/json" }, signal,
      });
      if (signal.aborted) return null;
      onHeaders(retryDeadline(response));
      if (!response.ok || response.redirected || (response.url && response.url !== url)) return null;
      return countFrom(await response.json(), repo, badge);
    };
    return await Promise.race([request(), interrupted]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    parent.removeEventListener("abort", cancel);
  }
}

function canonical(repository: string) {
  const repo = Object.values(starRepositories).find(name => name.toLowerCase() === repository.toLowerCase());
  if (!repo) throw new Error("Expected a listed public GitHub repository");
  return repo;
}

function describe(value: Pick<LiveObservation, "count" | "checkedAt" | "stale"> | null, language: string, label: string) {
  if (!value) return { text: "—", title: label, state: "unknown" };
  const approximate = typeof value.count === "string";
  let text = approximate ? "≈" + value.count : String(value.count);
  let time = value.checkedAt;
  try {
    if (typeof value.count === "number") text = new Intl.NumberFormat(language).format(value.count);
    time = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(time));
  } catch { /* A malformed locale must not break the repository link. */ }
  const state = value.stale ? "stale" : approximate ? "approximate" : "current";
  return { text, title: label + " · " + text + " Stars · " + time, state };
}

/** Optional build-time read. No implicit network work while rendering or importing. */
export async function readRepositoryStarSnapshot(site: keyof typeof starRepositories) {
  if (!Object.hasOwn(starRepositories, site)) throw new Error("Expected a public product site");
  const repository = starRepositories[site];
  const started = Date.now();
  const count = await readCount(repository, false, new AbortController().signal, budget, () => {});
  const now = Date.now();
  return typeof count === "number" && now <= started + budget
    ? { repository, count, checkedAt: new Date(now).toISOString() }
    : null;
}

/** Create once per document. Only active, visible consumers schedule a refresh. */
export function createRepositoryStars(repository: string, { shields = false, snapshot }: Options = {}) {
  const repo = canonical(repository);
  const key = "repository-stars:v2:" + repo;
  const limited = "repository-stars:v2:shields-until";
  const failed = key + ":retry";
  const initial = readObservation(snapshot, repo, "build");
  let value: LiveObservation | null = initial;
  let parked = false;
  let nextCheck = 0;
  let blockedUntil = 0;
  let failures = 0;
  let active: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  function publish(next: LiveObservation | null) {
    if (next === value) return;
    value = next;
    listeners.forEach(notify => notify());
  }
  function restore() {
    try {
      const saved = readObservation(JSON.parse(tabValue(key) || "null"), repo, "dynamic");
      if (saved && (!value || value.source === "badge" || saved.checkedAt > value.checkedAt)) publish(saved);
    } catch { /* Ignore malformed tab data. */ }
    const retry = Number(tabValue(failed));
    if (Number.isSafeInteger(retry) && retry > Date.now() && retry <= Date.now() + freshness) nextCheck = Math.max(nextCheck, retry);
    blockedUntil = Math.max(blockedUntil, validDeadline(Number(tabValue(limited))));
  }
  function defer(until: number) {
    if (until > Date.now() && until > blockedUntil) {
      blockedUntil = until;
      const previous = validDeadline(Number(tabValue(limited)));
      saveTab(limited, String(Math.max(previous, until)));
    }
  }
  function expiry() {
    return !value ? Infinity : Date.parse(value.checkedAt) + (value.source === "badge" ? freshness : maxAge);
  }
  function visible() {
    return listeners.size > 0 && !parked && !globalThis.document?.hidden;
  }
  function cancel() {
    clearTimeout(timer);
    active?.abort();
    active = undefined;
  }
  function schedule() {
    clearTimeout(timer);
    if (!visible()) return;
    const now = Date.now();
    if (now >= expiry()) publish(null);
    if (value && !value.stale && Date.parse(value.checkedAt) + freshness <= now) publish({ ...value, stale: true });
    const freshUntil = value && !value.stale && value.source !== "badge" ? Date.parse(value.checkedAt) + freshness : 0;
    const ready = Math.max(nextCheck, freshUntil, blockedUntil);
    const connected = globalThis.navigator?.onLine !== false;
    if (connected && !active && now >= ready) void refresh();
    const wake = Math.min(expiry(), freshUntil > now ? freshUntil : Infinity,
      connected && !active ? ready : Infinity);
    if (Number.isFinite(wake)) timer = setTimeout(resume, Math.min(2_147_483_647, Math.max(1, wake - now)));
  }
  async function refresh() {
    const request = new AbortController();
    const { signal } = request;
    active = request;
    const started = Date.now();
    try {
      const allowBadge = shields && (!value || value.source === "badge");
      let count = await readCount(repo, false, signal, allowBadge ? 3_500 : budget, defer);
      if (signal.aborted) return;
      const primary = count !== null;
      const remaining = started + budget - Date.now();
      if (!primary && allowBadge && remaining > 0 && Date.now() >= blockedUntil && visible()) {
        count = await readCount(repo, true, signal, remaining, defer);
      }
      if (signal.aborted) return;
      const now = Date.now();
      if (count !== null && now <= started + budget) {
        const checkedAt = new Date(now).toISOString();
        if (primary) {
          failures = 0;
          nextCheck = now + freshness;
          saveTab(key, JSON.stringify({ repository: repo, count, checkedAt }));
        } else nextCheck = now + minute;
        publish({ count, checkedAt, source: primary ? "dynamic" : "badge", stale: false });
      } else {
        nextCheck = now + Math.min(freshness, 30_000 * 2 ** Math.min(failures++, 3));
        saveTab(failed, String(nextCheck));
        if (value && !value.stale) publish({ ...value, stale: true });
      }
    } finally {
      if (active === request) { active = undefined; schedule(); }
    }
  }

  function resume(event?: Event) {
    if (event?.type === "pageshow") parked = false;
    if (!visible() || event?.type === "offline") cancel();
    if (visible()) restore();
    schedule();
  }
  function hide() { parked = true; cancel(); }
  function subscribe(notify: () => void) {
    listeners.add(notify);
    if (listeners.size === 1) {
      parked = false;
      globalThis.document?.addEventListener("visibilitychange", resume);
      globalThis.window?.addEventListener("focus", resume);
      globalThis.window?.addEventListener("online", resume);
      globalThis.window?.addEventListener("offline", resume);
      globalThis.window?.addEventListener("pageshow", resume);
      globalThis.window?.addEventListener("pagehide", hide);
      resume();
    }
    return () => {
      listeners.delete(notify);
      if (listeners.size) return;
      globalThis.document?.removeEventListener("visibilitychange", resume);
      globalThis.window?.removeEventListener("focus", resume);
      globalThis.window?.removeEventListener("online", resume);
      globalThis.window?.removeEventListener("offline", resume);
      globalThis.window?.removeEventListener("pageshow", resume);
      globalThis.window?.removeEventListener("pagehide", hide);
      clearTimeout(timer);
      // React may resubscribe synchronously while switching languages or checking
      // effects. Let the new header keep the same request in that case.
      queueMicrotask(() => { if (!listeners.size) cancel(); });
    };
  }

  return {
    href: "https://github.com/" + repo,
    subscribe,
    getSnapshot: () => Date.now() < expiry() ? value : null,
    // Static HTML can outlive any snapshot. Never hydrate an expired count.
    getServerSnapshot: () => null,
    describe,
  };
}

/** Bind the same pre-rendered link on a static site, without shipping React. */
export function bindRepositoryStars(anchor: HTMLAnchorElement, source: ReturnType<typeof createRepositoryStars>,
  language: string, label: string) {
  const count = anchor.querySelector("[data-star-count]");
  if (!count || !anchor.hasAttribute("data-product-stars") ||
      anchor.href.replace(/\/$/, "").toLowerCase() !== source.href.toLowerCase()) {
    throw new Error("Expected the matching pre-rendered GitHub Star link");
  }
  function paint() {
    const view = describe(source.getSnapshot(), language, label);
    count!.textContent = view.text;
    anchor.title = view.title;
    anchor.setAttribute("aria-label", view.title);
    anchor.dataset.productStars = view.state;
  }
  paint();
  return source.subscribe(paint);
}
