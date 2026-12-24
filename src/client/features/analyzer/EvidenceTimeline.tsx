import { formatTime } from "../../shared/format.js";

type Chapter = { startMs: number; endMs: number; title: string };
type Frame = { atMs: number; caption?: string };
export function proportion(value: number, duration: number): number {
  return Number.isFinite(value) && Number.isFinite(duration) && duration > 0
    ? Math.min(100, Math.max(0, value / duration * 100)) : 0;
}

export function EvidenceTimeline({ duration, current, chapters, frames, language, onSeek }: {
  duration: number; current: number; chapters: Chapter[]; frames: Frame[];
  language: "en" | "zh"; onSeek: (ms: number) => void;
}) {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  const zh = language === "zh";
  const title = zh ? "视频证据时间轴" : "Video evidence timeline";
  // This is the actual reported source timing, not an invented activity score.
  return <section className="evidence-timeline" aria-label={title}>
    <div className="evidence-timeline-heading"><h2>{title}</h2><output>{formatTime(current)} / {formatTime(duration)}</output></div>
    <div className="evidence-track" aria-hidden="true">
      {chapters.map((chapter, index) => <span key={index} className="evidence-segment" title={chapter.title} style={{left: proportion(chapter.startMs, duration) + "%", width: Math.max(0, proportion(chapter.endMs, duration) - proportion(chapter.startMs, duration)) + "%"}} />)}
      {frames.map((frame, index) => <i key={index} className="evidence-marker" style={{left:proportion(frame.atMs,duration)+"%"}} />)}
      <b className="evidence-playhead" style={{left:proportion(current,duration)+"%"}}/>
    </div>
    <label className="evidence-seek"><span>{zh ? "定位时间" : "Seek video"}</span><input type="range" aria-label={zh ? "定位时间" : "Seek video"} aria-valuetext={formatTime(current)} min="0" max={Math.floor(duration)} step={Math.min(100, Math.floor(duration)) || 1} value={Math.min(duration, Math.max(0,current))} onChange={event=>onSeek(Number(event.target.value))}/></label>
    <div className="evidence-legend"><span>{zh ? "章节" : "Chapters"} <b>{chapters.length}</b></span><span>{zh ? "关键帧" : "Key frames"} <b>{frames.length}</b></span><span>{duration >= 3600000 ? (zh ? "时间单位：时:分:秒" : "Time: hr:min:sec") : (zh ? "时间单位：分:秒" : "Time: min:sec")}</span></div>
  </section>;
}
