import {
  isSubtitleLanguage,
  resolveDefaultSubtitleLanguage,
  SUBTITLE_LANGUAGE_IDS,
  SUBTITLE_LANGUAGE_LABELS,
  type SubtitleLanguage
} from "../../server/shared/subtitles.js";

export {
  isSubtitleLanguage,
  resolveDefaultSubtitleLanguage,
  SUBTITLE_LANGUAGE_IDS,
  SUBTITLE_LANGUAGE_LABELS,
  type SubtitleLanguage
};

export const SUBTITLE_LANGUAGE_STORAGE_KEY = "koma-subtitle-language";

export function readStoredSubtitleLanguage(storage: { getItem(key: string): string | null } | null | undefined): SubtitleLanguage | undefined {
  try {
    const value = storage?.getItem(SUBTITLE_LANGUAGE_STORAGE_KEY);
    return isSubtitleLanguage(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function storeSubtitleLanguage(storage: { setItem(key: string, value: string): void } | null | undefined, language: SubtitleLanguage): void {
  try {
    storage?.setItem(SUBTITLE_LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Browser storage failures must not break subtitle playback.
  }
}

export function defaultSubtitleLanguageForBrowser(uiLanguage: "en" | "zh", storage?: { getItem(key: string): string | null } | null): SubtitleLanguage {
  const navigatorLanguage = typeof navigator === "undefined" ? undefined : navigator.language;
  return resolveDefaultSubtitleLanguage({
    uiLanguage,
    navigatorLanguage,
    storedLanguage: readStoredSubtitleLanguage(storage)
  });
}
