import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { llmsTxt } from "../../shared/public-site.js";
import { PublicFooter } from "./PublicFooter.js";

describe("public documentation links", () => {
  const base = "https://github.com/yuxino/Koma/blob/main/";
  it.each([
    ["zh", "README.zh-CN.md", "数据与隐私", "快速开始", "中文 README"],
    ["en", "README.md", "data-and-privacy", "quick-start", "English README"]
  ] as const)("links directly to the %s documentation from both footers and llms.txt", (language, file, privacy, setup, label) => {
    for (const guide of [false, true]) {
      const html = renderToStaticMarkup(<PublicFooter language={language} guide={guide} />);
      expect(html).toContain(`href="${base}${file}#${privacy}"`);
      expect(html).toContain(`href="${base}${file}#${setup}"`);
    }
    expect(llmsTxt()).toContain(`[${label}](${base}${file})`);
  });
});
