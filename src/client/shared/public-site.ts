import { copyFor } from "./public-copy.js";

export type PublicLanguage = "en" | "zh";
export type PublicPage = "home" | "guide";
export const PUBLIC_ORIGIN = "https://koma.yuxino.cn";
export const REPOSITORY = "yuxino/Koma";
export const REPOSITORY_URL = `https://github.com/${REPOSITORY}`;
export const CONTENT_UPDATED = "2026-12-26";
export const OG_IMAGE = {
  en: { path: "/koma-og.png", width: 1200, height: 630, alt: "Koma — AI video summaries, transcription, and key frames" },
  zh: { path: "/koma-og-zh.png", width: 1200, height: 630, alt: "Koma — AI 视频总结、字幕提取与关键帧分析" }
} as const;

export function readmeUrl(language: PublicLanguage): string {
  return REPOSITORY_URL + "/blob/main/" + (language === "zh" ? "README.zh-CN.md" : "README.md");
}

export function publicPath(language: PublicLanguage, page: PublicPage = "home"): string {
  if (page === "guide") return language === "zh" ? "/zh/guide/" : "/guide/";
  return language === "zh" ? "/zh/" : "/";
}

export function publicLanguage(pathname: string): PublicLanguage | undefined {
  return publicRoute(pathname)?.language;
}

export function publicRoute(pathname: string): { language: PublicLanguage; page: PublicPage } | undefined {
  if (pathname === "/") return { language: "en", page: "home" };
  if (pathname === "/zh/") return { language: "zh", page: "home" };
  if (pathname === "/guide/") return { language: "en", page: "guide" };
  if (pathname === "/zh/guide/") return { language: "zh", page: "guide" };
  return undefined;
}

