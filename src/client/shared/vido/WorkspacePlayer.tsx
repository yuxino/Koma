// Vido 2.0.2 adapted for React. See SOURCE.md and LICENSE.
import {
  useRef,
  useState,
  useEffect,
  type CSSProperties,
  type ReactNode,
  type RefObject,
  type VideoHTMLAttributes,
  type KeyboardEvent,
} from "react";
import {
  formatTime,
  progress,
  seek,
  playRecording,
  fullscreenState,
  enterPageScreen,
  exitPageScreen,
  toggleFullscreen,
  audioState,
  toggleMute,
  changeVolume,
  syncNativeCaptions,
  setSpeed,
} from "./playback.js";
import "./Player.css";

const labelsByLanguage = {
  zh: {
    play: "播放",
    pause: "暂停",
    resume: "继续播放",
    seek: "播放进度",
    speed: "播放速度",
    volume: "音量",
    mute: "静音",
    unmute: "取消静音",
    captions: "字幕",
    fullscreen: "全屏",
    exitFullscreen: "退出全屏",
    unavailable: "当前无法全屏。",
    loading: "加载中…",
    error: "无法播放视频。",
    slow: "视频加载较慢。",
    retry: "重试",
  },
  en: {
    play: "Play",
    pause: "Pause",
    resume: "Resume",
    seek: "Playback position",
    speed: "Playback speed",
    volume: "Volume",
    mute: "Mute",
    unmute: "Unmute",
    captions: "Subtitles",
    fullscreen: "Fullscreen",
    exitFullscreen: "Exit fullscreen",
    unavailable: "Fullscreen is unavailable.",
    loading: "Loading…",
    error: "Playback failed.",
    slow: "Video is taking a while to load.",
    retry: "Retry",
  },
};

type Props = VideoHTMLAttributes<HTMLVideoElement> & {
  ref?: RefObject<HTMLVideoElement | null>;
  language: "en" | "zh";
  src: string;
  duration?: number;
  captions?: { visible: boolean; toggle: () => void; overlay: ReactNode };
};
type State = "paused" | "playing" | "waiting" | "slow" | "failed";
const icons = {
  volume: "M11 5 6 9H3v6h3l5 4ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
  muted: "M11 5 6 9H3v6h3l5 4Zm5 4 5 6m0-6-5 6",
  play: "m7 4 13 8-13 8Z",
  pause: "M7 5v14M17 5v14",
  fullscreen: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5",
  exitFullscreen: "M3 8h5V3m8 0v5h5M8 21v-5H3m13 5v-5h5",
  captions: "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM10 10h-3v4h3m7-4h-3v4h3",
  retry: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
};
function SymbolIcon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={name === "pause" ? 4 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}

