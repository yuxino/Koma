import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicSample, matchingSampleLines, sampleSrt } from "./PublicSample.js";

describe("public caption sample", () => {
  it("filters English case-insensitively; empty restores all", () => {
    expect(matchingSampleLines("en", " TRAIN ")).toHaveLength(1);
    expect(matchingSampleLines("en", " TRAIN ")[0].seconds).toBe(4);
    expect(matchingSampleLines("en", "")).toHaveLength(3);
  });
  it("filters Chinese and handles zero matches", () => {
    expect(matchingSampleLines("zh", "电车")[0].seconds).toBe(4);
    expect(matchingSampleLines("zh", "not found")).toHaveLength(0);
  });
  it("exports valid language-specific sample SRT timestamps", () => {
    expect(sampleSrt("en")).toContain("00:00:04,000 --> 00:00:08,000");
    expect(sampleSrt("zh")).toContain("一列电车沿海岸驶过。");
  });
  it.each(["en", "zh"] as const)("keeps the %s search results, SRT and video track in sync", language => {
    const track = readFileSync(`public/koma-sample-${language}.vtt`, "utf8").trim();
    const lines = matchingSampleLines(language, "");
    expect(lines.map(({ seconds, end }) => [seconds, end])).toEqual([[0, 4], [4, 8], [8, 12]]);
    const cues = sampleSrt(language).trim().replace(/^\d+\n/gm, "").replace(/,000/g, ".000");
    expect(track).toBe("WEBVTT\n\n" + cues);
    for (const line of lines) expect(track).toContain(line[language]);
  });
  it.each(["en", "zh"] as const)("renders a labelled, static-safe %s sample with no external source", language => {
    const html = renderToStaticMarkup(<PublicSample language={language}/>);
    expect(html).toContain('src="/koma-coast.mp4?v=2"');
    expect(html).toContain('poster="/koma-coast.webp"');
    expect(html).toContain(`src="/koma-sample-${language}.vtt"`);
    expect(html).toContain(language === "zh" ? "海边一日" : "A Day by the Sea");
    expect(html).toContain(language === "zh" ? "无声示例 · 12 秒" : "Silent sample · 12s");
    expect(html).toContain("aria-pressed=\"true\"");
    expect(html).toContain(language === "zh" ? "手写摘要示例 · 不调用模型" : "Handwritten summary · No model call");
    expect(html).toContain(language === "zh" ? "核对结尾 · 00:08" : "Watch the ending · 00:08");
    expect(html).toContain("sample-caption-query");
    expect(html).toContain(language === "zh" ? "按画面定位" : "Jump to a scene");
    expect(html).toContain(language === "zh" ? "00:04 · 铁道" : "00:04 · Railway");
    expect(html).not.toContain("sample-locator");
    expect(html).toContain(language === "zh" ? "修订副本" : "Edit a copy");
    expect(html).toContain(language === "zh" ? "手写字幕" : "Scripted captions");
    expect(html).toContain('data-sample-ready="false"');
    expect(html).toContain('disabled=""');
    expect(html).not.toContain("https://");
    expect(html).toContain("preload=\"none\"");
  });
});
