/*! Icons and playback controls adapted from Vido 2.0.2 (MIT).
The MIT License (MIT)

Copyright (c) 2016 -A-

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { sampleScreenControls, type SampleScreen } from "./SamplePlayerScreen.js";
import "./sample-player.css";

type Caption = { seconds: number; end: number; zh: string; en: string };
export type SamplePlayback = { pauseAt: (seconds: number) => void };
type Props = {
  ref?: Ref<SamplePlayback>;
  language: "zh" | "en";
  title: string;
  interactive: boolean;
  failure: string;
  lines: readonly Caption[];
  onChapter: (seconds: number) => void;
};
const labels = {
  en: {
    play: "Play", pause: "Pause", replay: "Replay", retry: "Retry", seek: "Playback position",
    speed: "Playback speed", captions: "Captions", full: "Fullscreen", exit: "Exit fullscreen",
    unavailable: "Fullscreen unavailable", denied: "Press play to retry", loading: "Loading video"
  },
  zh: {
    play: "播放", pause: "暂停", replay: "重播", retry: "重试", seek: "播放进度",
    speed: "播放速度", captions: "字幕", full: "全屏", exit: "退出全屏",
    unavailable: "当前无法全屏", denied: "请按播放键重试", loading: "视频加载中"
  }
};
const icons = {
  play: <path fill="currentColor" d="m7 4 13 8-13 8Z" />,
  pause: <path strokeWidth="4" d="M8 5v14M16 5v14" />,
  replay: <path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" />,
  full: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />,
  exit: <path d="M3 8h5V3m8 0v5h5M8 21v-5H3m13 5v-5h5" />,
  captions: <><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 10a2.5 3 0 1 0 0 4m7-4a2.5 3 0 1 0 0 4"/></>
};
function Glyph({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}
const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
const clock = (value: number) => Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0");

export function sampleCue(lines: readonly Caption[], time: number) {
  return lines.find(line => line.seconds <= time && time < line.end) ?? lines[lines.length - 1];
}

// Snap a tap within the five-pixel marker radius. A drag keeps its full precision.
export function markerTime(lines: readonly Caption[], seconds: number, duration: number, railWidth: number) {
  const tolerance = railWidth > 0 ? 5 * duration / railWidth : 0;
  return lines.find(line => Math.abs(line.seconds - seconds) <= tolerance)?.seconds ?? seconds;
}

export function SamplePlayer({ ref, language, interactive, title, failure, lines, onChapter }: Props) {
  const copy = labels[language];
  const player = useRef<HTMLDivElement>(null);
  const screen = useRef<ReturnType<typeof sampleScreenControls> | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const track = useRef<HTMLTrackElement>(null);
  const pending = useRef<number | null>(null);
  const drag = useRef<{ pointer: number; resume: boolean; initial: boolean } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(lines[lines.length - 1].end);
  const [buffer, setBuffer] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [captions, setCaptions] = useState(false);
  const [mode, setMode] = useState<SampleScreen>("inline");
  const full = mode !== "inline";
  const [native, setNative] = useState(false);
  const [idle, setIdle] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<"failed" | "denied" | "unavailable" | null>(null);
  const failed = error === "failed";
  const cue = sampleCue(lines, time);
  const playLabel = failed ? copy.retry : playing ? copy.pause : time >= duration ? copy.replay : copy.play;
  const fullLabel = full ? copy.exit : copy.full;
  const timeLabel = clock(time) + " / " + clock(duration);

  function wake() {
    setIdle(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setIdle(true), 2200);
  }
  // Preserve any playback already started with the prerendered native controls.
  useEffect(() => {
    const media = video.current!;
    screen.current = sampleScreenControls(player.current!, media, setMode, () =>
      setError(previous => previous === "failed" ? previous : "unavailable"));
    setPlaying(!media.paused && !media.ended);
    setTime(media.currentTime);
    setCaptions(track.current?.track.mode === "showing");
    const begin = () => setNative(true);
    const end = () => {
      setCaptions(track.current?.track.mode === "showing");
      setNative(false);
    };
    // Release even if the pointer leaves the slider or the browser cancels a touch.
    const finish = (event: PointerEvent) => {
      if (drag.current?.pointer !== event.pointerId) return;
      const { resume } = drag.current;
      drag.current = null;
      if (resume && media.currentTime < media.duration && !media.error) {
        void media.play().catch((reason: Error) => {
          if (reason.name !== "AbortError") setError("denied");
        });
      }
    };
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    media.addEventListener("webkitbeginfullscreen", begin);
    media.addEventListener("webkitendfullscreen", end);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      screen.current?.destroy();
      screen.current = null;
      media.removeEventListener("webkitbeginfullscreen", begin);
      media.removeEventListener("webkitendfullscreen", end);
    };
  }, []);
  useEffect(() => {
    // Inline and document fullscreen captions sit above the custom control bar.
    // The native iOS player needs the actual WebVTT track instead.
    if (interactive && track.current) track.current.track.mode = captions ? (native ? "showing" : "hidden") : "disabled";
  }, [interactive, captions, native, language]);
  useEffect(() => { onChapter(cue.seconds); }, [cue.seconds, onChapter]);
  useEffect(() => {
    if (error !== "unavailable") return;
    const id = window.setTimeout(() => setError(null), 2400);
    return () => window.clearTimeout(id);
  }, [error]);
  useEffect(() => {
    if (!playing || native || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame: number;
    function tick() {
      if (pending.current === null && video.current) setTime(video.current.currentTime);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, native]);

  function seek(seconds: number) {
    const media = video.current!;
    const target = Math.max(0, Math.min(duration, seconds));
    setTime(target);
    if (failed) return;
    if (media.readyState < 1) {
      // One load per cold seek, even when the user drags before metadata arrives.
      const start = pending.current === null && media.paused;
      pending.current = target;
      if (start) {
        media.preload = "auto";
        media.load();
        setWaiting(true);
      }
    } else {
      media.currentTime = target;
    }
  }
  useImperativeHandle(ref, () => ({
    pauseAt(seconds) {
      drag.current = null;
      video.current?.pause();
      seek(seconds);
    }
  }));
  function ready() {
    const media = video.current!;
    if (Number.isFinite(media.duration) && media.duration > 0) setDuration(media.duration);
    if (pending.current !== null) {
      media.currentTime = pending.current;
      pending.current = null;
    }
    media.playbackRate = speed;
  }
  function fail() {
    pending.current = null;
    setError("failed");
    setWaiting(false);
    setPlaying(false);
  }
  async function toggle() {
    const media = video.current!;
    if (!media.paused && !failed) { media.pause(); return; }
    setError(null);
    if (failed) {
      pending.current = time < duration ? time : 0;
      media.load();
    } else if (media.ended || media.currentTime >= duration) {
      media.currentTime = 0;
    }
    try { await media.play(); }
    catch (reason) {
      if ((reason as Error).name === "AbortError") return;
      if ((reason as Error).name === "NotAllowedError") setError("denied");
      else fail();
    }
  }
  function fullscreen() {
    if (error === "unavailable") setError(null);
    void screen.current?.toggle();
  }
  function hotkey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    if (event.target instanceof HTMLSelectElement) return;
    const key = event.key.toLowerCase();
    if (key === " " && event.target instanceof HTMLButtonElement) return;
    if (key === "k" || key === " ") void toggle();
    else if (key === "f") void fullscreen();
    else if (key === "c") setCaptions(value => !value);
    else if (key === "arrowleft" || key === "arrowright") seek(time + (key === "arrowright" ? 5 : -5));
    else if (key === "home" || key === "end") seek(key === "home" ? 0 : duration);
    else return;
    event.preventDefault();
    wake();
  }

  return <div ref={player} className="sample-film" data-vido-control="player" aria-label={title}
    role={mode === "window" ? "dialog" : "group"} aria-modal={mode === "window" || undefined}
    data-idle={idle && playing && !waiting && !error} data-full={full}
    tabIndex={interactive ? 0 : undefined} onKeyDown={interactive ? hotkey : undefined}
    onPointerMove={wake} onPointerDown={wake} onFocus={wake}>
    <video ref={video} muted controls={!interactive} playsInline preload="none" poster="/koma-coast.webp" aria-label={title}
      onClick={interactive ? () => { player.current?.focus({ preventScroll: true }); void toggle(); } : undefined}
      onLoadedMetadata={ready} onError={event => { if (event.target === event.currentTarget) fail(); }}
      onPlay={() => { setPlaying(true); wake(); }} onPlaying={() => { setError(null); setWaiting(false); }}
      onPause={() => { setPlaying(false); setWaiting(false); }} onEnded={() => { setPlaying(false); setTime(duration); }}
      onWaiting={() => setWaiting(true)} onCanPlay={() => setWaiting(false)} onSeeked={() => setWaiting(false)}
      onProgress={event => {
        const media = event.currentTarget;
        const ranges = media.buffered;
        for (let i = 0; i < ranges.length; i++) {
          if (ranges.start(i) <= media.currentTime && ranges.end(i) >= media.currentTime) {
            setBuffer(ranges.end(i));
            return;
          }
        }
        setBuffer(0);
      }}
      onTimeUpdate={event => { if (pending.current === null && !failed) setTime(event.currentTarget.currentTime); }}>
      <source src="/koma-coast.mp4?v=2" type="video/mp4" onError={fail} />
      <track ref={track} key={language} kind="captions" srcLang={language}
        label={language === "zh" ? "简体中文" : "English"} src={"/koma-sample-" + language + ".vtt"} />
    </video>
    {interactive && <>
      {error ? <span className="film-status" role="status">{failed ? failure : copy[error]}</span>
        : waiting ? <span className="film-wait" role="status" aria-label={copy.loading} />
        : captions && !native && time < duration && <span className="film-cue">{cue[language]}</span>}
      <div className="film-controls">
        <div className="film-progress">
          <div className="film-rail" aria-hidden="true">
            <i className="film-buffer" style={{width: Math.min(100, buffer / duration * 100) + "%"}} />
            {lines.map(line => <i key={line.seconds} className="film-mark" data-second={line.seconds}
              style={{left: line.seconds / duration * 100 + "%"}} />)}
            <i className="film-elapsed" style={{width: time / duration * 100 + "%"}} />
          </div>
          <input type="range" data-vido-control="seek" min={0} max={duration} step={0.01} value={time} disabled={failed}
            aria-label={copy.seek} aria-valuetext={timeLabel}
            onPointerDown={event => {
              if (event.button !== 0 || !event.isPrimary) return;
              const media = video.current!;
              drag.current = { pointer: event.pointerId, resume: !media.paused && !media.ended, initial: true };
              media.pause();
            }}
            onPointerMove={() => { if (drag.current) drag.current.initial = false; }}
            onChange={event => {
              const { valueAsNumber, clientWidth } = event.currentTarget;
              seek(drag.current?.initial ? markerTime(lines, valueAsNumber, duration, clientWidth - 12) : valueAsNumber);
              if (drag.current) drag.current.initial = false;
            }} />
        </div>
        <div className="film-row">
          <button type="button" data-vido-control="play" aria-keyshortcuts="Space K" title={playLabel} aria-label={playLabel} onClick={toggle}>
            <Glyph name={failed || time >= duration ? "replay" : playing ? "pause" : "play"}/>
          </button>
          <span className="film-time">{timeLabel}</span>
          <label className="film-speed" title={copy.speed}>
            {speed}×
            <select aria-label={copy.speed} value={speed} data-vido-control="speed" onChange={event => {
              const rate = Number(event.currentTarget.value);
              video.current!.playbackRate = rate;
              setSpeed(rate);
            }}>
              {speeds.map(rate => <option key={rate} value={rate}>{rate}×</option>)}
            </select>
          </label>
          <button type="button" data-vido-control="captions" aria-keyshortcuts="C" title={copy.captions} aria-label={copy.captions} aria-pressed={captions}
            onClick={() => setCaptions(value => !value)}><Glyph name="captions"/></button>
          <button type="button" data-vido-control="fullscreen" aria-keyshortcuts="F" title={fullLabel} aria-label={fullLabel} aria-pressed={full}
            onClick={fullscreen}><Glyph name={full ? "exit" : "full"}/></button>
        </div>
      </div>
    </>}
  </div>;
}
