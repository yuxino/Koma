export interface AdminOwner {
  id: string;
  login: string;
  name: string | null;
  avatarUrl: string;
}

export interface AdminUser extends AdminOwner {
  updatedAt: number;
  jobCount: number;
  activeJobCount: number;
  failedJobCount: number;
  videoCount: number;
  lastJobAt: number | null;
  lastActiveAt: number;
  hasActiveSession: boolean;
}

export interface AdminJobRecord {
  id: string;
  title: string;
  status: string;
  source: string;
  stage?: string;
  error: string | null;
  asrProvider: string;
  asrModel?: string;
  visionProvider: string;
  visionModel: string;
  owner: AdminOwner | null;
}

export type JobStatusFilter = "all" | "active" | "queued" | "processing" | "done" | "failed";

export function avatarInitial(name: string | null | undefined, login?: string | null): string {
  const source = (name || login || "K").trim();
  return Array.from(source)[0]?.toUpperCase() || "K";
}

export function ownerLabel(owner: AdminOwner | null, fallback: string): string {
  if (!owner) return fallback;
  return owner.name?.trim() || owner.login || fallback;
}

export function matchesQuery(haystacks: Array<string | null | undefined>, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return haystacks.some((value) => String(value || "").toLowerCase().includes(needle));
}

export function filterAdminUsers(users: AdminUser[], query: string): AdminUser[] {
  return users.filter((user) => matchesQuery([user.name, user.login, user.id], query));
}

export function filterAdminJobs<T extends AdminJobRecord>(jobs: T[], options: { query: string; status: JobStatusFilter; userId: string | null; display?: (job: T) => string }): T[] {
  return jobs.filter((job) => {
    if (options.userId === "unowned" && job.owner) return false;
    if (options.userId && options.userId !== "unowned" && job.owner?.id !== options.userId) return false;
    if (options.status === "active" && job.status !== "queued" && job.status !== "processing") return false;
    if (options.status !== "all" && options.status !== "active" && options.status !== job.status) return false;
    if (!options.query.trim()) return true;
    return matchesQuery([
      job.title, job.id, job.status, job.stage, job.source, job.error, job.asrProvider, job.asrModel, job.visionProvider, job.visionModel,
      job.owner?.name, job.owner?.login, job.owner?.id, options.display?.(job)
    ], options.query);
  });
}

export function classifyVideoProbe(status: number, type: string): "ready" | "missing" | "unauthorized" | "failed" {
  if (status === 401 || status === 403 || status === 503) return "unauthorized";
  if (status === 404) return "missing";
  if (status === 0 || type === "opaqueredirect") return "ready";
  if (status === 200 || status === 206 || (status >= 300 && status < 400)) return "ready";
  return "failed";
}

export type AdminPage = "jobs" | "users" | "providers";

export function adminPage(hash: string): AdminPage {
  if (hash === "#admin-users") return "users";
  if (hash === "#admin-providers") return "providers";
  return "jobs";
}

// Count the search results for each status, so switching status never
// silently widens a query to include somebody else's jobs.
export function groupAdminJobs<T extends AdminJobRecord>(jobs: T[], query: string, userId: string | null, display?: (job: T) => string): Record<JobStatusFilter, T[]> {
  const all = filterAdminJobs(jobs, { query, userId, status: "all", display });
  const select = (status: JobStatusFilter) => all.filter(job => job.status === status);
  return {
    all, active: all.filter(job => job.status === "queued" || job.status === "processing"), queued: select("queued"), processing: select("processing"),
    done: select("done"), failed: select("failed")
  };
}

const stages: Record<string, [string, string]> = {
  downloading: ["Downloading", "下载视频"],
  storing_video: ["Saving video", "保存视频"],
  inspecting: ["Reading video", "读取视频"],
  extracting_frames: ["Extracting frames", "提取画面"],
  extracting_audio: ["Extracting audio", "提取音频"],
  transcribing: ["Transcribing", "语音转写"],
  interpreting: ["Analyzing video", "分析画面"],
  storing_results: ["Saving results", "保存结果"]
};

// Terminal jobs (including failures) can report 100%. Only running work has a progress bar.
export function jobProgress(status: string, stage: string, percent: number, language: "en" | "zh") {
  if (status !== "processing") return null;
  return {
    stage: Object.hasOwn(stages, stage) ? stages[stage][language === "zh" ? 1 : 0] : null,
    percent: Number.isFinite(percent) && percent >= 0 && percent <= 100 ? Math.round(percent) : null
  };
}

// Do not echo upstream request URLs, headers, stack traces or raw JSON into the dashboard.
export function diagnosticText(message: string | null | undefined): string {
  const text = typeof message === "string" ? message.trim() : "";
  if (text.length > 320 || /[\r\n{}<>]|[\\/]|[?&=]|[A-Za-z0-9_-]{32,}|(?:authorization|cookie|bearer|api[ _-]?key|secret|token|password|sk-)\s*\S/i.test(text)) return "";
  return text;
}

export function jobOwners(jobs: AdminJobRecord[], selected: AdminOwner | null): AdminOwner[] {
  const owners = new Map<string, AdminOwner>();
  for (const { owner } of jobs) if (owner) owners.set(owner.id, owner);
  // An account can have no jobs in the latest 200, or age out while the list is open.
  if (selected && !owners.has(selected.id)) owners.set(selected.id, selected);
  return [...owners.values()].sort((a, b) => a.login.localeCompare(b.login));
}

// A progress tick is harmless. Ownership, title or state changes require a fresh decision.
export function sameDeleteTarget(target: AdminJobRecord, current: AdminJobRecord | undefined): boolean {
  return target.id === current?.id && target.title === current.title &&
    target.owner?.id === current.owner?.id && target.status === current.status;
}
