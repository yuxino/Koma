import { createPortal } from "react-dom";
import { CaptionCopy } from "./CaptionCopy.js";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { SamplePlayer, type SamplePlayback } from "./SamplePlayer.js";
import { Icon } from "../../shared/Icon.js";

type Language = "en" | "zh";
const sampleLines = [
  { seconds: 0, end: 4, en: "I film the sea.", zh: "我举起摄像机，拍下大海。" },
  { seconds: 4, end: 8, en: "A train rolls along the coast.", zh: "一列电车沿海岸驶过。" },
  { seconds: 8, end: 12, en: "The sun sets by the lighthouse.", zh: "太阳在灯塔旁落下。" }
] as const;

const sampleCopy = {
  en: {
    title: "A Day by the Sea", sample: "Silent sample · 12s", search: "Search sample captions",
    placeholder: "Search captions", keyword: "train", clear: "Clear search",
    noMatches: "No matches. Try “train”.",
    export: "Download sample SRT", loading: "Video unavailable. You can still search and export the captions.",
    summary: "Handwritten summary · No model call",
    finding: "After a train passes along the coast, the film closes on a sunset by the lighthouse.",
    verify: "Watch the ending",
    chapters: ["Shore", "Railway", "Sunset"]
  },
  zh: {
    title: "海边一日", sample: "无声示例 · 12 秒", search: "搜索示例字幕",
    placeholder: "搜索字幕", keyword: "电车", clear: "清空搜索",
    noMatches: "没找到。试试「电车」。",
    export: "下载示例 SRT", loading: "视频暂时不可用。仍可搜索和导出示例字幕。",
    summary: "手写摘要示例 · 不调用模型",
    finding: "沿海电车驶过后，镜头从铁道转向灯塔，以海上日落收尾。",
    verify: "核对结尾",
    chapters: ["海边", "铁道", "日落"]
  }
} as const;

export function sampleKeyword(language: Language) { return sampleCopy[language].keyword; }

export function timeLabel(seconds: number): string {
  return "00:" + String(seconds).padStart(2, "0");
}

export function matchingSampleLines(language: Language, query: string) {
  const needle = query.trim().toLowerCase();
  return sampleLines.filter(line => line[language].toLowerCase().includes(needle));
}

export function sampleSrt(language: Language): string {
  return sampleLines.map((line, index) => (index + 1) + "\n00:" + timeLabel(line.seconds) + ",000 --> 00:" + timeLabel(line.end) + ",000\n" + line[language] + "\n").join("\n");
}

