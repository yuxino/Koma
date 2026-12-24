import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicSample, matchingSampleLines, sampleSrt } from "./PublicSample.js";

describe("public caption sample", () => {
  it("filters English case-insensitively; empty restores all", () => {
    expect(matchingSampleLines("en", " CHECKOUT ")).toHaveLength(1);
    expect(matchingSampleLines("en", " CHECKOUT ")[0].seconds).toBe(4);
    expect(matchingSampleLines("en", "")).toHaveLength(3);
  });
  it("filters Chinese and handles zero matches", () => {
    expect(matchingSampleLines("zh", "结账")[0].seconds).toBe(4);
    expect(matchingSampleLines("zh", "not found")).toHaveLength(0);
  });
  it("exports valid language-specific sample SRT timestamps", () => {
    expect(sampleSrt("en")).toContain("00:00:04,000 --> 00:00:08,000");
    expect(sampleSrt("zh")).toContain("让结账按钮更容易找到。");
  });
  it.each(["en", "zh"] as const)("renders a labelled, static-safe %s sample with no external source", language => {
    const html = renderToStaticMarkup(<PublicSample language={language}/>);
    expect(html).toContain("koma-sample-review.mp4");
    expect(html).toContain(language === "zh" ? "示例脚本" : "Scripted example");
    expect(html).toContain("aria-pressed=\"true\"");
    expect(html).toContain("sample-caption-query");
    expect(html).toContain('data-sample-ready="false"');
    expect(html).toContain('disabled=""');
    expect(html).not.toContain("https://");
    expect(html).toContain("preload=\"none\"");
  });
});
