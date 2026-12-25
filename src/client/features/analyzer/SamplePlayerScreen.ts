type SafariDocument = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type SafariPlayer = HTMLDivElement & { webkitRequestFullscreen?: () => void | Promise<void> };
type SafariVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

export type SampleScreen = "inline" | "fullscreen" | "window";

export function sampleScreenControls(
  box: SafariPlayer,
  media: SafariVideo,
  update: (mode: SampleScreen) => void,
  unavailable: () => void
) {
  const doc = box.ownerDocument as SafariDocument;
  const isFullscreen = () => (doc.fullscreenElement || doc.webkitFullscreenElement) === box;
  let pending: (() => void) | null = null;
  let windowed = false;
  let restore: HTMLElement | null = null;

  function closeWindow() {
    if (!windowed) return;
    windowed = false;
    doc.removeEventListener("keydown", keydown);
    box.removeEventListener("toggle", syncPopover);
    // Removing the attribute also closes the top layer and restores normal layout.
    box.removeAttribute("popover");
    update("inline");
    restore?.focus({ preventScroll: true });
    restore = null;
  }
  function syncPopover() {
    if (!box.matches(":popover-open")) closeWindow();
  }
  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeWindow();
    } else if (event.key === "Tab") {
      const controls = box.querySelectorAll<HTMLElement>("button:enabled, input:enabled, select:enabled");
      const last = controls[controls.length - 1];
      if (!box.contains(doc.activeElement) || doc.activeElement === (event.shiftKey ? box : last)) {
        event.preventDefault();
        (event.shiftKey ? last : box)?.focus({ preventScroll: true });
      }
    }
  }
  function openWindow() {
    if (!box.showPopover) { unavailable(); return; }
    // Reuse the same node: replacing or moving a video can restart playback.
    restore = box.contains(doc.activeElement) ? doc.activeElement as HTMLElement
      : box.querySelector('[data-vido-control="fullscreen"]');
    box.setAttribute("popover", "manual");
    try {
      box.showPopover();
      if (!box.matches(":popover-open")) throw new Error();
    } catch {
      box.removeAttribute("popover");
      unavailable();
      return;
    }
    windowed = true;
    doc.addEventListener("keydown", keydown);
    box.addEventListener("toggle", syncPopover);
    update("window");
    box.focus({ preventScroll: true });
  }
  function fallback() {
    pending = null;
    if (media.webkitEnterFullscreen) {
      const cue = media.textTracks[0];
      const hidden = cue?.mode === "hidden";
      try {
        if (hidden) cue.mode = "showing";
        media.webkitEnterFullscreen();
        return;
      } catch {
        if (hidden) cue.mode = "hidden";
      }
    }
    openWindow();
  }
  function denied(event: Event) {
    if (event.target === box || event.target === doc) pending?.();
  }
  function syncFullscreen() {
    if (windowed) return;
    pending = null;
    update(isFullscreen() ? "fullscreen" : "inline");
  }
  async function toggle() {
    if (windowed) { closeWindow(); return; }
    if (pending) return;
    if (isFullscreen()) {
      try {
        if (doc.fullscreenElement === box) await doc.exitFullscreen();
        else doc.webkitExitFullscreen?.();
      } catch { unavailable(); }
      return;
    }
    // Some webviews expose fullscreenEnabled but send only fullscreenerror.
    // Consume the event and promise rejection at most once for this request.
    const rejected = () => fallback();
    pending = rejected;
    try {
      if (box.requestFullscreen && doc.fullscreenEnabled) await box.requestFullscreen();
      else if (box.webkitRequestFullscreen) await box.webkitRequestFullscreen();
      else fallback();
      if (pending === rejected && isFullscreen()) syncFullscreen();
    } catch {
      if (pending === rejected) fallback();
    }
  }
  doc.addEventListener("fullscreenchange", syncFullscreen);
  doc.addEventListener("webkitfullscreenchange", syncFullscreen);
  doc.addEventListener("fullscreenerror", denied, true);
  doc.addEventListener("webkitfullscreenerror", denied, true);
  return {
    toggle,
    destroy() {
      pending = null;
      doc.removeEventListener("fullscreenchange", syncFullscreen);
      doc.removeEventListener("webkitfullscreenchange", syncFullscreen);
      doc.removeEventListener("fullscreenerror", denied, true);
      doc.removeEventListener("webkitfullscreenerror", denied, true);
      closeWindow();
    }
  };
}