export function preferredLanguage(pathname: string, stored?: string | null, navigatorLanguage?: string | null): PublicLanguage {
  const fromPath = publicLanguage(pathname) ?? (pathname === "/zh" || pathname.startsWith("/zh/") ? "zh" : undefined);
  if (fromPath) return fromPath;
  if (stored === "zh" || stored === "en") return stored;
  return navigatorLanguage?.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export function isApplicationPath(pathname: string): boolean {
  return publicLanguage(pathname) !== undefined
    || pathname === "/admin"
    || pathname === "/admin/"
    || /^\/jobs\/[a-f0-9-]{20,64}\/?$/i.test(pathname);
}

const descriptions = {
  home: {
    en: "Koma is a self-hosted AI video analysis website. Upload a local video or use a direct MP4 URL. Check summaries against key frames, search captions by keyword and export SRT or VTT.",
    zh: "Koma 是可自行部署的 AI 视频分析网站。上传本地视频或粘贴 MP4 直链，结合关键帧和字幕总结视频。搜索字幕跳回原片，修订副本并导出 SRT 或 VTT。"
  },
  guide: {
    en: "Try caption search and SRT editing without an account. Learn to upload an MP4, verify a video summary against key frames and configure a self-hosted Koma site.",
    zh: "免登录试搜字幕、跳转原片和修订 SRT。了解如何上传本地 MP4、用关键帧核对视频摘要，以及自托管时需要配置哪些模型服务。"
  }
} as const;

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export function publicPageTitle(language: PublicLanguage, page: PublicPage = "home"): string {
  if (page === "guide") return language === "zh" ? "如何使用 Koma — 分析视频、搜索字幕并导出结果" : "How to use Koma — Analyze videos, search subtitles, and export results";
  return language === "zh" ? "Koma — AI 视频总结、字幕提取与关键帧分析" : "Koma — AI Video Summaries, Transcription & Key Frames";
}

export function pageMetadata(language: PublicLanguage, indexable = true, page: PublicPage = "home"): string {
  const title = publicPageTitle(language, page);
  const base = `<title data-koma-seo>${escapeHtml(title)}</title>`;
  if (!indexable) return `${base}\n<meta data-koma-seo name="robots" content="noindex, nofollow, noarchive" />`;
  const url = PUBLIC_ORIGIN + publicPath(language, page);
  const lang = language === "zh" ? "zh-CN" : "en";
  const image = OG_IMAGE[language];
  const imageUrl = PUBLIC_ORIGIN + image.path;
  const description = descriptions[page][language];
  const copy = copyFor(language);
  const homeUrl = PUBLIC_ORIGIN + publicPath(language);
  const guideUrl = PUBLIC_ORIGIN + publicPath(language, "guide");
  const graph: Record<string, unknown>[] = [
    { "@type": "WebSite", "@id": `${PUBLIC_ORIGIN}/#website`, name: "Koma", url: `${PUBLIC_ORIGIN}/`, inLanguage: ["en", "zh-CN"], publisher: { "@id": `${PUBLIC_ORIGIN}/#application` } },
    {
      "@type": "SoftwareApplication",
      "@id": `${PUBLIC_ORIGIN}/#application`,
      name: "Koma",
      url: `${PUBLIC_ORIGIN}/`,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web browser",
      description: descriptions.home[language],
      inLanguage: ["en", "zh-CN"],
      featureList: language === "zh"
        ? ["视频摘要与章节", "可搜索字幕", "近期账号视频关键词搜索", "关键帧", "回看原片", "自定义字段提取", "导出 Markdown、SRT、VTT、JSON、CSV 与 TXT", "自行部署"]
        : ["Video summaries and chapters", "Searchable subtitles", "Keyword search across recent account videos", "Key frames", "Jump back to the source video", "Custom field extraction", "Markdown, SRT, VTT, JSON, CSV, and TXT export", "Self-hosting"],
      softwareHelp: { "@type": "CreativeWork", url: guideUrl },
      codeRepository: REPOSITORY_URL,
      sameAs: REPOSITORY_URL,
      installUrl: `${REPOSITORY_URL}#readme`
    },
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: title,
      description,
      inLanguage: lang,
      dateModified: CONTENT_UPDATED,
      isPartOf: { "@id": `${PUBLIC_ORIGIN}/#website` },
      about: { "@id": `${PUBLIC_ORIGIN}/#application` },
      primaryImageOfPage: { "@type": "ImageObject", url: imageUrl, width: image.width, height: image.height }
    }
  ];
  if (page === "guide") {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Koma", item: homeUrl },
        { "@type": "ListItem", position: 2, name: copy.guideTitle, item: url }
      ]
    });
    graph.push({
      "@type": "HowTo",
      "@id": `${url}#howto`,
      name: copy.guideTitle,
      description: copy.guideIntro,
      inLanguage: lang,
      step: copy.guideSections.map((step, index) => ({ "@type": "HowToStep", position: index + 1, name: step.title, text: step.text }))
    });
  } else {
    graph.push({
      "@type": "HowTo",
      "@id": `${url}#howto`,
      name: copy.stepsTitle,
      description: copy.description,
      inLanguage: lang,
      step: copy.steps.map((step, index) => ({ "@type": "HowToStep", position: index + 1, name: step.title, text: step.text }))
    });
  }
  graph.push({
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    inLanguage: lang,
    mainEntity: copy.faq.map(item => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } }))
  });
  const meta = (name: string, content: string, property = false) => `<meta data-koma-seo ${property ? "property" : "name"}="${name}" content="${escapeHtml(content)}" />`;
  const hreflang = page === "guide"
    ? [["en", publicPath("en", "guide")], ["zh-CN", publicPath("zh", "guide")], ["x-default", publicPath("en", "guide")]]
    : [["en", "/"], ["zh-CN", "/zh/"], ["x-default", "/"]];
  return [base,
    meta("description", description), meta("robots", "index, follow"),
    `<link data-koma-seo rel="canonical" href="${url}" />`,
    ...hreflang.map(([locale, path]) => `<link data-koma-seo rel="alternate" hreflang="${locale}" href="${PUBLIC_ORIGIN}${path}" />`),
    `<link data-koma-seo rel="alternate" type="text/plain" title="llms.txt" href="${PUBLIC_ORIGIN}/llms.txt" />`,
    meta("og:type", "website", true), meta("og:site_name", "Koma", true), meta("og:title", title, true), meta("og:description", description, true), meta("og:url", url, true),
    meta("og:locale", language === "zh" ? "zh_CN" : "en_US", true), meta("og:locale:alternate", language === "zh" ? "en_US" : "zh_CN", true),
    meta("og:image", imageUrl, true), meta("og:image:type", "image/png", true), meta("og:image:width", String(image.width), true), meta("og:image:height", String(image.height), true), meta("og:image:alt", image.alt, true),
    meta("twitter:card", "summary_large_image"), meta("twitter:title", title), meta("twitter:description", description), meta("twitter:image", imageUrl), meta("twitter:image:alt", image.alt),
    `<script data-koma-seo type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")}</script>`
  ].join("\n");
}