export function PublicSample({ language, ref }: { language: Language; ref?: Ref<{ trySearch: () => void }> }) {
  const copy = sampleCopy[language];
  const sample = useRef<HTMLElement>(null);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  // A null selection follows the localized example. Keep typed searches in their original language.
  const [search, setSearch] = useState<{ language: Language; text: string } | null>({ language, text: "" });
  const query = search === null ? copy.keyword : search.language === language ? search.text : "";
  const setQuery = (text: string) => setSearch({ language, text });
  const [interactive, setInteractive] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  // An incoming guide link should run the same search as the homepage button.
  // Preserve any text the visitor already entered before hydration.
  useEffect(() => {
    if (searchInput.current?.value) setQuery(searchInput.current.value);
    else if (window.location.hash === "#sample") trySearch(true);
    setInteractive(true);
  }, []);
  const [active, setActive] = useState<number>(0);
  const [jump, setJump] = useState<{ seconds: number; revision: number } | null>(null);
  const player = useRef<SamplePlayback>(null);
  const matches = matchingSampleLines(language, query);
  const chapter = sampleLines.findIndex(line => line.seconds === active);
  useEffect(() => {
    if (jump && active !== jump.seconds) setJump(null);
  }, [active, jump]);
  function highlight(text: string) {
    const term = query.trim();
    if (!term) return text;
    const index = text.toLowerCase().indexOf(term.toLowerCase());
    if (index < 0) return text;
    return <>{text.slice(0,index)}<mark>{text.slice(index,index+term.length)}</mark>{text.slice(index+term.length)}</>;
  }
  function seek(seconds: number) {
    setJump(previous => ({ seconds, revision: (previous?.revision ?? 0) + 1 }));
    setActive(seconds);
    player.current?.pauseAt(seconds);
  }
  function trySearch(direct = false) {
    setSearch(null);
    const match = matchingSampleLines(language, copy.keyword)[0];
    if (match) seek(match.seconds);
    revealEvidence(direct);
  }
  function revealEvidence(direct = false) {
    requestAnimationFrame(() => {
      // A deep link opens on the matching frame, below the sticky navigation.
      if (direct) sample.current?.querySelector(".sample-monitor")?.scrollIntoView({ block: "start" });
      else sample.current?.scrollIntoView({ block: "nearest" });
      sample.current?.querySelector<HTMLButtonElement>('.sample-lines [aria-pressed="true"]')?.focus({ preventScroll: true });
    });
  }
  useImperativeHandle(ref, () => ({ trySearch }));
  function clearSearch() {
    setQuery("");
    searchInput.current?.focus({ preventScroll: true });
  }
  function exportSample() {
    const href = URL.createObjectURL(new Blob([sampleSrt(language)], { type: "application/x-subrip;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = "koma-coast-" + language + ".srt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  function editSample() {
    const line = matches.find(item => item.seconds === active) ?? matches[0];
    if (!line) return;
    seek(line.seconds);
    setEditIndex(sampleLines.indexOf(line));
  }
  return <><section id="sample" ref={sample} className="koma-sample" aria-labelledby="welcome-sample-title" data-sample-ready={interactive ? "true" : "false"}>
    <header>
      <h2 id="welcome-sample-title">{copy.title}</h2>
      <span>{copy.sample}</span>
    </header>
    <div className="sample-summary">
      <strong>{copy.summary}</strong>
      <p>{copy.finding}</p>
      <button type="button" disabled={!interactive} onClick={() => {
        setQuery("");
        seek(sampleLines[2].seconds);
        revealEvidence();
      }}><Icon name="arrow-up-right" size={16} />{copy.verify} · {timeLabel(sampleLines[2].seconds)}</button>
    </div>
    <div className="sample-monitor">
      <SamplePlayer ref={player} language={language} interactive={interactive} title={copy.title}
        lines={sampleLines} failure={copy.loading} onChapter={setActive} />
      {jump?.seconds === active && <div key={jump.revision} className="sample-locator" aria-hidden="true">
        <span>{timeLabel(active)} · {copy.chapters[chapter]}</span>
      </div>}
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
    <div className="sample-reel" role="group" aria-label={language === "zh" ? "按画面定位" : "Jump to a scene"}>
      {sampleLines.map((line, index) => <button key={line.seconds} type="button" disabled={!interactive}
        aria-pressed={active === line.seconds} aria-label={timeLabel(line.seconds) + " · " + copy.chapters[index]}
        onClick={() => {
          if (!matches.includes(line)) setQuery("");
          seek(line.seconds);
        }}>
        <span aria-hidden="true"><time>{timeLabel(line.seconds)}</time>{copy.chapters[index]}</span>
      </button>)}
      <i aria-hidden="true" style={{ transform: `translateX(${chapter * 100}%)` }} />
    </div>
    <div className="sample-lines" data-filtered={Boolean(query.trim())}>
      {matches.map(line => <button type="button" disabled={!interactive} key={line.seconds}
        aria-pressed={active === line.seconds} onClick={() => seek(line.seconds)}>
        <time>{timeLabel(line.seconds)}</time><strong>{copy.chapters[sampleLines.indexOf(line)]}</strong>
        <span>{highlight(line[language])}</span>
        <Icon name="arrow-up-right" size={16} style={{ display: "var(--chapter-arrow, inline-block)" }} />
      </button>)}
      {matches.length === 0 && <p role="status">{copy.noMatches}</p>}
    </div>
    <div className="sample-copy">
      <span>{language === "zh" ? "手写字幕 · 无需登录" : "Scripted captions · No login"}</span>
      <button type="button" disabled={!interactive || !matches.length} aria-haspopup="dialog" onClick={editSample}>{language === "zh" ? "修订副本" : "Edit a copy"}</button>
    </div>
  </section>
    {editIndex !== null && createPortal(<CaptionCopy key={language} language={language} jobId={`coast-${language}`} start={editIndex}
      cues={sampleLines.map(line => ({ startMs: line.seconds * 1000, endMs: line.end * 1000, text: line[language] }))}
      close={() => setEditIndex(null)} />, sample.current?.closest(".app-shell") ?? document.body)}
  </>;
}
