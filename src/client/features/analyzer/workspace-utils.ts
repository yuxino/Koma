import { cuesToSrt } from "../../../server/shared/subtitles.js";

export interface SearchableJob {
  title: string;
  sourceTitle?: string;
  summary?: string;
  status: string;
  error?: string | null;
}

export function filterJobs<T extends SearchableJob>(jobs: readonly T[], query: string, status: string): T[] {
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return jobs.filter((job) => (status === "all" || (status === "active" ? job.status === "queued" || job.status === "processing" : job.status === status))
    && words.every((word) => `${job.title} ${job.sourceTitle || ""} ${job.summary || ""} ${job.error || ""}`.toLocaleLowerCase().includes(word)));
}

export interface ExportTranscriptLine { startMs: number; endMs: number; text: string; speaker?: string; }
export interface ExportResult {
  title: string;
  summary: string;
  durationMs: number;
  chapters: { startMs: number; title: string; summary: string }[];
  transcript: ExportTranscriptLine[];
  extractedData?: unknown;
}

function timestamp(ms: number, srt = false): string {
  const safeMs = Math.max(0, Math.round(Number.isFinite(ms) ? ms : 0));
  const seconds = Math.floor(safeMs / 1000);
  const hh = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const mm = String(Math.floor(seconds / 60) % 60).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}${srt ? `,${String(safeMs % 1000).padStart(3, "0")}` : ""}`;
}

/** Produce portable SRT without changing the original transcript or its timing. */
export function transcriptToSrt(lines: readonly ExportTranscriptLine[]): string {
  return cuesToSrt(lines);
}

export function resultToMarkdown(result: ExportResult, language: "en" | "zh"): string {
  const labels = language === "zh" ? ["摘要", "章节", "字幕", "提取的数据"] : ["Summary", "Chapters", "Transcript", "Extracted data"];
  const sections = [`# ${result.title.replace(/[\r\n]+/g, " ") || "Koma"}`, `## ${labels[0]}\n\n${result.summary}`];
  if (result.chapters.length) sections.push(`## ${labels[1]}\n\n${result.chapters.map((chapter) => `### ${timestamp(chapter.startMs)} · ${chapter.title.replace(/[\r\n]+/g, " ")}\n\n${chapter.summary}`).join("\n\n")}`);
  if (result.transcript.length) sections.push(`## ${labels[2]}\n\n${result.transcript.map((line) => `**${timestamp(line.startMs)}${line.speaker ? ` · ${line.speaker}` : ""}** ${line.text}`).join("\n\n")}`);
  if (Object.prototype.hasOwnProperty.call(result, "extractedData")) {
    const json = JSON.stringify(result.extractedData, null, 2) ?? "null";
    // A dynamic fence keeps model-generated backticks from ending the JSON block.
    const fence = "`".repeat(Math.max(3, ...Array.from(json.matchAll(/`+/g), (match) => match[0].length + 1)));
    sections.push(`## ${labels[3]}\n\n${fence}json\n${json}\n${fence}`);
  }
  return sections.join("\n\n") + "\n";
}

export function downloadText(text: string, filename: string, mimeType: string): void {
  const href = URL.createObjectURL(new Blob([text], { type: `${mimeType};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/** Preserve transcript order and overlapping cues; both playback overlay and list use these indexes. */
export function activeTranscriptCueIndexes(lines: readonly Pick<ExportTranscriptLine, "startMs" | "endMs">[], currentMs: number): number[] {
  return lines.reduce<number[]>((indexes, cue, index) => {
    if (currentMs >= cue.startMs && currentMs < cue.endMs) indexes.push(index);
    return indexes;
  }, []);
}

type SearchableCue = ExportTranscriptLine & { originalText?: string };

function cueMatch(line: SearchableCue, term: string) {
  if (line.text.toLocaleLowerCase().includes(term)) return "display";
  if (line.originalText && line.originalText !== line.text && line.originalText.toLocaleLowerCase().includes(term)) return "original";
  return null;
}

export function transcriptMatches(lines: readonly SearchableCue[], query: string): number[] {
  const term = query.trim().toLocaleLowerCase();
  return term ? lines.flatMap((line, index) => cueMatch(line, term) ? [index] : []) : [];
}

export function showTranscriptOriginal(line: SearchableCue, query: string, bilingual: boolean): boolean {
  if (!line.originalText || line.originalText === line.text) return false;
  return bilingual || cueMatch(line, query.trim().toLocaleLowerCase()) === "original";
}

/** Private replay links may carry a finite millisecond position, never transcript text. */
export function momentOffset(search: string, durationMs: number): number {
  const value = new URLSearchParams(search).get("t");
  if (value === null || !/^\d{1,12}$/.test(value)) return 0;
  const offset = Number(value);
  return Number.isFinite(durationMs) && durationMs > 0 ? Math.min(durationMs, offset) : 0;
}

export type WorkspaceView = "analysis" | "library" | "providers";

interface WorkspaceBrowser {
  location: Pick<Location, "pathname">;
  history: Pick<History, "state" | "pushState" | "replaceState">;
}

// Only a view name belongs in history. Drafts, selected files and account data stay out of it.
export function workspaceView({ location, history }: WorkspaceBrowser): WorkspaceView | null {
  if (location.pathname !== "/" && location.pathname !== "/zh/") return null;
  const view = history.state?.komaView;
  return view === "library" || view === "providers" ? view : "analysis";
}

export function navigateWorkspace(browser: WorkspaceBrowser, path: string, view: WorkspaceView) {
  if (workspaceView(browser) === view) return false;
  browser.history.pushState({ komaView: view }, "", path);
  return true;
}

export function localizeWorkspace(browser: WorkspaceBrowser, path: string) {
  const view = workspaceView(browser);
  // A result URL, including its replay timestamp, is language-independent.
  if (!view) return browser.location.pathname;
  browser.history.replaceState({ komaView: view }, "", path);
  return path;
}
