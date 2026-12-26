import { REPOSITORY } from "./public-site.js";

export interface StarSnapshot { readonly count: number; readonly checkedAt: string }

export const GITHUB_STAR_SNAPSHOT: StarSnapshot = Object.freeze({
  count: 299,
  checkedAt: "2026-12-25T16:21:39Z"
});

const REQUEST_TIMEOUT_MS = 5_000;

export function describeStars(snapshot: StarSnapshot, language: "zh" | "en") {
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

export async function refreshGithubStars({ fetcher = globalThis.fetch, now, signal }: RefreshOptions = {}): Promise<StarSnapshot> {
  const currentTime = () => now ?? Date.now();
  if (signal?.aborted) return GITHUB_STAR_SNAPSHOT;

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
      if ((full_name !== undefined && (typeof full_name !== "string" || full_name.toLowerCase() !== REPOSITORY.toLowerCase()))
        || typeof stargazers_count !== "number" || !Number.isSafeInteger(stargazers_count) || stargazers_count < 0) {
        throw new Error("Invalid GitHub star count");
      }
      return Object.freeze({ count: stargazers_count, checkedAt: new Date(currentTime()).toISOString() });
    };
    const snapshot = await Promise.race([request(), interrupted]);
    return signal?.aborted ? GITHUB_STAR_SNAPSHOT : snapshot;
  } catch {
    return GITHUB_STAR_SNAPSHOT;
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
    if (cancel) signal?.removeEventListener("abort", cancel);
  }
}
