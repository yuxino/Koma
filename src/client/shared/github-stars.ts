import { REPOSITORY } from "./public-site.js";

export interface StarSnapshot { readonly count: number; readonly checkedAt: string }

const REQUEST_TIMEOUT_MS = 5_000;

export function describeStars(snapshot: StarSnapshot | null, language: "zh" | "en") {
  if (!snapshot) {
    const label = language === "zh" ? "在 GitHub 上查看 Koma" : "View Koma on GitHub";
    return { count: "—", label, title: label };
  }
  const locale = language === "zh" ? "zh-CN" : "en-US";
  const count = snapshot.count.toLocaleString(locale);
  const stars = snapshot.count === 1 ? "star" : "stars";
  const label = language === "zh" ? `在 GitHub 上为 Koma 点 Star，${count} 个 Star` : `Star Koma on GitHub, ${count} ${stars}`;
  const checked = new Date(snapshot.checkedAt).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
  const title = language === "zh" ? `${count} 个 GitHub Star · 最近核对：${checked}` : `${count} GitHub ${stars} · Checked ${checked}`;
  return { count, label, title };
}

interface RefreshOptions {
  fetcher?: typeof fetch;
  now?: number;
  signal?: AbortSignal;
  onRateLimit?: (until: number) => void;
}

export async function refreshGithubStars({ fetcher = globalThis.fetch, now, signal, onRateLimit }: RefreshOptions = {}): Promise<StarSnapshot | null> {
  const currentTime = () => now ?? Date.now();
  if (signal?.aborted) return null;

  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let cancel: (() => void) | undefined;
  const interrupted = new Promise<never>((_resolve, reject) => {
    cancel = () => { controller.abort(); reject(new DOMException("Star refresh cancelled", "AbortError")); };
    signal?.addEventListener("abort", cancel, { once: true });
    timeout = setTimeout(cancel, REQUEST_TIMEOUT_MS);
  });
  try {
    const request = async (): Promise<StarSnapshot> => {
      const response = await fetcher(`https://api.github.com/repos/${REPOSITORY}`, {
        headers: { Accept: "application/vnd.github+json" },
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal
      });
      if ((response.status === 403 || response.status === 429) && !controller.signal.aborted) {
        onRateLimit?.(rateLimitDeadline(response.headers, currentTime()));
      }
      if (!response.ok) throw new Error("GitHub repository request failed");
      const data: unknown = await response.json();
      if (!data || typeof data !== "object") throw new Error("Invalid GitHub repository response");
      const { full_name, stargazers_count } = data as { full_name?: unknown; stargazers_count?: unknown };
      if (typeof full_name !== "string" || full_name.toLowerCase() !== REPOSITORY.toLowerCase()
        || typeof stargazers_count !== "number" || !Number.isSafeInteger(stargazers_count) || stargazers_count < 0) {
        throw new Error("Invalid GitHub star count");
      }
      return Object.freeze({ count: stargazers_count, checkedAt: new Date(currentTime()).toISOString() });
    };
    const snapshot = await Promise.race([request(), interrupted]);
    return signal?.aborted ? null : snapshot;
  } catch {
    return null;
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
    if (cancel) signal?.removeEventListener("abort", cancel);
  }
}

// Share a short-lived result across same-tab page changes. A failed lookup
// cools down too, so following links offline does not flood the public API.
const CACHE_KEY = "koma:stars:" + REPOSITORY;
const REFRESH_MS = 10 * 60_000;
const RETRY_MS = 5 * 60_000;

function rateLimitDeadline(headers: Headers, now: number) {
  const retry = headers.get("Retry-After")?.trim() ?? "";
  const reset = headers.get("X-RateLimit-Reset")?.trim() ?? "";
  const relative = /^\d+$/.test(retry) ? now + Number(retry) * 1000 : 0;
  // Date.parse also accepts bare numbers and signed strings as calendar dates.
  const absolute = /^[A-Za-z]{3,9}[, ]/.test(retry) ? Date.parse(retry) : 0;
  const epoch = /^\d+$/.test(reset) ? Number(reset) * 1000 : 0;
  const valid = [relative, absolute, epoch].filter(time => Number.isSafeInteger(time) && time > now);
  return valid.length ? Math.max(...valid) : now + RETRY_MS;
}

interface Entry { at: number; count: number | null; until: number }
let memory: Entry | undefined;
let pending: Promise<Entry> | undefined;

function readCache(now: number): Entry | undefined {
  // A different document in this tab may have received a limit while this one
  // was in the back/forward cache. Consult storage on every visible wake-up.
  try {
    const entry = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? "null");
    if (entry?.repository === REPOSITORY && Number.isSafeInteger(entry.at) && entry.at <= now &&
      (entry.count === null || (Number.isSafeInteger(entry.count) && entry.count >= 0))) {
      const until = entry.count !== null ? entry.at + REFRESH_MS :
        Number.isSafeInteger(entry.until) && entry.until > entry.at ? entry.until : entry.at + RETRY_MS;
      if (!memory || entry.at >= memory.at) memory = { at: entry.at, count: entry.count, until };
    }
  } catch { /* Storage may be disabled. */ }
  return memory && memory.at <= now && now < memory.until ? memory : undefined;
}

async function loadEntry(): Promise<Entry> {
  let deadline: number | undefined;
  const snapshot = await refreshGithubStars({ onRateLimit: until => { deadline = until; } });
  const at = Date.now();
  // A request suspended during navigation can finish after another page has
  // stored a rate limit. Its late result must not shorten that limit.
  const current = readCache(at);
  if (current?.count === null && (!deadline || current.until >= deadline)) return current;
  const until = deadline ?? at + (snapshot ? REFRESH_MS : RETRY_MS);
  const entry = { at, count: snapshot?.count ?? null, until };
  memory = entry;
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ repository: REPOSITORY, ...entry })); }
  catch { /* The in-memory expiry still applies. */ }
  return entry;
}

export function watchGithubStars(render: (snapshot: StarSnapshot | null) => void) {
  let disposed = false;
  let waiting = false;
  async function update() {
    if (document.hidden || disposed || waiting) return;
    let entry = readCache(Date.now());
    if (!entry) {
      waiting = true;
      // A bounded lookup belongs to the document, even if React remounts the link.
      pending ??= loadEntry().finally(() => { pending = undefined; });
      entry = await pending;
      waiting = false;
      if (disposed) return;
    }
    render(entry.count === null ? null : { count: entry.count, checkedAt: new Date(entry.at).toISOString() });
  }

  const events = ["pageshow", "focus", "online"];
  for (const event of events) window.addEventListener(event, update);
  document.addEventListener("visibilitychange", update);
  void update();
  return () => {
    disposed = true;
    for (const event of events) window.removeEventListener(event, update);
    document.removeEventListener("visibilitychange", update);
  };
}
