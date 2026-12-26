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
}

export async function refreshGithubStars({ fetcher = globalThis.fetch, now, signal }: RefreshOptions = {}): Promise<StarSnapshot | null> {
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

function readCache(): { at: number; count: number | null } | undefined {
  try {
    const entry = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? "null");
    if (entry?.repository !== REPOSITORY || !Number.isSafeInteger(entry.at) || entry.at > Date.now()) return;
    if (entry.count === null || (Number.isSafeInteger(entry.count) && entry.count >= 0)) return entry;
  } catch { /* Storage may be disabled. */ }
}

export function watchGithubStars(render: (snapshot: StarSnapshot | null) => void) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending = false;
  let entry = readCache();

  async function update() {
    if (pending || controller.signal.aborted) return;
    clearTimeout(timer);
    if (document.hidden) return;
    const now = Date.now();
    const remaining = entry ? entry.at + (entry.count === null ? RETRY_MS : REFRESH_MS) - now : 0;
    if (entry && entry.at <= now && remaining > 0) {
      render(entry.count === null ? null : { count: entry.count, checkedAt: new Date(entry.at).toISOString() });
      timer = setTimeout(update, remaining);
      return;
    }
    pending = true;
    const snapshot = await refreshGithubStars({ signal: controller.signal });
    pending = false;
    if (controller.signal.aborted) return;
    entry = { at: Date.now(), count: snapshot?.count ?? null };
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ repository: REPOSITORY, ...entry })); }
    catch { /* The in-memory expiry still applies. */ }
    render(snapshot);
    timer = setTimeout(update, snapshot ? REFRESH_MS : RETRY_MS);
  }

  document.addEventListener("visibilitychange", update);
  void update();
  return () => {
    controller.abort();
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", update);
  };
}
