import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Icon } from "../../shared/Icon.js";

type Language = "en" | "zh";
const sampleLines = [
  { seconds: 0, end: 4, en: "Start with the page title and product image.", zh: "先看页面标题和商品图片。" },
  { seconds: 4, end: 8, en: "Make the checkout button easier to find.", zh: "让结账按钮更容易找到。" },
  { seconds: 8, end: 12, en: "Check contrast before the next review.", zh: "下次评审前检查文字对比度。" }
] as const;

const sampleCopy = {
  en: {
    title: "Design review", sample: "Scripted example · silent", search: "Search sample captions",
    placeholder: "Search captions", keyword: "checkout", clear: "Clear search",
    noMatches: "No matches. Try “checkout” or clear the search.",
    export: "Download sample SRT", loading: "Video unavailable. You can still search and export the captions.",
    chapters: ["Product", "Checkout", "Contrast"]
  },
  zh: {
    title: "设计评审", sample: "无声视频 · 示例脚本", search: "搜索示例字幕",
    placeholder: "搜索字幕", keyword: "结账", clear: "清空搜索",
    noMatches: "没找到。试试「结账」，或清空搜索。",
    export: "下载示例 SRT", loading: "视频暂时不可用。仍可搜索和导出示例字幕。",
    chapters: ["商品信息", "结账入口", "文字对比度"]
  }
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

export function PublicSample({ language, ref }: { language: Language; ref?: Ref<{ trySearch: () => void }> }) {
  const copy = sampleCopy[language];
  const sample = useRef<HTMLElement>(null);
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
  useImperativeHandle(ref, () => ({
    trySearch() {
      setQuery(copy.keyword);
      const match = matchingSampleLines(language, copy.keyword)[0];
      if (match) seek(match.seconds);
      requestAnimationFrame(() => {
        sample.current?.scrollIntoView({ block: "nearest" });
        sample.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
      });
    }
  }));
  function clearSearch() {
    setQuery("");
    searchInput.current?.focus({ preventScroll: true });
  }
  function exportSample() {
    const href = URL.createObjectURL(new Blob([sampleSrt(language)], { type: "application/x-subrip;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = "koma-sample-" + language + ".srt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  return <section id="sample" ref={sample} className="koma-sample" aria-labelledby="welcome-sample-title" data-sample-ready={interactive ? "true" : "false"}>
    <header>
      <h2 id="welcome-sample-title">{copy.title}</h2>
      <span>{copy.sample}</span>
    </header>
    <div className="sample-film">
      <video ref={video} controls playsInline preload="none" poster="/koma-sample-poster.webp" aria-label={copy.title}
        onLoadedMetadata={ready} onError={() => setLoadFailed(true)}
        onTimeUpdate={() => {
          const time = video.current?.currentTime ?? 0;
          const next = sampleLines.find(line => time >= line.seconds && time < line.end);
          if (next) setActive(next.seconds);
        }}>
        <source src="/koma-sample-review.mp4" type="video/mp4" />
        <track key={language} kind="captions" srcLang={language} label={language === "zh" ? "简体中文" : "English"} src={"/koma-sample-" + language + ".vtt"} />
      </video>
      {loadFailed && <p role="status">{copy.loading}</p>}
    </div>
    <div className="sample-tools">
      <label className="sample-search">
        <Icon name="search" size={16} />
        <input ref={searchInput} id="sample-caption-query" value={query} type="search"
          aria-label={copy.search} placeholder={copy.placeholder}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter" && matches.length) seek(matches[0].seconds);
            if (event.key === "Escape") clearSearch();
          }} />
      </label>
      <span role="status" className="sample-count">{query && matches.length > 0 && (language === "zh" ? `${matches.length} 条` : `${matches.length} ${matches.length === 1 ? "match" : "matches"}`)}</span>
      {query && <button type="button" disabled={!interactive} aria-label={copy.clear} onClick={clearSearch}><Icon name="close" size={18} /></button>}
      <button type="button" disabled={!interactive} className="sample-export" aria-label={copy.export} title={copy.export} onClick={exportSample}><Icon name="download" size={15} />SRT</button>
    </div>
    <div className="sample-lines">
      {matches.map(line => <button type="button" disabled={!interactive} key={line.seconds}
        aria-pressed={active === line.seconds} onClick={() => seek(line.seconds)}>
        <time>{timeLabel(line.seconds)}</time><strong>{copy.chapters[sampleLines.indexOf(line)]}</strong>
        <span>{highlight(line[language])}</span>
        <Icon name="arrow-up-right" size={16} />
      </button>)}
      {matches.length === 0 && <p role="status">{copy.noMatches}</p>}
    </div>
  </section>;
}