export function sitemapXml(): string {
  const pages: Array<{ language: PublicLanguage; page: PublicPage }> = [
    { language: "en", page: "home" }, { language: "zh", page: "home" },
    { language: "en", page: "guide" }, { language: "zh", page: "guide" }
  ];
  const urls = pages.map(({ language, page }) => {
    const loc = PUBLIC_ORIGIN + publicPath(language, page);
    const alternates = (["en", "zh"] as PublicLanguage[]).map(other => {
      const hreflang = other === "zh" ? "zh-CN" : "en";
      return `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${PUBLIC_ORIGIN}${publicPath(other, page)}" />`;
    }).join("\n");
    const fallback = `    <xhtml:link rel="alternate" hreflang="x-default" href="${PUBLIC_ORIGIN}${publicPath("en", page)}" />`;
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${CONTENT_UPDATED}</lastmod>\n${alternates}\n${fallback}\n  </url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
}

export function llmsTxt(): string {
  return `# Koma

> Koma is a self-hosted AI video analysis website. Upload a video or paste a direct MP4 URL to get summaries, searchable subtitles, chapters, key frames, and structured data. Jump from a result back to the source, or export Markdown, SRT, VTT, JSON, CSV, and TXT.

Koma 是可自行部署的 AI 视频分析网站。上传视频或粘贴 MP4 直链，即可获得摘要、可搜索字幕、章节、关键帧和结构化数据。

## Use Koma

- [English home](${PUBLIC_ORIGIN}/): Product overview, sign-in, use cases, and FAQ
- [中文首页](${PUBLIC_ORIGIN}/zh/): 产品说明、登录入口、使用场景与常见问题
- [How to use Koma](${PUBLIC_ORIGIN}/guide/): Step-by-step web workflow
- [如何使用 Koma](${PUBLIC_ORIGIN}/zh/guide/): 网页分析步骤说明

## Facts

- Try the silent, scripted sample without signing in: ${PUBLIC_ORIGIN}/#sample (English), ${PUBLIC_ORIGIN}/zh/#sample (中文). Search, seek and edit a local copy without model calls.
- Web analysis requires GitHub sign-in and reads public profile information only.
- Inputs: local video upload, or a directly downloadable HTTP(S) MP4 URL, including signed URLs.
- Not supported: platform pages, share links, and login- or subscription-protected videos.
- Default limits: 500 MB and 15 minutes, unless the site configures otherwise.
- Results: summaries, chapters, tags, subtitles, key-frame descriptions, and optional custom fields.
- Signed-in users can search those existing descriptions and original subtitles across their latest 200 completed videos without a new provider request.
- Self-hosting the web app needs Node.js 22.13+ and GitHub sign-in. Real analysis needs configured speech and vision services or user keys (BYOK). External providers may charge and receive audio, key frames or captions.
- Source: ${REPOSITORY_URL}

## Optional

- [Full notes for language models](${PUBLIC_ORIGIN}/llms-full.txt)
- [English README](${readmeUrl("en")})
- [中文 README](${readmeUrl("zh")})
`;
}

export function llmsFullTxt(): string {
  const en = copyFor("en");
  const zh = copyFor("zh");
  const faq = (language: PublicLanguage) => copyFor(language).faq.map(item => `### ${item.question}\n\n${item.answer}`).join("\n\n");
  const steps = (language: PublicLanguage) => copyFor(language).guideSections.map(step => `- ${step.title}: ${step.text}`).join("\n");
  return `# Koma

> ${descriptions.home.en}

${descriptions.home.zh}

Canonical site: ${PUBLIC_ORIGIN}/
Chinese site: ${PUBLIC_ORIGIN}/zh/
Source repository: ${REPOSITORY_URL}
Updated: ${CONTENT_UPDATED}

## What Koma does

${en.description}

${zh.description}

Koma generates summaries, chapters, tags, subtitles, and key-frame descriptions. Users can search subtitles within a video or search keywords across original subtitles, chapters, key-frame descriptions and tags in their latest 200 completed account videos. Matching timestamps jump back to the source video. This keyword search does not make a provider request. Users may define custom extraction fields and export Markdown, SRT, VTT, JSON, CSV, or TXT.

## How to use the website

${steps("en")}

${steps("zh")}

## Limits and privacy

${en.limitsText}

${en.privacyText}

${zh.limitsText}

${zh.privacyText}

The browser sends the user's own API key (BYOK) with requests that need it. The server does not persist or log it. Self-hosted sites may still send data to external providers, which may charge for analysis. The local CLI can run without GitHub sign-in.

## FAQ

${faq("en")}

${faq("zh")}

## Pages

- ${PUBLIC_ORIGIN}/
- ${PUBLIC_ORIGIN}/zh/
- ${PUBLIC_ORIGIN}/guide/
- ${PUBLIC_ORIGIN}/zh/guide/
- ${PUBLIC_ORIGIN}/llms.txt
`;
}
