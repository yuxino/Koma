import { useEffect, useRef, useState, type FormEvent } from "react";
import { Icon } from "../../shared/Icon.js";
import { formatTime } from "../../shared/format.js";
import { translateServerError } from "../../shared/errors.js";
import { WORKSPACE_SEARCH_MAX_QUERY, type MomentKind, type WorkspaceSearchHit } from "../../../server/shared/workspace-search.js";

const copy = {
  en: { title: "Find a moment", hint: "Search words in the original transcript, chapter summaries, frame captions, or tags of your latest 200 completed videos. No AI request is made.", placeholder: "Try a phrase you remember…", search: "Search", searching: "Searching your videos…", idle: "One phrase. The original moment.", idleHint: "Type something you heard or saw described in a previous analysis.", none: "No matching moments", noneHint: "Try a shorter phrase, an original-language word, or a term from a chapter.", count: (n: number) => `${n} matching ${n === 1 ? "video" : "videos"}`, limit: "Showing up to 50 videos from your latest 200 completed analyses.", open: "Open video", retry: "Try again", failed: "Search could not be completed. Please try again.", kind: { transcript: "Original subtitle", chapter: "Chapter", frame: "Frame caption", tag: "Tag", title: "Title", summary: "Summary" } },
  zh: { title: "找到视频中的片段", hint: "在最近 200 个已完成的视频中搜索原始字幕、章节摘要、关键帧描述或标签，不调用模型。", placeholder: "试试你还记得的那句话…", search: "搜索", searching: "正在搜索你的视频…", idle: "一句话，找到原片中的那一刻。", idleHint: "输入以前分析过的视频里出现的词，或画面描述。", none: "没有找到匹配片段", noneHint: "试试更短的词、原语言中的词或章节中的关键词。", count: (n: number) => `找到 ${n} 个视频`, limit: "在最近 200 个已完成的视频中最多显示 50 个匹配视频。", open: "打开视频", retry: "重试", failed: "搜索未能完成，请重试。", kind: { transcript: "原始字幕", chapter: "章节", frame: "关键帧描述", tag: "标签", title: "标题", summary: "摘要" } }
} as const;

function MarkMatch({ text, query }: { text: string; query: string }) {
  const position = text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
  if (position < 0 || !query) return <>{text}</>;
  return <>{text.slice(0, position)}<mark>{text.slice(position, position + query.length)}</mark>{text.slice(position + query.length)}</>;
}

export function LibraryMomentSearch({ language, onOpen, onUnauthorized }: { language: "en" | "zh"; onOpen: (id: string, atMs?: number) => void; onUnauthorized: () => void }) {
  const t = copy[language];
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [matches, setMatches] = useState<WorkspaceSearchHit[] | null>(null);
  const [limited, setLimited] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  function edit(value: string) {
    request.current?.abort();
    setQuery(value); setMatches(null); setError(""); setLoading(false); setSubmitted("");
  }
  async function search(event?: FormEvent) {
    event?.preventDefault();
    const term = query.trim();
    if (!term || term.length > WORKSPACE_SEARCH_MAX_QUERY) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true); setError(""); setMatches(null); setSubmitted(term); setLimited(false);
    try {
      const response = await fetch("/api/my/jobs/search", { method: "POST", cache: "no-store", signal: controller.signal, headers: { "content-type": "application/json", "X-Koma-Client": "1" }, body: JSON.stringify({ query: term }) });
      if (controller.signal.aborted) return;
      if (response.status === 401) { onUnauthorized(); return; }
      const body = await response.json().catch(() => ({})) as { matches?: WorkspaceSearchHit[]; limited?: boolean; error?: string };
      if (!response.ok || !Array.isArray(body.matches)) throw new Error(body.error || t.failed);
      if (!controller.signal.aborted) { setMatches(body.matches); setLimited(Boolean(body.limited)); }
    } catch (cause) {
      if (!controller.signal.aborted) setError(translateServerError(cause instanceof Error ? cause.message : t.failed, language));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return <section className="moment-workspace" aria-labelledby="moment-title">
    <div className="moment-intro"><h2 id="moment-title">{t.title}</h2><p>{t.hint}</p></div>
    <form className="moment-search-form" onSubmit={search} role="search">
      <div className="moment-search-field"><Icon name="search" size={20}/><input type="search" aria-label={t.title} value={query} onChange={event => edit(event.target.value)} placeholder={t.placeholder} maxLength={WORKSPACE_SEARCH_MAX_QUERY} /></div>
      <button type="submit" className="primary-button" disabled={!query.trim() || loading}>{t.search}<Icon name="arrow-up-right" size={16}/></button>
    </form>
    {loading ? <p className="moment-empty" role="status">{t.searching}</p> : error ? <div className="moment-empty" role="alert"><p>{error}</p><button type="button" className="secondary-button" onClick={() => void search()}>{t.retry}</button></div> : matches === null ? <div className="moment-empty"><h3>{t.idle}</h3><p>{t.idleHint}</p></div> : !matches.length ? <div className="moment-empty"><h3>{t.none}</h3><p>{t.noneHint}</p></div> : <>
      <p className="moment-count" role="status">{t.count(matches.length)}{limited ? <small>{t.limit}</small> : null}</p>
      <div className="moment-results">{matches.map(hit => <article className="moment-result" key={hit.id}>
        <header><div><h3>{hit.title}</h3><time>{new Date(hit.createdAt).toLocaleDateString(language === "zh" ? "zh-CN" : "en-US")}</time></div><button type="button" className="text-button" onClick={() => onOpen(hit.id)}>{t.open}<Icon name="arrow-up-right" size={15}/></button></header>
        <div>{hit.moments.map((moment, index) => <button type="button" className="moment-row" key={index} onClick={() => onOpen(hit.id, moment.atMs ?? undefined)}>
          <span className="moment-time">{moment.atMs == null ? "—" : formatTime(moment.atMs)}</span><span><small>{t.kind[moment.kind as MomentKind]}</small><strong><MarkMatch text={moment.text} query={submitted}/></strong></span><Icon name="arrow-up-right" size={18}/>
        </button>)}</div>
      </article>)}</div>
    </>}
  </section>;
}
