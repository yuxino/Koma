/** Stable, private, lexical search contract. No provider call or persisted search text. */
export const WORKSPACE_SEARCH_LIMIT = 200;
export const WORKSPACE_SEARCH_MAX_QUERY = 120;
export type MomentKind = "transcript" | "chapter" | "frame" | "tag" | "title" | "summary";
export interface MomentMatch { kind: MomentKind; text: string; atMs: number | null }
export interface WorkspaceSearchHit { id: string; title: string; createdAt: number; moments: MomentMatch[] }

const object = (value: unknown): Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const string = (value: unknown): string => typeof value === "string" ? value : "";
const entries = (value: unknown): Record<string, unknown>[] => Array.isArray(value) ? value.map(object) : [];
const normalize = (value: string): string => value.toLocaleLowerCase();
export function normalizeWorkspaceQuery(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const query = value.trim();
  return query && query.length <= WORKSPACE_SEARCH_MAX_QUERY && !/[\u0000-\u001f\u007f]/.test(query) ? query : null;
}

function snippet(text: string, needle: string): string | null {
  const index = normalize(text).indexOf(needle);
  if (index === -1) return null;
  const left = Math.max(0, index - 45);
  const right = Math.min(text.length, index + needle.length + 95);
  return (left ? "…" : "") + text.slice(left, right).trim() + (right < text.length ? "…" : "");
}
function timestamp(value: unknown, duration: number): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && (!duration || value <= duration) ? Math.round(value) : null;
}
export function findWorkspaceMoments(row: { id: string; title: string; createdAt: number; result: unknown }, query: string): WorkspaceSearchHit | null {
  const validated = normalizeWorkspaceQuery(query);
  if (!validated) return null;
  const needle = normalize(validated);
  const data = object(row.result);
  const title = string(data.title).trim() || row.title;
  const duration = typeof data.durationMs === "number" && Number.isFinite(data.durationMs) && data.durationMs >= 0 ? data.durationMs : 0;
  const moments: MomentMatch[] = [];
  function add(kind: MomentKind, rawText: unknown, rawAt?: unknown) {
    if (moments.length >= 4) return;
    const text = snippet(string(rawText), needle);
    if (text === null) return;
    const atMs = timestamp(rawAt, duration);
    if (moments.some(item => item.text === text && item.atMs === atMs)) return;
    moments.push({ kind, text, atMs });
  }
  for (const line of entries(data.transcript)) add("transcript", line.text, line.startMs);
  for (const chapter of entries(data.chapters)) add("chapter", [string(chapter.title), string(chapter.summary)].filter(Boolean).join(" · "), chapter.startMs);
  for (const frame of entries(data.frames)) add("frame", frame.caption, frame.atMs);
  for (const tag of entries(data.tags)) add("tag", tag.label, tag.atMs);
  add("title", title);
  if (title !== row.title) add("title", row.title);
  add("summary", data.summary);
  return moments.length ? { id: row.id, title: title.slice(0, 300), createdAt: row.createdAt, moments } : null;
}
