import { describe, expect, it } from "vitest";
import { defaultSubtitleLanguageForBrowser, readStoredSubtitleLanguage, SUBTITLE_LANGUAGE_STORAGE_KEY } from "./subtitle-language.js";
import { resolveDefaultSubtitleLanguage } from "../../server/shared/subtitles.js";

describe("client subtitle language defaults", () => {
  it("resolves the default subtitle language from UI locale and browser language", () => {
    expect(resolveDefaultSubtitleLanguage({ uiLanguage: "zh", navigatorLanguage: "zh-CN" })).toBe("zh-CN");
    expect(resolveDefaultSubtitleLanguage({ uiLanguage: "en", navigatorLanguage: "en-US" })).toBe("en");
    expect(resolveDefaultSubtitleLanguage({ uiLanguage: "zh", navigatorLanguage: "zh-TW" })).toBe("zh-TW");
  });

  it("reads a saved subtitle language from browser storage", () => {
    const storage = {
      getItem: (key: string) => key === SUBTITLE_LANGUAGE_STORAGE_KEY ? "ko" : null
    };
    expect(readStoredSubtitleLanguage(storage)).toBe("ko");
    expect(defaultSubtitleLanguageForBrowser("en", storage)).toBe("ko");
  });
});
