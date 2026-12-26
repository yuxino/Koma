import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { copyFor } from "../../shared/public-copy.js";
import GuidePage from "./GuidePage.js";

describe("public guide", () => {
  it.each(["en", "zh"] as const)("has a self-contained navigable %s workflow and local, dimensioned screenshots", language => {
    const html = renderToStaticMarkup(<GuidePage language={language} />);
    const menu = html.match(/<details class="koma-sections".*?<\/details>/)?.[0];
    expect(menu).toContain('href="#sign-in"');
    expect(menu).toContain('href="#faq"');
    expect(menu).toContain(`href="${language === "zh" ? "/zh/" : "/"}"`);
    expect(html).toContain(`href="${language === "zh" ? "/guide/" : "/zh/guide/"}"`);
    const footer = html.split('<footer class="koma-footer">')[1];
    expect(footer).toContain(copyFor(language).privacyLink);
    expect(footer).toContain(copyFor(language).sourceLink);
    expect(footer).toContain(`href="${language === "zh" ? "/zh/" : "/"}#sample"`);
    for (const id of ["sign-in", "choose-source", "describe-result", "review-result", "find-and-export", "use-cases", "limits", "faq"]) {
      expect(html).toContain(`href="#${id}"`);
      expect(html).toContain(`id="${id}"`);
    }
    for (const kind of ["upload", "result", "library"]) {
      expect(html).toContain(`src="/koma-guide-${language}-${kind}.webp"`);
    }
    expect(html).toContain(language === "zh" ? "试搜字幕" : "Try caption search");
    expect(html).toContain(language === "zh" ? "搜「电车」" : "Search for “train”");
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
    expect(html).toContain(`href="${language === "zh" ? "/zh/" : "/"}#sample"`);
    expect(html).toContain(language === "zh" ? "本地测试截图" : "local test results");
    expect(html).toContain("BYOK");
    expect(html).toContain("500 MB");
    expect(html).toContain(language === "zh" ? "修订副本" : "Edit a copy");
    expect(html).toContain(language === "zh" ? "CONFIGURATION.zh-CN.md" : "CONFIGURATION.md");
  });
});
