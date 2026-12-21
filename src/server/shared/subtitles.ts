export const SUBTITLE_LANGUAGE_IDS = [
  "original",
  "zh-CN",
  "zh-TW",
  "en",
  "ja",
  "ko",
  "es",
  "fr",
  "de",
  "pt",
  "ru",
  "it",
  "vi",
  "th",
  "id",
  "ar"
] as const;

export type SubtitleLanguage = typeof SUBTITLE_LANGUAGE_IDS[number];
export type DetectedSubtitleLanguage = Exclude<SubtitleLanguage, "original" | "zh-TW"> | "zh";

export interface SubtitleCue {
  startMs: number;
  endMs: number;
  text: string;
  speaker?: string;
  originalText?: string;
}

export const SUBTITLE_LANGUAGE_LABELS: Record<SubtitleLanguage, { native: string; en: string; zh: string }> = {
  original: { native: "Original", en: "Original only", zh: "仅原文" },
  "zh-CN": { native: "简体中文", en: "Simplified Chinese", zh: "简体中文" },
  "zh-TW": { native: "繁體中文", en: "Traditional Chinese", zh: "繁體中文" },
  en: { native: "English", en: "English", zh: "English" },
  ja: { native: "日本語", en: "Japanese", zh: "日本語" },
  ko: { native: "한국어", en: "Korean", zh: "한국어" },
  es: { native: "Español", en: "Spanish", zh: "Español" },
  fr: { native: "Français", en: "French", zh: "Français" },
  de: { native: "Deutsch", en: "German", zh: "Deutsch" },
  pt: { native: "Português", en: "Portuguese", zh: "Português" },
  ru: { native: "Русский", en: "Russian", zh: "Русский" },
  it: { native: "Italiano", en: "Italian", zh: "Italiano" },
  vi: { native: "Tiếng Việt", en: "Vietnamese", zh: "Tiếng Việt" },
  th: { native: "ไทย", en: "Thai", zh: "ไทย" },
  id: { native: "Bahasa Indonesia", en: "Indonesian", zh: "Bahasa Indonesia" },
  ar: { native: "العربية", en: "Arabic", zh: "العربية" }
};

const LANGUAGE_SET = new Set<string>(SUBTITLE_LANGUAGE_IDS);

export function isSubtitleLanguage(value: unknown): value is SubtitleLanguage {
  return typeof value === "string" && LANGUAGE_SET.has(value);
}

export function parseSubtitleLanguage(value: unknown): SubtitleLanguage {
  if (!isSubtitleLanguage(value)) throw Object.assign(new Error("不支持这个字幕语言。"), { statusCode: 400 });
  return value;
}

/** Map a BCP 47 tag such as navigator.language onto a supported subtitle language. */
export function mapBrowserLanguage(value: string | null | undefined): SubtitleLanguage | undefined {
  const tag = String(value || "").trim().replace(/_/g, "-");
  if (!tag) return undefined;
  const lower = tag.toLowerCase();
  if (lower === "zh-tw" || lower === "zh-hk" || lower === "zh-mo" || lower.startsWith("zh-hant")) return "zh-TW";
  if (lower === "zh" || lower.startsWith("zh-")) return "zh-CN";
  const primary = lower.split("-", 1)[0];
  if (primary === "en") return "en";
  if (isSubtitleLanguage(primary) && primary !== "original") return primary;
  return undefined;
}

/**
 * Default the subtitle language to the user's current language.
 * A saved choice wins; otherwise Koma's UI locale is preferred, with
 * navigator.language refining Chinese script or a more specific English-UI locale.
 */
export function resolveDefaultSubtitleLanguage({
  uiLanguage,
  navigatorLanguage,
  storedLanguage
}: {
  uiLanguage?: "en" | "zh" | string | null;
  navigatorLanguage?: string | null;
  storedLanguage?: string | null;
} = {}): SubtitleLanguage {
  if (isSubtitleLanguage(storedLanguage)) return storedLanguage;
  const browser = mapBrowserLanguage(navigatorLanguage);
  if (uiLanguage === "zh") return browser === "zh-TW" ? "zh-TW" : "zh-CN";
  if (uiLanguage === "en") {
    if (browser && browser !== "en" && browser !== "zh-CN" && browser !== "zh-TW") return browser;
    return "en";
  }
  return browser || "en";
}

