import { describe, expect, it } from "vitest";
import { copyFor } from "./public-copy.js";
import { isApplicationPath, llmsFullTxt, llmsTxt, pageMetadata, preferredLanguage, publicLanguage, publicPageTitle, publicPath, publicRoute, REPOSITORY_URL, sitemapXml } from "./public-site.js";

describe("public product metadata", () => {
  it("only recognizes the canonical public language paths", () => {
    expect(publicLanguage("/")).toBe("en");
    expect(publicLanguage("/zh/")).toBe("zh");
    expect(publicRoute("/guide/")).toEqual({ language: "en", page: "guide" });
    expect(publicRoute("/zh/guide/")).toEqual({ language: "zh", page: "guide" });
    for (const path of ["/jobs/01234567-89ab-cdef-0123-456789abcdef", "/admin", "/api/my/jobs", "/missing"]) expect(publicLanguage(path)).toBeUndefined();
    expect(publicPath("en")).toBe("/");
    expect(publicPath("zh")).toBe("/zh/");
    expect(publicPath("en", "guide")).toBe("/guide/");
    expect(preferredLanguage("/jobs/01234567-89ab-cdef-0123-456789abcdef", "zh", "en-US")).toBe("zh");
    expect(preferredLanguage("/jobs/01234567-89ab-cdef-0123-456789abcdef", null, "zh-CN")).toBe("zh");
    expect(preferredLanguage("/zh/jobs", null, "en-US")).toBe("zh");
    expect(isApplicationPath("/jobs/01234567-89ab-cdef-0123-456789abcdef")).toBe(true);
    expect(isApplicationPath("/zh/jobs")).toBe(false);
    expect(isApplicationPath("/unknown")).toBe(false);
    expect(publicPageTitle("en")).toBe("Koma — AI Video Summaries, Transcription & Key Frames");
    expect(publicPageTitle("zh")).toBe("Koma — AI 视频总结、字幕提取与关键帧分析");
  });

  it.each(["en", "zh"] as const)("keeps %s schema factual and locale links reciprocal", language => {
    const head = pageMetadata(language);
    expect(head.match(/rel="canonical"/g)).toHaveLength(1);
    expect(head).toContain(`rel="canonical" href="https://koma.yuxino.cn${publicPath(language)}"`);
    for (const [locale, path] of [["en", "/"], ["zh-CN", "/zh/"], ["x-default", "/"]]) expect(head).toContain(`hreflang="${locale}" href="https://koma.yuxino.cn${path}"`);
    const schema = JSON.parse(head.match(/type="application\/ld\+json">(.*?)<\/script>/s)![1]);
    expect(schema["@graph"].map((entity: { "@type": string }) => entity["@type"])).toEqual(["WebSite", "SoftwareApplication", "WebPage", "HowTo", "FAQPage"]);
    expect(schema["@graph"][2].inLanguage).toBe(language === "zh" ? "zh-CN" : "en");
    expect(schema["@graph"][1].sameAs).toBe(REPOSITORY_URL);
    expect(schema["@graph"][1].codeRepository).toBe("https://github.com/yuxino/Koma");
    expect(head).toContain("https://koma.yuxino.cn/llms.txt");
    expect(head).toContain(language === "zh" ? "/koma-og-zh.png" : "/koma-og.png");
    expect(head).toContain('content="summary_large_image"');
    for (const item of copyFor(language).faq) expect(head).toContain(item.question);
    for (const invented of ["aggregateRating", "review", "offers", "downloadUrl", "/jobs/", "yuxino-labs/koma"]) expect(head).not.toContain(invented);
  });

  it("describes the public guide with matching how-to and FAQ text", () => {
    const head = pageMetadata("en", true, "guide");
    expect(head).toContain('rel="canonical" href="https://koma.yuxino.cn/guide/"');
    expect(head).toContain('hreflang="zh-CN" href="https://koma.yuxino.cn/zh/guide/"');
    const schema = JSON.parse(head.match(/type="application\/ld\+json">(.*?)<\/script>/s)![1]);
    expect(schema["@graph"].map((entity: { "@type": string }) => entity["@type"])).toEqual(["WebSite", "SoftwareApplication", "WebPage", "BreadcrumbList", "HowTo", "FAQPage"]);
    expect(head).toContain(copyFor("en").guideSections[0].text);
  });

  it("uses noindex and omits product schema and canonical on private application views", () => {
    const head = pageMetadata("zh", false);
    expect(head).toContain('name="robots" content="noindex, nofollow, noarchive"');
    expect(head).not.toContain("canonical");
    expect(head).not.toContain("application/ld+json");
    expect(head).not.toContain("hreflang");
  });

  it("publishes crawler files with current repository links and public URLs", () => {
    const sitemap = sitemapXml();
    for (const path of ["/", "/zh/", "/guide/", "/zh/guide/"]) expect(sitemap).toContain(`<loc>https://koma.yuxino.cn${path}</loc>`);
    expect(sitemap).toContain("<lastmod>2026-12-22</lastmod>");
    expect(llmsTxt()).toContain("https://github.com/yuxino/Koma");
    expect(llmsTxt()).not.toContain("yuxino-labs/koma");
    expect(llmsFullTxt()).toContain(copyFor("zh").faq[0].answer);
  });
});
