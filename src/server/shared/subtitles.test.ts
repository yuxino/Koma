import { describe, expect, it } from "vitest";
import {
  cuesToSrt,
  cuesToVtt,
  detectTranscriptLanguage,
  formatSubtitleTimestamp,
  mapBrowserLanguage,
  needsSubtitleTranslation,
  resolveDefaultSubtitleLanguage
} from "./subtitles.js";

describe("subtitle language defaults", () => {
  it("prefers a saved subtitle language when it is supported", () => {
    expect(resolveDefaultSubtitleLanguage({ uiLanguage: "zh", navigatorLanguage: "en-US", storedLanguage: "ja" })).toBe("ja");
    expect(resolveDefaultSubtitleLanguage({ storedLanguage: "original" })).toBe("original");
  });

  it("defaults from Koma UI locale and refines with navigator.language", () => {
    expect(resolveDefaultSubtitleLanguage({ uiLanguage: "zh", navigatorLanguage: "en-US" })).toBe("zh-CN");
    expect(resolveDefaultSubtitleLanguage({ uiLanguage: "zh", navigatorLanguage: "zh-TW" })).toBe("zh-TW");
    expect(resolveDefaultSubtitleLanguage({ uiLanguage: "zh", navigatorLanguage: "zh-HK" })).toBe("zh-TW");
    expect(resolveDefaultSubtitleLanguage({ uiLanguage: "en", navigatorLanguage: "en-GB" })).toBe("en");
    expect(resolveDefaultSubtitleLanguage({ uiLanguage: "en", navigatorLanguage: "ja-JP" })).toBe("ja");
    expect(resolveDefaultSubtitleLanguage({ navigatorLanguage: "ko-KR" })).toBe("ko");
    expect(resolveDefaultSubtitleLanguage({ navigatorLanguage: "fr-FR" })).toBe("fr");
    expect(resolveDefaultSubtitleLanguage({})).toBe("en");
  });

  it("maps browser language tags onto supported subtitle languages", () => {
    expect(mapBrowserLanguage("zh-Hant-TW")).toBe("zh-TW");
    expect(mapBrowserLanguage("zh-Hans")).toBe("zh-CN");
    expect(mapBrowserLanguage("pt-BR")).toBe("pt");
    expect(mapBrowserLanguage("xx-YY")).toBeUndefined();
  });
});

describe("subtitle cue formatting", () => {
  it("formats SRT and WebVTT timestamps including hour boundaries", () => {
    expect(formatSubtitleTimestamp(3599999, "srt")).toBe("00:59:59,999");
    expect(formatSubtitleTimestamp(3601002, "vtt")).toBe("01:00:01.002");
    expect(formatSubtitleTimestamp(-12, "srt")).toBe("00:00:00,000");
  });

  it("writes portable SRT without empty cues", () => {
    expect(cuesToSrt([
      { startMs: 3599999, endMs: 3601002, text: "Hello\r\n\r\nworld" },
      { startMs: 0, endMs: 5, text: " " },
      { startMs: -3, endMs: 0, text: "你好" }
    ])).toBe("1\n00:59:59,999 --> 01:00:01,002\nHello\nworld\n\n2\n00:00:00,000 --> 00:00:00,001\n你好\n");
    expect(cuesToSrt([])).toBe("");
  });

  it("writes WebVTT with escaped cue text and optional bilingual lines", () => {
    expect(cuesToVtt([])).toBe("WEBVTT\n\n");
    expect(cuesToVtt([{ startMs: 0, endMs: 1200, text: "A <tag> & more", originalText: "原文" }], { bilingual: true, language: "en" }))
      .toBe("WEBVTT\nLanguage: en\n\n00:00:00.000 --> 00:00:01.200\nA &lt;tag&gt; &amp; more\n原文\n");
  });

  it("detects transcript language and decides when translation is needed", () => {
    expect(detectTranscriptLanguage([{ text: "这是一段中文字幕内容" }])).toBe("zh");
    expect(detectTranscriptLanguage([{ text: "これは日本語の字幕です" }])).toBe("ja");
    expect(detectTranscriptLanguage([{ text: "This is an English subtitle." }])).toBe("en");
    expect(needsSubtitleTranslation("zh", "original")).toBe(false);
    expect(needsSubtitleTranslation("zh", "zh-CN")).toBe(false);
    expect(needsSubtitleTranslation("zh", "zh-TW")).toBe(true);
    expect(needsSubtitleTranslation("zh", "en")).toBe(true);
    expect(needsSubtitleTranslation("en", "en")).toBe(false);
  });
});