export function detectTranscriptLanguage(lines: readonly { text?: string }[]): DetectedSubtitleLanguage {
  const text = lines.map((line) => String(line.text || "")).join("\n");
  if (!text.trim()) return "en";
  const counts = {
    hangul: countMatches(text, /[\uac00-\ud7af]/g),
    kana: countMatches(text, /[\u3040-\u30ff]/g),
    han: countMatches(text, /[\u4e00-\u9fff]/g),
    thai: countMatches(text, /[\u0e00-\u0e7f]/g),
    arabic: countMatches(text, /[\u0600-\u06ff]/g),
    cyrillic: countMatches(text, /[\u0400-\u04ff]/g),
    latin: countMatches(text, /[A-Za-z]/g)
  };
  if (counts.hangul >= 2 && counts.hangul >= counts.han) return "ko";
  if (counts.kana >= 2) return "ja";
  if (counts.thai >= 2) return "th";
  if (counts.arabic >= 2) return "ar";
  if (counts.cyrillic >= 4 && counts.cyrillic >= counts.latin) return "ru";
  if (counts.han >= 2 && counts.han >= counts.latin) return "zh";
  return "en";
}

export function needsSubtitleTranslation(source: DetectedSubtitleLanguage, target: SubtitleLanguage): boolean {
  if (target === "original") return false;
  if (target === "zh-CN" || target === "zh-TW") return source !== "zh" || target === "zh-TW";
  return source !== target;
}

export function formatSubtitleTimestamp(ms: number, format: "srt" | "vtt"): string {
  const safeMs = Math.max(0, Math.round(Number.isFinite(ms) ? ms : 0));
  const seconds = Math.floor(safeMs / 1000);
  const hh = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const mm = String(Math.floor(seconds / 60) % 60).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const millis = String(safeMs % 1000).padStart(3, "0");
  return `${hh}:${mm}:${ss}${format === "srt" ? "," : "."}${millis}`;
}

export function cuesToSrt(lines: readonly SubtitleCue[], options: { bilingual?: boolean } = {}): string {
  const cues = usableCues(lines);
  if (!cues.length) return "";
  return cues.map((line, index) => {
    const startMs = Math.max(0, line.startMs);
    const endMs = Math.max(startMs + 1, line.endMs);
    return `${index + 1}\n${formatSubtitleTimestamp(startMs, "srt")} --> ${formatSubtitleTimestamp(endMs, "srt")}\n${cueBody(line, options.bilingual, false)}`;
  }).join("\n\n") + "\n";
}

export function cuesToVtt(lines: readonly SubtitleCue[], options: { bilingual?: boolean; language?: string } = {}): string {
  const cues = usableCues(lines);
  const header = options.language && options.language !== "original"
    ? `WEBVTT\nLanguage: ${options.language}\n`
    : "WEBVTT\n";
  if (!cues.length) return `${header}\n`;
  return `${header}\n${cues.map((line) => {
    const startMs = Math.max(0, line.startMs);
    const endMs = Math.max(startMs + 1, line.endMs);
    return `${formatSubtitleTimestamp(startMs, "vtt")} --> ${formatSubtitleTimestamp(endMs, "vtt")}\n${cueBody(line, options.bilingual, true)}`;
  }).join("\n\n")}\n`;
}

export function originalCues(lines: readonly SubtitleCue[]): SubtitleCue[] {
  return usableCues(lines).map((line) => ({
    startMs: line.startMs,
    endMs: line.endMs,
    text: line.text,
    originalText: line.text,
    ...(line.speaker ? { speaker: line.speaker } : {})
  }));
}

function usableCues(lines: readonly SubtitleCue[]): SubtitleCue[] {
  return lines.filter((line) => String(line.text || "").trim());
}

function cueBody(line: SubtitleCue, bilingual: boolean | undefined, vtt: boolean): string {
  const translated = normalizeCueText(line.text, vtt);
  const original = normalizeCueText(line.originalText || "", vtt);
  if (bilingual && original && original !== translated) return `${translated}\n${original}`;
  return translated;
}

function normalizeCueText(value: string, vtt: boolean): string {
  const text = value.replace(/\r\n?/g, "\n").replace(/\n{2,}/g, "\n").trim();
  return vtt ? text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") : text;
}

function countMatches(value: string, pattern: RegExp): number {
  return value.match(pattern)?.length || 0;
}
