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
  error: string | null;
  asrProvider: string;
  visionProvider: string;
  visionModel: string;
  owner: AdminOwner | null;
}

export type JobStatusFilter = "all" | "active" | "done" | "failed";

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

export function filterAdminJobs<T extends AdminJobRecord>(jobs: T[], options: { query: string; status: JobStatusFilter; userId: string | null }): T[] {
  return jobs.filter((job) => {
    if (options.userId === "unowned" && job.owner) return false;
    if (options.userId && options.userId !== "unowned" && job.owner?.id !== options.userId) return false;
    if (options.status === "active" && job.status !== "queued" && job.status !== "processing") return false;
    if (options.status === "done" && job.status !== "done") return false;
    if (options.status === "failed" && job.status !== "failed") return false;
    return matchesQuery([
      job.title, job.id, job.status, job.source, job.error, job.asrProvider, job.visionProvider, job.visionModel,
      job.owner?.name, job.owner?.login, job.owner?.id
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
