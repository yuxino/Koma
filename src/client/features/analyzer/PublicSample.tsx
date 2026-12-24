import { useEffect, useRef, useState } from "react";
import { Icon } from "../../shared/Icon.js";

type Language = "en" | "zh";
const sampleLines = [
  { seconds: 0, end: 4, en: "Start with the page title and product image.", zh: "先看页面标题和商品图片。" },
  { seconds: 4, end: 8, en: "Make the checkout button easier to find.", zh: "让结账按钮更容易找到。" },
  { seconds: 8, end: 12, en: "Check contrast before the next review.", zh: "下次评审前检查文字对比度。" }
] as const;

const reviewChapters = [
  { en: "Product hierarchy", zh: "商品信息层级", detailEn: "Title and hero image", detailZh: "标题与主图" },
  { en: "Checkout", zh: "结账入口", detailEn: "Primary action", detailZh: "主要操作" },
  { en: "Accessibility", zh: "无障碍检查", detailEn: "Text contrast", detailZh: "文字对比度" }
] as const;

const sampleCopy = {
  en: { title: "Explore a video review", sample: "Scripted example · silent video", video: "A short design review", search: "Search sample captions", placeholder: "Try “checkout”", noMatches: "No matching captions. Try another word or clear the search.", clear: "Clear search", export: "Download sample SRT", current: "Selected moment", note: "This scripted example runs in your browser; it is not AI-generated. Real analysis requires sign-in and configured services.", loading: "Video unavailable. Search and export the sample captions below." },
  zh: { title: "从视频中找到依据", sample: "示例脚本 · 无声视频", video: "一次简短的设计评审", search: "搜索示例字幕", placeholder: "试试「结账」", noMatches: "没有匹配字幕。换个词，或清空搜索。", clear: "清空搜索", export: "下载示例 SRT", current: "当前时间点", note: "本示例脚本在浏览器内运行，不是 AI 生成结果。真正的分析需要登录和配置相应服务。", loading: "视频暂时不可用。仍可搜索和导出示例字幕。" },
} as const;

export function timeLabel(seconds: number): string {
  return "00:" + String(seconds).padStart(2, "0");
}

export function matchingSampleLines(language: Language, query: string) {
  const needle = query.trim().toLocaleLowerCase();
  return sampleLines.filter(line => line[language].toLocaleLowerCase().includes(needle));
}

export function sampleSrt(language: Language): string {
  return sampleLines.map((line, index) => (index + 1) + "\n00:" + timeLabel(line.seconds) + ",000 --> 00:" + timeLabel(line.end) + ",000\n" + line[language] + "\n").join("\n");
}

export function PublicSample({ language }: { language: Language }) {
  const copy = sampleCopy[language];
  const [query, setQuery] = useState("");
  const [interactive, setInteractive] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  // Preserve text the visitor already entered before hydration.
  useEffect(() => {
    if (searchInput.current?.value) setQuery(searchInput.current.value);
    setInteractive(true);
  }, []);
  const [active, setActive] = useState<number>(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const pendingSeek = useRef<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const matches = matchingSampleLines(language, query);
  function highlight(text: string) {
    const term = query.trim();
    if (!term) return text;
    const index = text.toLocaleLowerCase().indexOf(term.toLocaleLowerCase());
    if (index < 0) return text;
    return <>{text.slice(0,index)}<mark>{text.slice(index,index+term.length)}</mark>{text.slice(index+term.length)}</>;
  }
  function seek(seconds: number) {
    setActive(seconds);
    const source = video.current;
    if (!source || loadFailed) return;
    source.pause();
    if (source.readyState < 1) {
      pendingSeek.current = seconds;
      source.load();
    } else source.currentTime = seconds;
  }
  function ready() {
    if (pendingSeek.current !== null && video.current) {
      video.current.currentTime = pendingSeek.current;
      pendingSeek.current = null;
    }
  }
  function exportSample() {
    const href = URL.createObjectURL(new Blob([sampleSrt(language)], { type: "application/x-subrip;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = "koma-sample-" + language + ".srt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  return <section id="sample" className="welcome-sample" aria-labelledby="welcome-sample-title" data-sample-ready={interactive ? "true" : "false"}>
    <header className="welcome-sample-header">
      <h2 id="welcome-sample-title">{copy.title}</h2>
      <span>{copy.sample}</span>
    </header>
    <div className="sample-source">
      <video ref={video} controls playsInline preload="none" poster="/koma-sample-poster.webp" aria-label={copy.video}
        onLoadedMetadata={ready} onError={() => setLoadFailed(true)}
        onTimeUpdate={() => {
          const time = video.current?.currentTime ?? 0;
          const next = sampleLines.find(line => time >= line.seconds && time < line.end);
          if (next) setActive(next.seconds);
        }}>
        <source src="/koma-sample-review.mp4" type="video/mp4" />
        <track key={language} kind="captions" srcLang={language} label={language === "zh" ? "简体中文" : "English"} src={"/koma-sample-" + language + ".vtt"} />
      </video>
      <div className="sample-active-caption"><time>{timeLabel(active)}</time><span>{sampleLines.find(line => line.seconds === active)?.[language]}</span></div>
      {loadFailed && <p role="status" className="sample-empty">{copy.loading}</p>}
    </div>
    <div className="sample-evidence">
      <div className="sample-evidence-heading"><strong>{language === "zh" ? "评审章节" : "Review chapters"}</strong><span>00:12 · 03</span></div>
      <div className="sample-chapters">{reviewChapters.map((chapter, index) => <button key={index} type="button" disabled={!interactive} aria-pressed={active === index * 4} onClick={() => seek(index * 4)}><time>{timeLabel(index * 4)}</time><strong>{chapter[language]}</strong></button>)}</div>
      <p>{language === "zh" ? "结论：提高结账按钮的辨识度，并检查文字对比度。" : "Decision: make checkout unmistakable and verify text contrast."}</p>
    </div>
    <div className="sample-transcript">
      <label htmlFor="sample-caption-query">{copy.search}<span aria-live="polite">{language === "zh" ? `${matches.length} 条` : `${matches.length} ${matches.length === 1 ? "match" : "matches"}`}</span></label>
      <div className="sample-search">
        <Icon name="search" size={18} />
        <input ref={searchInput} id="sample-caption-query" value={query} onChange={event => setQuery(event.target.value)} placeholder={copy.placeholder} type="search" />
        {query && <button type="button" disabled={!interactive} aria-label={copy.clear} onClick={() => setQuery("")}><Icon name="close" size={18} /></button>}
      </div>
      <div className="sample-caption-list">
        {matches.map(line => <button type="button" disabled={!interactive} key={line.seconds} aria-pressed={active === line.seconds} onClick={() => seek(line.seconds)}><time>{timeLabel(line.seconds)}</time><span>{highlight(line[language])}</span><Icon name="arrow-up-right" size={16} /></button>)}
        {matches.length === 0 && <p className="sample-empty" role="status">{copy.noMatches}</p>}
      </div>
      <button type="button" disabled={!interactive} className="sample-export" onClick={exportSample}><Icon name="download" size={16} />{copy.export}</button>
    </div>
    <p className="sample-note">{copy.note}</p>
  </section>;
}