export function WorkspacePlayer({
  ref,
  src,
  language,
  duration = 0,
  captions,
  children,
  ...videoProps
}: Props) {
  const ownRef = useRef<HTMLVideoElement>(null);
  const videoRef = ref ?? ownRef;
  const labels = labelsByLanguage[language];
  const [audio, setAudio] = useState({ present: true, volume: 1, muted: !!videoProps.muted });
  const [idle, setIdle] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function wake() {
    clearTimeout(idleTimer.current);
    setIdle(false);
    idleTimer.current = setTimeout(() => setIdle(true), 2400);
  }
  const shell = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<State | null>(null);
  const [position, setPosition] = useState({ duration, time: 0, buffered: 0 });
  const [rate, setRate] = useState(1);
  const cc = captions?.visible;
  const [screen, setScreen] = useState({ active: false });
  const [warning, setWarning] = useState(false);
  const recovering = status === "failed" || status === "slow";
  const playing = status === "playing" || status === "waiting";
  const muteLabel = audio.muted ? labels.unmute : labels.mute;
  const clock = formatTime(position.time) + " / " + formatTime(position.duration);

  useEffect(() => {
    const video = videoRef.current!;
    const target = shell.current!;
    const cleanup: (() => void)[] = [];
    function listen(node: EventTarget | undefined | null, events: string[], fn: () => void) {
      for (const name of events) {
        node?.addEventListener(name, fn);
        cleanup.push(() => node?.removeEventListener(name, fn));
      }
    }
    const failed = () => setStatus("failed");
    const state = () => {
      if (video.error || video.networkState === video.NETWORK_NO_SOURCE) failed();
      else if (video.paused || video.ended) setStatus("paused");
      else setStatus(video.readyState < video.HAVE_FUTURE_DATA ? "waiting" : "playing");
    };
    const update = () => setPosition(progress(video, duration));
    const speed = () => setRate(video.playbackRate || 1);
    const sound = () => setAudio(audioState(video));
    const full = () => setScreen(fullscreenState(target, video));
    listen(video, ["play", "playing", "pause", "waiting", "ended", "seeked", "canplay"], state);
    listen(
      video,
      ["timeupdate", "progress", "durationchange", "loadedmetadata", "seeked", "pause", "ended"],
      update,
    );
    listen(video, ["ratechange"], speed);
    listen(video, ["error", "vido-play-failed"], failed);
    listen(video, ["loadedmetadata", "volumechange", "playing"], sound);
    listen(video, ["webkitbeginfullscreen", "webkitendfullscreen"], full);
    listen(target.ownerDocument, ["fullscreenchange", "webkitfullscreenchange"], full);
    listen(target, ["vido-fullscreenchange"], full);
    // Older WebKit can report a failure via an event without a rejected promise.
    listen(target, ["fullscreenerror", "webkitfullscreenerror"], () => enterPageScreen(target));
    cleanup.push(() => exitPageScreen(target));
    state();
    update();
    speed();
    sound();
    full();
    return () => cleanup.forEach((remove) => remove());
  }, [videoRef, duration, src]);

  useEffect(() => {
    if (status === "playing") wake();
    return () => clearTimeout(idleTimer.current);
  }, [status]);
  useEffect(() => {
    const video = videoRef.current!;
    if (cc === undefined) return;
    const sync = () => syncNativeCaptions(video, cc);
    const events = [
      "webkitbeginfullscreen",
      "webkitendfullscreen",
      "enterpictureinpicture",
      "leavepictureinpicture",
    ];
    for (const name of events) video.addEventListener(name, sync);
    video.textTracks?.addEventListener("addtrack", sync);
    sync();
    return () => {
      for (const name of events) video.removeEventListener(name, sync);
      video.textTracks?.removeEventListener("addtrack", sync);
    };
  }, [cc, videoRef, src]);

  useEffect(() => {
    if (status !== "waiting") return;
    const timer = setTimeout(() => setStatus("slow"), 8000);
    return () => clearTimeout(timer);
  }, [status]);
  useEffect(() => {
    if (!warning) return;
    const timer = setTimeout(() => setWarning(false), 2400);
    return () => clearTimeout(timer);
  }, [warning]);

  function toggle() {
    const video = videoRef.current!;
    if (!video.paused && !video.ended && !recovering) video.pause();
    else {
      if (recovering) setStatus("waiting");
      playRecording(video, recovering);
    }
  }
  function jump(time: number) {
    const video = videoRef.current!;
    seek(video, time, duration);
    setPosition(progress(video, duration));
  }
  function toggleCC() {
    captions?.toggle();
  }
  function fullscreen() {
    void toggleFullscreen(shell.current!, videoRef.current!).catch(() => setWarning(true));
  }
  function keydown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented || recovering)
      return;
    const key = event.key.toLowerCase();
    wake();
    const target = event.target as Element;
    const tag = target.tagName;
    if (
      tag === "SELECT" ||
      (target.getAttribute("data-vido-control") === "volume" && key.startsWith("arrow"))
    )
      return;
    if (key === "arrowleft" || key === "arrowright")
      jump(videoRef.current!.currentTime + (key === "arrowleft" ? -5 : 5));
    else if (key === "k" || (key === " " && tag !== "BUTTON")) toggle();
    else if (key === "f") fullscreen();
    else if (key === "c" && captions) toggleCC();
    else if (key === "m" && audio.present) toggleMute(videoRef.current!);
    else if ((key === "arrowup" || key === "arrowdown") && audio.present)
      changeVolume(videoRef.current!, audio.volume + (key === "arrowup" ? 0.05 : -0.05));
    else return;
    event.preventDefault();
  }
  const resume = position.time > 0 && position.time < position.duration;
  const playLabel = playing ? labels.pause : resume ? labels.resume : labels.play;
  const fullLabel = screen.active ? labels.exitFullscreen : labels.fullscreen;
  return (
    <div
      ref={shell}
      className="vido"
      data-idle={(status === "playing" && idle) || undefined}
      onPointerMove={wake}
      onPointerDown={wake}
      onFocusCapture={wake}
      data-vido-control="player"
      data-vido-state={status}
      data-native-scroll=""
      onKeyDown={keydown}
    >
      <div className="vido-surface">
        <video
          ref={videoRef}
          controls={status === null}
          playsInline
          tabIndex={status === null ? undefined : 0}
          src={src}
          {...videoProps}
          onClick={status && !recovering ? toggle : undefined}
        >
          {children}
        </video>
        {captions?.overlay}
        {(status === "waiting" || warning) && (
          <span className="vido-wait" role="status">
            {warning ? labels.unavailable : labels.loading}
          </span>
        )}
      </div>
      {recovering ? (
        <div className="film-recovery">
          <span role="status">{status === "failed" ? labels.error : labels.slow}</span>
          <div>
            <button type="button" data-vido-control="retry" onClick={toggle}>
              <SymbolIcon name="retry" />
              {labels.retry}
            </button>
          </div>
        </div>
      ) : (
        status && (
          <div className="vido-controls" role="group" aria-label={videoProps["aria-label"]}>
            <div
              className="vido-rail"
              style={
                {
                  "--played": (100 * position.time) / (position.duration || 1) + "%",
                  "--buffer": (100 * position.buffered) / (position.duration || 1) + "%",
                } as CSSProperties
              }
            >
              <input
                type="range"
                data-vido-control="seek"
                aria-label={labels.seek}
                aria-valuetext={clock}
                min={0}
                disabled={!position.duration}
                max={position.duration || 1}
                step="any"
                value={position.time}
                onInput={(event) => jump(Number(event.currentTarget.value))}
              />
            </div>
            <div className="vido-row">
              <button
                type="button"
                data-vido-control="play"
                title={playLabel}
                aria-label={playLabel}
                aria-keyshortcuts="Space K"
                onClick={toggle}
              >
                <SymbolIcon name={playing ? "pause" : "play"} />
              </button>
              {audio.present && (
                <>
                  <button
                    type="button"
                    data-vido-control="mute"
                    aria-pressed={audio.muted}
                    aria-label={muteLabel}
                    aria-keyshortcuts="M"
                    title={muteLabel}
                    onClick={() => toggleMute(videoRef.current!)}
                  >
                    <SymbolIcon name={audio.muted ? "muted" : "volume"} />
                  </button>
                  <input
                    type="range"
                    className="vido-volume"
                    data-vido-control="volume"
                    min="0"
                    max="1"
                    step="0.01"
                    aria-label={labels.volume}
                    aria-valuetext={Math.round((audio.muted ? 0 : audio.volume) * 100) + "%"}
                    value={audio.muted ? 0 : audio.volume}
                    onInput={(event) =>
                      changeVolume(videoRef.current!, Number(event.currentTarget.value))
                    }
                  />
                </>
              )}
              <span className="vido-time">
                {formatTime(position.time)}
                <span>{" / " + formatTime(position.duration)}</span>
              </span>
              <label className="vido-rate" title={labels.speed}>
                {rate}×
                <select
                  aria-label={labels.speed}
                  data-vido-control="speed"
                  value={rate}
                  onChange={(event) => {
                    setSpeed(videoRef.current!, Number(event.currentTarget.value));
                  }}
                >
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((n) => (
                    <option key={n} value={n}>
                      {n}×
                    </option>
                  ))}
                </select>
              </label>
              {captions && (
                <button
                  type="button"
                  data-vido-control="captions"
                  title={labels.captions}
                  aria-label={labels.captions}
                  aria-keyshortcuts="C"
                  aria-pressed={cc}
                  onClick={toggleCC}
                >
                  <SymbolIcon name="captions" />
                </button>
              )}
              <button
                type="button"
                data-vido-control="fullscreen"
                title={fullLabel}
                aria-label={fullLabel}
                aria-keyshortcuts="F"
                aria-pressed={screen.active}
                onClick={fullscreen}
              >
                <SymbolIcon name={screen.active ? "exitFullscreen" : "fullscreen"} />
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
}
