import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cuesToSrt, cuesToVtt, formatSubtitleTimestamp, type SubtitleCue } from "../../../server/shared/subtitles.js";
import { downloadText } from "./workspace-utils.js";
import { applyCaptionEdits, invalidCaptionText } from "./caption-copy-utils.js";
import "./caption-copy.css";

export function CaptionCopy({ cues, start, jobId, language, close }: {
  cues: readonly SubtitleCue[]; start: number; jobId: string; language: "zh" | "en"; close: () => void;
}) {
  const zh = language === "zh";
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [index, setIndex] = useState(start);
  const [edits, setEdits] = useState(new Map<number, string>());
  const [failed, setFailed] = useState(false);
  const [downloadStarted, setDownloadStarted] = useState<"srt" | "vtt" | null>(null);
  const cue = cues[index];
  const text = edits.get(index) ?? cue.text;
  const invalid = edits.has(index) && invalidCaptionText(text);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => { input.current?.focus(); }, [index]);
  useEffect(() => {
    if (!edits.size) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [edits.size]);

  function update(value: string) {
    setFailed(false);
    setDownloadStarted(null);
    const next = new Map(edits);
    if (value === cue.text) next.delete(index);
    else next.set(index, value);
    setEdits(next);
  }
  function discard() {
    if (!edits.size || window.confirm(zh ? "丢弃这份临时修订稿？已下载的文件会保留。" : "Discard this draft? Downloaded files will remain.")) close();
  }
  function download(format: "srt" | "vtt") {
    try {
      const copy = applyCaptionEdits(cues, edits);
      const srt = format === "srt";
      downloadText(srt ? cuesToSrt(copy) : cuesToVtt(copy), `koma-${jobId}-revised.${format}`, srt ? "application/x-subrip" : "text/vtt");
      setFailed(false);
      setDownloadStarted(format);
    } catch { setDownloadStarted(null); setFailed(true); }
  }
  return <dialog className="caption-copy" ref={dialog} aria-labelledby="copy-title" aria-describedby="copy-note"
    onCancel={event => { event.preventDefault(); discard(); }}>
    <h2 id="copy-title">{zh ? "修订原文副本" : "Edit a copy of the original"}</h2>
    <p id="copy-note">{zh ? "仅编辑此页草稿，原分析和译文不变。下载保存副本，离开此页会清空草稿。" : "Edits stay on this page. Download to keep a copy before leaving. Original analysis and translations are unchanged."}</p>
    <div className="copy-nav">
      <button disabled={invalid || !index} onClick={() => setIndex(index - 1)}>{zh ? "上一句" : "Previous"}</button>
      <span id="copy-position" aria-live="polite">{index + 1} / {cues.length}</span>
      <button disabled={invalid || index === cues.length - 1} onClick={() => setIndex(index + 1)}>{zh ? "下一句" : "Next"}</button>
    </div>
    <section aria-label={zh ? "字幕预览" : "Subtitle preview"}>
      <small>{zh ? "预览" : "Preview"} · {formatSubtitleTimestamp(cue.startMs, "vtt")} – {formatSubtitleTimestamp(cue.endMs, "vtt")}</small>
      <div dir="auto">{text.trim()}</div>
    </section>
    <label htmlFor="copy-text">{zh ? "字幕文字" : "Caption text"}</label>
    <textarea id="copy-text" ref={input} dir="auto" rows={3} value={text} aria-invalid={invalid}
      aria-describedby={invalid ? "copy-position copy-validation" : "copy-position"}
      autoComplete="off" spellCheck={false} onChange={event => update(event.target.value)} />
    {invalid && <p id="copy-validation" role="alert">{zh ? "请输入非空纯文本，去掉空行、尖括号和时间箭头。" : "Enter plain text without blank lines, angle brackets or timing arrows."}</p>}
    <div className="copy-edits"><span aria-live="polite">{zh ? `已改 ${edits.size} 句` : `${edits.size} edited`}</span>
      <button disabled={!edits.has(index)} onClick={() => update(cue.text)}>{zh ? "撤销本句修改" : "Undo line edits"}</button></div>
    {failed && <p role="alert">{zh ? "无法启动下载，草稿仍在。请重试。" : "Could not start download. Your draft is still here. Try again."}</p>}
    {downloadStarted && <p className="copy-download-status" role="status">{zh ? `已发起 ${downloadStarted.toUpperCase()} 下载，请确认文件已保存。` : `${downloadStarted.toUpperCase()} download requested. Check that your file is saved.`}</p>}
    <footer><button onClick={discard}>{zh ? "取消" : "Cancel"}</button>
      {(["srt","vtt"] as const).map(format => <button key={format} disabled={invalid || !edits.size} onClick={() => download(format)}>
        {zh ? "下载 " : "Download "}{format.toUpperCase()}</button>)}
    </footer>
  </dialog>;
}
