// Adapted from Vido 2.0.2, yuxino/vido@27f3aac (MIT, see LICENSE).
type WebkitVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
  webkitDisplayingFullscreen?: boolean;
};
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => void | Promise<void> };
type WebkitDocument = Document & {
  webkitFullscreenElement?: Element;
  webkitExitFullscreen?: () => void | Promise<void>;
};

export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0");
}

export function progress(video: HTMLVideoElement, fallback: number) {
  const duration =
    Number.isFinite(video.duration) && video.duration > 0 ? video.duration : fallback;
  const time = video.ended ? duration : Math.min(duration, Math.max(0, video.currentTime || 0));
  let buffered = 0;
  for (let i = 0; i < (video.buffered?.length ?? 0); i++) {
    if (video.buffered.start(i) <= time && video.buffered.end(i) >= time) {
      buffered = Math.min(duration, video.buffered.end(i));
      break;
    }
  }
  return { duration, time, buffered };
}

export function seek(video: HTMLVideoElement, seconds: number, fallback: number) {
  const { duration } = progress(video, fallback);
  if (!video.readyState) video.preload = "metadata";
  video.currentTime = Math.min(duration, Math.max(0, seconds));
}

export function playRecording(video: HTMLVideoElement, retry = false) {
  // Keep the existing URL, cookies and load state unless the user requested a retry.
  if (retry || video.error || video.networkState === video.NETWORK_NO_SOURCE) video.load();
  void video.play().catch((err: unknown) => {
    if (err instanceof Error && err.name === "AbortError") return;
    video.dispatchEvent(new Event("vido-play-failed"));
  });
}

// A browser can expose requestFullscreen and still deny it in an embedded view.
// Promote the current shell in place so playback, refs and live tracks survive.
const restore = new WeakMap<HTMLElement, () => void>();

export function exitPageScreen(target: HTMLElement) {
  restore.get(target)?.();
}

export function enterPageScreen(target: HTMLElement) {
  if (!target.isConnected || restore.has(target)) return;
  const doc = target.ownerDocument;
  const button = target.querySelector<HTMLElement>('[data-vido-control="fullscreen"]');
  const previous = doc.activeElement as HTMLElement | null;
  const returnFocus = previous && target.contains(previous) ? previous : button;
  const dialog = target.closest("dialog");
  const left = doc.defaultView?.scrollX ?? 0;
  const top = doc.defaultView?.scrollY ?? 0;
  function escape(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    close();
  }
  function cancel(event: Event) {
    event.preventDefault();
    event.stopPropagation();
    close();
  }
  function popoverChanged(event: Event) {
    if ((event as ToggleEvent).newState === "closed") close();
  }
  function close() {
    if (!restore.delete(target)) return;
    doc.removeEventListener("keydown", escape, true);
    dialog?.removeEventListener("cancel", cancel, true);
    dialog?.removeEventListener("close", close);
    target.removeEventListener("toggle", popoverChanged);
    // Removing the attribute also closes an open popover. Leaving it behind
    // after hidePopover() would apply the UA's hidden display rule.
    target.removeAttribute("popover");
    target.removeAttribute("data-vido-large");
    if (!target.isConnected) return;
    target.dispatchEvent(new Event("vido-fullscreenchange"));
    returnFocus?.focus({ preventScroll: true });
    if (doc.defaultView && (doc.defaultView.scrollY !== top || doc.defaultView.scrollX !== left))
      doc.defaultView.scrollTo?.({ left, top, behavior: "instant" });
  }
  restore.set(target, close);
  target.setAttribute("data-vido-large", "");
  if (typeof target.showPopover === "function") {
    try {
      target.setAttribute("popover", "manual");
      target.showPopover();
    } catch {
      // The fixed viewport layout also works on engines without popover support.
      target.removeAttribute("popover");
    }
  }
  doc.addEventListener("keydown", escape, true);
  dialog?.addEventListener("cancel", cancel, true);
  dialog?.addEventListener("close", close);
  target.addEventListener("toggle", popoverChanged);
  target.dispatchEvent(new Event("vido-fullscreenchange"));
  button?.focus({ preventScroll: true });
}

export function fullscreenState(target: WebkitElement, video: WebkitVideo) {
  const doc = target.ownerDocument as WebkitDocument;
  return {
    active: !!(
      restore.has(target) ||
      doc.fullscreenElement === target ||
      doc.webkitFullscreenElement === target ||
      video.webkitDisplayingFullscreen
    ),
  };
}

export async function toggleFullscreen(target: WebkitElement, video: WebkitVideo) {
  const doc = target.ownerDocument as WebkitDocument;
  if (restore.has(target)) exitPageScreen(target);
  else if (doc.fullscreenElement === target && doc.exitFullscreen) await doc.exitFullscreen();
  else if (doc.webkitFullscreenElement === target && doc.webkitExitFullscreen)
    await doc.webkitExitFullscreen();
  else if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen)
    video.webkitExitFullscreen();
  else {
    try {
      if (target.requestFullscreen) await target.requestFullscreen();
      else if (target.webkitRequestFullscreen) await target.webkitRequestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else enterPageScreen(target);
    } catch {
      enterPageScreen(target);
    }
  }
}

export function setSpeed(video: HTMLVideoElement, rate: number) {
  video.playbackRate = rate;
}

type AudioVideo = HTMLVideoElement & { audioTracks?: { length: number }; mozHasAudio?: boolean };
export function audioState(video: AudioVideo) {
  // If no track API is available, keep audio controls usable. A muted preview
  // can have audio before a single byte has been decoded.
  const present =
    video.readyState < 1 ||
    (video.audioTracks ? video.audioTracks.length > 0 : video.mozHasAudio !== false);
  return { present, volume: video.volume, muted: video.muted || video.volume === 0 };
}

export function toggleMute(video: HTMLVideoElement) {
  const silent = video.muted || video.volume === 0;
  if (video.volume === 0) video.volume = 1;
  video.muted = !silent;
}

export function changeVolume(video: HTMLVideoElement, value: number) {
  video.volume = Math.min(1, Math.max(0, value));
  video.muted = value <= 0;
}

// Native iOS fullscreen and picture-in-picture render the existing WebVTT
// track instead of React's bilingual overlay.
export function syncNativeCaptions(video: WebkitVideo, visible: boolean) {
  const track = video.textTracks?.[0];
  if (!track) return;
  const native =
    video.webkitDisplayingFullscreen || video.ownerDocument.pictureInPictureElement === video;
  track.mode = visible && native ? "showing" : "disabled";
}
